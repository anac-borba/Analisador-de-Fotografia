'use strict';
// Uso: npm run eval            (lê eval/rotulos.json, exportado por rotular.html)
const fs = require('node:fs'), path = require('node:path');
const { grupo, tabela } = require('../avaliacao.js');
const arq = process.argv[2] || path.join(__dirname, 'rotulos.json');
if (!fs.existsSync(arq)) { console.error('Ainda não há rótulos. Rotule os quadros em rotular.html, exporte e salve em eval/rotulos.json.'); process.exit(1); }
const { quadros } = JSON.parse(fs.readFileSync(arq, 'utf8'));
for (const g of ['teste', 'ajuste']) {
  const itens = quadros.filter((q) => grupo(q.filme) === g);
  console.log(`\n### ${g === 'teste' ? 'Teste' : 'Ajuste'} (${itens.length} quadros, ${new Set(itens.map((q) => q.filme.trim().toLowerCase())).size} filmes)\n\n${tabela(itens)}`);
}
