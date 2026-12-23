'use strict';
// Compara a análise automática com os rótulos feitos à mão. Sem tela e sem estado.
// Roda no navegador (window.Avaliacao, usado por rotular.html) e no Node (eval/medir.js e testes).
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.Avaliacao = api;
})(typeof self !== 'undefined' ? self : this, () => {
// Formatos que não dá para distinguir a olho ficam na mesma classe.
const FORMATOS = [['1,33 a 1,37', [1.33, 1.37]], ['1,43 a 1,50', [1.43, 1.5]], ['1,66', [1.66]], ['1,78', [1.78]], ['1,85', [1.85]], ['2,00', [2]], ['2,20', [2.2]], ['2,35 a 2,39', [2.35, 2.39]], ['2,76', [2.76]]];
const formato = (near) => (FORMATOS.find((f) => f[1].includes(near)) || ['outro'])[0];

const MEDIDAS = [
  { id: 'formato', nome: 'Proporção de tela' },
  { id: 'sujeito', nome: 'Sujeito' },
  { id: 'lado', nome: 'Luz: lado' },
  { id: 'altura', nome: 'Luz: altura' },
  { id: 'fundo', nome: 'Fundo' },
  { id: 'chave', nome: 'Chave' },
  { id: 'tom', nome: 'Tom' }
];

// Resultado de analyzePixels -> as mesmas respostas que uma pessoa pode dar.
function resposta(r) {
  const s = r.subj, a = r.act;
  return {
    formato: formato(r.near),
    // caixa do sujeito em relação ao quadro inteiro, contando as barras
    sujeito: s ? { x: a.x + s.x * a.w, y: a.y + s.y * a.h, w: s.w * a.w, h: s.h * a.h } : null,
    lado: /esquerda/.test(r.dir) ? 'esquerda' : /direita/.test(r.dir) ? 'direita' : 'nenhum',
    altura: /cima/.test(r.dir) ? 'cima' : /baixo/.test(r.dir) ? 'baixo' : 'nenhuma',
    fundo: /claro/.test(r.bg) ? 'claro' : /escuro/.test(r.bg) ? 'escuro' : /parecido/.test(r.bg) ? 'parecido' : 'sem sujeito',
    chave: /baixa/.test(r.key) ? 'baixa' : /alta/.test(r.key) ? 'alta' : 'media',
    tom: r.warm
  };
}

// O ponto marcado precisa cair na caixa, e a caixa precisa estar centrada perto dele:
// sem a segunda regra, uma caixa enorme acertaria quase sempre.
function acertou(id, rotulo, pred) {
  if (id !== 'sujeito') return rotulo === pred;
  if (rotulo === 'nenhum' || !pred) return rotulo === 'nenhum' && !pred;
  const dentro = rotulo.x >= pred.x && rotulo.x <= pred.x + pred.w && rotulo.y >= pred.y && rotulo.y <= pred.y + pred.h;
  return dentro && Math.abs(pred.x + pred.w / 2 - rotulo.x) <= 0.2;
}

// Intervalo de Wilson de 95%: com poucos quadros, mostra o quanto o número pode variar.
function intervalo(ok, n) {
  if (!n) return [0, 0];
  const z = 1.96, p = ok / n, d = 1 + z * z / n, c = p + z * z / (2 * n), m = z * Math.sqrt(p * (1 - p) / n + z * z / (4 * n * n));
  return [Math.max(0, (c - m) / d), Math.min(1, (c + m) / d)];
}

// Quadros do mesmo filme ficam sempre no mesmo grupo. Cerca de 40% dos filmes vão para o teste,
// que não deve ser usado para ajustar o algoritmo.
function grupo(filme) {
  let h = 2166136261;
  for (const c of String(filme).trim().toLowerCase()) { h ^= c.codePointAt(0); h = Math.imul(h, 16777619); }
  h ^= h >>> 15; h = Math.imul(h, 2246822507); h ^= h >>> 13;
  return (h >>> 0) % 5 < 2 ? 'teste' : 'ajuste';
}

// itens: [{ filme, rotulo: {medida: valor}, pred }]. Medida sem rótulo ("não sei") fica fora da conta.
function medir(itens) {
  return MEDIDAS.map((m) => {
    const us = itens.filter((i) => i.pred && i.rotulo && i.rotulo[m.id] != null);
    const ok = us.filter((i) => acertou(m.id, i.rotulo[m.id], i.pred[m.id])).length;
    let base = null; const confusao = {};
    if (m.id !== 'sujeito') {
      const cont = {};
      us.forEach((i) => { const r = i.rotulo[m.id], p = i.pred[m.id]; cont[r] = (cont[r] || 0) + 1; (confusao[r] = confusao[r] || {})[p] = (confusao[r][p] || 0) + 1; });
      base = us.length ? Math.max(...Object.values(cont)) / us.length : null;
    }
    return { id: m.id, nome: m.nome, n: us.length, ok, acerto: us.length ? ok / us.length : null, base, faixa: intervalo(ok, us.length), confusao };
  });
}

const pc = (v) => (v == null ? '-' : Math.round(v * 100) + '%');
function tabela(itens) {
  const linhas = medir(itens).map((m) => `| ${m.nome} | ${m.n} | ${m.n ? '**' + pc(m.acerto) + '**' : '-'} | ${m.n ? pc(m.faixa[0]) + ' a ' + pc(m.faixa[1]) : '-'} | ${pc(m.base)} |`);
  return ['| Medida | Quadros | Acerto | Faixa provável (95%) | Chutar sempre o mais comum |', '|---|---|---|---|---|', ...linhas].join('\n');
}

return { FORMATOS, MEDIDAS, resposta, acertou, intervalo, grupo, medir, tabela, pc };
});
