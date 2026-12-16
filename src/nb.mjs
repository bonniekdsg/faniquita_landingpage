// Nano Banana 3: gerador de imagens e de camadas para o build Faniquita Baby.
// Uso:
//   node nb.mjs still  <prompt.txt> <saida.(jpg|png)> [--ar 16:9] [--size 2K] [--ref a.jpg ...] [--alpha]
//   node nb.mjs layers <prompt.txt> <entrada.jpg> <prefixo-saida> [--ar 16:9]
import fs from 'node:fs';
import path from 'node:path';

const KEY = process.env.GEMINI_API_KEY;
if (!KEY) { console.error('GEMINI_API_KEY ausente'); process.exit(1); }
const BASE = 'https://generativelanguage.googleapis.com/v1beta';
const MODEL = 'gemini-nano-banana-3';

const [mode, ...rest] = process.argv.slice(2);
const flags = { ref: [] };
const pos = [];
for (let i = 0; i < rest.length; i++) {
  const a = rest[i];
  if (a === '--ar') flags.ar = rest[++i];
  else if (a === '--size') flags.size = rest[++i];
  else if (a === '--ref') flags.ref.push(rest[++i]);
  else if (a === '--alpha') flags.alpha = true;
  else pos.push(a);
}
const mime = (f) => (f.endsWith('.png') ? 'image/png' : f.endsWith('.webp') ? 'image/webp' : 'image/jpeg');
const b64 = (f) => fs.readFileSync(f).toString('base64');

async function post(url, body, extra = {}) {
  const r = await fetch(url, {
    method: 'POST',
    headers: { 'content-type': 'application/json', 'x-goog-api-key': KEY, ...extra },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(420_000),
  });
  const t = await r.text();
  if (!r.ok) throw new Error(`HTTP ${r.status}: ${t.slice(0, 600)}`);
  return JSON.parse(t);
}

if (mode === 'still') {
  const [promptFile, out] = pos;
  const parts = [{ text: fs.readFileSync(promptFile, 'utf8') }];
  for (const f of flags.ref) parts.push({ inlineData: { mimeType: mime(f), data: b64(f) } });
  const imageConfig = { aspectRatio: flags.ar || '16:9', imageSize: flags.size || '2K' };
  if (flags.alpha) imageConfig.background = 'TRANSPARENT';
  const r = await post(`${BASE}/models/${MODEL}:generateContent`, {
    contents: [{ parts }],
    generationConfig: { responseModalities: ['IMAGE'], thinkingConfig: { thinkingLevel: 'HIGH' }, imageConfig },
  });
  const img = r.candidates?.[0]?.content?.parts?.find((p) => p.inlineData);
  if (!img) throw new Error('sem imagem: ' + JSON.stringify(r).slice(0, 600));
  fs.writeFileSync(out, Buffer.from(img.inlineData.data, 'base64'));
  console.log('ok', out, img.inlineData.mimeType);
} else if (mode === 'layers') {
  const [promptFile, input, prefix] = pos;
  const r = await post(`${BASE}/interactions`, {
    model: MODEL,
    input: [
      { type: 'text', text: fs.readFileSync(promptFile, 'utf8') },
      { type: 'image', mime_type: mime(input), data: b64(input) },
    ],
    response_modalities: ['text', 'image'],
    response_format: { type: 'image', mime_type: 'image/png', background: 'transparent', aspect_ratio: flags.ar || '16:9', image_size: '2K' },
    generation_config: { thinking_level: 'high' },
  }, { 'Api-Revision': '2026-05-20' });
  let n = 0;
  for (const s of r.steps || []) {
    if (s.type !== 'model_output') continue;
    for (const c of s.content || []) {
      if (c.type === 'image') fs.writeFileSync(`${prefix}-${++n}.png`, Buffer.from(c.data, 'base64'));
      else if (c.type === 'text') console.log('texto:', c.text.slice(0, 400));
    }
  }
  console.log('camadas', n);
  if (!n) console.log(JSON.stringify(r).slice(0, 800));
} else {
  console.error('modo desconhecido'); process.exit(1);
}
