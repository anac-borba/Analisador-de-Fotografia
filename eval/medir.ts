import fs from 'node:fs';
import { grupo, tabela } from '../src/avaliacao.ts';
const arq = process.argv[2] || new URL('./rotulos.json', import.meta.url).pathname;
if (!fs.existsSync(arq)) { console.error('Ainda não há rótulos. Rotule os quadros em rotular.html, exporte e salve em eval/rotulos.json.'); process.exit(1); }
const { quadros } = JSON.parse(fs.readFileSync(arq, 'utf8'));
for (const g of ['teste', 'ajuste']) {
  const itens = quadros.filter((q) => grupo(q.filme) === g);
  console.log(`\n### ${g === 'teste' ? 'Teste' : 'Ajuste'} (${itens.length} quadros, ${new Set(itens.map((q) => q.filme.trim().toLowerCase())).size} filmes)\n\n${tabela(itens)}`);
}
