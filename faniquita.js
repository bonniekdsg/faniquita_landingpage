/* Faniquita Baby: comportamento próprio da página (o engine scrollcraft fica intocado).
   1. Relógio de sol: navegação pelas horas do dia; o sol percorre o arco e muda com a luz.
   2. Voo dos blocos B-A-B-Y: saltam do logo do header, pousam um por momento do dia, voltam a formar o logo no convite.
   3. Ponteiro leve nos planos do hero.
   4. Recado: monta a mensagem e abre o WhatsApp. Nada é enviado a este site. */
(() => {
  'use strict';
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const lerp = (a, b, t) => a + (b - a) * t;
  const ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

  const secoes = $$('main > section[data-nome]');
  let vh = innerHeight;
  let topos = [];          // topo de cada seção no documento
  const medir = () => {
    vh = innerHeight;
    topos = secoes.map((s) => s.getBoundingClientRect().top + scrollY);
  };

  /* ---------------- 1. relógio de sol ----------------
     O sol mora sempre sobre o ponto da seção ativa. Quando a seção muda, ele percorre o arco
     com uma mola criticamente amortecida (sem salto nem repique), e cor, brilho e raios seguem
     a hora do dia: nascer, manhã, meio-dia, tarde, pôr do sol. No clique, horário, nome e sol
     já mostram o destino e ficam travados nele até a rolagem chegar. */
  const nav = $('.relogio'), arco = $('#arco'), feito = $('#arco-feito'), sol = $('#sol'),
    raios = $('#sol-raios'), corpo = $('#sol-corpo'), pulo = $('#sol-pulo'), nasce = $('#sol-nasce'), poe = $('#sol-poe'), rotulo = $('#rotulo'), dica = $('#dica'), sub = $('#sub'), setaAnt = $('#seta-ant'), setaProx = $('#seta-prox');
  const menuLinks = $$('#menu a[data-i]');                            // o menu do celular espelha o relógio
  const vb = arco.ownerSVGElement.viewBox.baseVal;
  const L = arco.getTotalLength();
  feito.style.strokeDasharray = `${L} ${L}`;
  const paradas = secoes.map((_, i) => i / (secoes.length - 1));
  const horas = secoes.map((s) => parseFloat(s.dataset.hora) || 18.4);   // visita = fim do dia
  const rotuloDe = (s) => (s.dataset.hora ? `<b>${s.dataset.hora}</b> ${s.dataset.nome}` : `<b>${s.dataset.nome}</b>`);

  // a luz do dia, por hora: núcleo, raios, brilho, céu (rgb) e tamanho dos raios
  const DIA = [
    { h: 7,    nucleo: [255, 190, 110], raio: [255, 150, 120], brilho: [255, 205, 185], ceu: [255, 214, 200], escala: 0.78, halo: 0.45 },
    { h: 9,    nucleo: [255, 214, 80],  raio: [255, 190, 60],  brilho: [255, 232, 160], ceu: [255, 236, 196], escala: 0.95, halo: 0.55 },
    { h: 12,   nucleo: [255, 225, 90],  raio: [255, 200, 50],  brilho: [255, 243, 184], ceu: [214, 236, 255], escala: 1.08, halo: 0.7 },
    { h: 15,   nucleo: [255, 200, 70],  raio: [255, 165, 60],  brilho: [255, 220, 160], ceu: [255, 232, 196], escala: 0.98, halo: 0.55 },
    { h: 17,   nucleo: [255, 160, 85],  raio: [255, 120, 90],  brilho: [255, 194, 160], ceu: [255, 208, 186], escala: 0.84, halo: 0.5 },
    { h: 18.4, nucleo: [255, 140, 110], raio: [240, 98, 126],  brilho: [255, 180, 196], ceu: [248, 200, 222], escala: 0.74, halo: 0.42 },
  ];
  const mistura = (a, b, t) => a.map((v, i) => Math.round(lerp(v, b[i], t)));
  const luzDa = (h) => {
    let k = 0;
    while (k < DIA.length - 2 && h > DIA[k + 1].h) k++;
    const A = DIA[k], B = DIA[k + 1], t = clamp((h - A.h) / (B.h - A.h));
    return { nucleo: mistura(A.nucleo, B.nucleo, t), raio: mistura(A.raio, B.raio, t), brilho: mistura(A.brilho, B.brilho, t),
      ceu: mistura(A.ceu, B.ceu, t), escala: lerp(A.escala, B.escala, t), halo: lerp(A.halo, B.halo, t) };
  };
  const horaEm = (t) => {
    let k = 0;
    while (k < paradas.length - 2 && t > paradas[k + 1]) k++;
    return lerp(horas[k], horas[k + 1], clamp((t - paradas[k]) / (paradas[k + 1] - paradas[k])));
  };

  const marcos = secoes.map((s, i) => {
    const b = document.createElement('button');
    b.type = 'button'; b.className = 'relogio__marco';
    b.setAttribute('aria-label', (s.dataset.hora ? s.dataset.hora + ', ' : '') + s.dataset.nome);
    const pt = arco.getPointAtLength(L * paradas[i]);
    b.style.left = (pt.x / vb.width) * 100 + '%'; b.style.top = (pt.y / vb.height) * 100 + '%';
    b.addEventListener('click', () => ir(i));
    const mostra = () => { dica.innerHTML = rotuloDe(s); sub.textContent = s.dataset.sub || ''; nav.classList.toggle('previa', i !== atual); };
    const esconde = () => { nav.classList.remove('previa'); if (atual >= 0) sub.textContent = secoes[atual].dataset.sub || ''; };
    b.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse') mostra(); });
    b.addEventListener('pointerleave', esconde);
    b.addEventListener('focus', () => { if (b.matches(':focus-visible')) mostra(); });
    b.addEventListener('blur', esconde);
    nav.insertBefore(b, setaProx);                                      // foco: anterior, horários, próximo
    return b;
  });

  // o sol
  let tSol = 0, vSol = 0, alvo = 0, girando = false, antes = 0;
  const desenhaSol = () => {
    const t = clamp(tSol);
    const pt = arco.getPointAtLength(L * t);
    sol.setAttribute('transform', `translate(${pt.x.toFixed(2)} ${pt.y.toFixed(2)})`);
    feito.style.strokeDashoffset = (L * (1 - t)).toFixed(2);
    const c = luzDa(horaEm(t));
    nav.style.setProperty('--sol-nucleo', `rgb(${c.nucleo})`);
    nav.style.setProperty('--sol-raio', `rgb(${c.raio})`);
    nav.style.setProperty('--sol-brilho', `rgb(${c.brilho})`);
    nav.style.setProperty('--ceu', c.ceu.join(' '));
    nav.style.setProperty('--sol-halo', c.halo.toFixed(3));
    raios.setAttribute('transform', `rotate(${(t * 180).toFixed(1)}) scale(${c.escala.toFixed(3)})`);
    // nas pontas do dia o sol vira meio-sol no horizonte: nasce às 07h, se põe no fim
    const n = clamp(1 - t / 0.1), q = clamp((t - 0.9) / 0.1);
    nasce.style.opacity = n.toFixed(3); poe.style.opacity = q.toFixed(3);
    nasce.setAttribute('transform', `translate(0 ${((1 - n) * 4).toFixed(2)})`);
    poe.setAttribute('transform', `translate(0 ${((1 - q) * 4).toFixed(2)})`);
    corpo.style.opacity = (1 - Math.max(n, q)).toFixed(3);
    marcos.forEach((m, k) => {
      m.classList.toggle('passou', paradas[k] < t - 0.02);
      m.classList.toggle('sob-sol', Math.abs(paradas[k] - t) < 0.06);
    });
  };
  const passo = (agora) => {
    const dt = Math.min(0.034, (agora - antes) / 1000); antes = agora;
    const w = 8.5;                                                     // ~0,6 s de viagem, sem repique
    vSol += (w * w * (alvo - tSol) - 2 * w * vSol) * dt;
    tSol += vSol * dt;
    if (Math.abs(alvo - tSol) < 4e-4 && Math.abs(vSol) < 4e-3) {
      tSol = alvo; vSol = 0; girando = false; desenhaSol();
      pulo.classList.remove('chegou'); void pulo.getBBox(); pulo.classList.add('chegou');
      return;
    }
    desenhaSol();
    requestAnimationFrame(passo);
  };
  const viaja = () => { if (!girando) { girando = true; antes = performance.now(); requestAnimationFrame(passo); } };

  let atual = -1, trava = -1, travaTempo = 0;
  const ativar = (i) => {
    if (i === atual) return;
    const primeira = atual < 0;
    atual = i;
    const s = secoes[i];
    rotulo.innerHTML = rotuloDe(s);
    sub.textContent = s.dataset.sub || '';
    if (!primeira) { rotulo.classList.remove('troca'); void rotulo.offsetWidth; rotulo.classList.add('troca'); }
    marcos.forEach((m, k) => (k === i ? m.setAttribute('aria-current', 'step') : m.removeAttribute('aria-current')));
    menuLinks.forEach((m) => (+m.dataset.i === i ? m.setAttribute('aria-current', 'step') : m.removeAttribute('aria-current')));
    setaAnt.disabled = i === 0; setaProx.disabled = i === secoes.length - 1;
    nav.classList.remove('previa');
    alvo = paradas[i];
    if (primeira || reduce) { tSol = alvo; vSol = 0; desenhaSol(); } else viaja();
  };
  const ir = (i) => {
    i = Math.max(0, Math.min(secoes.length - 1, i));
    trava = i; travaTempo = performance.now();
    ativar(i);
    secoes[i].scrollIntoView({ behavior: reduce ? 'auto' : 'smooth' });
  };
  setaAnt.hidden = setaProx.hidden = false;
  setaAnt.addEventListener('click', () => ir(atual - 1));
  setaProx.addEventListener('click', () => ir(atual + 1));
  // a trava solta quando a rolagem do clique termina ou quando a pessoa assume a rolagem
  let calma;
  const soltar = () => { if (trava >= 0) { trava = -1; agenda(); } };
  addEventListener('scrollend', soltar);
  addEventListener('scroll', () => { clearTimeout(calma); calma = setTimeout(soltar, 220); }, { passive: true });
  for (const ev of ['wheel', 'touchstart', 'keydown']) addEventListener(ev, () => { if (performance.now() - travaTempo > 120) soltar(); }, { passive: true });

  const secaoAtiva = () => {
    const meio = scrollY + vh * 0.5;
    let i = 0;
    while (i < topos.length - 1 && meio >= topos[i + 1]) i++;
    return i;
  };
  const relogio = () => {
    document.documentElement.classList.toggle('rolou', scrollY > 8);
    if (trava < 0) ativar(secaoAtiva());
  };

  /* ---------------- 1b. menu hambúrguer (celular) ----------------
     Abre por cima da página, que fica inerte e parada; Esc, o X ou um link fecham.
     Um link usa a mesma navegação travada do relógio. */
  const menuBotao = $('.menu-botao'), menu = $('#menu'), conteudo = $('main');
  let menuAberto = false, menuTempo;
  const abrirMenu = (abrir, devolveFoco = true) => {
    if (abrir === menuAberto) return;
    menuAberto = abrir;
    menuBotao.setAttribute('aria-expanded', String(abrir));
    menuBotao.setAttribute('aria-label', abrir ? 'Fechar menu' : 'Abrir menu');
    document.documentElement.classList.toggle('menu-aberto', abrir);
    if (conteudo) conteudo.inert = abrir;
    clearTimeout(menuTempo);
    if (abrir) {
      menu.hidden = false;
      requestAnimationFrame(() => requestAnimationFrame(() => menu.classList.add('aberto')));
      (menu.querySelector('[aria-current]') || menuLinks[0]).focus({ preventScroll: true });
    } else {
      menu.classList.toggle('aberto', false);
      menuTempo = setTimeout(() => { menu.hidden = true; }, reduce ? 0 : 280);
      if (devolveFoco) menuBotao.focus({ preventScroll: true });
    }
  };
  menuBotao.addEventListener('click', () => abrirMenu(!menuAberto));
  menu.addEventListener('click', (e) => {
    const a = e.target.closest('a[href^="#"]');
    if (!a) return;
    e.preventDefault();
    abrirMenu(false, false);
    const i = secoes.indexOf($(a.getAttribute('href')));
    if (i >= 0) ir(i);
  });
  addEventListener('keydown', (e) => { if (e.key === 'Escape' && menuAberto) abrirMenu(false); });
  matchMedia('(min-width: 861px)').addEventListener('change', (e) => { if (e.matches) abrirMenu(false, false); });

  /* ---------------- 2. voo dos blocos ---------------- */
  const voo = !reduce;
  const blocos = $$('.voo__bloco').map((el, i) => ({
    el, i,
    casa: $(`[data-casa="${i}"]`), pouso: $(`[data-pouso="${i}"]`), fim: $(`[data-fim="${i}"]`),
    secao: $(`[data-pouso="${i}"]`).closest('section'),
    pousado: false,
  }));
  const visita = $('#visita');
  if (voo) document.documentElement.classList.add('voo-on');

  const caixa = (el) => { const r = el.getBoundingClientRect(); return { x: r.left, y: r.top, w: r.width }; };
  const voar = () => {
    const y = scrollY;
    const topoVisita = visita.getBoundingClientRect().top + y;
    for (const b of blocos) {
      const topoSecao = b.secao.getBoundingClientRect().top + y;
      // ida: no hero os blocos soltam do logo um de cada vez e sobem como os balões;
      // cada um desce do céu quando a seção dele chega a 35% da tela
      const ini = vh * (0.03 + b.i * 0.07);
      const cheg = Math.max(ini + vh * 0.55, topoSecao - vh * 0.35);
      const dIni = Math.max(ini + vh * 0.55, cheg - vh * 0.95);
      const a = ease(clamp((y - dIni) / (cheg - dIni)));               // descida até o pouso
      const s = clamp((y - ini) / (vh * 0.55));                        // saída do logo do header
      // volta: todos se reúnem no logo do convite
      const vIni = topoVisita - vh * 1.05, vFim = topoVisita - vh * 0.2;
      const v = ease(clamp((y - vIni) / (vFim - vIni)));
      const c = caixa(b.casa), p = caixa(b.pouso), f = caixa(b.fim);
      const W = clamp(vh * 0.1, 52, 92);                               // tamanho em voo
      const ceu = -W * 1.6;
      const lado = b.i % 2 ? 1 : -1;
      let x, yy, w, rot = 0, op = 1;
      if (v <= 0 && a <= 0) {
        // o bloco salta do logo do header, mergulha na sala e sobe com os balões
        const g = ease(Math.min(1, s * 3.2));                            // primeiro corre pelo alto até a raia
        const faixa = innerWidth * (0.36 + b.i * 0.09);                 // cada um numa raia, perto dos balões
        x = lerp(c.x, faixa, g) + Math.sin(s * Math.PI * 1.5) * W * 0.5 * lado;
        yy = lerp(c.y, ceu, Math.pow(s, 2.2)) + Math.sin(Math.PI * clamp((s - 0.18) / 0.82)) * vh * 0.42;  // depois mergulha
        w = lerp(c.w, W, g); rot = s * 18 * -lado;
        op = clamp(s / 0.03);
      } else if (v <= 0) {
        x = lerp(p.x - lado * vh * 0.2, p.x, a); yy = lerp(ceu, p.y, a); w = lerp(W, p.w, a);
        rot = (1 - a) * 24 * lado;
      } else {
        x = lerp(p.x, f.x, v); yy = lerp(p.y, f.y, v); w = lerp(p.w, f.w, v);
        yy -= Math.sin(Math.PI * v) * vh * 0.12;
        rot = Math.sin(Math.PI * v) * 16 * lado;
      }
      b.el.style.opacity = op;
      b.el.style.transform = `translate3d(${x.toFixed(1)}px,${yy.toFixed(1)}px,0) rotate(${rot.toFixed(1)}deg) scale(${(w / 100).toFixed(4)})`;
      const pousou = (a >= 1 && v <= 0) || v >= 1;
      if (pousou !== b.pousado) { b.pousado = pousou; b.el.classList.toggle('pousou', pousou); if (pousou) setTimeout(() => b.el.classList.remove('pousou'), 380); }
    }
  };

  /* ---------------- 3. ponteiro no hero ---------------- */
  const cena = $('.cena');
  if (!reduce && matchMedia('(hover: hover) and (pointer: fine)').matches) {
    $('#chegada').addEventListener('pointermove', (e) => {
      cena.style.setProperty('--mx', ((e.clientX / innerWidth) * 2 - 1).toFixed(3));
      cena.style.setProperty('--my', ((e.clientY / innerHeight) * 2 - 1).toFixed(3));
    }, { passive: true });
  }

  /* ---------------- laço ---------------- */
  let pedido = false;
  const quadro = () => { pedido = false; relogio(); if (voo) voar(); };
  const agenda = () => { if (!pedido) { pedido = true; requestAnimationFrame(quadro); } };
  addEventListener('scroll', agenda, { passive: true });
  addEventListener('resize', () => { medir(); agenda(); });
  new ResizeObserver(() => { medir(); agenda(); }).observe(document.body);
  addEventListener('load', () => { medir(); agenda(); });
  medir(); quadro();

  /* ---------------- 4. recado pelo WhatsApp ---------------- */
  const form = $('#recado');
  if (form) {
    form.hidden = false;
    const previa = $('#previa'), nota = $('#recado-nota');
    const limpa = (s) => s.replace(/\s+/g, ' ').trim();
    const texto = () => {
      const d = new FormData(form);
      const nome = limpa(d.get('nome') || ''), crianca = limpa(d.get('crianca') || ''), idade = limpa(d.get('idade') || '');
      let quem = crianca ? `${crianca}` : 'minha criança';
      if (idade) quem += ` (${idade})`;
      return `Olá, Faniquita Baby! ${nome ? `Meu nome é ${nome}. ` : ''}Gostaria de agendar uma visita para conhecer a creche com ${quem}. Melhor horário: ${d.get('periodo')}.`;
    };
    const atualiza = () => { previa.textContent = texto(); };
    form.addEventListener('input', atualiza);
    form.addEventListener('submit', (e) => {
      e.preventDefault();
      const nome = form.elements.nome;
      if (!limpa(nome.value)) {
        nota.textContent = 'Escreva seu nome para a gente saber com quem está falando.';
        nota.style.color = '#B3261E';
        nome.focus();
        return;
      }
      nota.textContent = 'Abrindo o WhatsApp com a mensagem pronta.';
      nota.style.color = '';
      window.open('https://wa.me/5568999670785?text=' + encodeURIComponent(texto()), '_blank', 'noopener');
    });
    atualiza();
  }
})();
