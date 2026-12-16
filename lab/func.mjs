import { chromium } from 'playwright-core';
const b = await chromium.launch({ executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome' });
const p = await (await b.newContext({ viewport: { width: 1440, height: 900 } })).newPage();
const erros = []; p.on('pageerror', (e) => erros.push(e.message));
await p.goto('http://localhost:4480/', { waitUntil: 'networkidle' });
await p.evaluate(() => { window.__abertos = []; window.open = (u) => { window.__abertos.push(u); return null; }; });
// relógio: clicar no marco "17h"
await p.click('.relogio__marco[aria-label^="17h"]');
await p.waitForTimeout(1500);
console.log('após clicar 17h, rótulo =', await p.textContent('#rotulo'), '| seção no topo =', await p.evaluate(() => Math.round(document.querySelector('#busca').getBoundingClientRect().top)));
// recado sem nome
await p.click('#visita .recado button[type=submit]');
console.log('sem nome ->', await p.textContent('#recado-nota'), '| foco em', await p.evaluate(() => document.activeElement.id), '| abertos', await p.evaluate(() => window.__abertos.length));
await p.fill('#f-nome', 'Ana'); await p.fill('#f-crianca', 'Theo'); await p.fill('#f-idade', '2 anos'); await p.check('input[value="tarde"]');
console.log('prévia:', await p.textContent('#previa'));
await p.click('#visita .recado button[type=submit]');
console.log('url aberta:', decodeURIComponent((await p.evaluate(() => window.__abertos[0])) || ''));
// ordem de foco
await p.evaluate(() => scrollTo(0, 0)); await p.keyboard.press('Tab');
const ordem = [];
for (let i = 0; i < 16; i++) { ordem.push(await p.evaluate(() => { const e = document.activeElement; return (e.getAttribute('aria-label') || e.textContent || e.id).trim().slice(0, 28); })); await p.keyboard.press('Tab'); }
console.log('foco:', ordem.join(' | '));
// lugares sem nome
console.log('imgs sem alt:', await p.evaluate(() => [...document.images].filter(i => !i.hasAttribute('alt')).length), 'erros:', erros);
await b.close();
