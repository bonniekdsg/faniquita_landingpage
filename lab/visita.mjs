// Print do convite (sem o logo) no desktop e no celular.
import { chromium } from 'playwright-core';
const nav = await chromium.launch({ channel: 'chrome' });
for (const [w, h] of [[1440, 900], [1280, 720], [390, 844]]) {
  const p = await nav.newPage({ viewport: { width: w, height: h } });
  await p.goto('http://localhost:4480', { waitUntil: 'load' });
  await p.evaluate(() => document.getElementById('visita').scrollIntoView({ behavior: 'instant' }));
  await p.waitForTimeout(1500);
  await p.screenshot({ path: `lab/relogio/visita-${w}.png` });
  await p.close();
}
await nav.close();
