// Plays a planned route through the real UI (QA hooks only advance text and pick choices).
// Usage: node tools/autoplay.mjs "B:now>why>ask,A:mom>resolve>pickup,C:release>photo,D:humble>camera>station" [live:keep] [shotsPrefix] [WxH]
import { createRequire } from 'module';
const require = createRequire(import.meta.url);
const { chromium } = require('/opt/npm-tools/node_modules/playwright');
const plan = (process.argv[2] || '').split(',').filter(Boolean).map(s => { const [X, p] = s.split(':'); return { X, path: p.split('>') }; });
const endArg = process.argv[3] || '';
const shots = process.argv[4] || '';
const [vw, vh] = (process.argv[5] || '1366x768').split('x').map(Number);
const browser = await chromium.launch({ executablePath: '/usr/bin/google-chrome' });
const page = await browser.newPage({ viewport: { width: vw, height: vh } });
const errors = [];
page.on('pageerror', e => errors.push('pageerror: ' + e.message));
page.on('console', m => { if (m.type() === 'error') errors.push('console: ' + m.text()); });
await page.goto('file://' + process.cwd() + '/dist/index.html?qa&noopening');
await page.waitForTimeout(800);
const H = () => page.evaluate(() => { const T = window.__TADAIMA__; return { mode: T.UI.mode, waiting: !!T.UI.waiting, choosing: T.UI.choosing ? T.UI.choosing.items.map(i => i.id) : null, overlay: !!T.UI.overlay, busy: T.UI.busy, unlocked: !!T.G.mem.unlocked, calls: T.G.meta.calls }; });
let shotN = 0;
const shotCmp = new Set();
const shot = async tag => { if (shots) await page.screenshot({ path: `${shots}-${String(++shotN).padStart(2, '0')}-${tag}.png` }); };
const lines = [];
async function runUntilHubOrEnd(picks, label) {
  let pi = 0, chooseSeen = 0, guard = 0, lastTexts = [];
  while (guard++ < 4000) {
    const s = await H();
    if (s.overlay) {
      const has = await page.$('#overlay [data-act="confirm-yes"]');
      if (has) { await page.click('#overlay [data-act="confirm-yes"]'); }
      else { if (shots && label) await shot(label + '-summary'); await page.click('#overlay [data-act="close"]'); }
      await page.waitForTimeout(200); continue;
    }
    if (s.choosing) {
      if (!chooseSeen) { chooseSeen = Date.now(); await page.waitForTimeout(420); continue; }
      const want = picks[pi];
      if (!want) throw new Error(`${label}: no pick left; options ${s.choosing}`);
      if (!s.choosing.includes(want)) throw new Error(`${label}: wanted ${want} but options are ${s.choosing}`);
      if (shots && label && pi === 0) await shot(label + '-choice');
      await page.evaluate(id => window.__TADAIMA__.choose(id), want);
      pi++; chooseSeen = 0; await page.waitForTimeout(120); continue;
    }
    if (s.waiting && shots && label) {
      const cmp = await page.evaluate(() => { const c = document.querySelector('#compare'); return c.hidden ? '' : (c.classList.contains('after') ? 'after' : 'before') + ':' + c.querySelector('.cmp-n').textContent; });
      const dif = await page.evaluate(() => { const tb = document.querySelector('#textbox'); return !tb.hidden && tb.classList.contains('diff'); });
      if (dif && !shotCmp.has(label + 'diff')) { shotCmp.add(label + 'diff'); await page.waitForTimeout(700); await shot(label + '-diffline'); }
      if (cmp && !shotCmp.has(label + cmp)) { shotCmp.add(label + cmp); await page.waitForTimeout(cmp.startsWith('after') ? 1700 : 900); await shot(label + '-' + cmp.replace(':', '-')); }
    }
    if (s.waiting) {
      const txt = await page.evaluate(() => { const sp = document.querySelector('#speaker').textContent; const l = document.querySelector('#line'); const tb = document.querySelector('#textbox'); return tb.hidden ? '' : (sp ? sp + '：' : '') + l.textContent; });
      if (txt) lines.push(txt);
      await page.evaluate(() => window.__TADAIMA__.advance()); await page.waitForTimeout(25); continue;
    }
    if ((s.mode === 'hub' || s.mode === 'end') && !s.busy) return s;
    await page.waitForTimeout(60);
  }
  throw new Error('timeout in ' + label);
}
const first = plan[0];
await page.waitForSelector(`[data-start="${first.X}"]`);
await page.waitForTimeout(400);
await page.click(`[data-start="${first.X}"]`);
let s = await runUntilHubOrEnd(first.path, 'c1' + first.X);
console.log(`after ${first.X}:${first.path.join('>')} → hub, unlocked=${s.unlocked}`);
await shot('hub1');
for (let i = 1; i < plan.length; i++) {
  const st = plan[i];
  await page.waitForTimeout(st.X === 'D' && i > 0 ? 2600 : 300);
  await page.click(`[data-call="${st.X}"]`);
  s = await runUntilHubOrEnd(st.path, 'c' + (i + 1) + st.X);
  const info = await page.evaluate(() => { const T = window.__TADAIMA__; const o = T.L.simulate(T.G.world); return { happy: o.happy, alive: o.alive, unlocked: !!T.G.mem.unlocked }; });
  console.log(`after ${st.X}:${st.path.join('>')} → happy ${JSON.stringify(info.happy)} alive ${JSON.stringify(info.alive)} unlocked=${info.unlocked}`);
  await page.waitForTimeout(st.X === 'D' ? 300 : 200);
  await shot('hub' + (i + 1));
}
if (endArg.startsWith('live')) {
  await page.waitForTimeout(2800);
  await page.click('[data-act="live"]');
  const pick = endArg.split(':')[1];
  s = await runUntilHubOrEnd(pick ? [pick] : [], 'end');
  const title = await page.evaluate(() => document.querySelector('.endscreen h2') && document.querySelector('.endscreen h2').textContent);
  console.log('ending title:', title);
  await shot('end');
}
console.log('lines read:', lines.length);
console.log('errors:', errors.length ? errors.join('\n') : 'none');
if (process.env.DUMP) require('fs').writeFileSync(process.env.DUMP, lines.join('\n'));
await browser.close();
