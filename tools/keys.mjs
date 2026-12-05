// Keyboard-only play, overlays, choice keys, skip, settings, save/resume.
import { createRequire } from 'module';
const require = createRequire(import.meta.url);
const { chromium } = require('/opt/npm-tools/node_modules/playwright');
const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome' });
const ctx = await b.newContext({ viewport: { width: 1280, height: 720 } });
const p = await ctx.newPage();
const errors = []; p.on('pageerror', e => errors.push(e.message));
const url = 'http://localhost:8765/index.html?qa';
const log = (...a) => console.log(...a);
const st = () => p.evaluate(() => { const T = window.__TADAIMA__; return { mode: T.UI.mode, waiting: !!T.UI.waiting, choosing: !!T.UI.choosing, overlay: !!T.UI.overlay, calls: T.G.meta.calls, line: document.querySelector('#line').textContent.slice(0, 24) }; });
// 0) Boot screen: Tab reaches the begin button, Enter starts the opening
await p.goto(url); await p.waitForTimeout(900);
await p.keyboard.press('Tab');
log('tab focuses begin:', await p.evaluate(() => document.activeElement && document.activeElement.dataset.act));
await p.keyboard.press('Enter'); await p.waitForTimeout(1500);
log('enter begins the opening:', (await st()).mode);
// 1) (opening skipped) Tab to the first card, Enter starts the game
await p.goto(url + '&noopening'); await p.waitForTimeout(1600);
await p.keyboard.press('Tab');
const focused = await p.evaluate(() => document.activeElement && document.activeElement.dataset.start);
log('tab focuses card:', focused);
await p.screenshot({ path: 'qa/k-01-focus.png' });
await p.keyboard.press('Enter');
await p.waitForTimeout(1500);
// 2) Enter / Space advance
let s0 = await st(); await p.keyboard.press('Enter'); await p.waitForTimeout(400); let s1 = await st();
await p.keyboard.press(' '); await p.waitForTimeout(400); let s2 = await st();
log('enter advances:', s0.line !== s1.line || s1.line !== s2.line, '|', s0.line, '→', s2.line);
// 3) Esc opens settings, Esc closes
await p.keyboard.press('Escape'); await p.waitForTimeout(300);
const setOpen = (await st()).overlay; await p.screenshot({ path: 'qa/k-02-settings.png' });
await p.keyboard.press('Escape'); await p.waitForTimeout(200);
log('esc settings open/close:', setOpen, !(await st()).overlay);
// 4) L opens log
await p.keyboard.press('l'); await p.waitForTimeout(300);
const logOpen = (await st()).overlay; await p.screenshot({ path: 'qa/k-03-log.png' });
await p.keyboard.press('Escape'); await p.waitForTimeout(200);
log('L log open:', logOpen);
// 5) Advance by keyboard until a choice; Enter must NOT pick; digit picks
for (let i = 0; i < 600 && !(await st()).choosing; i++) { await p.keyboard.press('Enter'); await p.waitForTimeout(140); }
log('reached choice:', (await st()).choosing);
await p.keyboard.press('Enter'); await p.waitForTimeout(500);
log('enter does not pick a choice:', (await st()).choosing);
await p.keyboard.press('ArrowDown'); await p.waitForTimeout(100);
const fid = await p.evaluate(() => document.activeElement && document.activeElement.className);
await p.screenshot({ path: 'qa/k-04-choicefocus.png' });
log('arrow focuses choice:', fid);
await p.keyboard.press('2'); await p.waitForTimeout(400);
log('digit 2 picked:', !(await st()).choosing);
// 6) Skip toggle: play to hub with Ctrl held (read skip) and plain Enter for unread
let guard = 0;
while (guard++ < 600) {
  const s = await st();
  if (s.mode === 'hub') break;
  if (s.overlay) { await p.click('#overlay [data-act="close"]'); await p.waitForTimeout(200); continue; }
  if (s.choosing) { await p.waitForTimeout(420); await p.keyboard.press('1'); await p.waitForTimeout(150); continue; }
  await p.keyboard.press('Enter'); await p.waitForTimeout(40);
}
log('reached hub:', (await st()).mode, 'calls:', (await st()).calls);
await p.waitForTimeout(400);
await p.screenshot({ path: 'qa/k-05-hub.png' });
// 7) N opens notebook, call log opens
await p.keyboard.press('n'); await p.waitForTimeout(300); await p.screenshot({ path: 'qa/k-06-notebook.png' });
await p.keyboard.press('Escape'); await p.waitForTimeout(200);
await p.click('[data-act="calllog"]'); await p.waitForTimeout(300); await p.screenshot({ path: 'qa/k-07-calllog.png' });
await p.keyboard.press('Escape'); await p.waitForTimeout(200);
// 8) Save / resume across reload
const w1 = await p.evaluate(() => JSON.stringify(window.__TADAIMA__.G.world));
await p.goto(url); await p.waitForTimeout(900);
const hasResume = await p.$('[data-act="resume"]');
log('resume link shown:', !!hasResume);
if (hasResume) { await p.click('[data-act="resume"]'); await p.waitForTimeout(800); }
const w2 = await p.evaluate(() => JSON.stringify(window.__TADAIMA__.G.world));
log('world restored:', w1 === w2, (await st()).mode);
// 9) Reduced motion setting
await p.keyboard.press('Escape'); await p.waitForTimeout(200);
await p.click('[data-set="motion"][data-val="low"]'); await p.waitForTimeout(100);
log('reduce class:', await p.evaluate(() => document.body.classList.contains('reduce')));
await p.click('[data-set="fs"][data-val="l"]'); await p.waitForTimeout(100);
log('large text class:', await p.evaluate(() => document.body.classList.contains('fs-l')));
await p.keyboard.press('Escape');
// 10) No horizontal overflow
log('no horizontal scroll:', await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth && document.body.scrollWidth <= innerWidth));
log('audio ready:', await p.evaluate(() => window.TADAIMA_AUDIO.ready));
log('errors:', errors.length ? errors : 'none');
await b.close();
