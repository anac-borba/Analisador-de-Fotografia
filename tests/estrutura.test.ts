import { assinatura } from '../src/assinatura';
import test from 'node:test';
import assert from 'node:assert/strict';
import { distancia, harmonia, impressao, pesoVisual, pontoDeFuga, simetria } from '../src/estrutura';
import { classificar, medirPasso } from '../src/movimento';
import { curvas } from '../src/tensao';

const tela = (w: number, h: number, f: (x: number, y: number) => number | [number, number, number]) => { const data = new Uint8ClampedArray(w * h * 4); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const v = f(x, y), c = typeof v === 'number' ? [v, v, v] : v; data.set([...c, 255], (y * w + x) * 4); } return { width: w, height: h, data }; };

test('simetria: espelhado é 1, deslocado é baixo e liso é 0', () => {
  assert.ok(simetria(tela(160, 80, (x) => 60 + Math.abs(x - 79.5) * 2)) > 0.97);
  assert.ok(simetria(tela(160, 80, (x) => 30 + x)) < 0.1);
  assert.equal(simetria(tela(160, 80, () => 90)), 0);
});

test('peso visual pende para o lado da mancha clara', () => {
  const m = (cx: number) => pesoVisual(tela(160, 80, (x, y) => (Math.hypot(x - cx, y - 40) < 14 ? 240 : 30)));
  assert.ok(m(130) > 0.4); assert.ok(m(30) < -0.4); assert.ok(Math.abs(m(80)) < 0.08);
});

test('ponto de fuga: um corredor converge no lugar certo, e um quadro sem linhas não tem', () => {
  for (const [vx, vy] of [[0.5, 0.45], [0.32, 0.6]]) {
    const r = pontoDeFuga(tela(200, 112, (x, y) => { const a = Math.atan2(y - vy * 112, x - vx * 200); return Math.floor((a / Math.PI) * 9 + 40.3) % 2 ? 190 : 50; }))!;
    assert.ok(r && Math.abs(r.x - vx) < 0.05 && Math.abs(r.y - vy) < 0.07, JSON.stringify(r));
  }
  assert.equal(pontoDeFuga(tela(200, 112, (x) => (Math.floor(x / 20) % 2 ? 190 : 50))), null);
  assert.equal(pontoDeFuga(tela(200, 112, (x, y) => (Math.floor((x + y) / 20) % 2 ? 190 : 50))), null, 'linhas paralelas não convergem');
});

test('harmonia da paleta', () => {
  const p = (...h: string[]) => h.map((hex) => ({ hex, share: 1 / h.length }));
  assert.equal(harmonia(p('#808080', '#202020')).tipo, 'neutra');
  assert.equal(harmonia(p('#203a66', '#5a7fb8', '#101c30')).tipo, 'monocromatica');
  assert.equal(harmonia(p('#d08a3a', '#2f6f9f', '#1a1a1a')).tipo, 'complementar');
  assert.equal(harmonia(p('#c0392b', '#d98a2b')).tipo, 'analoga');
});

test('quadros parecidos ficam perto', () => {
  const a = impressao(tela(80, 45, (x, y) => [x * 2, 60, y * 3])), b = impressao(tela(80, 45, (x, y) => [x * 2 + 8, 64, y * 3])), c = impressao(tela(80, 45, (x) => [20, 200 - x, 30]));
  assert.ok(distancia(a, b) < 6); assert.ok(distancia(a, c) > 30); assert.equal(distancia(a, a), 0);
});

const W = 64, H = 36;
const mundo = (x: number, y: number) => 0.5 + 0.18 * Math.sin(x / 5 + Math.sin(y / 7)) + 0.15 * Math.cos(y / 4 + x / 13) + 0.1 * Math.sin((x - y) / 3);
const quadro = (ox: number, oy: number, z = 1, pessoa = -99) => { const m = new Float32Array(W * H); for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) m[y * W + x] = Math.abs(x - pessoa) < 6 && y > 12 ? 0.95 : mundo((x - W / 2) / z + ox, (y - H / 2) / z + oy); return m; };
const plano = (f: (i: number) => Float32Array) => classificar(Array.from({ length: 10 }, (_, i) => medirPasso(f(i), f(i + 1), W, H)));

test('movimento de câmera: reconhece cada um, mesmo com alguém andando', () => {
  assert.equal(plano(() => quadro(0, 0)).tipo, 'parada');
  assert.equal(plano((i) => new Float32Array(W * H).map((_, k) => 0.5 + 0.004 * Math.sin(k * 7.3 + i))).tipo, undefined, 'imagem lisa');
  assert.equal(plano((i) => quadro(0, 0, 1, 10 + i * 3)).tipo, 'parada', 'alguém anda, a câmera não');
  const d = plano((i) => quadro(i * 1.3, 0, 1, 20 + i * 2));
  assert.equal(d.tipo, 'direita'); assert.ok(Math.abs(d.quanto - 13 / W) < 0.03, String(d.quanto));
  assert.equal(plano((i) => quadro(-i * 1.3, 0)).tipo, 'esquerda');
  assert.equal(plano((i) => quadro(0, -i)).tipo, 'cima');
  assert.equal(plano((i) => quadro(0, 0, 1 + i * 0.03)).tipo, 'aproxima');
  assert.equal(plano((i) => quadro(0, 0, 1 / (1 + i * 0.03))).tipo, 'afasta');
  assert.equal(plano((i) => quadro(Math.sin(i * 2.1) * 0.9, Math.cos(i * 1.7) * 0.8)).tipo, 'mao');
});

test('curva de tensão sobe onde os cortes apertam e o som cresce', () => {
  const planos = [{ start: 0, end: 20 }, ...Array.from({ length: 10 }, (_, i) => ({ start: 20 + i, end: 21 + i }))], n = 150, c = curvas(planos, Array(n).fill(0.4), Array.from({ length: n }, (_, i) => (i > 100 ? 0.2 : 0.02)), Array.from({ length: 300 }, (_, i) => (i > 200 ? -12 : -50)), 30);
  assert.equal(c.tensao.length, 160);
  assert.ok(c.tensao[20] < 0.2 && c.tensao[145] > 0.8);
  assert.ok([...c.tensao, ...c.ritmo, ...c.som!].every((v) => v >= 0 && v <= 1));
});

test('assinatura: aponta o que afasta um diretor do resto do caderno', () => {
  const base = { asl: 5, silencio: 0.1, contraste: 0.5, simetria: 0.3, perto: 0.3, anda: 0.6, quente: null };
  const n = assinatura([{ ...base, asl: 15, silencio: 0.45 }], [base, { ...base, asl: 5.5 }]);
  assert.deepEqual(n.map((x) => `${x.traco}-${x.sentido}`), ['asl-mais', 'silencio-mais']);
  assert.ok(Math.abs(n[0].razao! - 15 / 5.25) < 1e-9);
  assert.deepEqual(assinatura([base], [base]), []);
});
