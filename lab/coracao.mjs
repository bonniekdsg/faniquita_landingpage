// Print do fim da busca (foto em tela cheia com o selo de coração), desktop e celular.
import { chromium } from 'playwright-core';
const nav = await chromium.launch({ channel: 'chrome' });
for (const [w, h] of [[1440, 900], [390, 844]]) {
  const p = await nav.newPage({ viewport: { width: w, height: h } });
  await p.goto('http://localhost:4480', { waitUntil: 'load' });
  await p.evaluate(() => { const b = document.getElementById('busca'); scrollTo(0, b.offsetTop + b.offsetHeight - innerHeight * 1.05); });
  await p.waitForTimeout(1500);
  await p.screenshot({ path: `lab/relogio/coracao-${w}.png` });
  await p.close();
}
await nav.close();
