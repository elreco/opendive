import test from 'node:test';
import assert from 'node:assert/strict';
import { liveLimit, liveSession } from '../src/live.ts';

function mock(t, { offer, getMic, codec = 'H264', direction = 'sendonly' } = {}) {
  const calls = [],
    closed = [],
    captions = [];
  const track = (kind) => ({
    kind,
    readyState: 'live',
    stop() {
      this.readyState = 'ended';
    },
  });
  const mic = track('audio'),
    screen = track('video');
  const media = {
    async getUserMedia(options) {
      calls.push(['mic', options]);
      return getMic ? getMic() : { getTracks: () => [mic] };
    },
    async getDisplayMedia(options) {
      calls.push(['screen', options]);
      return { getTracks: () => [screen] };
    },
  };
  const events = { readyState: 'open', close: t.mock.fn(), send: t.mock.fn() };
  const peer = {
    iceGatheringState: 'complete',
    addTrack: t.mock.fn(),
    createDataChannel: () => events,
    addTransceiver: t.mock.fn(() => ({ currentDirection: direction })),
    createOffer() {
      const video = this.addTransceiver.mock.callCount() ? 'm=video 9\r\n' + codec + '/90000' : '';
      return { sdp: 'v=0\r\nm=audio 9\r\n' + video };
    },
    setLocalDescription(obj) {
      this.localDescription = obj;
    },
    setRemoteDescription: t.mock.fn(),
    close: t.mock.fn(),
  };
  const replace = (obj, prop, value) => {
    const old = Object.getOwnPropertyDescriptor(obj, prop);
    Object.defineProperty(obj, prop, { configurable: true, value });
    t.after(() => (old ? Object.defineProperty(obj, prop, old) : delete obj[prop]));
  };
  replace(navigator, 'mediaDevices', media);
  replace(globalThis, 'RTCPeerConnection', function () {
    return peer;
  });
  replace(
    globalThis,
    'Audio',
    class {
      pause() {}
    },
  );
  const hooks = {
    offer: t.mock.fn(offer || (async () => 'answer')),
    started: t.mock.fn(),
    unconfirmed: t.mock.fn(),
    closed: (value) => closed.push(value),
    caption: (value) => captions.push(value),
  };
  const live = liveSession(hooks);
  t.after(() => live.stop());
  const emit = (type, delta) => events.onmessage({ data: JSON.stringify({ type, delta }) });
  return { live, calls, mic, screen, closed, events, emit, hooks, peer, captions };
}

test('no media until start, microphone only by default, hard stop after 3 minutes', async (t) => {
  t.mock.timers.enable({ apis: ['setTimeout'] });
  const { calls, live, mic, emit, closed, captions, hooks, peer, events } = mock(t);
  assert.deepEqual(calls, []);
  await live.start(false);
  assert.deepEqual(calls, [['mic', { audio: true, video: false }]]);
  assert.equal(peer.addTransceiver.mock.callCount(), 0);
  assert.doesNotMatch(hooks.offer.mock.calls[0].arguments[0], /video/);
  emit('session.started');
  emit('session.output_transcript.delta', 'Hello');
  emit('session.output_transcript.delta', ' there');
  assert.deepEqual(captions, ['Hello', 'Hello there']);
  t.mock.timers.tick(liveLimit * 1000 - 1);
  emit('session.started');
  assert.equal(hooks.started.mock.callCount(), 1);
  assert.equal(mic.readyState, 'live');
  t.mock.timers.tick(1);
  assert.equal(mic.readyState, 'ended');
  assert.deepEqual(JSON.parse(events.send.mock.calls[0].arguments[0]), { type: 'session.close' });
  assert.equal(peer.close.mock.callCount(), 0);
  emit('session.output_transcript.delta', 'Ignored');
  emit('session.closed');
  t.mock.timers.tick(15_000);
  assert.equal(hooks.unconfirmed.mock.callCount(), 0);
  assert.equal(captions.length, 2);
  assert.equal(peer.close.mock.callCount(), 1);
  assert.deepEqual(closed, ['limit']);
});

test('screen audio is excluded and platform Stop ends all tracks', async (t) => {
  const { live, calls, screen, mic, closed } = mock(t);
  await live.start(true);
  assert.deepEqual(calls[0], ['screen', { video: true, audio: false }]);
  screen.onended();
  live.stop();
  assert.equal(mic.readyState, 'ended');
  assert.equal(screen.readyState, 'ended');
  assert.deepEqual(closed, ['']);
});

