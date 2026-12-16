// Prints das seções com os elementos decorativos (desktop e celular).
import { chromium } from 'playwright-core';
const nav = await chromium.launch({ channel: 'chrome' });
for (const [w, h, t] of [[1440, 900, 'd'], [390, 844, 'm']]) {
  const p = await nav.newPage({ viewport: { width: w, height: h } });
  const erros = []; p.on('pageerror', (e) => erros.push(e.message)); p.on('requestfailed', (r) => erros.push('falhou ' + r.url()));
  p.on('response', (r) => { if (r.status() >= 400) erros.push(r.status() + ' ' + r.url()); });
  await p.goto('http://localhost:4480', { waitUntil: 'load' }); await p.waitForTimeout(600);
  await p.screenshot({ path: `lab/relogio/deco-${t}-hero.png` });
  for (const id of ['acolhida', 'calma']) {
    await p.evaluate((id) => { const s = document.getElementById(id); scrollTo(0, s.getBoundingClientRect().top + scrollY + (id === 'calma' ? 0 : -40)); }, id);
    await p.waitForTimeout(1400); await p.screenshot({ path: `lab/relogio/deco-${t}-${id}.png` });
  }
  await p.evaluate(() => { const s = document.getElementById('busca'); scrollTo(0, s.getBoundingClientRect().top + scrollY + s.offsetHeight - innerHeight); });
  await p.waitForTimeout(1200); await p.screenshot({ path: `lab/relogio/deco-${t}-busca.png` });
  await p.evaluate(() => scrollTo(0, document.documentElement.scrollHeight)); await p.waitForTimeout(1400);
  await p.screenshot({ path: `lab/relogio/deco-${t}-visita.png` });
  console.log(t, erros.join(' | ') || 'sem erros');
  await p.close();
}
await nav.close();
