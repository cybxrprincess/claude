// doodle duty test matrix (prompt section 9). run: node tests/matrix.mjs
// real keyboard / mouse / touch input through playwright; hooks only where a row says "via hooks"
import { createRequire } from 'node:module';
import { mkdirSync, writeFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { resolve, dirname } from 'node:path';
const { chromium } = createRequire(import.meta.url)('playwright');
const here = dirname(new URL(import.meta.url).pathname);
const FILE = resolve(here, '../Doodle-Duty-gift.html');
const BASE = pathToFileURL(FILE).href;
const OUT = resolve(here, '../qa/matrix'); mkdirSync(OUT, { recursive: true });
const only = process.argv[2] ? new Set(process.argv[2].split(',').map(Number)) : null;

const results = [], consoleErrors = [], requests = [];
const browser = await chromium.launch();
const CTX = {
  desk: { viewport: { width: 1280, height: 720 } },
  phone: { viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, deviceScaleFactor: 3 },
  narrow: { viewport: { width: 360, height: 640 } },
  tiny: { viewport: { width: 320, height: 568 } },
};
async function open(kind, query = 'test=1&manual=1', init) {
  const ctx = await browser.newContext(CTX[kind]);
  if (init) await ctx.addInitScript(init);
  const p = await ctx.newPage();
  p.on('console', m => { if (m.type() === 'error') consoleErrors.push(`${kind}: ${m.text()}`); });
  p.on('pageerror', e => consoleErrors.push(`${kind}: ${e}`));
  p.on('request', r => requests.push(r.url()));
  p.on('requestfailed', r => consoleErrors.push(`${kind}: failed ${r.url()}`));
  await p.goto(`${BASE}?${query}`); await p.waitForTimeout(120);
  const g = (fn, ...a) => p.evaluate(([fn, a]) => window.__game[fn](...a), [fn, a]);
  const T = async () => JSON.parse(await g('text'));
  return { ctx, p, g, T };
}
function record(row, name, pass, evidence) {
  results.push({ row, name, status: pass ? 'PASS' : 'FAIL', evidence });
  console.log(`${String(row).padStart(2)} ${pass ? 'PASS' : 'FAIL'} ${name} :: ${typeof evidence === 'string' ? evidence : JSON.stringify(evidence)}`);
}
const want = (n) => !only || only.has(n);
const FR = 1000 / 60;

// step the yard until its own clock reaches t (hitstop frames do not advance it)
async function yardTo(g, T, t) {
  for (let i = 0; i < 50; i++) {
    const s = await T(); const need = Math.round((t - s.time) * 60);
    if (need <= 0) return; await g('step', need * FR);
  }
}
async function yardStart(kind = 'desk') {
  const o = await open(kind);
  await o.g('goto', 'yard', { introSeen: true, retry: true });
  return o;
}
// a scripted run: offsets in ms from each bullseye crossing (null = skip that crossing)
async function yardScript(o, offsets) {
  const kicks = [];
  for (let k = 0; k < offsets.length; k++) {
    if (offsets[k] == null) continue;
    await yardTo(o.g, o.T, 1.25 + 2.5 * k + offsets[k] / 1000);
    await o.p.keyboard.press('Space');
    const s = await o.T(); kicks.push(s.events.filter(e => e.t === 'kick').pop());
  }
  await yardTo(o.g, o.T, 20.05); await o.g('step', 100);
  return kicks;
}

// ---------------------------------------------------------------- round 1
if (want(1)) {
  const o = await yardStart();
  await yardScript(o, [150, 150, 150, 150, 150, 150, 150, 150]);
  await o.g('step', 1000);
  const s = await o.T();
  const retryVisible = await o.p.isVisible('#b-retry');
  await o.p.screenshot({ path: `${OUT}/01-yard-fail.png` });
  await o.p.click('#b-retry');
  const s2 = await o.T();
  const kickLive = await o.p.isVisible('#b-kick');
  record(1, 'yard loss', s.score < 230 && s.phase === 'fail' && retryVisible && s2.phase === 'play' && s2.dog === 'squat' && kickLive,
    { score: s.score, phase: s.phase, flick: s.events.some(e => e.t === 'yard-end'), retryVisible, afterRetry: { phase: s2.phase, dog: s2.dog, kickLive, simMsAfterClick: 0 } });
  await o.ctx.close();
}
if (want(2)) {
  const bands = [];
  for (const [label, offs] of [['3 rolls', [70, 70, 70, 70, 70, 70, 70, 70]], ['4 rolls', [0, 0, 70, 0, 0, 70, 0, 0]], ['5 rolls', [0, 0, 0, 0, 0, 0, 0, 0]]]) {
    const o = await yardStart();
    await yardScript(o, offs);
    const s = await o.T(); bands.push({ label, score: s.score, earned: s.earned, phase: s.phase });
    if (label === '5 rolls') await o.p.screenshot({ path: `${OUT}/02-yard-pass.png` });
    await o.ctx.close();
  }
  const ok = bands[0].earned === 3 && bands[0].score >= 230 && bands[0].score < 345 && bands[1].earned === 4 && bands[1].score >= 345 && bands[1].score < 480 && bands[2].earned === 5 && bands[2].score >= 480;
  record(2, 'yard win, each band', ok, bands);
}
if (want(3) || want(4)) {
  const o = await yardStart();
  const kicks = [];
  for (let k = 0; k < 5; k++) {
    await yardTo(o.g, o.T, 1.25 + 2.5 * k);
    await o.p.keyboard.press('Space');
    const s = await o.T(); kicks.push({ ...s.events.filter(e => e.t === 'kick').pop(), total: s.score });
    await o.g('step', 400);
    if (k === 2) await o.p.screenshot({ path: `${OUT}/03-yard-mid.png` });
  }
  if (want(3)) record(3, 'streak bonus', kicks[4].total === 335, kicks.map(k => `${k.zone}:${k.pts}`).join(' ') + ` = ${kicks[4].total}`);
  // row 4 with spread-out kicks as well
  const o2 = await yardStart();
  const spread = await yardScript(o2, [0, 90, -160, 40, 300, -60, 120, 10]);
  const all = kicks.concat(spread);
  const worst = Math.max(...all.map(k => Math.abs(k.x - k.mx)));
  const clumps = await o2.p.evaluate(() => window.__game.state().yard.clumps.filter(c => c.on).map(c => c.tx));
  if (want(4)) record(4, 'grass placement', worst <= 1 && clumps.length === spread.length, { kicks: all.length, maxDelta: worst, clumpXs: clumps, markerXs: spread.map(k => k.mx) });
  await o.ctx.close(); await o2.ctx.close();
}
if (want(5)) {
  const o = await yardStart();
  for (let t = 0; t < 20000; t += 50) { await o.p.keyboard.press('Space'); await o.g('step', 50); }
  await o.g('step', 200);
  const s = await o.T();
  const kicks = await o.p.evaluate(() => window.__game.state().yard.clumps.filter(c => c.on).length);
  record(5, 'masher', s.score < 230, { presses: 400, kicksAccepted: kicks, score: s.score, phase: s.phase });
  await o.ctx.close();
}

// ---------------------------------------------------------------- round 2
async function shot(o, angle, unspool, unspoolAfterMs = 60) {
  await o.g('setAngle', angle);
  await o.p.keyboard.press('Space');
  if (unspool) { await o.g('step', unspoolAfterMs); await o.p.keyboard.press('Space'); }
  for (let i = 0; i < 60; i++) {
    await o.g('step', 100);
    const s = await o.T();
    // wait until the shot has fully resolved: the game is back to aiming, out of rolls, or walking off
    if (!['flight', 'topple', 'resolve'].includes(s.phase)) break;
  }
  const s = await o.T();
  // only what happened after this shot's fire
  const since = s.events.slice(s.events.map(e => e.t).lastIndexOf('fire') + 1);
  const ev = since.filter(e => ['topple', 'clonk', 'body', 'miss'].includes(e.t));
  return { s, ev };
}
function outcome(ev) {
  const t = ev.find(e => e.t === 'topple'); if (t) return `topple${t.tower}`;
  const c = ev.find(e => e.t === 'clonk'); if (c) return `clonk${c.tower}`;
  const b = ev.find(e => e.t === 'body'); if (b) return `body${b.tower}`;
  return 'floor';
}
let sweep = null;
if (want(6) || want(7) || want(9)) {
  const o = await open('desk');
  sweep = { unspool: {}, bare: {} };
  for (const mode of ['unspool', 'bare']) {
    for (let a = 15; a <= 72; a += 0.25) {
      await o.g('goto', 'bathroom', { rolls: 5 });
      const { ev } = await shot(o, a, mode === 'unspool', 17);
      sweep[mode][a] = outcome(ev);
    }
  }
  await o.ctx.close();
  const win = (mode, res) => {
    const angs = Object.keys(sweep[mode]).map(Number).sort((x, y) => x - y).filter(a => sweep[mode][a] === res);
    const runs = []; let cur = [];
    for (const a of angs) { if (cur.length && a - cur[cur.length - 1] > 0.26) { runs.push(cur); cur = []; } cur.push(a); }
    if (cur.length) runs.push(cur);
    return runs.map(r => [r[0], r[r.length - 1]]);
  };
  sweep.windows = { near: win('unspool', 'topple0'), far: win('unspool', 'topple1'), bareNear: win('bare', 'clonk0'), bareFar: win('bare', 'clonk1'), nearBody: win('unspool', 'body0') };
  writeFileSync(`${OUT}/sweep.json`, JSON.stringify(sweep, null, 1));
  if (want(7)) {
    const [n] = sweep.windows.near, [f] = sweep.windows.far;
    const ok = sweep.windows.near.length === 1 && sweep.windows.far.length === 1 && Math.abs(n[0] - 29.75) <= 1 && Math.abs(n[1] - 36) <= 1 && Math.abs(f[0] - 57.5) <= 1 && Math.abs(f[1] - 61.75) <= 1
      && sweep.windows.nearBody.some(([a, b]) => a <= 45 && b >= 40);
    record(7, 'arc windows', ok, sweep.windows);
  }
}
if (want(6)) {
  const o = await open('desk');
  const cases = [];
  for (const [tower, angle] of [[0, 33], [1, 59.5]]) {
    for (const unspool of [true, false]) {
      await o.g('goto', 'bathroom', { rolls: 5 });
      const { s, ev } = await shot(o, angle, unspool);
      cases.push({ tower, angle, unspool, result: outcome(ev), towers: s.towers });
      if (tower === 0 && unspool) { await o.g('step', 100); }
    }
  }
  const ok = cases.every(c => c.unspool ? (c.result === `topple${c.tower}` && c.towers[c.tower] === false) : (c.result === `clonk${c.tower}` && c.towers[c.tower] === true));
  record(6, 'unspool vs bare roll', ok, cases);
  await o.ctx.close();
}
if (want(8)) {
  const o = await open('desk');
  await o.g('goto', 'bathroom', { rolls: 3 });
  for (let i = 0; i < 3; i++) await shot(o, 20, false);
  await o.g('step', 800);
  const s = await o.T(); const vis = await o.p.isVisible('#b-bretry');
  await o.p.screenshot({ path: `${OUT}/08-out-of-rolls.png` });
  await o.p.click('#b-bretry');
  const s2 = await o.T();
  record(8, 'bathroom retry', s.phase === 'out' && vis && s2.rolls === 3 && s2.towers.every(Boolean) && s2.phase === 'aim',
    { before: { phase: s.phase, rolls: s.rolls }, retryVisible: vis, after: { rolls: s2.rolls, towers: s2.towers, phase: s2.phase } });
  await o.ctx.close();
}
if (want(9)) {
  const o = await open('desk');
  await o.g('goto', 'bathroom', { rolls: 3, earned: 3, turf: 400 });
  await o.p.screenshot({ path: `${OUT}/09a-aim.png` });
  await o.g('setAngle', 33); await o.p.keyboard.press('Space'); await o.g('step', 300);
  await o.p.screenshot({ path: `${OUT}/09b-flight.png` });
  await o.p.keyboard.press('Space'); await o.g('step', 700);
  await o.p.screenshot({ path: `${OUT}/09c-topple.png` });
  await o.g('step', 1500);
  await shot(o, 59.5, true);
  const scenes = [];
  for (let i = 0; i < 80; i++) {
    await o.g('step', 100); const s = await o.T();
    if (scenes[scenes.length - 1] !== s.scene) scenes.push(s.scene);
    if (s.scene === 'walkoff' && i % 8 === 0) await o.p.screenshot({ path: `${OUT}/09d-walkoff.png` });
    if (s.scene === 'results') break;
  }
  const gift = await o.p.textContent('#gift');
  await o.p.screenshot({ path: `${OUT}/09e-results.png` });
  const walked = (await o.T()).events.some(e => e.scene === 'walkoff');
  record(9, 'gift card', scenes.includes('walkoff') && scenes.includes('giftcard') && gift === 'for dad. love, em.', { scenes, gift });
  await o.ctx.close();
}

// ---------------------------------------------------------------- secret
async function toResults(o) { await o.g('goto', 'results', { earned: 4, turf: 380 }); await o.g('step', 700); }
if (want(10)) {
  const o = await open('phone');
  await toResults(o);
  for (let i = 0; i < 3; i++) await o.p.tap('#spare');
  const a = await o.T();
  await toResults(o);
  await o.p.tap('#spare'); await o.p.tap('#spare'); await o.p.waitForTimeout(3000); await o.p.tap('#spare');
  const b = await o.T();
  record(10, 'secret, touch', a.scene === 'arcade' && b.scene === 'results', { threeTaps: a.scene, twoThenWaitThenOne: b.scene });
  await o.ctx.close();
}
if (want(11)) {
  const o = await open('desk');
  await toResults(o);
  const name = await o.p.getByRole('button', { name: 'spare roll' }).count();
  let focused = '';
  for (let i = 0; i < 8; i++) { await o.p.keyboard.press('Tab'); focused = await o.p.evaluate(() => document.activeElement.getAttribute('aria-label')); if (focused === 'spare roll') break; }
  for (let i = 0; i < 3; i++) await o.p.keyboard.press('Enter');
  const s = await o.T();
  record(11, 'secret, keyboard', focused === 'spare roll' && name === 1 && s.scene === 'arcade', { accessibleNameMatches: name, focused, scene: s.scene });
  await o.ctx.close();
}
if (want(12)) {
  const o = await open('desk');
  await toResults(o);
  for (let i = 0; i < 3; i++) await o.p.click('#spare');
  await o.p.reload(); await o.p.waitForTimeout(150);
  const afterReload = await o.p.isVisible('.group[data-for="title"] .arcade-btn');
  await o.p.click('#b-start'); await o.g('goto', 'yard', { retry: true });
  const afterRetry = (await o.T()).arcade;
  await o.ctx.close();
  const throwing = () => {
    const boom = () => { throw new DOMException('blocked', 'SecurityError'); };
    Storage.prototype.getItem = boom; Storage.prototype.setItem = boom;
  };
  const o2 = await open('desk', 'test=1&manual=1', throwing);
  const errsBefore = consoleErrors.length;
  await toResults(o2);
  for (let i = 0; i < 3; i++) await o2.p.click('#spare');
  const s = await o2.T();
  await o2.g('goto', 'results', {}); await o2.g('step', 100);
  const btn = await o2.p.isVisible('.group[data-for="results"] .arcade-btn');
  record(12, 'persistence', afterReload && afterRetry && s.scene === 'arcade' && s.arcade && btn && consoleErrors.length === errsBefore,
    { afterReload, afterRetry, storageThrows: { scene: s.scene, memoryFlag: s.arcade, arcadeButton: btn, newErrors: consoleErrors.length - errsBefore } });
  await o2.ctx.close();
}

// ---------------------------------------------------------------- poo pile
const EMPTY = '.......';
const binWith = (rows) => Array(12 - rows.length).fill(EMPTY).concat(rows);
if (want(13)) {
  const o = await open('desk');
  await o.g('goto', 'arcade', { seed: 1, bin: binWith(['bbbbbb.']), piece: { name: 'pebble', cells: [[0, 0, 'b']], x: 6 } });
  await o.p.keyboard.press('Space'); await o.g('step', 800);
  const s = await o.T();
  record(13, 'brown-only row', s.bin[11] === 'bbbbbbb' && s.rows === 0 && !s.events.some(e => e.type === 'shrink'), { bottom: s.bin[11], rows: s.rows, events: s.events.map(e => e.type || e.t) });
  await o.ctx.close();
}
if (want(14)) {
  const o = await open('desk');
  await o.g('goto', 'arcade', { seed: 1, bin: binWith(['bbbbbb.']), piece: { name: 'pebble', cells: [[0, 0, 'g']], x: 6 } });
  await o.p.keyboard.press('Space');
  const s = await o.T();
  await o.g('step', 300); await o.p.screenshot({ path: `${OUT}/14-flower-pop.png` });
  const types = s.events.map(e => e.type);
  const all = await o.p.evaluate(() => window.__game.state().events.filter(e => e.t === 'pile').map(e => e.type));
  await o.g('step', 600);
  const s2 = await o.T();
  record(14, 'green row clear', all.includes('shrink') && all.includes('flower') && s2.score === 50 && s2.rows === 1 && s2.bin[11] === EMPTY,
    { events: all, score: s2.score, rows: s2.rows, bottom: s2.bin[11] });
  await o.ctx.close();
}
if (want(15)) {
  const o = await open('desk');
  const r = await o.p.evaluate(() => {
    let bad = [], seed = 12345;
    for (let i = 0; i < 1000; i++) {
      const { bag, seed: s } = window.__game.makeBag(seed); seed = s;
      const green = bag.filter(p => p.cells.some(c => c[2] === 'g')).length;
      const four = bag.filter(p => p.cells.length === 4).length;
      const names = new Set(bag.map(p => p.name));
      if (green !== 2 || four || bag.length !== 6 || names.size < 5) bad.push({ i, green, four, n: bag.length });
    }
    return bad;
  });
  record(15, 'generator guarantee', r.length === 0, { bags: 1000, violations: r.slice(0, 5) });
  await o.ctx.close();
}
if (want(16)) {
  const o = await open('desk');
  await o.g('goto', 'arcade', { seed: 4, bin: binWith(Array(10).fill('bbbbbbb')) });
  for (let i = 0; i < 12; i++) { await o.p.keyboard.press('Space'); await o.g('step', 50); if ((await o.T()).over) break; }
  const s = await o.T();
  const card = await o.p.textContent('#card'); const vis = await o.p.isVisible('#card');
  await o.p.screenshot({ path: `${OUT}/16-game-over.png` });
  await o.p.click('#b-restart');
  const s2 = await o.T();
  record(16, 'arcade game over and restart', s.over && vis && /full/.test(card) && s2.bin.every(r => r === EMPTY) && !s2.over,
    { over: s.over, card, afterRestart: { empty: s2.bin.every(r => r === EMPTY), over: s2.over, simMsAfterClick: 0 } });
  await o.ctx.close();
}

// ---------------------------------------------------------------- layout, pause, mute
const SCENES = [['title', {}], ['yard', { retry: true, introSeen: true }], ['cutscene', {}], ['bathroom', { rolls: 4 }], ['giftcard', {}], ['results', {}], ['arcade', { seed: 2 }]];
if (want(17)) {
  const rows = [];
  for (const kind of ['narrow', 'tiny', 'phone']) {
    const o = await open(kind);
    for (const [scene, opts] of SCENES) {
      await o.g('goto', scene, opts); await o.g('step', 700);
      if (scene === 'bathroom') { await o.g('setAngle', 20); }
      const m = await o.p.evaluate(() => {
        const vw = window.innerWidth, sw = document.documentElement.scrollWidth;
        const small = [...document.querySelectorAll('button, input')].filter(el => el.offsetParent !== null || el.id === 'mute')
          .map(el => { const r = el.getBoundingClientRect(); return { id: el.id || el.textContent.trim(), w: Math.round(r.width), h: Math.round(r.height) }; })
          .filter(r => r.w > 0 && (r.w < 44 || r.h < 44));
        return { vw, sw, small };
      });
      await o.p.screenshot({ path: `${OUT}/17-${kind}-${scene}.png`, fullPage: true });
      rows.push({ kind, scene, ...m });
    }
    await o.ctx.close();
  }
  const bad = rows.filter(r => r.sw !== r.vw || r.small.length);
  record(17, 'no overflow and 44 px targets', bad.length === 0, bad.length ? bad : `${rows.length} scene x viewport checks clean`);
}
if (want(18)) {
  const o = await open('desk', 'test=1');
  await o.p.click('#mute');
  await o.g('goto', 'yard', { retry: true, introSeen: true });
  await o.p.waitForTimeout(600);
  await o.p.evaluate(() => { Object.defineProperty(document, 'visibilityState', { value: 'hidden', configurable: true }); document.dispatchEvent(new Event('visibilitychange')); });
  const a = await o.T(); await o.p.waitForTimeout(2000); const b = await o.T();
  const cardVisible = await o.p.isVisible('#pause');
  await o.p.screenshot({ path: `${OUT}/18-pause.png` });
  await o.p.evaluate(() => { Object.defineProperty(document, 'visibilityState', { value: 'visible', configurable: true }); });
  await o.p.waitForTimeout(500); const c = await o.T();
  await o.p.keyboard.press('KeyX'); await o.p.waitForTimeout(500); const d = await o.T();
  record(18, 'pause', a.paused && a.time === b.time && b.audio === 'suspended' && cardVisible && c.paused && c.time === b.time && !d.paused && d.time > c.time && d.audio === 'running',
    { pausedTime: [a.time, b.time], audio: b.audio, card: cardVisible, stillPausedWithoutInput: c.paused, afterKey: { paused: d.paused, time: d.time, audio: d.audio } });
  await o.ctx.close();
}
if (want(19)) {
  const o = await open('desk');
  const boot = await o.T();
  const reach = [];
  for (const [scene, opts] of SCENES) { await o.g('goto', scene, opts); reach.push([scene, await o.p.isVisible('#mute')]); }
  await o.p.click('#mute');
  const on = await o.T(); const label = await o.p.textContent('#mute');
  record(19, 'mute', boot.audio === 'none' && !boot.sound && on.audio === 'running' && on.sound && label === 'sound on' && reach.every(r => r[1]),
    { atBoot: { audio: boot.audio, sound: boot.sound }, afterToggle: { audio: on.audio, label }, reachable: reach });
  await o.ctx.close();
}
if (want(20)) {
  const o = await open('desk', 'test=1');
  const per = [];
  for (const [scene, opts] of SCENES) {
    await o.g('goto', scene, opts);
    if (scene === 'yard') await o.p.keyboard.press('Space');
    const series = await o.p.evaluate(async (dur) => {
      const cv = document.getElementById('view'), c = document.createElement('canvas'); c.width = 32; c.height = 18;
      const g = c.getContext('2d'); const out = [];
      const lin = (v) => { v /= 255; return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; };
      const t0 = performance.now();
      while (performance.now() - t0 < dur) {
        await new Promise(r => requestAnimationFrame(r));
        g.drawImage(cv, 0, 0, 32, 18); const d = g.getImageData(0, 0, 32, 18).data;
        const q = [0, 0, 0, 0];
        for (let y = 0; y < 18; y++) for (let x = 0; x < 32; x++) {
          const i = (y * 32 + x) * 4, L = 0.2126 * lin(d[i]) + 0.7152 * lin(d[i + 1]) + 0.0722 * lin(d[i + 2]);
          q[(y < 9 ? 0 : 2) + (x < 16 ? 0 : 1)] += L / 144;
        }
        out.push([performance.now() - t0, q]);
      }
      return out;
    }, 10000);
    // a flash: a pair of opposing luminance changes of 10% or more where the darker state is below 0.8 (wcag 2.3.1)
    let worst = 0;
    for (let qi = 0; qi < 4; qi++) {
      const ev = []; let ref = series[0][1][qi], dir = 0;
      for (const [t, q] of series) {
        const L = q[qi], dlt = L - ref;
        if (Math.abs(dlt) >= 0.1 && Math.min(L, ref) < 0.8) { const nd = Math.sign(dlt); if (nd !== dir) { ev.push(t); dir = nd; } ref = L; }
        else if (Math.sign(dlt) === dir) ref = dir > 0 ? Math.max(ref, L) : Math.min(ref, L);
      }
      for (let i = 0; i < ev.length; i++) { const n = ev.filter(t => t >= ev[i] && t < ev[i] + 1000).length / 2; worst = Math.max(worst, n); }
    }
    per.push({ scene, samples: series.length, maxFlashesPerSecond: worst });
  }
  record(20, 'flashing', per.every(r => r.maxFlashesPerSecond <= 3), per);
  await o.ctx.close();
}
if (want(23)) {
  const o = await yardStart();
  await o.g('step', 1000);
  await o.p.focus('#b-kick');
  const before = (await o.p.evaluate(() => window.__game.state().yard.clumps.filter(c => c.on).length));
  await o.p.keyboard.press('Space'); await o.g('step', 50);
  const after = (await o.p.evaluate(() => window.__game.state().yard.clumps.filter(c => c.on).length));
  await o.g('goto', 'bathroom', { rolls: 5 });
  await o.p.focus('#b-fire');
  await o.p.keyboard.press('Space'); await o.g('step', 50);
  const s = await o.T();
  const fires = (await o.p.evaluate(() => window.__game.state().events.filter(e => e.t === 'fire').length));
  record(23, 'space key on a focused button', after - before === 1 && fires === 1 && s.rolls === 4,
    { kicksFromOnePress: after - before, firesFromOnePress: fires, rollsLeft: s.rolls, unspooled: s.events.some(e => e.t === 'unspool') });
  await o.ctx.close();
}

// ---------------------------------------------------------------- measurements
const measured = {};
if (!only || only.has(99)) {
  const o = await open('desk', 'test=1');
  await o.g('goto', 'yard', { retry: true, introSeen: true });
  measured.frameTimes = await o.p.evaluate(async () => {
    const ts = []; let last = performance.now();
    for (let i = 0; i < 300; i++) { await new Promise(r => requestAnimationFrame(r)); const n = performance.now(); ts.push(n - last); last = n; }
    const work = []; const S = window.__game; for (let i = 0; i < 200; i++) { const t = performance.now(); S.step(1000 / 60); work.push(performance.now() - t); }
    const p = (a, q) => a.slice().sort((x, y) => x - y)[Math.floor(a.length * q)];
    return { rafIntervalP95: +p(ts, 0.95).toFixed(2), stepAndRenderP95ms: +p(work, 0.95).toFixed(3), stepAndRenderMax: +Math.max(...work).toFixed(3) };
  });
  measured.contrast = await o.p.evaluate(() => {
    const lin = (h) => { const v = parseInt(h, 16) / 255; return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; };
    const L = (hex) => 0.2126 * lin(hex.slice(1, 3)) + 0.7152 * lin(hex.slice(3, 5)) + 0.0722 * lin(hex.slice(5, 7));
    const cr = (a, b) => { const [x, y] = [L(a), L(b)].sort((m, n) => n - m); return +((x + 0.05) / (y + 0.05)).toFixed(2); };
    return { 'cream on soil': cr('#f5ecd6', '#1f1712'), 'ink on wall': cr('#4a2347', '#efeaf4'), 'ink on lilac page': cr('#4a2347', '#e6d9f2'),
      'ink on cream button': cr('#4a2347', '#f5ecd6'), 'ink on lilac arcade button': cr('#4a2347', '#cbb0ea'), 'ink on results paper': cr('#4a2347', '#fdf3dc') };
  });
  await o.ctx.close();
}

await browser.close();
const nonFile = requests.filter(u => !u.startsWith('file://') && !u.startsWith('data:'));
if (!only) {
  record(21, 'console', consoleErrors.length === 0, consoleErrors.length ? consoleErrors : 'zero console errors, zero failed requests');
  record(22, 'offline', nonFile.length === 0, { requests: requests.length, nonFile });
}
writeFileSync(`${OUT}/results.json`, JSON.stringify({ results, measured, consoleErrors, nonFile }, null, 1));
console.log(JSON.stringify(measured, null, 1));
console.log(`${results.filter(r => r.status === 'PASS').length}/${results.length} pass`);
