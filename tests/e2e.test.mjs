import test from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, join } from 'node:path';
import { chromium } from 'playwright-core';

const TIPOS = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.jpg': 'image/jpeg', '.png': 'image/png', '.svg': 'image/svg+xml', '.webmanifest': 'application/manifest+json', '.map': 'application/json' };
const servir = (pasta) => new Promise((ok) => {
  const s = createServer(async (req, res) => {
    const caminho = decodeURIComponent(new URL(req.url, 'http://x').pathname).replace(/\/$/, '/index.html');
    try { const corpo = await readFile(join(pasta, caminho)); res.writeHead(200, { 'content-type': TIPOS[extname(caminho)] ?? 'application/octet-stream' }); res.end(corpo); }
    catch { res.writeHead(404); res.end(); }
  }).listen(0, () => ok(s));
});

test('analisa o quadro de exemplo, lê um trecho com 3 planos, gera o color script e salva no projeto', async () => {
  const servidor = await servir('site');
  const b = await chromium.launch({ executablePath: process.env.CHROME_PATH ?? '/usr/bin/google-chrome' });
  try {
    const p = await b.newPage({ locale: 'pt-BR' });
    const erros = [];
    p.on('pageerror', (e) => erros.push(e.message));
    await p.goto(`http://localhost:${servidor.address().port}/`);
    await p.waitForSelector('html[data-pronto]');
    assert.match(await p.textContent('#ar'), /2,39 : 1/);
    assert.equal(await p.textContent('#comp'), 'Regra dos terços');
    await p.setInputFiles('#file', 'tests/fixtures/tres-planos.webm');
    await p.waitForFunction(() => document.querySelectorAll('#roteiro button').length > 0, null, { timeout: 60000 });
    assert.equal(await p.locator('#roteiro button').count(), 3);
    await p.waitForFunction(() => document.querySelectorAll('#shots button').length === 3, null, { timeout: 30000 });
    await p.click('#salvar');
    const projeto = JSON.parse(await p.evaluate(() => localStorage.getItem('lumiere:projeto')));
    assert.equal(projeto.analises.length, 1);
    assert.equal(projeto.analises[0].faixaDeCor.length, 3);
    assert.equal(projeto.referencias[0].origem, 'analisador');
    await p.click('#lm-idioma');
    assert.equal(await p.textContent('[data-t="proporcao"]'), 'Aspect ratio');
    assert.deepEqual(erros, []);
  } finally {
    await b.close();
    servidor.close();
  }
});
