/* Faniquita Baby: comportamento próprio da página (o engine scrollcraft fica intocado).
   1. Relógio de sol: navegação pelas horas do dia.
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

  /* ---------------- 1. relógio de sol ---------------- */
  const arco = $('#arco'), feito = $('#arco-feito'), sol = $('#sol'), rotulo = $('#rotulo'), nav = $('.relogio');
  const L = arco.getTotalLength();
  feito.style.strokeDasharray = `${L} ${L}`;
  const paradas = secoes.map((_, i) => i / (secoes.length - 1));
  const marcos = secoes.map((s, i) => {
    const b = document.createElement('button');
    b.type = 'button'; b.className = 'relogio__marco';
    b.setAttribute('aria-label', (s.dataset.hora ? s.dataset.hora + ', ' : '') + s.dataset.nome);
    const pt = arco.getPointAtLength(L * paradas[i]);
    b.style.left = (pt.x / 248) * 100 + '%'; b.style.top = (pt.y / 64) * 100 + '%';
    b.addEventListener('click', () => s.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth' }));
    nav.appendChild(b);
    return b;
  });
  const corSol = (t) => {  // amanhecer amarelo até o laranja do fim da tarde
    const a = [255, 201, 60], b = [255, 138, 76];
    return `rgb(${a.map((v, i) => Math.round(lerp(v, b[i], t))).join(',')})`;
  };
  let atual = -1;
  const relogio = () => {
    document.documentElement.classList.toggle('rolou', scrollY > 8);
    const meio = scrollY + vh * 0.5;
    let i = 0;
    while (i < topos.length - 1 && meio >= topos[i + 1]) i++;
    const fim = i < topos.length - 1 ? topos[i + 1] : topos[i] + vh;
    const f = clamp((meio - topos[i]) / Math.max(1, fim - topos[i]));
    const t = i < paradas.length - 1 ? lerp(paradas[i], paradas[i + 1], f) : 1;
    const pt = arco.getPointAtLength(L * t);
    sol.setAttribute('cx', pt.x); sol.setAttribute('cy', pt.y); sol.setAttribute('fill', corSol(t));
    feito.style.strokeDashoffset = L * (1 - t);
    if (i !== atual) {
      atual = i;
      const s = secoes[i];
      rotulo.innerHTML = s.dataset.hora ? `<b>${s.dataset.hora}</b> ${s.dataset.nome}` : `<b>${s.dataset.nome}</b>`;
      marcos.forEach((m, k) => (k === i ? m.setAttribute('aria-current', 'step') : m.removeAttribute('aria-current')));
    }
  };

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
