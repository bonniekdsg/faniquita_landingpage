// Prints das nuvens chapadas: hero e menu no celular, hero no desktop.
import { chromium } from 'playwright-core';
const nav = await chromium.launch({ channel: 'chrome' });
for (const [w, h] of [[390, 844], [360, 640], [834, 1112], [1440, 900]]) {
  const p = await nav.newPage({ viewport: { width: w, height: h } });
  await p.goto('http://localhost:4480', { waitUntil: 'load' }); await p.waitForTimeout(700);
  await p.screenshot({ path: `lab/relogio/nuvem-hero-${w}.png` });
  if (w < 861) { await p.click('.menu-botao'); await p.waitForTimeout(500); await p.screenshot({ path: `lab/relogio/nuvem-menu-${w}.png` }); }
  await p.close();
}
await nav.close();
