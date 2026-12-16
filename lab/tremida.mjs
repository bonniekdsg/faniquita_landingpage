// O header não pode se mexer quando o mouse passa pelos pontos do relógio de sol.
import { chromium, webkit } from 'playwright-core';
const motores = [['chrome', () => chromium.launch({ channel: 'chrome' })],
  ['webkit', () => webkit.launch({ executablePath: process.env.HOME + '/Library/Caches/ms-playwright/webkit-2359/pw_run.sh' })]];
let falhas = 0;
for (const [nome, abrir] of motores) {
  const nav = await abrir();
  for (const [w, h] of [[1440, 900], [1024, 768]]) {
    const p = await nav.newPage({ viewport: { width: w, height: h } });
    await p.goto('http://localhost:4480', { waitUntil: 'load' }); await p.waitForTimeout(600);
    await p.evaluate(() => {
      window.pos = new Set();
      const tick = () => { pos.add(['.barra__marca', '.relogio', '.barra__agendar'].map((s) => { const r = document.querySelector(s).getBoundingClientRect(); return r.x.toFixed(1) + ',' + r.y.toFixed(1); }).join(' ')); requestAnimationFrame(tick); };
      requestAnimationFrame(tick);
    });
    for (const m of (await p.locator('.relogio__marco').all())) { await m.hover(); await p.waitForTimeout(250); await p.mouse.move(w / 2, h * 0.7); await p.waitForTimeout(200); }
    const n = await p.evaluate(() => pos.size);
    if (n !== 1) falhas++;
    console.log(`  ${n === 1 ? 'ok   ' : 'FALHA'} ${nome} ${w}: header parado durante o hover nos 5 pontos (${n} posição(ões) distintas)`);
    const sub = await p.evaluate(() => !!document.querySelector('.relogio__sub'));
    if (sub) falhas++;
    console.log(`  ${!sub ? 'ok   ' : 'FALHA'} ${nome} ${w}: sem texto abaixo do relógio`);
    await p.close();
  }
  await nav.close();
}
console.log('\nfalhas:', falhas);