test('late microphone permission after cancellation does not start a session', async (t) => {
  const pending = Promise.withResolvers();
  const { live, mic, closed, hooks } = mock(t, { getMic: () => pending.promise });
  const start = live.start(false);
  live.stop();
  pending.resolve({ getTracks: () => [mic] });
  await start;
  assert.equal(mic.readyState, 'ended');
  assert.equal(hooks.offer.mock.callCount(), 0);
  assert.deepEqual(closed, ['']);
});

test('startup deadline releases tracks and ignores a late SDP answer', async (t) => {
  t.mock.timers.enable({ apis: ['setTimeout'] });
  const pending = Promise.withResolvers();
  const { live, mic, screen, peer, closed } = mock(t, { offer: () => pending.promise });
  const start = live.start(true);
  await new Promise((resolve) => setImmediate(resolve));
  t.mock.timers.tick(45_000);
  pending.resolve('too late');
  await start;
  assert.deepEqual(closed, ['timeout']);
  assert.equal(peer.setRemoteDescription.mock.callCount(), 0);
  assert.equal(mic.readyState, 'ended');
  assert.equal(screen.readyState, 'ended');
});

test('unsupported video never reaches the API for screen sharing', async (t) => {
  const { live, closed, mic, hooks } = mock(t, { codec: 'VP9' });
  await live.start(true);
  assert.deepEqual(closed, ['codec']);
  assert.equal(hooks.offer.mock.callCount(), 0);
  assert.equal(mic.readyState, 'ended');
});

test('audio-only works without H.264 and a server close never echoes', async (t) => {
  const { live, closed, mic, hooks, events, emit } = mock(t, { codec: 'VP9' });
  await live.start(false);
  assert.equal(hooks.offer.mock.callCount(), 1);
  emit('session.started');
  emit('session.closed');
  live.stop();
  assert.equal(events.send.mock.callCount(), 0);
  assert.equal(mic.readyState, 'ended');
  assert.equal(hooks.unconfirmed.mock.callCount(), 0);
  assert.deepEqual(closed, ['']);
});

test('refused video ends the call instead of reporting a shared screen', async (t) => {
  const { live, closed, mic, screen } = mock(t, { direction: 'inactive' });
  await live.start(true);
  assert.deepEqual(closed, ['codec']);
  assert.equal(mic.readyState, 'ended');
  assert.equal(screen.readyState, 'ended');
});

test('unacknowledged close never keeps capturing or leaves an open peer', async (t) => {
  t.mock.timers.enable({ apis: ['setTimeout'] });
  const { live, closed, mic, screen, events, emit, peer, hooks } = mock(t);
  await live.start(true);
  emit('session.started');
  live.stop();
  live.stop();
  assert.deepEqual(closed, ['']);
  assert.equal(mic.readyState, 'ended');
  assert.equal(screen.readyState, 'ended');
  assert.equal(events.send.mock.callCount(), 1);
  t.mock.timers.tick(15_000);
  assert.equal(peer.close.mock.callCount(), 1);
  assert.equal(hooks.unconfirmed.mock.callCount(), 1);
  emit('session.closed');
  events.onclose();
  assert.equal(hooks.unconfirmed.mock.callCount(), 1);
});

test('API failure does not retry and releases the microphone', async (t) => {
  const { live, closed, mic, hooks } = mock(t, {
    offer: async () => {
      throw 'api';
    },
  });
  await live.start(false);
  assert.deepEqual(closed, ['api']);
  assert.equal(hooks.offer.mock.callCount(), 1);
  assert.equal(mic.readyState, 'ended');
});

test('mute changes the microphone only and does not restart the session', async (t) => {
  const { live, mic, screen, hooks } = mock(t);
  await live.start(true);
  live.mute(true);
  assert.equal(mic.enabled, false);
  assert.equal(screen.enabled, undefined);
  live.mute(false);
  assert.equal(mic.enabled, true);
  assert.equal(hooks.offer.mock.callCount(), 1);
});

test('an attempted delegation cannot execute desktop actions', async (t) => {
  const { live, events } = mock(t);
  await live.start(false);
  events.onmessage({
    data: JSON.stringify({
      type: 'session.delegation.created',
      delegation: { target: 'client', id: 'synthetic' },
    }),
  });
  const packet = JSON.parse(events.send.mock.calls[0].arguments[0]);
  assert.equal(packet.delegation_id, 'synthetic');
  assert.match(packet.content, /Nothing was changed/);
});
