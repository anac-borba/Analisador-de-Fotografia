import test from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, join } from 'node:path';
import * as pw from 'playwright-core';

const NAVEGADOR = process.env.NAVEGADOR ?? 'chromium';
const CHROMIUM = { executablePath: process.env.CHROME_PATH ?? '/usr/bin/google-chrome' };
const abrirNavegador = () => pw[NAVEGADOR].launch(NAVEGADOR === 'chromium' ? CHROMIUM : {});

const TIPOS = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.jpg': 'image/jpeg', '.png': 'image/png', '.svg': 'image/svg+xml', '.webmanifest': 'application/manifest+json', '.map': 'application/json' };
const servir = (pasta) => new Promise((ok) => {
  const s = createServer(async (req, res) => {
    const caminho = decodeURIComponent(new URL(req.url, 'http://x').pathname).replace(/\/$/, '/index.html');
    try { const corpo = await readFile(join(pasta, caminho)); res.writeHead(200, { 'content-type': TIPOS[extname(caminho)] ?? 'application/octet-stream' }); res.end(corpo); }
    catch { res.writeHead(404); res.end(); }
  }).listen(0, () => ok(s));
});

test('estima a lente de uma mesa renderizada no Blender com 32 mm em Super 35', async () => {
  const servidor = await servir('site');
  const b = await abrirNavegador();
  try {
    const p = await b.newPage({ bypassCSP: true, locale: 'pt-BR', viewport: { width: 1360, height: 900 } });
    await p.goto(`http://localhost:${servidor.address().port}/`);
    await p.waitForSelector('html[data-pronto]');
    await p.setInputFiles('#file', 'tests/fixtures/mesa-32mm.jpg');
    await p.waitForFunction(() => /2,39 : 1/.test(document.querySelector('#ar').textContent));
    await p.click('#estimarLente');
    const { cantos: [a, c, d, e] } = JSON.parse(await readFile('tests/fixtures/mesa-32mm.json', 'utf8'));
    const pontas = p.locator('#linhasLente button');
    for (const [i, alvo] of [a, c, e, d, a, e, c, d].entries()) {
      const area = await p.locator('#linhasLente').boundingBox(), ponta = await pontas.nth(i).boundingBox();
      await p.mouse.move(ponta.x + 16, ponta.y + 16); await p.mouse.down();
      await p.mouse.move(area.x + alvo[0] * area.width, area.y + alvo[1] * area.height, { steps: 3 }); await p.mouse.up();
    }
    if (process.env.FOTO) await p.screenshot({ path: process.env.FOTO });
    const texto = await p.textContent('#lenteValor'), s35 = Number(texto.match(/(\d+) mm em Super 35/)[1]);
    assert.ok(Math.abs(s35 - 32) <= 1, texto);
    const nova = p.context().waitForEvent('page');
    await p.click('#refazerPlano');
    await (await nova).close();
    const passado = await p.evaluate(() => JSON.parse(localStorage.getItem('lumiere:refazer')));
    assert.match(passado.imagem, /^data:image\/jpeg/);
    assert.ok(Math.abs(passado.proporcao - 2.39) < 0.03, `proporção ${passado.proporcao}`);
    assert.ok(Math.abs(passado.hfov - 42.5) < 2, `ângulo ${passado.hfov}`);
    await pontas.first().focus();
    for (let i = 0; i < 30; i++) await p.keyboard.press('Shift+ArrowUp');
    assert.notEqual(await p.textContent('#lenteValor'), texto);
  } finally { await b.close(); servidor.close(); }
});

