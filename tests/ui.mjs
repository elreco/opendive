// Exercise the built UI in Chromium with local synthetic IPC and no network.
import assert from 'node:assert/strict';
import path from 'node:path';
import { chromium } from 'playwright-core';

export async function exercise(browser) {
  const page = await browser.newPage({
    locale: 'fr-FR',
    viewport: { width: 404, height: 616 },
    reducedMotion: 'reduce',
  });
  page.setDefaultTimeout(7500);
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  await page.route('**/*', (route) => {
    const url = new URL(route.request().url());
    const file = path.resolve('dist', url.pathname === '/' ? 'index.html' : url.pathname.slice(1));
    if (url.hostname !== 'test.local' || !file.startsWith(path.resolve('dist') + path.sep)) {
      errors.push(url.href);
      return route.abort();
    }
    return route.fulfill({ path: file });
  });
  await page.addInitScript(() => {
    window.isTauri = true;
    window.calls = [];
    let request = 0;
    window.__TAURI_INTERNALS__ = {
      metadata: { currentWindow: { label: 'main' } },
      transformCallback: () => ++request,
      unregisterCallback: () => {},
      invoke: async (cmd, args) => {
        window.calls.push({ cmd, args });
        if (cmd === 'installed') return true;
        if (cmd === 'available') return 'none';
        if (cmd === 'ask') {
          if (args.question.text === 'cancel')
            return new Promise((resolve) => (window.release = resolve));
          if (args.question.text === 'failure') throw 'login';
          return 'Bien reçu <button>HTML</button>';
        }
      },
    };
  });
  const click = (selector) => page.locator(selector).first().click();
  const back = () => page.keyboard.press('Escape');
  const fill = async (text) => {
    await page.fill('.composer input', text);
    await page.keyboard.press('Enter');
  };
  const nav = (pageName) => page.waitForSelector('main[data-page="' + pageName + '"]');
  const count = (cmd) => page.evaluate((cmd) => window.calls.filter((m) => m.cmd === cmd).length, cmd);
  await page.goto('https://test.local/');
  await nav('home');
  assert.equal(await page.evaluate(() => document.getAnimations().length), 0);
  assert.equal(await count('ask'), 0);
  await click('.pet');
  await page.waitForSelector('[data-mood="happy"]');
  await fill('note Test local');
  await nav('tasks');
  assert.equal(await count('ask'), 0);
  await click('.tick');
  await page.waitForSelector('.task.checked');
  await click('[title="Supprimer"]');
  await click('.undo');
  await back();
  await fill('focus 15');
  await nav('focus');
  await click('.pair .primary');
  await page.getByText('En pause', { exact: true }).waitFor();
  await click('[title="Mode mini"]');
  await page.waitForSelector('.compact');
  await page.setViewportSize({ width: 148, height: 158 });
  assert.match(await page.locator('.handle').innerText(), /1[45]:[0-5][0-9]/);
  await click('.pet');
  await page.setViewportSize({ width: 404, height: 616 });
  assert.equal(await count('set_compact'), 2);
  await page.reload();
  await click('.tiles button');
  await page.getByText('En pause', { exact: true }).waitFor();
  await click('.soft');
  await click('.danger');
  await back();
  await click('.composer .icon');
  await nav('tools');
  await click('.destinations .soft');
  assert.equal(await count('open_destination'), 1);
  await back();
  await click('.tiles button:nth-child(3)');
  await nav('live');
  assert.equal(await count('answer_offer'), 0);
  if (await page.locator('.live-body .primary').count()) {
    await click('.live-body .primary');
    await page.fill('.key input', 'example-local-test-value');
    await click('.key .round');
    assert.equal(await count('configure'), 1);
    assert.ok(
      !(await page.evaluate(() => JSON.stringify(localStorage))).includes('example-local-test-value'),
    );
  }
  await back();
  await fill('bonjour');
  await page.waitForSelector('.reply');
  assert.equal(await page.locator('.reply button').count(), 0);
  await fill('cancel');
  await page.waitForFunction(() => !!window.release);
  await click('[title="Annuler"]');
  await page.evaluate(() => window.release('late response'));
  assert.equal(await count('cancel'), 1);
  await fill('failure');
  await page.waitForSelector('.failure');
  assert.equal(await page.locator('.reply').count(), 1);
  const context = await page.evaluate(
    () => window.calls.filter((c) => c.cmd === 'ask').at(-1).args.question.context,
  );
  assert.ok(context.includes('bonjour') && !context.includes('late response'));
  await back();
  await click('[title="Réglages"]');
  await page.fill('.settings input', 'Camille');
  await click('.landscapes [data-scene="night"]');
  await click('.swatch[data-color="mint"]');
  await click('.small button:nth-child(2)');
  await page.reload();
  await page.waitForSelector('main[data-scene="night"][data-color="mint"]');
  await page.getByText(/^(Hi|Hello), Camille!$/).waitFor();
  await click('.text-link');
  assert.equal(await page.locator('.reply').count(), 0);
  await click('.composer .icon');
  await page.setInputFiles('input[type="file"]', 'src-tauri/icons/32x32.png');
  await page.waitForSelector('.attachments img');
  assert.equal(await count('ask'), 0);
  await click('.composer .round');
  await page.waitForSelector('.reply');
  const sent = await page.evaluate(() => window.calls.find((c) => c.cmd === 'ask').args.question.image);
  assert.ok(sent.startsWith('data:image/jpeg;base64,'));
  await back();
  await click('.tiles button:nth-child(2)');
  assert.equal(await page.locator('.checked').count(), 1);
  await back();
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.waitForFunction(() => document.getAnimations().length > 4);
  await click('.pet');
  await page.waitForSelector('.particle');
  await page.waitForSelector('[data-mood="idle"]');
  assert.deepEqual(errors, []);
  console.log(
    'Passed desktop UI journeys, including local persistence, cancellation and motion preferences',
  );
  await page.close();
}

if (import.meta.main) {
  const browser = await chromium.launch({ channel: 'chrome', headless: true });
  try {
    await exercise(browser);
  } finally {
    await browser.close();
  }
}
