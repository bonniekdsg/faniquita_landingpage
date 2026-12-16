import { chromium } from 'playwright-core';
const [w = 1440, h = 900, out = 'lab/t', ...pos] = process.argv.slice(2);
const b = await chromium.launch({ executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome' });
const ctx = await b.newContext({ viewport: { width: +w, height: +h }, deviceScaleFactor: 1, reducedMotion: process.env.RM ? 'reduce' : 'no-preference' });
const p = await ctx.newPage();
const erros = [];
p.on('console', (m) => m.type() === 'error' && erros.push(m.text()));
p.on('pageerror', (e) => erros.push(e.message));
p.on('requestfailed', (r) => erros.push('falhou ' + r.url()));
await p.goto('http://localhost:4480/', { waitUntil: 'networkidle' });
await p.waitForTimeout(600);
const H = await p.evaluate(() => document.documentElement.scrollHeight / innerHeight);
console.log('altura total (vh):', H.toFixed(2));
const lista = pos.length ? pos.map(Number) : [0, .5, 1, 1.5, 2.2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12];
for (const v of lista) {
  await p.evaluate((y) => scrollTo(0, y * innerHeight), v);
  await p.waitForTimeout(450);
  await p.screenshot({ path: `${out}-${String(v).replace('.', '_')}.jpg`, quality: 70, type: 'jpeg' });
}
const info = await p.evaluate(() => { const r = document.querySelector('.trilho'); return { trilhoOverflow: r.scrollWidth - innerWidth, hOverflow: document.documentElement.scrollWidth - innerWidth }; });
console.log(JSON.stringify(info), 'erros:', erros);
await b.close();
