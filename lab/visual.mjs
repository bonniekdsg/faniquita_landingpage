// Conferência por tamanho e motor: hero, transição, convite e rodapé; mede sobreposições do header e do formulário.
import { chromium, webkit } from 'playwright-core';
const motores = { chromium: () => chromium.launch({ executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome' }), webkit: () => webkit.launch({ executablePath: process.env.HOME + '/Library/Caches/ms-playwright/webkit-2359/pw_run.sh' }) };
const tamanhos = [[1440, 900, 'd'], [1280, 720, 'l'], [1024, 768, 't'], [834, 1112, 'tp'], [390, 844, 'm'], [360, 640, 's']];
for (const nome of (process.env.MOTOR || 'chromium,webkit').split(',')) {
  const b = await motores[nome]();
  for (const [w, h, n] of tamanhos) {
    const p = await (await b.newContext({ viewport: { width: w, height: h } })).newPage();
    const erros = []; p.on('pageerror', (e) => erros.push(e.message));
    await p.goto('http://localhost:4480/', { waitUntil: 'networkidle' }); await p.waitForTimeout(500);
    const tiro = async (y, t) => { await p.evaluate((y) => scrollTo(0, y), y); await p.waitForTimeout(650); await p.screenshot({ path: `lab/a/${nome[0]}-${n}-${t}.jpg`, quality: 70, type: 'jpeg' }); };
    await tiro(0, 'hero');
    const top = (s) => p.evaluate((s) => document.querySelector(s).getBoundingClientRect().top + scrollY, s);
    await tiro(await top('#acolhida') - h * 0.6, 'trans');
    await tiro(await top('#visita'), 'visita');
    await tiro(99999, 'fim');
    const m = await p.evaluate(() => {
      const r = (s) => document.querySelector(s).getBoundingClientRect();
      const card = r('.recado'), ins = [...document.querySelectorAll('.recado input:not([type=radio])')].map((e) => e.getBoundingClientRect());
      // itens visíveis do header, da esquerda para a direita (no celular: logo e ☰; no desktop: logo, relógio e botão)
      const barra = [...document.querySelectorAll('.barra__marca, .relogio, .barra__agendar, .menu-botao')]
        .map((e) => e.getBoundingClientRect()).filter((b) => b.width > 0).sort((a, b) => a.left - b.left);
      return {
        inputsForaDoCartao: ins.filter((i) => i.right > card.right - 10 || i.left < card.left + 10).length,
        larguras: [...new Set(ins.map((i) => Math.round(i.right)))].join('/'),
        headerSobrepoe: barra.some((b, i) => i && barra[i - 1].right > b.left - 2), btnForaDaTela: barra.at(-1).right > innerWidth,
        hOverflow: document.documentElement.scrollWidth - innerWidth,
      };
    });
    console.log(nome, n, JSON.stringify(m), erros.length ? erros : '');
  }
  await b.close();
}
