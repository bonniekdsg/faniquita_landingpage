// Gera assets/og.jpg (1200×630) a partir de src/og.html. Uso: node src/og.mjs (com o servidor na porta 4480).
import { chromium } from 'playwright-core';
const nav = await chromium.launch({ channel: 'chrome' });
const p = await nav.newPage({ viewport: { width: 1200, height: 630 } });
await p.goto('http://localhost:4480/src/og.html', { waitUntil: 'load' });
await p.evaluate(() => document.fonts.ready); await p.waitForTimeout(300);
// JPEG: o formato que todo leitor de prévia (WhatsApp incluso) aceita; abaixo de 300 KB
await p.screenshot({ path: 'assets/og.jpg', type: 'jpeg', quality: 86 });
await nav.close();
console.log('assets/og.jpg');
