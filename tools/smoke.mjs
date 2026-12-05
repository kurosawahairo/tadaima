// Smoke test: boot, start with a person, advance through the prologue and first choices, screenshot.
import { createRequire } from 'module';
const require = createRequire(import.meta.url);
const { chromium } = require('/opt/npm-tools/node_modules/playwright');
const url = 'file://' + process.cwd() + '/dist/index.html?qa';
const [w, h] = (process.argv[2] || '1920x1080').split('x').map(Number);
const out = process.argv[3] || 'qa/smoke';
const browser = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--autoplay-policy=no-user-gesture-required'] });
const page = await browser.newPage({ viewport: { width: w, height: h }, deviceScaleFactor: 1 });
const errors = [];
page.on('console', m => { if (m.type() === 'error' || m.type() === 'warning') errors.push(m.type() + ': ' + m.text()); });
page.on('pageerror', e => errors.push('pageerror: ' + e.message));
await page.goto(url);
await page.waitForTimeout(1600);
await page.screenshot({ path: `${out}-01-boot.png` });
await page.click('[data-act="begin"]');
const snap = async (name) => page.screenshot({ path: `${out}-${name}.png` });
const T = () => page.evaluate(() => { const t = window.__TADAIMA__; return { mode: t.UI.mode, waiting: !!t.UI.waiting, choosing: !!t.UI.choosing, line: document.querySelector('#line').textContent, cmp: !document.querySelector('#compare').hidden }; });
// advance; take a screenshot when a line containing a key appears
async function until(stop, shots = {}, max = 400) {
  const taken = new Set();
  for (let i = 0; i < max; i++) {
    await page.waitForTimeout(200);
    const st = await T();
    if (stop(st)) return st;
    for (const k in shots) if (!taken.has(k) && st.line.includes(k)) { taken.add(k); await page.waitForTimeout(900); await snap(shots[k]); }
    if (st.waiting) await page.evaluate(() => window.__TADAIMA__.advance());
  }
  return 'timeout';
}
let r = await until(st => st.mode === 'choose', { '電車は、駅の灯り': '02-train', '聞こえるか': '02b-father', '指輪の箱': '03-ring', '雨雲の底': '04-glow', '燃えていた': '05-fire', 'これは、渡せない': '06-funeral', '外の街灯の下まで': '06a-hospital', '10年が経った': '07-present', '三つの名前': '08-calllog' });
await page.waitForTimeout(1500);
await snap('09-choose');
await page.click('[data-start="A"]');
r = await until(st => st.choosing, { '鍋': '10-kitchen' });
await page.waitForTimeout(600);
await snap('11-choice');
console.log('state:', r === 'timeout' ? r : 'choice');
console.log('errors:', errors.length ? errors.join('\n') : 'none');
await browser.close();
