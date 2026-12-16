// Print do hero para conferir o véu creme (sem emenda vertical).
import { chromium } from 'playwright-core';
const nav = await chromium.launch({ channel: 'chrome' });
for (const [w, h] of [[1440, 900], [1280, 720], [1024, 768]]) {
  const p = await nav.newPage({ viewport: { width: w, height: h } });
  await p.goto('http://localhost:4480', { waitUntil: 'load' }); await p.waitForTimeout(800);
  await p.screenshot({ path: `lab/relogio/veu-${w}.png` });
  await p.close();
}
await nav.close();
