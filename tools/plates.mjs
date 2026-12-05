import { createRequire } from 'module';
const require = createRequire(import.meta.url);
const { chromium } = require('/opt/npm-tools/node_modules/playwright');
const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome' });
const p = await b.newPage({ viewport: { width: 1950, height: 1800 } });
await p.goto('file://' + process.cwd() + '/qa/plates.html');
await p.waitForTimeout(500);
await p.screenshot({ path: 'qa/plates.png', fullPage: true });
await b.close();
