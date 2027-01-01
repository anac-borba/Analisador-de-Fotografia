import test from 'node:test';
import assert from 'node:assert/strict';
import { analyzePixels, detectCuts, histDiff, pixDiff } from '../src/analise.ts';
import { image, inside } from './helpers.ts';

const W = 320, H = 180;
const run = (paint, w = W, h = H) => analyzePixels(image(w, h, paint), w, h, w * 4, h * 4);
const BG = [30, 42, 52];

test('proporção: detecta letterbox de cinema dentro de um vídeo 16:9', () => {
  const r = run((u, v, x, y) => (y < 23 || y >= H - 23 ? [0, 0, 0] : [90, 110, 120]));
  assert.equal(r.bars, true);
  assert.equal(r.near, 2.39);
});

test('proporção: detecta pillarbox 4:3 e imagem sem barras', () => {
  const p = run((u, v, x) => (x < 40 || x >= W - 40 ? [0, 0, 0] : [90, 110, 120]));
  assert.equal(p.near, 1.33);
  const n = run(() => [90, 110, 120]);
  assert.equal(n.bars, false);
  assert.equal(n.near, 1.78);
});

test('proporção: cena escura com textura não vira barra preta', () => {
  const r = run((u, v, x, y) => (y < 30 ? [10 + (x % 7) * 6, 12, 14] : [60, 70, 80]));
  assert.equal(r.act.y, 0);
});

test('paleta: acha as cores dominantes e a proporção de cada uma', () => {
  const r = run((u) => (u < 0.5 ? [200, 40, 40] : [40, 60, 200]));
  const top2 = r.palette.slice(0, 2);
  assert.ok(top2.some((p) => p.hex === '#C82828'));
  assert.ok(top2.some((p) => p.hex === '#283CC8'));
  for (const p of top2) assert.ok(Math.abs(p.share - 0.5) < 0.06, p.share);
});

test('composição: sujeito no terço esquerdo e no centro', () => {
  const left = run((u, v) => (inside(u, v, 0.26, 0.25, 0.4, 0.8) ? [210, 170, 130] : BG));
  assert.equal(left.comp, 'Regra dos terços');
  assert.match(left.compS, /esquerda/);
  assert.ok(Math.abs(left.subj.x + left.subj.w / 2 - 0.33) < 0.05);
  const mid = run((u, v) => (inside(u, v, 0.43, 0.3, 0.57, 0.75) ? [210, 170, 130] : BG));
  assert.equal(mid.comp, 'Centralizada');
});

test('composição: imagem lisa não inventa sujeito', () => {
  assert.equal(run(() => [80, 80, 80]).subj, null);
});

test('luz: lado iluminado do sujeito e razão entre os lados', () => {
  const lit = (from) => run((u, v) => {
    if (!inside(u, v, 0.35, 0.2, 0.65, 0.85)) return BG;
    const t = (u - 0.35) / 0.3, k = from === 'left' ? 1 - t : t;
    return [60 + 180 * k, 50 + 130 * k, 40 + 100 * k];
  });
  const l = lit('left');
  assert.equal(l.dir, 'Da esquerda');
  assert.ok(l.ratioL > 1.5, String(l.ratioL));
  assert.equal(lit('right').dir, 'Da direita');
  assert.equal(run((u, v) => (inside(u, v, 0.35, 0.2, 0.65, 0.85) ? [180, 150, 120] : BG)).dir, 'Frontal ou uniforme');
});

test('luz: fundo bem mais claro que o sujeito é contraluz', () => {
  const r = run((u, v) => (inside(u, v, 0.4, 0.2, 0.6, 0.9) ? [30, 30, 35] : [235, 225, 210]));
  assert.match(r.bg, /contraluz/);
});

test('exposição: chave baixa, alta e áreas estouradas', () => {
  assert.equal(run(() => [25, 25, 30]).key, 'Chave baixa');
  assert.equal(run(() => [215, 215, 210]).key, 'Chave alta');
  const w = run((u) => (u < 0.5 ? [255, 255, 255] : [120, 120, 120]));
  assert.ok(Math.abs(w.clipped - 0.5) < 0.02);
});

test('tom: quente, frio e neutro', () => {
  assert.equal(run(() => [200, 140, 80]).warm, 'quente');
  assert.equal(run(() => [80, 120, 190]).warm, 'frio');
  assert.equal(run(() => [128, 128, 128]).warm, 'neutro');
  const k = run(() => [200, 140, 80]).cct;
  assert.ok(k > 1800 && k < 4500, String(k));
});