test('analisa o quadro de exemplo, lê um trecho com 3 planos, gera o color script e salva no projeto', async () => {
  const servidor = await servir('site');
  const b = await abrirNavegador();
  try {
    const p = await b.newPage({ bypassCSP: true, locale: 'pt-BR' });
    const erros = [];
    p.on('pageerror', (e) => erros.push(e.message));
    if (NAVEGADOR !== 'chromium') p.on('console', (m) => console.log(NAVEGADOR, m.type(), m.text().slice(0, 300)));
    await p.goto(`http://localhost:${servidor.address().port}/`);
    await p.waitForSelector('html[data-pronto]');
    assert.match(await p.textContent('#ar'), /1,37 : 1/);
    await p.setInputFiles('#file', 'tests/fixtures/letterbox.jpg');
    await p.waitForFunction(() => /2,39 : 1/.test(document.querySelector('#ar').textContent));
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
    await p.click('#detectar');
    await p.waitForFunction(() => document.querySelector('#escala').textContent !== '—', null, { timeout: 60000 });
    assert.equal(await p.textContent('#escala'), 'Plano geral ou sem rosto');
    await p.setInputFiles('#file', 'tests/fixtures/com-som.webm');
    await p.waitForFunction(() => !document.querySelector('#ritmoCaixa').hidden && document.querySelectorAll('#shots button').length === 3, null, { timeout: 60000 });
    assert.match(await p.textContent('#rMedia'), /^2 s$/);
    const silencio = parseInt(await p.textContent('#rSilencio'));
    assert.ok(silencio > 25 && silencio < 42, `silêncio ${silencio}%`);
    assert.match(await p.textContent('#shots button:nth-child(2) span'), /silêncio/);
    const otio = p.waitForEvent('download');
    await p.click('#baixarOtio');
    let linha = ''; for await (const c of await (await otio).createReadStream()) linha += c;
    const tl = JSON.parse(linha);
    assert.equal(tl.OTIO_SCHEMA, 'Timeline.1');
    assert.equal(tl.tracks.children[0].children.length, 3);
    const edl = p.waitForEvent('download');
    await p.click('#baixarEdl');
    let texto = ''; for await (const c of await (await edl).createReadStream()) texto += c;
    assert.match(texto, /^TITLE: com-som/); assert.match(texto, /003  AX/);
    await p.selectOption('#compararCom', { index: 1 });
    assert.match(await p.textContent('#comparacao'), /mais devagar|mais rápido|parecido/);
    await p.click('#lm-idioma');
    assert.equal(await p.textContent('[data-t="proporcao"]'), 'Aspect ratio');
    assert.deepEqual(erros, []);
  } finally {
    await b.close();
    servidor.close();
  }
});

test('caderno: cria o filme de exemplo, liga um quadro do Analisador e exporta', async () => {
  const servidor = await servir('site');
  const b = await abrirNavegador();
  try {
    const p = await b.newPage({ bypassCSP: true, locale: 'pt-BR' });
    const erros = [];
    p.on('pageerror', (e) => erros.push(e.message));
    const base = `http://localhost:${servidor.address().port}/`;
    await p.goto(base + 'caderno.html');
    await p.waitForSelector('html[data-pronto]');
    assert.equal(await p.isVisible('#vazio'), true);
    await p.click('#exemplo');
    await p.waitForSelector('.filme:nth-child(2) h2');
    assert.deepEqual(await p.locator('.filme h2').allTextContents(), ['A Carruagem Fantasma', 'Morangos Silvestres']);
    assert.equal(await p.locator('.filme:first-child .abertura img').count(), 1);
    await p.click('#exemplo');
    await p.waitForTimeout(200);
    assert.equal(await p.locator('.filme').count(), 2);
    await p.goto(base);
    await p.waitForSelector('html[data-pronto]');
    await p.setInputFiles('#file', 'tests/fixtures/zip-half.exr');
    await p.waitForFunction(() => /EXR em/.test(document.querySelector('#srcnote').textContent));
    await p.goto(base);
    await p.waitForSelector('html[data-pronto]');
    await p.selectOption('#verExpo', 'falsaCor');
    assert.equal(await p.isVisible('#expo'), true);
    assert.equal(await p.locator('#zonasBarras i').count(), 11);
    await p.selectOption('#filmeProjeto', { index: 2 });
    await p.click('#salvar');
    await p.goto(base + 'caderno.html');
    await p.waitForSelector('.filme:nth-child(2) .quadros img');
    assert.match(await p.textContent('.filme:nth-child(2) .numeros'), /Quadros\s*1/);
    await p.fill('.filme:nth-child(2) textarea', 'A luz do verão nos sonhos.');
    await p.waitForTimeout(600);
    const projeto = JSON.parse(await p.evaluate(() => localStorage.getItem('lumiere:projeto')));
    assert.equal(projeto.filmes[1].notas, 'A luz do verão nos sonhos.');
    assert.equal(projeto.referencias[1].filme, projeto.filmes[1].id);
    await p.locator('.filme:nth-child(2) textarea').blur();
    await p.waitForTimeout(500);
    await p.setInputFiles('.filme:nth-child(2) [data-fotos]', 'docs/print.png');
    await p.waitForFunction(() => document.querySelectorAll('.filme:nth-child(2) .quadros img').length === 2);
    await p.click('.filme:nth-child(2) .quadros figure:nth-child(2) [data-abertura]');
    await p.waitForFunction(() => document.querySelector('.filme:nth-child(2) .abertura img').alt === 'print');
    p.once('dialog', (d) => d.accept());
    await p.click('.filme:nth-child(2) .quadros figure:nth-child(1) [data-tirar]');
    await p.waitForFunction(() => document.querySelectorAll('.filme:nth-child(2) .quadros img').length === 1);
    await p.click('[data-aba="sugestoes"]');
    await p.selectOption('#sPais', 'JP');
    assert.equal(await p.locator('#sugestoes li').count(), 4);
    await p.click('#sugestoes li:has-text("Rashomon") button');
    await p.click('[data-aba="comparar"]');
    await p.selectOption('#agrupar', 'pais');
    await p.waitForFunction(() => document.querySelectorAll('.grupo').length === 2);
    assert.deepEqual(await p.locator('.grupo h3').allTextContents(), ['Japão', 'Suécia']);
    await p.selectOption('#agrupar', 'decada');
    assert.deepEqual(await p.locator('.grupo h3').allTextContents(), ['anos 1920', 'anos 1950']);
    const [download] = await Promise.all([p.waitForEvent('download'), p.click('#baixarMd')]);
    assert.equal(download.suggestedFilename(), 'caderno-de-cinema.md');
    assert.deepEqual(erros, []);
  } finally {
    await b.close(); servidor.close();
  }
});

