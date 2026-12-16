// As setas do relógio (e o círculo rosa do hover) ficam dentro do vidro.
import { chromium, webkit } from 'playwright-core';
const motores = [['chrome', () => chromium.launch({ channel: 'chrome' })],
  ['webkit', () => webkit.launch({ executablePath: process.env.HOME + '/Library/Caches/ms-playwright/webkit-2359/pw_run.sh' })]];
let falhas = 0;
for (const [nome, abrir] of motores) {
  const nav = await abrir();
  for (const [w, h] of [[1440, 900], [1100, 800]]) {
    const p = await nav.newPage({ viewport: { width: w, height: h } });
    await p.goto('http://localhost:4480', { waitUntil: 'load' });
    await p.evaluate(() => scrollTo(0, document.getElementById('brincar').offsetTop)); await p.waitForTimeout(1500);   // as duas setas ativas
    for (const lado of ['ant', 'prox']) {
      await p.hover(`#seta-${lado}`); await p.waitForTimeout(300);
      // a elipse do vidro: centro no topo, semi-eixos = metade da largura e a altura toda
      const r = await p.evaluate((lado) => {
        const f = document.querySelector('.relogio__fundo').getBoundingClientRect(), s = document.getElementById(`seta-${lado}`).getBoundingClientRect();
        const cx = (f.left + f.right) / 2, a = f.width / 2, b = f.height, folga = [];
        for (let k = 0; k < 24; k++) { const t = k / 24 * 2 * Math.PI, x = (s.left + s.right) / 2 + Math.cos(t) * s.width / 2, y = (s.top + s.bottom) / 2 + Math.sin(t) * s.height / 2;
          folga.push(1 - Math.hypot((x - cx) / a, Math.max(0, y - f.top) / b)); }
        return Math.min(...folga);
      }, lado);
      const ok = r > 0.02; if (!ok) falhas++;
      console.log(`  ${ok ? 'ok   ' : 'FALHA'} ${nome} ${w}: seta ${lado} com hover dentro do vidro (folga ${(r * 100).toFixed(1)}% do raio)`);
      if (nome === 'chrome' && w === 1440) await p.screenshot({ path: `lab/relogio/seta-${lado}.png`, clip: { x: w / 2 - 260, y: 0, width: 520, height: 140 } });
    }
    await p.close();
  }
  await nav.close();
}
console.log('\nfalhas:', falhas);
