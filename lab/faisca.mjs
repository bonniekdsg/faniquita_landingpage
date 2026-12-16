// Recorta cada faísca com a palavra ao lado, no desktop e no celular.
import { chromium } from 'playwright-core';
const nav = await chromium.launch({ channel: 'chrome' });
for (const [w, h] of [[1440, 900], [390, 844]]) {
  const p = await nav.newPage({ viewport: { width: w, height: h } });
  await p.goto('http://localhost:4480', { waitUntil: 'load' });
  const n = await p.locator('.com-faisca').count();
  for (let i = 0; i < n; i++) {
    const el = p.locator('.com-faisca').nth(i);
    await el.scrollIntoViewIfNeeded(); await p.waitForTimeout(900);
    await p.evaluate((i) => { const e = document.querySelectorAll('.com-faisca')[i]; e.closest('[data-sc-cue]')?.style.setProperty('opacity', '1'); }, i);
    const b = await el.boundingBox(); const f = await p.locator('.faisca').nth(i).boundingBox();
    if (!b || !f) continue;
    const x = Math.max(0, b.x + b.width - b.height * 1.2), y = Math.max(0, f.y - 20);
    await p.screenshot({ path: `lab/relogio/faisca-${w}-${i}.png`, clip: { x, y, width: Math.min(w - x, f.x + f.width - x + 30), height: b.y + b.height - y + 10 } });
  }
  await p.close();
}
await nav.close();
