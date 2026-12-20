import test from 'node:test';
import assert from 'node:assert/strict';
import { blank, loadData, serialize, recognize, todayScene, recent } from '../src/model.ts';
import { begin, seconds, togglePause } from '../src/focus.ts';
import { wave, microphone } from '../src/media.ts';

test('local shortcuts match whole phrases in either language', () => {
  assert.deepEqual(recognize('  ouvre mes téléchargements  '), { type: 'open', folder: 'downloads' });
  assert.deepEqual(recognize('open Desktop'), { type: 'open', folder: 'desktop' });
  assert.deepEqual(recognize('Note : acheter du pain'), { type: 'task', text: 'acheter du pain' });
  assert.deepEqual(recognize('minuteur 15 minutes'), { type: 'start', minutes: 15 });
  for (const s of [
    'focus 0',
    'focus 125',
    'open /etc',
    'open downloads && test',
    'Please open desktop',
    'note',
  ])
    assert.equal(recognize(s), null);
});

test('overnight focus recovery, pause, clock changes and day rollover', () => {
  const now = new Date(2026, 1, 1, 23, 55);
  const local = blank(true, now);
  local.timer = begin(15, false, 'Study', +now);
  local.sessions = 2;
  const restored = loadData(serialize(local), false, new Date(+now + 600_000));
  assert.equal(restored.sessions, 0);
  assert.equal(restored.prefs.fr, true);
  assert.equal(seconds(restored.timer, +now + 600_000), 300);
  const paused = togglePause(restored.timer, +now + 600_000);
  assert.equal(seconds(paused, +now + 9_000_000), 300);
  const resumed = togglePause(paused, +now + 9_000_000);
  assert.equal(seconds(resumed, +now + 9_300_000), 0);
  assert.equal(seconds(local.timer, +now - 6000), 900);
  assert.equal(begin(200).total, 7200);
});

test('chat saving is opt-in and attachment data is never persisted', () => {
  const data = blank(true);
  data.history = [
    { user: 'private', reply: 'answer', audio: 'voice-content', image: 'image-content', voice: true },
  ];
  assert.ok(!serialize(data).includes('private'));
  data.prefs.remember = true;
  const raw = serialize(data);
  assert.ok(!raw.includes('voice-content') && !raw.includes('image-content'));
  assert.equal(loadData(raw, false).history[0].user, 'private');
  assert.equal(loadData(raw, false).history[0].image, true);
  data.prefs.remember = false;
  assert.equal(loadData(serialize(data), true).history.length, 0);
});
test('invalid saved fields cannot introduce unexpected preferences or duplicate task ids', () => {
  const data = loadData(
    JSON.stringify({
      prefs: { scene: 'none', remember: 'yes', pin: 'ff' },
      tasks: [
        { id: 2, text: 'x' },
        { id: 2, text: 'y' },
      ],
      minutes: 500,
      timer: { due: -1 },
      history: [{ reply: 'secret' }],
    }),
    false,
  );
  assert.equal(data.prefs.scene, 'sunset');
  assert.ok(data.prefs.pin && !data.prefs.remember);
  assert.deepEqual(data.history, []);
  assert.equal(new Set(data.tasks.map((t) => t.id)).size, 2);
  assert.equal(data.minutes, 25);
  assert.equal(data.timer, null);
  assert.equal(loadData('not valid', true).prefs.fr, true);
});

test('only recent text and no local task data enters chat context', () => {
  const turns = Array.from({ length: 6 }, (_, i) => ({
    user: 'q' + i,
    reply: 'A'.repeat(2500),
    image: 'private',
  }));
  const result = recent(turns);
  assert.equal(JSON.parse(result).length, 4);
  assert.ok(!result.includes('q1') && !result.includes('private'));
  assert.equal(recent([]), '');
});

test('automatic scenes use the device clock and respect manual overrides', () => {
  for (const [hour, theme] of [
    [5, 'night'],
    [6, 'dawn'],
    [16, 'sunset'],
    [20, 'night'],
  ]) {
    assert.equal(todayScene('auto', new Date(2026, 1, 1, hour)), theme);
    assert.equal(todayScene('dawn', new Date(2026, 1, 1, hour)), 'dawn');
  }
});
test('voice messages encode mono PCM at 24 kHz with saturated samples', () => {
  const bytes = wave(new Float32Array([-2, 0, 0.5, 1.3]));
  const view = new DataView(bytes.buffer);
  assert.equal(new TextDecoder().decode(bytes.slice(0, 4)), 'RIFF');
  assert.equal(view.getUint32(24, true), 24000);
  assert.equal(view.getUint16(22, true), 1);
  assert.equal(view.getUint32(40, true), 8);
  assert.equal(view.getInt16(44, true), -32768);
  assert.equal(view.getInt16(48, true), 16384);
  assert.equal(view.getInt16(50, true), 32767);
});

test('a late permission grant after a voice message was canceled releases every track', async (t) => {
  const granted = Promise.withResolvers();
  let stops = 0,
    ended = 0;
  Object.defineProperty(navigator, 'mediaDevices', {
    configurable: true,
    value: { getUserMedia: () => granted.promise },
  });
  globalThis.AudioContext = class {
    async resume() {}
    async close() {}
  };
  t.after(() => {
    delete navigator.mediaDevices;
    delete globalThis.AudioContext;
  });
  const recorder = microphone(
    () => assert.fail(),
    () => assert.fail(),
    () => ended++,
  );
  const start = recorder.start();
  recorder.stop();
  granted.resolve({
    getTracks: () => [
      {
        stop() {
          stops++;
        },
      },
    ],
  });
  await start;
  assert.equal(stops, 1);
  assert.equal(ended, 1);
});
