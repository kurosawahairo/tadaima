import { createRequire } from 'module';
const require = createRequire(import.meta.url);
const { chromium } = require('/opt/npm-tools/node_modules/playwright');
const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome' });
for (const [w, h, tag] of [[390, 844, 'phone'], [1280, 720, '720p'], [1920, 1080, '1080p']]) {
  const p = await b.newPage({ viewport: { width: w, height: h } });
  await p.goto('http://localhost:8765/index.html?qa'); await p.waitForTimeout(600);
  // inject a saved first-goal world and resume straight into the four-slot hub
  await p.evaluate(() => {
    localStorage.setItem('tadaima.save.v1', JSON.stringify({ v: 1, world: { A: ['mom', 'resolve', 'pickup'], B: ['now', 'why', 'ask'], C: ['release', 'photo'], D: null },
      mem: { K_ledger: true, K_camera: true, K_window: true, K_apology: true, K_okaeri: true, unlocked: true, K_lamp: true, K_gallery: true, K_number: true },
      meta: { calls: 3, visits: { A: 1, B: 1, C: 1, D: 0 }, worlds: [], stuck: 0, milestones: {}, hintLevel: 0, rules: {}, endings: [], seenNotes: {}, hubSeen: true } }));
  });
  await p.reload(); await p.waitForTimeout(600);
  await p.click('[data-act="resume"]'); await p.waitForTimeout(1600);
  const fits = await p.evaluate(() => { const v = document.querySelector('#view'); const btn = document.querySelector('[data-act="live"]').getBoundingClientRect(); return { scroll: v.scrollHeight > v.clientHeight + 2, btnBottom: Math.round(btn.bottom), vh: innerHeight, hscroll: document.documentElement.scrollWidth > innerWidth }; });
  console.log(tag, JSON.stringify(fits));
  await p.screenshot({ path: `qa/hub4-${tag}.png` });
  await p.close();
}
await b.close();
