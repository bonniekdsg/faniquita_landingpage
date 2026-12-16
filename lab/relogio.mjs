// Confere o relógio de sol: sol centrado no ponto ativo (clique e rolagem), rótulo sincronizado, prints por largura.
import { chromium, webkit } from 'playwright-core';
const URL = 'http://localhost:4480';
const tamanhos = [[1440, 900], [1280, 720], [1024, 768]];   // até 860px o relógio some e o menu ☰ assume (lab/menu.mjs)
const motores = [['chrome', () => chromium.launch({ channel: 'chrome' })],
  ['webkit', () => webkit.launch({ executablePath: process.env.HOME + '/Library/Caches/ms-playwright/webkit-2359/pw_run.sh' })]];
let falhas = 0;
for (const [nome, abrir] of motores) {
  const nav = await abrir();
  for (const [w, h] of tamanhos) {
    const p = await nav.newPage({ viewport: { width: w, height: h } });
    const erros = []; p.on('pageerror', (e) => erros.push(e.message));
    await p.goto(URL, { waitUntil: 'load' }); await p.waitForTimeout(400);
    const mede = () => p.evaluate(() => {
      const sol = document.querySelector('#sol .sol__nucleo').getBoundingClientRect();
      const m = document.querySelector('.relogio__marco[aria-current="step"]');
      const r = m.getBoundingClientRect();
      const idx = [...document.querySelectorAll('.relogio__marco')].indexOf(m);
      return { idx, dx: +((sol.x + sol.width / 2) - (r.x + r.width / 2)).toFixed(2), dy: +((sol.y + sol.height / 2) - (r.y + r.height / 2)).toFixed(2),
        rotulo: document.querySelector('#rotulo').textContent, nome: document.querySelectorAll('main > section[data-nome]')[idx].dataset.nome };
    });
    const linhas = [];
    // por clique
    const n = await p.locator('.relogio__marco').count();
    for (let i = 0; i < n; i++) {
      await p.locator('.relogio__marco').nth(i).click();
      await p.waitForTimeout(1800);
      const r = await mede();
      const ok = r.idx === i && Math.hypot(r.dx, r.dy) < 0.75 && r.rotulo.includes(r.nome);
      if (!ok) falhas++;
      linhas.push(`clique ${i}: idx ${r.idx} Δ(${r.dx},${r.dy}) ${r.rotulo}${ok ? '' : '  <-- FALHA'}`);
      await p.locator('.barra').screenshot({ path: `lab/relogio/${nome}-${w}-c${i}.png` });
    }
    // por rolagem
    await p.evaluate(() => scrollTo(0, 0)); await p.waitForTimeout(900);
    const total = await p.evaluate(() => document.documentElement.scrollHeight - innerHeight);
    for (let k = 1; k <= 8; k++) {
      await p.mouse.wheel(0, 0); await p.evaluate((y) => scrollTo(0, y), Math.round(total * k / 8)); await p.waitForTimeout(1300);
      const r = await mede(); const ok = Math.hypot(r.dx, r.dy) < 0.75 && r.rotulo.includes(r.nome);
      if (!ok) falhas++;
      linhas.push(`rolagem ${k}/8: idx ${r.idx} Δ(${r.dx},${r.dy}) ${r.rotulo}${ok ? '' : '  <-- FALHA'}`);
    }
    const geo = await p.evaluate(() => { const b = document.querySelector('.relogio').getBoundingClientRect(); const f = document.querySelector('.relogio__fundo').getBoundingClientRect(); const marca = document.querySelector('.barra__marca').getBoundingClientRect(); const btn = document.querySelector('.barra .btn').getBoundingClientRect(); return { rel: [b.x|0, b.width|0, b.height|0], fundoBaixo: f.bottom|0, folgaEsq: (f.x - marca.right)|0, folgaDir: (btn.x - f.right)|0 }; });
    if (erros.length) falhas++;
    console.log(`\n${nome} ${w}x${h} ${JSON.stringify(geo)} ${erros.join(' | ')}\n  ` + linhas.join('\n  '));
    await p.close();
  }
  await nav.close();
}
console.log('\nfalhas:', falhas);
