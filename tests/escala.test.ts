import { test } from 'node:test';
import assert from 'node:assert/strict';
import { escalaPeloRosto, escalaDoQuadro, distribuicao } from '../src/escala.ts';

test('escala pelo tamanho do rosto', () => {
  assert.equal(escalaPeloRosto(0.6), 'pp');
  assert.equal(escalaPeloRosto(0.3), 'close');
  assert.equal(escalaPeloRosto(0.18), 'mc');
  assert.equal(escalaPeloRosto(0.1), 'medio');
  assert.equal(escalaPeloRosto(0.05), 'americano');
  assert.equal(escalaPeloRosto(0.01), 'geral');
});

test('usa o maior rosto e a área útil sem as barras', () => {
  const rostos = [{ x: 0, y: 0, w: 0.05, h: 0.08, confianca: 0.9 }, { x: 0.5, y: 0.2, w: 0.1, h: 0.2, confianca: 0.8 }];
  assert.equal(escalaDoQuadro(rostos), 'mc');
  assert.equal(escalaDoQuadro(rostos, { y: 0.12, h: 0.76 }), 'close');
  assert.equal(escalaDoQuadro([]), 'geral');
});

test('distribuição ponderada pela duração', () => {
  const d = distribuicao([{ duracao: 6, escala: 'close' }, { duracao: 2, escala: 'geral' }, { duracao: 4 }]);
  assert.equal(d.close, 0.75); assert.equal(d.geral, 0.25);
});
