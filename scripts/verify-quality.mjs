// Run against a built target with local Chrome and playwright-core.
import assert from 'node:assert/strict';
import { chromium } from 'playwright-core';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

const target = process.argv[2] || 'dist-web';
const browser = await chromium.launch({
  channel: 'chrome',
  args: ['--enable-unsafe-swiftshader', '--allow-file-access-from-files'],
});

try {
  const page = await browser.newPage({
    viewport: { width: 390, height: 844 },
    hasTouch: true,
    isMobile: true,
    deviceScaleFactor: 1.5,
  });
  const errors = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await page.addInitScript(() => {
    window.__THREE_DEVTOOLS__ = new EventTarget();
    window.__THREE_DEVTOOLS__.addEventListener('observe', ({ detail }) => {
      if (detail.isWebGLRenderer) window.roomRenderer = detail;
    });
    // Count actual color + depth clears of the screen, ignoring offscreen render passes.
    window.screenClears = 0;
    const gl = WebGL2RenderingContext.prototype;
    const clear = gl.clear;
    gl.clear = function (mask) {
      const required = this.COLOR_BUFFER_BIT | this.DEPTH_BUFFER_BIT;
      if (
        this.canvas === window.roomRenderer?.domElement &&
        (mask & required) === required &&
        !this.getParameter(this.DRAW_FRAMEBUFFER_BINDING)
      )
        window.screenClears++;
      return clear.call(this, mask);
    };
  });
  await page.goto(pathToFileURL(resolve(target, 'index.html')).href);
  await page.waitForFunction(() => window.screenClears >= 30);
  const dismiss = page.getByText('知道了', { exact: true });
  if (await dismiss.isVisible()) await dismiss.click();
  const button = page.getByRole('button', { name: '切换画质', exact: true });
  const session = await page.context().newCDPSession(page);
  const touch = (type, x) =>
    session.send('Input.dispatchTouchEvent', {
      type,
      touchPoints: type === 'touchEnd' ? [] : [{ x, y: 435 }],
    });
  const sample = () =>
    page.evaluate(() => ({
      frames: window.roomRenderer.info.render.frame,
      textures: window.roomRenderer.info.memory.textures,
      clears: window.screenClears,
    }));
  const baseline = await sample();
  for (let round = 0; round < 3; round++) {
    await button.tap();
    await page.waitForFunction((n) => window.roomRenderer.info.memory.textures > n, baseline.textures);
    await button.tap();
    await page.waitForFunction(
      () => window.roomRenderer.autoClear && !window.roomRenderer.getRenderTarget(),
    );
    const start = await sample();
    await touch('touchStart', 25);
    for (let x = 40; x <= 250; x += 15) await touch('touchMove', x);
    await touch('touchEnd');
    const end = await sample();
    const frames = end.frames - start.frames;
    assert.ok(frames > 0, 'No frames rendered while dragging');
    assert.equal(end.clears - start.clears, frames, 'Screen was not cleared on every smooth frame');
    assert.ok(end.textures <= baseline.textures, 'Postprocessing textures retained after switch');
    assert.deepEqual(errors, []);
    console.log(target, 'round', round + 1, 'cleared frames', frames, 'textures', end.textures);
    await page.getByRole('button', { name: '复位视角', exact: true }).tap();
  }
} finally {
  await browser.close();
}
