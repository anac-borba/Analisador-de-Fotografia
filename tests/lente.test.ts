import test from 'node:test';
import assert from 'node:assert/strict';
import { estimarLente, LARGURA_FF, type Ponto, type Segmento } from '../src/lente';

/** Uma mesa vista por uma câmera de focal conhecida. Os lados dela dão os dois pares de linhas. */
function mesa(focalFF: number, pan: number, tilt: number, ruido = 0, sorte = () => 0, largura = 1280, altura = 536) {
  const p = (pan * Math.PI) / 180, i = (tilt * Math.PI) / 180, dist = (focalFF / 36) * 4 + 1;
  const ver = (x: number, y: number, z: number): Ponto => {
    const x1 = x * Math.cos(p) - z * Math.sin(p), z1 = x * Math.sin(p) + z * Math.cos(p);
    const y2 = y * Math.cos(i) - z1 * Math.sin(i), z2 = y * Math.sin(i) + z1 * Math.cos(i) + dist, f = (focalFF / LARGURA_FF) * largura;
    return [largura / 2 + (f * x1) / z2 + sorte() * ruido, altura / 2 - (f * y2) / z2 + sorte() * ruido];
  };
  const l = (a: number[], b: number[]): Segmento => [ver(a[0], a[1], a[2]), ver(b[0], b[1], b[2])];
  const a: [Segmento, Segmento] = [l([-1, 0, -0.7], [1, 0, -0.7]), l([-1, 0, 0.7], [1, 0, 0.7])];
  const b: [Segmento, Segmento] = [l([-1, 0, -0.7], [-1, 0, 0.7]), l([1, 0, -0.7], [1, 0, 0.7])];
  return { a, b, centro: [largura / 2, altura / 2] as Ponto, largura };
}
const estimar = (m: ReturnType<typeof mesa>) => estimarLente(m.a, m.b, m.centro, m.largura);

test('acha a focal certa quando as linhas estão no lugar', () => {
  for (const focal of [18, 24, 35, 50, 85]) for (const pan of [25, 40, 60]) {
    const r = estimar(mesa(focal, pan, 25));
    assert.ok(typeof r === 'object' && Math.abs(r.fullFrame - focal) < 0.05, `${focal} mm, ${pan}°: ${JSON.stringify(r)}`);
  }
});

test('com até 1 pixel de erro em cada ponta, erra pouco, e a faixa avisa', () => {
  let s = 11;
  const sorte = () => { s = (s * 48271) % 2147483647; return (s / 2147483647 - 0.5) * 2; };
  const erros: number[] = [];
  let dentro = 0, n = 0;
  for (let k = 0; k < 200; k++) {
    const focal = 18 + ((sorte() + 1) / 2) * 57, r = estimar(mesa(focal, 25 + ((sorte() + 1) / 2) * 40, 15 + ((sorte() + 1) / 2) * 25, 1, sorte));
    if (typeof r === 'string') continue;
    n++;
    erros.push(Math.abs(r.fullFrame - focal) / focal);
    if (focal >= r.faixa[0] && focal <= r.faixa[1]) dentro++;
  }
  erros.sort((a, b) => a - b);
  console.log(`erro mediano ${(erros[n >> 1] * 100).toFixed(1)}%, nove em dez abaixo de ${(erros[Math.floor(n * 0.9)] * 100).toFixed(1)}%, dentro da faixa ${((dentro / n) * 100).toFixed(0)}%, ${n} de 200`);
  assert.ok(n > 180 && erros[n >> 1] < 0.04 && dentro / n > 0.75);
});

test('de frente para a parede não dá para saber a lente, e ele diz isso', () => {
  assert.equal(estimar(mesa(35, 0, 25)), 'paralelas');
});

test('linhas que não formam ângulo reto são recusadas', () => {
  const m = mesa(35, 40, 25);
  assert.equal(estimarLente(m.a, m.a, m.centro, m.largura), 'direcoes');
});
