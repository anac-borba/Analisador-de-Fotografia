import { build } from 'esbuild';
import { mkdirSync, rmSync, cpSync, readFileSync, writeFileSync, existsSync } from 'node:fs';
import { createHash } from 'node:crypto';

const SAIDA = 'site';
rmSync(SAIDA, { recursive: true, force: true });
mkdirSync(SAIDA);
const comum = { bundle: true, format: 'esm', target: 'es2020', minify: true, sourcemap: true, alias: { 'cor-cinema': './vendor/cor-cinema/index.ts' } };
await build({ ...comum, entryPoints: ['src/app.ts'], outfile: `${SAIDA}/app.js` });
await build({ ...comum, entryPoints: ['src/caderno.ts'], outfile: `${SAIDA}/caderno.js` });
writeFileSync(`${SAIDA}/caderno.css`, readFileSync('lumiere-ui/ui.css', 'utf8') + readFileSync('src/caderno.css', 'utf8'));
await build({ ...comum, format: 'iife', entryPoints: ['src/rotular.ts'], outfile: `${SAIDA}/rotular.js` });
writeFileSync(`${SAIDA}/app.css`, readFileSync('lumiere-ui/ui.css', 'utf8') + readFileSync('src/app.css', 'utf8'));
cpSync('vendor/face-api', `${SAIDA}/rostos`, { recursive: true });
for (const f of ['index.html', 'caderno.html', 'rotular.html', 'monitor.js', 'manifest.webmanifest', 'icone.svg', 'docs']) if (existsSync(f)) cpSync(f, `${SAIDA}/${f}`, { recursive: true });
const versao = createHash('sha1').update(readFileSync(`${SAIDA}/app.js`)).update(readFileSync(`${SAIDA}/app.css`)).update(readFileSync(`${SAIDA}/caderno.js`)).update(readFileSync(`${SAIDA}/caderno.css`)).digest('hex').slice(0, 10);
const arquivos = ['./', './index.html', './app.js', './app.css', './caderno.html', './caderno.js', './caderno.css', './monitor.js', './manifest.webmanifest', './icone.svg'];
writeFileSync(`${SAIDA}/sw.js`, readFileSync('lumiere-ui/sw-modelo.js', 'utf8').replace('NOME-VERSAO', `analisador-${versao}`).replace("['./', './index.html', './app.js', './app.css']", JSON.stringify(arquivos)));
console.log(`site pronto (${versao})`);
