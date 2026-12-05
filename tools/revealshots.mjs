// Capture specific moments: the reveal's phone log, the 4th slot appearing, the D call, the final choice and title.
import { createRequire } from 'module';
const require = createRequire(import.meta.url);
const { chromium } = require('/opt/npm-tools/node_modules/playwright');
const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome' });
const p = await b.newPage({ viewport: { width: 1600, height: 900 } });
await p.goto('http://localhost:8765/index.html?qa&noopening'); await p.waitForTimeout(700);
const S = () => p.evaluate(() => { const T = window.__TADAIMA__; return { mode: T.UI.mode, waiting: !!T.UI.waiting, choosing: T.UI.choosing ? T.UI.choosing.items.map(i => i.id) : null, overlay: !!T.UI.overlay, busy: T.UI.busy, phone: !document.querySelector('#phonecard').hidden, phonelog: document.querySelector('#phonecard').classList.contains('phonelog'), card: !document.querySelector('#card').hidden, title: document.querySelector('#card').classList.contains('title'), line: document.querySelector('#line').textContent }; });
const want = { 'reveal-log': s => s.phonelog && s.phone, 'mono': s => /待たせてるの/.test(s.line), 'decide': s => s.choosing && s.choosing.includes('station'), 'final': s => s.choosing && s.choosing.includes('keep'), 'title': s => s.card && s.title, 'shutter': s => /押し込まれる/.test(s.line), 'dead': s => /あの日、死んだだろ/.test(s.line) };
const taken = new Set();
async function run(picks) {
  let pi = 0, seen = 0;
  for (let g = 0; g < 5000; g++) {
    const s = await S();
    for (const k in want) if (!taken.has(k) && want[k](s)) { taken.add(k); await p.waitForTimeout(900); await p.screenshot({ path: `qa/v-${k}.png` }); }
    if (s.overlay) { const y = await p.$('#overlay [data-act="confirm-yes"]'); await p.click(y ? '#overlay [data-act="confirm-yes"]' : '#overlay [data-act="close"]'); await p.waitForTimeout(150); continue; }
    if (s.choosing) { if (!seen) { seen = 1; await p.waitForTimeout(420); continue; } await p.evaluate(id => window.__TADAIMA__.choose(id), picks[pi++]); seen = 0; await p.waitForTimeout(100); continue; }
    if (s.waiting) { await p.evaluate(() => window.__TADAIMA__.advance()); await p.waitForTimeout(30); continue; }
    if ((s.mode === 'hub' || s.mode === 'end') && !s.busy) return;
    await p.waitForTimeout(50);
  }
}
await p.waitForSelector('[data-start="B"]'); await p.waitForTimeout(400); await p.click('[data-start="B"]'); await run(['now', 'why', 'ask']);
await p.click('[data-call="A"]'); await run(['mom', 'resolve', 'pickup']);
await p.click('[data-call="C"]'); await run(['release', 'photo']);
await p.waitForTimeout(1200); await p.screenshot({ path: 'qa/v-hub-unlocking.png' });
await p.waitForTimeout(2600); await p.screenshot({ path: 'qa/v-hub-4.png' });
await p.click('[data-call="D"]'); await run(['humble', 'apology', 'station']);
await p.waitForTimeout(400);
await p.click('[data-act="live"]'); await run(['keep']);
await p.screenshot({ path: 'qa/v-end.png' });
console.log('captured:', [...taken].join(', '));
await b.close();