test('página de rotular: responde um quadro e vê o resultado, em português e em inglês', async () => {
  const servidor = await servir('site');
  const b = await abrirNavegador();
  try {
    for (const [locale, proximo, titulo, nada] of [['pt-BR', 'Ver resultado', '1 quadro, 1 filme', 'Não sei'], ['en-US', 'See results', '1 frame, 1 film', 'Not sure']]) {
      const p = await b.newPage({ locale }), erros = [];
      p.on('pageerror', (e) => erros.push(e.message));
      await p.goto(`http://localhost:${servidor.address().port}/rotular.html`);
      await p.evaluate(() => localStorage.clear());
      await p.setInputFiles('#arqs', 'tests/fixtures/mesa-32mm.jpg');
      await p.waitForSelector('#rot:visible', { timeout: 60000 });
      await p.fill('#filme', 'Persona');
      const botoes = p.locator('#form button', { hasText: nada });
      for (let i = 0; i < await botoes.count(); i++) await botoes.nth(i).click();
      assert.equal(await p.textContent('#prox'), proximo);
      await p.click('#prox');
      assert.equal(await p.textContent('#res h2'), titulo);
      assert.deepEqual(erros, []);
      await p.close();
    }
  } finally { await b.close(); servidor.close(); }
});

test('estrutura, comparação, parecidos, movimento, tensão, .otio, ficha e assinatura', { timeout: 180000 }, async () => {
  const servidor = await servir('site');
  const b = await abrirNavegador();
  try {
    const p = await b.newPage({ locale: 'pt-BR', viewport: { width: 1300, height: 900 } }), erros = [], url = `http://localhost:${servidor.address().port}/`;
    p.on('pageerror', (e) => erros.push(e.message));
    await p.goto(url);
    await p.waitForSelector('html[data-pronto]');
    assert.match(await p.textContent('#simetriaS'), /^\d+% do lado/);
    assert.match(await p.textContent('#harmonia'), /^Paleta/);
    await p.click('#salvar');
    await p.click('#compararQuadro');
    await p.setInputFiles('#file', 'tests/fixtures/letterbox.jpg');
    await p.waitForFunction(() => /letterbox/.test(document.querySelector('#title').textContent));
    assert.ok(await p.locator('#lado tr.muda').count() > 1);
    await p.click('#compararQuadro');
    assert.ok(!(await p.isVisible('#lado')));
    await p.click('#exemplos button >> nth=1');
    await p.click('#exemplos button >> nth=0');
    await p.waitForFunction(() => /Carruagem|carruagem|Quadro|quadro/.test(document.querySelector('#title').textContent));

    await p.setInputFiles('#file', 'tests/fixtures/tres-planos.webm');
    await p.waitForFunction(() => document.querySelectorAll('#shots button').length === 3, null, { timeout: 60000 });
    assert.doesNotMatch(await p.textContent('#shots'), /aproxima|afasta|câmera/, 'imagem lisa não dá movimento');
    assert.ok(await p.isVisible('#curvasSvg'));
    assert.match(await p.textContent('#curvasLegenda'), /Tensão/);
    const dur = await p.evaluate(() => document.getElementById('vid').duration), rt = (v) => ({ OTIO_SCHEMA: 'RationalTime.1', rate: 24, value: Math.round(v * 24) }), clip = (i, d) => ({ OTIO_SCHEMA: 'Clip.2', name: String(i), metadata: {}, effects: [], markers: [], enabled: true, media_references: {}, active_media_reference_key: 'DEFAULT_MEDIA', source_range: { OTIO_SCHEMA: 'TimeRange.1', start_time: rt(i * d), duration: rt(d) } });
    const otio = { OTIO_SCHEMA: 'Timeline.1', name: 'x', metadata: {}, global_start_time: null, tracks: { OTIO_SCHEMA: 'Stack.1', name: 'tracks', metadata: {}, effects: [], markers: [], enabled: true, source_range: null, children: [{ OTIO_SCHEMA: 'Track.1', kind: 'Video', name: 'V1', metadata: {}, effects: [], markers: [], enabled: true, source_range: null, children: [clip(0, dur / 2), clip(1, dur / 2)] }] } };
    await p.setInputFiles('#arquivoOtio', { name: 'corte.otio', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(otio)) });
    await p.waitForFunction(() => document.querySelectorAll('#shots button').length === 2, null, { timeout: 60000 });
    await p.waitForTimeout(500);
    await p.click('#salvar');
    const extras = await p.evaluate(() => JSON.parse(localStorage.getItem('lumiere:projeto')).extras.estudo);
    assert.equal(Object.keys(extras).length, 2);
    assert.ok(Object.values(extras).every((e) => e.harmonia && Number.isFinite(e.simetria)));

    await p.evaluate(() => {
      const q = JSON.parse(localStorage.getItem('lumiere:projeto')), filme = (id, titulo, diretor) => ({ id, titulo, diretor, ano: 1957, criadoEm: new Date().toISOString(), notas: 'A luz vem da janela e o silêncio segura a cena.' });
      q.filmes = [filme('f1', 'Filme Um', 'Ana'), filme('f2', 'Filme Dois', 'Bia')];
      q.analises = [1, 2].map((i) => ({ id: 'a' + i, filme: 'f' + i, nome: 'x', silencio: i * 0.3, ritmo: { planos: 4, duracaoMedia: i * 6, mediana: 5 } }));
      q.referencias[0].filme = 'f1';
      localStorage.setItem('lumiere:projeto', JSON.stringify(q));
    });
    await p.goto(url + 'caderno.html');
    await p.waitForSelector('html[data-pronto]');
    const baixa = p.waitForEvent('download');
    await p.click('[data-acao=ficha] >> nth=0');
    let pdf = ''; for await (const c of await (await baixa).createReadStream()) pdf += c.toString('latin1');
    assert.match(pdf, /^%PDF/); assert.match(pdf, /Filme (Um|Dois) \(1957|Filme (Um|Dois)/); assert.match(pdf, /A luz vem da janela/);
    await p.click('[data-aba=comparar]');
    await p.selectOption('#agrupar', 'diretor');
    assert.match(await p.textContent('#grupos'), /Planos 2x mais longos \(12 s\)/);
    assert.match(await p.textContent('#grupos'), /Mais silêncio \(60%\)/);
    assert.deepEqual(erros, []);
  } finally { await b.close(); servidor.close(); }
});

