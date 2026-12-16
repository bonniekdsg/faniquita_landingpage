// Quadros da cena da porta (17h) em pontos de --sc-p, desktop e celular.
import { chromium } from 'playwright-core';
const nav = await chromium.launch({ channel: 'chrome' });
const ps = [0, .2, .34, .5, .64, .8, 1];
for (const [w, h, t] of [[1440, 900, 'd'], [390, 844, 'm']]) {
  const pg = await nav.newPage({ viewport: { width: w, height: h } });
  await pg.goto('http://localhost:4480/#busca', { waitUntil: 'load' }); await pg.waitForTimeout(600);
  const { top, alt } = await pg.evaluate(() => { const s = document.querySelector('#busca'); const r = s.getBoundingClientRect(); return { top: r.top + scrollY, alt: r.height }; });
  for (const p of ps) {
    await pg.evaluate((y) => scrollTo(0, y), Math.round(top + p * (alt - h)));
    await pg.waitForTimeout(700);
    const real = await pg.evaluate(() => getComputedStyle(document.querySelector('#busca')).getPropertyValue('--sc-p'));
    await pg.screenshot({ path: `lab/relogio/porta-${t}-${p}.png` });
    console.log(t, p, real);
  }
  await pg.close();
}
await nav.close();
