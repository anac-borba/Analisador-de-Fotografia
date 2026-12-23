'use strict';
const test = require('node:test'), assert = require('node:assert/strict');
const { resposta, acertou, intervalo, grupo, medir, tabela } = require('../avaliacao.js');

const analise = { near: 2.39, act: { x: 0, y: 0.1, w: 1, h: 0.8 }, subj: { x: 0.2, y: 0.25, w: 0.2, h: 0.5 }, dir: 'De cima, à esquerda', bg: 'mais claro (contraluz)', key: 'Chave baixa', warm: 'quente' };

test('traduz a análise para as respostas do rótulo', () => {
  const r = resposta(analise);
  assert.equal(r.formato, '2,35 a 2,39'); assert.equal(r.lado, 'esquerda'); assert.equal(r.altura, 'cima');
  assert.equal(r.fundo, 'claro'); assert.equal(r.chave, 'baixa'); assert.equal(r.tom, 'quente');
  assert.ok(Math.abs(r.sujeito.y - 0.3) < 1e-9 && Math.abs(r.sujeito.h - 0.4) < 1e-9, 'a caixa desconta as barras');
});
test('sujeito: exige o ponto na caixa e a caixa perto do ponto', () => {
  const cx = { x: 0.2, y: 0.3, w: 0.2, h: 0.4 };
  assert.ok(acertou('sujeito', { x: 0.3, y: 0.5 }, cx));
  assert.ok(!acertou('sujeito', { x: 0.7, y: 0.5 }, cx));
  assert.ok(!acertou('sujeito', { x: 0.1, y: 0.5 }, { x: 0, y: 0, w: 1, h: 1 }), 'caixa enorme não conta');
  assert.ok(acertou('sujeito', 'nenhum', null)); assert.ok(!acertou('sujeito', 'nenhum', cx)); assert.ok(!acertou('sujeito', { x: 0.3, y: 0.5 }, null));
});
test('medir: ignora o que ficou sem resposta e compara com o chute', () => {
  const q = (chave, pred) => ({ filme: 'x', rotulo: chave ? { chave } : {}, pred: { chave: pred } });
  const m = medir([q('baixa', 'baixa'), q('baixa', 'media'), q('alta', 'alta'), q(null, 'alta')]).find((x) => x.id === 'chave');
  assert.equal(m.n, 3); assert.equal(m.ok, 2); assert.equal(m.base, 2 / 3); assert.deepEqual(m.confusao.baixa, { baixa: 1, media: 1 });
});
test('intervalo: contém o acerto e estreita com mais quadros', () => {
  const [a, b] = intervalo(8, 10), [c, d] = intervalo(80, 100);
  assert.ok(a < 0.8 && b > 0.8 && d - c < b - a);
});
test('grupo: o mesmo filme cai sempre no mesmo lado, com cerca de 40% no teste', () => {
  assert.equal(grupo('Solaris'), grupo('  solaris '));
  const n = Array.from({ length: 1000 }, (_, i) => grupo('Filme ' + i)).filter((g) => g === 'teste').length;
  assert.ok(n > 330 && n < 470, String(n));
});
test('tabela: funciona sem nenhum quadro', () => assert.match(tabela([]), /Proporção de tela \| 0 \| -/));