test('tour: passa pelos passos, fecha com Esc e não volta sozinho', async () => {
  const servidor = await servir('site');
  const b = await pw[NAVEGADOR].launch(NAVEGADOR === 'chromium' ? CHROMIUM : {});
  try {
    const p = await b.newPage({ locale: 'pt-BR', viewport: { width: 1280, height: 800 } }), erros = [];
    p.on('pageerror', (e) => erros.push(e.message));
    await p.goto(`http://localhost:${servidor.address().port}/`);
    await p.waitForSelector('html[data-pronto]');
    await p.click('#lm-ajuda');
    await p.waitForSelector('.lm-tour');
    const passos = Number((await p.textContent('.lm-tour small')).split('/')[1]), textos = new Set();
    for (let i = 0; i < passos; i++) {
      textos.add(await p.textContent('.lm-tour p'));
      assert.equal(await p.locator('.lm-alvo').count(), 1);
      const q = await p.locator('.lm-tour').boundingBox();
      assert.ok(q.x >= 0 && q.y >= 0 && q.x + q.width <= 1280 && q.y + q.height <= 800, `passo ${i + 1} fora da tela`);
      await p.click('[data-tour=proximo]');
    }
    assert.ok(passos >= 3 && textos.size === passos);
    assert.equal(await p.locator('.lm-tour, .lm-alvo').count(), 0);
    await p.click('#lm-ajuda');
    await p.keyboard.press('Escape');
    assert.equal(await p.locator('.lm-tour').count(), 0);
    assert.ok(await p.evaluate(() => Object.keys(localStorage).some((k) => k.startsWith('lumiere:tour:'))));
    assert.deepEqual(erros, []);
  } finally { await b.close(); servidor.close(); }
});
