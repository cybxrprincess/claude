// boots the game at fixed cameras, saves screenshots + model sheet, reports console errors
import { createRequire } from 'node:module';
const { chromium } = createRequire(import.meta.url)('playwright');
import { mkdirSync, writeFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { resolve, dirname } from 'node:path';
const here = dirname(new URL(import.meta.url).pathname);
const file = resolve(here, '../Doodle-Duty-gift.html');
const out = resolve(here, '../qa/shots'); mkdirSync(out, { recursive: true });
const url = pathToFileURL(file).href + '?test=1&manual=1';
const b = await chromium.launch();
const errors = [];
const cams = [['desk', { viewport: { width: 1280, height: 720 } }], ['phone', { viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, deviceScaleFactor: 3 }], ['land', { viewport: { width: 844, height: 390 }, hasTouch: true, isMobile: true, deviceScaleFactor: 3 }], ['narrow', { viewport: { width: 360, height: 640 } }]];
const which = process.argv[2] || 'all';
for (const [name, opts] of cams) {
  const ctx = await b.newContext(opts); const p = await ctx.newPage();
  p.on('console', m => m.type() === 'error' && errors.push(`${name}: ${m.text()}`));
  p.on('pageerror', e => errors.push(`${name}: ${e}`));
  await p.goto(url); await p.waitForTimeout(150);
  const shot = async (tag) => { await p.waitForTimeout(60); await p.screenshot({ path: `${out}/${name}-${tag}.png` }); };
  const g = (fn, ...a) => p.evaluate(([fn, a]) => window.__game[fn](...a), [fn, a]);
  await shot('title');
  if (which === 'title') { await ctx.close(); continue; }
  await g('goto', 'yard', { introSeen: true, retry: true }); await g('step', 5200); await shot('yard');
  await g('goto', 'cutscene'); await g('step', 400); await shot('cutscene');
  await g('goto', 'bathroom', { rolls: 4, angle: 33 }); await g('step', 50); await shot('bathroom');
  await g('goto', 'results', {}); await g('step', 50); await shot('results');
  await g('goto', 'arcade', { seed: 3 }); await g('step', 2400); await shot('arcade');
  if (name === 'desk') {
    const data = await g('modelSheet');
    writeFileSync(`${out}/model-sheet.png`, Buffer.from(data.split(',')[1], 'base64'));
  }
  await ctx.close();
}
await b.close();
console.log(errors.length ? errors.join('\n') : 'no console errors');
