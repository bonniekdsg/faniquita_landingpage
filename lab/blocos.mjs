// Confere os blocos B-A-B-Y: nenhum visível enquanto o hero ocupa a tela; cada um pousado na sua seção.
import { chromium, webkit } from 'playwright-core';
const URL = 'http://localhost:4480';
const motores = [['chrome', () => chromium.launch({ channel: 'chrome' })],
  ['webkit', () => webkit.launch({ executablePath: process.env.HOME + '/Library/Caches/ms-playwright/webkit-2359/pw_run.sh' })]];
let falhas = 0;
const confere = (ok, msg) => { if (!ok) falhas++; console.log(`  ${ok ? 'ok   ' : 'FALHA'} ${msg}`); };
for (const [nome, abrir] of motores) {
  const nav = await abrir();
  for (const [w, h] of [[1440, 900], [390, 844]]) {
    const p = await nav.newPage({ viewport: { width: w, height: h } });
    const erros = []; p.on('pageerror', (e) => erros.push(e.message));
    await p.goto(URL, { waitUntil: 'load' }); await p.waitForTimeout(400);
    // hero: enquanto o topo da acolhida ainda está abaixo da tela, nenhum bloco aparece
    const fimHero = await p.evaluate(() => document.getElementById('acolhida').offsetTop - innerHeight);
    let visiveis = 0;
    for (let k = 0; k <= 10; k++) {
      await p.evaluate((y) => scrollTo(0, y), Math.round(fimHero * k / 10)); await p.waitForTimeout(120);
      visiveis += await p.evaluate(() => [...document.querySelectorAll('.voo__bloco')].filter((b) => +getComputedStyle(b).opacity > 0).length);
    }
    confere(visiveis === 0, `${nome} ${w}: nenhum bloco no hero em 11 posições da rolagem (${visiveis} visíveis)`);
    if (nome === 'chrome') await p.screenshot({ path: `lab/relogio/blocos-hero-${w}.png` });
    // cada bloco pousa no lugar dele
    for (let i = 0; i < 4; i++) {
      await p.evaluate((i) => { const l = document.querySelector(`[data-pouso="${i}"]`); scrollTo(0, l.closest('section').offsetTop); }, i);
      await p.waitForTimeout(1800);   // a rolagem e o pouso assentam
      const d = await p.evaluate((i) => {
        const b = document.querySelectorAll('.voo__bloco')[i].getBoundingClientRect(), l = document.querySelector(`[data-pouso="${i}"] img`).getBoundingClientRect();
        return Math.round(Math.hypot((b.left + b.right - l.left - l.right) / 2, (b.top + b.bottom - l.top - l.bottom) / 2));   // centros: o lugar pode estar girado
      }, i);
      confere(d < 2, `${nome} ${w}: bloco ${'BABY'[i]} pousado na seção (desvio ${d}px)`);
    }
    confere(!erros.length, `${nome} ${w}: sem erros de script ${erros.join(' | ')}`);
    await p.close();
  }
  await nav.close();
}
console.log('\nfalhas:', falhas);
