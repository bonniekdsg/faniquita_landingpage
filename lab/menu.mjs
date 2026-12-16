// Confere o menu hambúrguer do celular e o título do hero em duas linhas.
import { chromium, webkit } from 'playwright-core';
const URL = 'http://localhost:4480';
const motores = [['chrome', () => chromium.launch({ channel: 'chrome' })],
  ['webkit', () => webkit.launch({ executablePath: process.env.HOME + '/Library/Caches/ms-playwright/webkit-2359/pw_run.sh' })]];
let falhas = 0;
const confere = (ok, msg) => { if (!ok) falhas++; console.log(`  ${ok ? 'ok   ' : 'FALHA'} ${msg}`); };
for (const [nome, abrir] of motores) {
  const nav = await abrir();
  // título: duas linhas e sem sair da tela, do celular ao desktop
  for (const [w, h] of [[1440, 900], [1280, 720], [1024, 768], [834, 1112], [390, 844], [390, 664], [360, 640]]) {
    const p = await nav.newPage({ viewport: { width: w, height: h } });
    await p.goto(URL, { waitUntil: 'load' }); await p.waitForTimeout(400);
    const t = await p.evaluate(() => {
      const h1 = document.querySelector('.chegada h1'); const r = h1.getBoundingClientRect();
      const lh = parseFloat(getComputedStyle(h1).lineHeight);
      const balao = document.querySelector('.plano--menina img').getBoundingClientRect();
      return { linhas: Math.round(r.height / lh), dir: Math.round(r.right), vw: innerWidth, menina: Math.round(balao.left) };
    });
    confere((w > 860 ? t.linhas === 2 : t.linhas >= 2 && t.linhas <= 4) && t.dir <= t.vw - 8, `${nome} ${w}x${h}: título em ${t.linhas} linhas, termina em ${t.dir}px (tela ${t.vw}, menina começa em ${t.menina})`);
    if (nome === 'chrome') await p.screenshot({ path: `lab/relogio/titulo-${w}.png`, fullPage: false });
    await p.close();
  }
  // menu
  const p = await nav.newPage({ viewport: { width: 390, height: 844 } });
  const erros = []; p.on('pageerror', (e) => erros.push(e.message));
  await p.goto(URL, { waitUntil: 'load' }); await p.waitForTimeout(400);
  const vis = await p.evaluate(() => ({
    agendarHeader: getComputedStyle(document.querySelector('.barra__agendar')).display,
    botao: getComputedStyle(document.querySelector('.menu-botao')).display,
    agendarHero: getComputedStyle(document.querySelector('.chegada .btn')).display,
    relogio: getComputedStyle(document.querySelector('.relogio')).display,
  }));
  confere(vis.agendarHeader === 'none' && vis.botao !== 'none' && vis.agendarHero !== 'none' && vis.relogio === 'none', `${nome}: header sem relógio e sem "Agendar visita", com ☰; hero com o botão (${JSON.stringify(vis)})`);
  await p.click('.menu-botao'); await p.waitForTimeout(450);
  const aberto = await p.evaluate(() => ({
    exp: document.querySelector('.menu-botao').getAttribute('aria-expanded'),
    hidden: document.getElementById('menu').hidden,
    inerte: document.querySelector('main').inert,
    foco: document.activeElement?.closest('#menu') ? document.activeElement.textContent.trim().slice(0, 12) : null,
    agendar: !!document.querySelector('#menu .menu__agendar'),
    atual: document.querySelector('#menu a[aria-current]')?.dataset.i,
  }));
  confere(aberto.exp === 'true' && !aberto.hidden && aberto.inerte && aberto.foco && aberto.agendar && aberto.atual === '0', `${nome}: abre, foco no menu (${aberto.foco}), página inerte, "Agendar visita" dentro, 07h marcado`);
  if (nome === 'chrome') await p.screenshot({ path: 'lab/relogio/menu-aberto.png' });
  for (const [w, h] of [[390, 844], [360, 640], [834, 1112]]) {
    await p.setViewportSize({ width: w, height: h }); await p.waitForTimeout(150);
    const c = await p.evaluate(() => {
      const m = document.getElementById('menu'); m.scrollTop = m.scrollHeight;
      const fim = document.querySelector('#menu .menu__agendar').getBoundingClientRect().bottom;
      const topo = Math.min(...[...document.querySelectorAll('.menu__nuvem')].map((n) => n.getBoundingClientRect().top));
      return { fim: Math.round(fim), topo: Math.round(topo) };
    });
    confere(c.fim <= c.topo, `${nome} ${w}x${h}: nuvens abaixo do menu (botão termina em ${c.fim}px, nuvem começa em ${c.topo}px)`);
    if (nome === 'chrome') await p.screenshot({ path: `lab/relogio/menu-${w}.png` });
  }
  await p.setViewportSize({ width: 390, height: 844 });
  await p.keyboard.press('Escape'); await p.waitForTimeout(400);
  const fechou = await p.evaluate(() => ({ hidden: document.getElementById('menu').hidden, foco: document.activeElement?.className }));
  confere(fechou.hidden && fechou.foco === 'menu-botao', `${nome}: Esc fecha e devolve o foco ao ☰`);
  await p.click('.menu-botao'); await p.waitForTimeout(400);
  await p.click('#menu a[href="#calma"]'); await p.waitForTimeout(2200);
  const foi = await p.evaluate(() => ({ hidden: document.getElementById('menu').hidden, topo: Math.round(document.getElementById('calma').getBoundingClientRect().top), rot: document.getElementById('rotulo').textContent }));
  confere(foi.hidden && Math.abs(foi.topo) < 120 && foi.rot.includes('Lanche'), `${nome}: link "Lanche e soneca" fecha o menu e rola até a seção (topo ${foi.topo}px, relógio "${foi.rot}")`);
  await p.click('.menu-botao'); await p.waitForTimeout(400);
  await p.click('#menu .menu__agendar'); await p.waitForTimeout(2200);
  const vis2 = await p.evaluate(() => Math.round(document.getElementById('visita').getBoundingClientRect().top));
  confere(Math.abs(vis2) < 120, `${nome}: "Agendar visita" do menu leva ao convite (topo ${vis2}px)`);
  confere(!erros.length, `${nome}: sem erros de script ${erros.join(' | ')}`);
  await p.close();
  // desktop: sem ☰, com o botão no header
  const d = await nav.newPage({ viewport: { width: 1280, height: 800 } });
  await d.goto(URL, { waitUntil: 'load' });
  const dv = await d.evaluate(() => [getComputedStyle(document.querySelector('.menu-botao')).display, getComputedStyle(document.querySelector('.barra__agendar')).display]);
  confere(dv[0] === 'none' && dv[1] !== 'none', `${nome}: desktop mantém "Agendar visita" no header e não mostra ☰`);
  await d.close();
  await nav.close();
}
console.log('\nfalhas:', falhas);