test('cortes: separa os planos e ignora mudanças graduais', () => {
  const times = Array.from({ length: 40 }, (_, i) => i * 0.25);
  const diffs = times.map((_, i) => (i === 10 || i === 30 ? 0.8 : 0.02 + (i % 3) * 0.01));
  const shots = detectCuts(diffs, times, 10);
  assert.deepEqual(shots.map((s) => [s.start, s.end]), [[0, 2.5], [2.5, 7.5], [7.5, 10]]);
  const fade = times.map(() => 0.12);
  assert.equal(detectCuts(fade, times, 10).length, 1);
});

test('cortes: dois saltos colados contam como um corte só', () => {
  const times = Array.from({ length: 20 }, (_, i) => i * 0.25);
  const diffs = times.map((_, i) => (i === 8 || i === 9 ? 0.9 : 0.02));
  assert.equal(detectCuts(diffs, times, 5).length, 2);
});

test('cortes: acha o corte entre dois planos escuros, em que o histograma quase não muda', () => {
  const times = Array.from({ length: 40 }, (_, i) => i * 0.2);
  const diffs = times.map((_, i) => (i === 20 ? 0.09 : 0.01));
  const pix = times.map((_, i) => (i === 20 ? 0.138 : 0.004));
  assert.equal(detectCuts(diffs, times, 8).length, 1, 'só com o histograma, passa batido');
  assert.deepEqual(detectCuts(diffs, times, 8, pix).map((s) => s.start), [0, 4]);
  const movimento = times.map((_, i) => (i > 10 && i < 30 ? 0.13 : 0.03));
  assert.equal(detectCuts(diffs.map(() => 0.05), times, 8, movimento).length, 1);
});

test('cortes: a imagem que surge do preto, ou some nele, é um plano só; o corte seco para o preto continua valendo', () => {
  const times = Array.from({ length: 40 }, (_, i) => i * 0.2);
  const medir = (luz: number[], salto: number[]) => detectCuts(times.map((_, i) => (salto.includes(i) ? 0.8 : 0.02)), times, 8, undefined, luz).map((s) => +s.start.toFixed(1));
  const surge = times.map((_, i) => (i < 5 ? 0.01 : Math.min(0.5, 0.01 + (i - 4) * 0.06)));
  assert.deepEqual(medir(surge, [6]), [0]);
  assert.deepEqual(medir(surge, [6, 30]), [0, 6]);
  assert.deepEqual(medir([...surge].reverse(), [33]), [0]);
  assert.deepEqual(medir(times.map((_, i) => (i < 5 ? 0.01 : 0.5)), [5]), [0, 1]);
  assert.deepEqual(medir(times.map((_, i) => (i < 30 ? 0.5 : 0.01)), [30]), [0, 6]);
});

test('diferença pixel a pixel: igual é 0, preto contra branco é 1, e ignora a transparência', () => {
  const p = new Uint8ClampedArray([0, 0, 0, 255, 0, 0, 0, 0]), b = new Uint8ClampedArray([255, 255, 255, 0, 255, 255, 255, 255]);
  assert.equal(pixDiff(p, p), 0);
  assert.equal(pixDiff(p, b), 1);
});

test('diferença de histograma: igual é 0 e totalmente diferente é 1', () => {
  const a = new Float32Array(64), b = new Float32Array(64); a[0] = 100; b[63] = 100;
  assert.equal(histDiff(a, a, 100), 0);
  assert.equal(histDiff(a, b, 100), 1);
});

test('rosto: o sujeito passa a ser a pessoa, mesmo com um objeto chamativo no quadro', () => {
  const W = 320, H = 180, px = new Uint8ClampedArray(W * H * 4);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const u = x / W, v = y / H, i = (y * W + x) * 4;
    const c = u > 0.05 && u < 0.25 && v > 0.2 && v < 0.8 ? [230, 40, 30] : u > 0.6 && u < 0.8 && v > 0.25 ? [70, 62, 58] : [120, 120, 120];
    px.set([...c, 255], i);
  }
  const rosto = { x: 0.66, y: 0.27, w: 0.08, h: 0.16 };
  const sem = analyzePixels(px, W, H, W, H), com = analyzePixels(px, W, H, W, H, [rosto]);
  assert.ok(sem.subj!.x < 0.3 && !sem.peloRosto);
  assert.ok(com.subj!.x > 0.5 && com.subj!.x + com.subj!.w > 0.7 && com.peloRosto);
  assert.match(com.bg, /contraluz/);
});

test('luz só de cima fica registrada para a medição, mas não vira direção na tela', () => {
  const r = run((u, v) => (inside(u, v, 0.35, 0.2, 0.65, 0.85) ? (v < 0.42 ? [230, 190, 150] : [90, 72, 54]) : BG));
  assert.equal(r.alturaLuz, 'cima');
  assert.equal(r.dir, 'Sem lado dominante');
});
