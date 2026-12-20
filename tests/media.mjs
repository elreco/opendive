// Real WebRTC loopback inside one Chrome page. No provider, external
// ICE servers, microphone, system audio or desktop capture involved.
import { chromium } from 'playwright-core';
import path from 'node:path';
import assert from 'node:assert/strict';
export async function mediaJourney(browser) {
  const page = await browser.newPage({
    locale: 'fr-FR',
    viewport: { width: 404, height: 616 },
    reducedMotion: 'reduce',
  });
  page.setDefaultTimeout(25000);
  const errors = [];
  page.on('pageerror', (e) => {
    console.log(e.message.slice(0, 170));
    errors.push(String(e));
  });
  await page.route('**/*', (r) => {
    const u = new URL(r.request().url());
    const file = path.resolve('dist', u.pathname === '/' ? 'index.html' : u.pathname.slice(1));
    if (u.hostname !== 'ghost.test' || !file.startsWith(path.resolve('dist') + path.sep)) {
      errors.push('unexpected request');
      return r.abort();
    }
    return r.fulfill({ path: file });
  });
  await page.addInitScript(() => {
    window.isTauri = true;
    window.traffic = [];
    const NativePeer = window.RTCPeerConnection;
    window.clients = [];
    window.RTCPeerConnection = class extends NativePeer {
      constructor(...args) {
        super(...args);
        window.clients.push(this);
      }
    };
    window.__TAURI_INTERNALS__ = {
      metadata: { currentWindow: { label: 'main' } },
      transformCallback: () => 1,
      unregisterCallback: () => {},
      async invoke(cmd, args) {
        if (cmd === 'plugin:window|is_minimized') return false;
        traffic.push(cmd);
        if (cmd === 'available') return 'environment';
        if (cmd === 'installed') return true;
        if (cmd === 'ask') {
          window.wave = args.question.audio;
          return 'Bonjour !';
        }
        if (cmd === 'answer_offer') return window.answer(args.sdp);
      },
    };
    window.sources = [];
    window.streams = [];
    Object.defineProperty(navigator, 'mediaDevices', {
      value: {
        async getDisplayMedia() {
          traffic.push('capture display');
          const s = document.createElement('canvas').captureStream(5);
          streams.push(s);
          return s;
        },
        async getUserMedia() {
          traffic.push('capture mic');
          const audio = new AudioContext(),
            oscillator = audio.createOscillator(),
            out = audio.createMediaStreamDestination();
          oscillator.connect(out);
          oscillator.start();
          await audio.resume();
          streams.push(out.stream);
          sources.push({ audio, oscillator, out });
          return out.stream;
        },
      },
    });
    window.peers = [];
    // A second peer replaces only the provider. Chrome still creates
    // both SDP descriptions, negotiates media and exchanges real events.
    window.answer = async (sdp) => {
      const pc = new NativePeer({ iceServers: [] });
      window.peers.push(pc);
      traffic.push(sdp.includes('m=video') ? 'offer-screen' : 'offer-voice');
      pc.ontrack = ({ track }) => traffic.push('track:' + track.kind);
      pc.ondatachannel = ({ channel }) => {
        window.remoteChannel = channel;
        const emit = (type, delta) => channel.send(JSON.stringify({ type, delta }));
        if (channel.readyState === 'open') emit('session.started');
        else channel.onopen = () => emit('session.started');
        channel.onmessage = ({ data }) => {
          const msg = JSON.parse(data);
          traffic.push(msg.type);
          if (msg.type === 'session.close') emit('session.closed');
        };
      };
      await pc.setRemoteDescription({ type: 'offer', sdp });
      await pc.setLocalDescription(await pc.createAnswer());
      if (pc.iceGatheringState !== 'complete') {
        await new Promise(
          (resolve) =>
            (pc.onicegatheringstatechange = () => {
              if (pc.iceGatheringState === 'complete') resolve();
            }),
        );
      }
      return pc.localDescription.sdp;
    };
  });
  await page.goto('https://ghost.test/');
  const commands = () => page.evaluate(() => window.traffic);
  try {
    const click = (s) => page.locator(s).first().click();
    await page.waitForSelector('h1');
    await click('.round');
    await page
      .locator('.duration')
      .filter({ hasText: /00:0[1-9]/ })
      .waitFor();
    await click('.capture .round');
    await page.waitForSelector('.attachments audio');
    assert.ok(!(await commands()).includes('ask'));
    await click('.composer .round');
    await page.waitForSelector('.reply');
    const wav = await page.evaluate(() => window.wave.slice(0, 34));
    assert.ok(wav.startsWith('data:audio/wav;base64,UklG'));
    const stored = await page.evaluate(() => JSON.stringify(localStorage));
    assert.ok(!stored.includes('data:audio') && !stored.includes('Bonjour !'));
    await page.keyboard.press('Escape');
    await click('.tiles button:nth-child(3)');
    await page.waitForSelector('.switch');
    assert.equal(await page.locator('.switch').getAttribute('aria-checked'), 'false');
    await click('.switch');
    await click('.primary');
    await page.getByText('Écran partagé', { exact: false }).waitFor();
    await page.waitForFunction(() => window.remoteChannel?.readyState === 'open');
    await page.evaluate(() =>
      window.remoteChannel.send(
        JSON.stringify({
          type: 'session.output_transcript.delta',
          delta: 'Un exemple de sous-titres.',
        }),
      ),
    );
    await page.getByText('Un exemple de sous-titres.').waitFor();
    await click('.soft');
    assert.equal(await page.evaluate(() => window.streams.at(-1).getTracks()[0].enabled), false);
    await click('[title="Mode mini"]');
    await page.waitForSelector('.compact');
    assert.ok(
      await page.evaluate(() =>
        window.streams.every((s) => s.getTracks().every((t) => t.readyState === 'ended')),
      ),
    );
    const finalized = (count) =>
      page.waitForFunction(
        (n) =>
          window.clients.length === n &&
          window.clients.every((pc) => pc.signalingState === 'closed') &&
          traffic.filter((x) => x === 'session.close').length === n,
        count,
        { timeout: 10000 },
      );
    await finalized(1);
    await click('.pet');
    await page.waitForSelector('.switch');
    assert.equal(await page.locator('.switch').getAttribute('aria-checked'), 'false');
    await click('.primary');
    await page.getByText('Micro actif', { exact: false }).waitFor();
    await click('[title="Réduire"]');
    assert.ok(
      await page.evaluate(() =>
        window.streams.every((s) => s.getTracks().every((t) => t.readyState === 'ended')),
      ),
    );
    await finalized(2);
    assert.deepEqual(
      (await commands()).filter((x) => x.startsWith('offer')),
      ['offer-screen', 'offer-voice'],
    );
    assert.deepEqual((await commands()).filter((x) => x.startsWith('track')).sort(), [
      'track:audio',
      'track:audio',
      'track:video',
    ]);
    await page.evaluate(() => peers.forEach((p) => p.close()));
    assert.deepEqual(errors, []);
    console.log(
      'Passed voice review, screen sharing, audio-only WebRTC, mute, shutdown and finalization.',
    );
  } catch (error) {
    console.log('Media events', await commands());
    throw error;
  } finally {
    await page.close();
  }
}

if (import.meta.main) {
  const browser = await chromium.launch({ channel: 'chrome', headless: true });
  try {
    await mediaJourney(browser);
  } finally {
    await browser.close();
  }
}
