import { fromOtio, readExr, criarConversao, toOtio, toEdl, addToProject, novoId, exposureStats, falseColor, zone, luma, rhythmStats, compareRhythm, analyzeAudio, silenceIn, type AnaliseDeAudio } from 'cor-cinema';
import { carregarDetector, escalaDoQuadro, distribuicao, ESCALAS, CORES_ESCALA, type Escala, type Rosto } from './escala';
import { esc, imagem, iniciar, t, idiomaAtual, avisar, baixar, obterProjeto, atualizarProjeto, aoMudarProjeto, planoDoEndereco, miniatura } from '../lumiere-ui/ui';
import { criarTour } from '../lumiere-ui/tour';
import { analyzePixels, detectCuts, histDiff, pixDiff } from './analise';
import { criarLinhas } from './linhas';
import { distancia, harmonia, impressao, pesoVisual, pontoDeFuga, simetria, type Harmonia } from './estrutura';
import { classificar, medirPasso, type Movimento } from './movimento';
import { curvas } from './tensao';
import { TEXTOS, traduzirAnalise } from './textos';

type Analise = ReturnType<typeof analyzePixels> & { shot?: { n: number; start: number; end: number } };
interface Plano { k: number; start: number; end: number; thumb?: string; cor?: string; escala?: Escala; silencio?: number; movimento?: Movimento }

const $ = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as T;
const view = $<HTMLCanvasElement>('view');
const vctx = view.getContext('2d', { willReadFrequently: true })!;
const fmt = (n: number, d = 1) => n.toLocaleString(idiomaAtual() === 'pt' ? 'pt-BR' : 'en-US', { maximumFractionDigits: d, minimumFractionDigits: 0 });
const tc = (s: number) => Math.floor(s / 60) + ':' + String(Math.floor(s % 60)).padStart(2, '0');
const tr = (s: string) => traduzirAnalise(s, idiomaAtual());

let ultima: Analise | null = null;
let nomeArquivo = '';
let tipo: 'exemplo' | 'print' | 'trecho' = 'exemplo';
let planos: Plano[] = [];
let coresAmostra: string[] = [];
let duracao = 0;
let audio: AnaliseDeAudio | null = null;
let luzes: number[] = [], mexe: number[] = [], amostras: Float32Array[] = [], passoDaAmostra = 0;
const LIMITE = 1800;
const BASE_ROSTOS = new URL('./rostos/', location.href).href;

iniciar({ ferramenta: 'analisador', titulo: { pt: 'Analisador de fotografia', en: 'Cinematography analyzer' }, textos: TEXTOS, offline: './sw.js', aoTrocarIdioma: () => { atualizarTitulo(); montarExemplos(); if (ultima) mostrar(ultima); desenharRoteiro(); mostrarRitmo(); mostrarEstrutura(); mostrarLado(); atualizarRotulos(); linhasDaLente.mostrar(medindoLente); mostrarLente(); } });
criarTour('analisador', [
  { alvo: '#drop,#stage', pt: 'Solte aqui um quadro ou um vídeo de filme.', en: 'Drop a film frame or video here.' },
  { alvo: '#exemplos', pt: 'Ou comece por um destes quadros.', en: 'Or start from one of these frames.' },
  { alvo: '.instr,aside,#ar', pt: 'Proporção, composição, luz e paleta aparecem aqui, com a conta por trás de cada uma.', en: 'Aspect ratio, composition, light and palette show up here, with the math behind each one.' },
]);

function analisar(srcW: number, srcH: number, rostos: Rosto[] = []): Analise {
  const W = Math.min(320, srcW), H = Math.max(1, Math.round((srcH * W) / srcW));
  const c = document.createElement('canvas'); c.width = W; c.height = H;
  const cx = c.getContext('2d', { willReadFrequently: true })!;
  cx.drawImage(view, 0, 0, W, H);
  return analyzePixels(cx.getImageData(0, 0, W, H).data, W, H, srcW, srcH, rostos);
}

function mostrar(r: Analise) {
  ultima = r;
  const ok = Math.abs(r.near - r.ratio) / r.near < 0.03;
  $('ar').textContent = (ok ? fmt(r.near, 2) : fmt(r.ratio, 2)) + ' : 1';
  $('ars').textContent = r.bars ? t('barras', { p: fmt(r.srcW / r.srcH, 2) }) : t('semBarras', { w: r.srcW, h: r.srcH });
  $('comp').textContent = tr(r.comp); $('comps').textContent = tr(r.compS);
  $('key').textContent = tr(r.key); $('keys').textContent = t('mediana', { m: Math.round(r.med * 100), s: fmt(r.stops) });
  $('temp').textContent = (r.cct ? t('corMedia', { k: r.cct.toLocaleString() }) + ' · ' : '') + t('tom', { t: tr(r.warm) });
  $('pal').innerHTML = r.palette.map((p: { share: number; hex: string }) => `<div style="flex:${p.share};background:${p.hex}" title="${p.hex}"></div>`).join('');
  $('palt').innerHTML = r.palette.map((p: { share: number; hex: string }, i: number) => `<span style="flex:${p.share}">${p.share > 0.08 ? p.hex + (i ? '' : ' ' + Math.round(p.share * 100) + '%') : ''}</span>`).join('');
  Object.assign($('ov').style, { left: r.act.x * 100 + '%', top: r.act.y * 100 + '%', width: r.act.w * 100 + '%', height: r.act.h * 100 + '%' });
  const box = $('box');
  if (r.subj) {
    Object.assign(box.style, { display: 'block', left: r.subj.x * 100 + '%', top: r.subj.y * 100 + '%', width: r.subj.w * 100 + '%', height: r.subj.h * 100 + '%' });
    $('boxl').textContent = t('sujeito').toUpperCase() + ' · ' + tr(r.compS.split(',')[0].replace('sujeito ', ''));
  } else box.style.display = 'none';
  const lbt = $('lbt');
  if (r.bars && r.act.y > 0.04) { lbt.style.top = '0'; lbt.style.height = r.act.y * 100 + '%'; lbt.textContent = 'letterbox · ' + fmt(ok ? r.near : r.ratio, 2) + ':1'; }
  else lbt.textContent = '';
  $('ldir').textContent = tr(r.dir);
  $('lrat').textContent = r.ratioL ? '≈ ' + fmt(Math.round(r.ratioL * 2) / 2) + ' : 1' : '—';
  $('lrange').textContent = fmt(r.stops) + ' stops'; $('lbg').textContent = tr(r.bg);
  const plana = !r.dir.startsWith('Da '), ang = r.dx > 0 ? Math.PI : 0;
  const lx = 130 + Math.cos(ang) * 95, ly = 96 + Math.sin(ang) * 70, ex = 130 + Math.cos(ang) * 22, ey = 96 + Math.sin(ang) * 22;
  const fx = plana ? 130 : lx, fy = plana ? 34 : ly;
  const at = (id: string, k: string, v: number) => $(id).setAttribute(k, String(v));
  at('lline', 'x1', fx); at('lline', 'y1', fy); at('lline', 'x2', plana ? 130 : ex); at('lline', 'y2', plana ? 74 : ey);
  at('ldot', 'cx', fx); at('ldot', 'cy', fy);
  if (plana) { at('ltxt', 'x', 180); at('ltxt', 'y', 38); } else { at('ltxt', 'x', Math.min(230, Math.max(30, fx))); at('ltxt', 'y', fy < 40 ? fy + 26 : fy - 16); }
  const hm = Math.max(...r.hist);
  $('hist').innerHTML = r.hist.map((v: number, i: number) => `<i class="${i === 0 || i === 47 ? 'c' : ''}" style="height:${Math.max(2, (v / hm) * 100)}%"></i>`).join('');
  $('clip').textContent = t('cortados', { p: Math.round(r.crushed * 100), e: Math.round(r.clipped * 100) });
  ($('salvar') as HTMLButtonElement).disabled = false;
}

let expoAtual: ReturnType<typeof exposureStats> | null = null;
const ROMANOS = ['0', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X'];

function analisarExposicao() {
  const r = ultima, g = view.getContext('2d')!;
  const x = r ? Math.round(r.act.x * view.width) : 0, y = r ? Math.round(r.act.y * view.height) : 0;
  const w = r ? Math.max(1, Math.round(r.act.w * view.width)) : view.width, h = r ? Math.max(1, Math.round(r.act.h * view.height)) : view.height;
  expoAtual = exposureStats(g.getImageData(x, y, w, h).data, 3);
  const max = Math.max(...expoAtual.zonas, 0.001);
  $('zonasBarras').innerHTML = expoAtual.zonas.map((z, i) => `<i data-z="${ROMANOS[i]}" style="height:${(z / max) * 100}%;opacity:${0.35 + (i / 10) * 0.65}"></i>`).join('');
  $('zonasTexto').textContent = t('zonasResumo', { c: Math.round(expoAtual.contraste * 100), b: fmt(expoAtual.cortadoBaixo * 100, 1), a: fmt(expoAtual.cortadoAlto * 100, 1) });
  desenharExposicao();
}

function desenharExposicao() {
  const modo = $<HTMLSelectElement>('verExpo').value, c = $<HTMLCanvasElement>('expo');
  c.hidden = !modo;
  if (!modo) return;
  c.width = view.width; c.height = view.height;
  const src = view.getContext('2d')!.getImageData(0, 0, view.width, view.height), d = src.data;
  for (let i = 0; i < d.length; i += 4) {
    const y = luma(d[i] / 255, d[i + 1] / 255, d[i + 2] / 255);
    if (modo === 'zonas') { const v = (zone(y) / 10) * 255; d[i] = d[i + 1] = d[i + 2] = v; continue; }
    const f = falseColor(y);
    if (f.cor[0] + f.cor[1] + f.cor[2] === 0) { const v = y * 230; d[i] = d[i + 1] = d[i + 2] = v; } else { d[i] = f.cor[0]; d[i + 1] = f.cor[1]; d[i + 2] = f.cor[2]; }
  }
  c.getContext('2d')!.putImageData(src, 0, 0);
}

const linhasDaLente = criarLinhas($('stage'), (l, p) => t('ponta', { l, p }), () => mostrarLente());
let medindoLente = false;
function mostrarLente() {
  $('estimarLente').textContent = t(medindoLente ? 'lenteFechar' : 'lenteEstimar');
  $('estimarLente').setAttribute('aria-pressed', String(medindoLente));
  if (!medindoLente || !ultima) { $('lenteValor').textContent = '—'; $('lenteTexto').textContent = t('lenteDica'); return; }
  const r = linhasDaLente.medir(view.width, view.height, ultima.act);
  if (typeof r === 'string') { $('lenteValor').textContent = '—'; $('lenteTexto').textContent = t('lente-' + r); return; }
  $('lenteValor').textContent = t('lenteValor', { f: Math.round(r.fullFrame), s: Math.round(r.super35) });
  $('lenteTexto').textContent = t('lenteFaixa', { a: Math.round(r.faixa[0]), b: Math.round(r.faixa[1]), h: Math.round(r.hfov) });
}
$('estimarLente').addEventListener('click', () => { medindoLente = !medindoLente; linhasDaLente.mostrar(medindoLente); $('ov').hidden = medindoLente; if (medindoLente) $('stage').scrollIntoView({ block: 'nearest' }); mostrarLente(); });

$('refazerPlano').addEventListener('click', (e) => {
  if (!ultima) { e.preventDefault(); return; }
  const a = ultima.act, x = Math.round(a.x * view.width), y = Math.round(a.y * view.height), w = Math.max(1, Math.round(a.w * view.width)), h = Math.max(1, Math.round(a.h * view.height));
  const corte = document.createElement('canvas');
  corte.width = w; corte.height = h;
  corte.getContext('2d')!.drawImage(view, x, y, w, h, 0, 0, w, h);
  const lente = medindoLente && (linhasDaLente.mexidas() || tipo === 'exemplo') ? linhasDaLente.medir(view.width, view.height, a) : null;
  try { localStorage.setItem('lumiere:refazer', JSON.stringify({ imagem: miniatura(corte, w, h, 960), proporcao: w / h, hfov: lente && typeof lente !== 'string' ? lente.hfov : null, quando: Date.now() })); }
  catch { e.preventDefault(); avisar(t('refazerFalhou')); }
});

interface Ficha { imagem: string; nome: string; linhas: [string, string][]; paleta: string[] }
let estrutura: { simetria: number; peso: number; fuga: { x: number; y: number } | null; harmonia: Harmonia } | null = null, guardada: Ficha | null = null, vendoFuga = false;

function recorteAtivo(largura: number): ImageData {
  const a = ultima!.act, w = Math.max(1, a.w * view.width), h = Math.max(1, a.h * view.height), c = document.createElement('canvas');
  c.width = largura; c.height = Math.max(8, Math.round((largura * h) / w));
  const g = c.getContext('2d', { willReadFrequently: true })!;
  g.imageSmoothingQuality = 'high';
  g.drawImage(view, a.x * view.width, a.y * view.height, w, h, 0, 0, c.width, c.height);
  return g.getImageData(0, 0, c.width, c.height);
}

function medirEstrutura() {
  const im = recorteAtivo(200);
  estrutura = { simetria: simetria(im), peso: pesoVisual(im), fuga: pontoDeFuga(im), harmonia: harmonia(ultima!.palette).tipo };
  mostrarEstrutura(); mostrarLado(); void mostrarParecidos(impressao(recorteAtivo(80)));
}
const nivelDaSimetria = (s: number) => (s > 0.75 ? 'alta' : s > 0.5 ? 'media' : 'baixa'), ladoDoPeso = (p: number) => (p < -0.14 ? 'esq' : p > 0.14 ? 'dir' : 'meio');

function mostrarEstrutura() {
  const e = estrutura;
  if (!e) return;
  $('simetria').textContent = t('sim-' + nivelDaSimetria(e.simetria));
  $('simetriaS').textContent = t('simetriaP', { p: Math.round(e.simetria * 100) });
  $('peso').textContent = t('peso-' + ladoDoPeso(e.peso));
  $('pesoPonto').style.left = `${50 + Math.max(-1, Math.min(1, e.peso * 1.6)) * 46}%`;
  $('fugaV').textContent = e.fuga ? t('fugaTem', { onde: t('fuga-' + (e.fuga.x < 0.4 ? 'esq' : e.fuga.x > 0.6 ? 'dir' : 'meio')) }) : t('fugaNao');
  $('verFuga').hidden = !e.fuga;
  $('verFuga').setAttribute('aria-pressed', String(vendoFuga));
  const s = $('fuga') as unknown as SVGElement;
  s.toggleAttribute('hidden', !e.fuga || !vendoFuga);
  if (e.fuga) { const x = e.fuga.x * 100, y = e.fuga.y * 100; s.innerHTML = Array.from({ length: 16 }, (_, i) => { const a = (i * Math.PI) / 8 + 0.1; return `<line x1="${x}" y1="${y}" x2="${x + Math.cos(a) * 300}" y2="${y + Math.sin(a) * 300}"/>`; }).join(''); }
  $('harmonia').textContent = t('har-' + e.harmonia);
}
$('verFuga').addEventListener('click', () => { vendoFuga = !vendoFuga; mostrarEstrutura(); });

function fichaAtual(): Ficha {
  const r = ultima!, e = estrutura!, c = document.createElement('canvas'), k = Math.min(1, 640 / view.width);
  c.width = Math.round(view.width * k); c.height = Math.round(view.height * k);
  c.getContext('2d')!.drawImage(view, 0, 0, c.width, c.height);
  return {
    imagem: c.toDataURL('image/jpeg', 0.85), nome: $('title').textContent + (r.shot ? ` · ${t('plano', { n: r.shot.n })}` : ''), paleta: r.palette.map((p: { hex: string }) => p.hex),
    linhas: [
      [t('proporcao'), $('ar').textContent!], [t('composicao'), tr(r.comp)], [t('simetria'), `${t('sim-' + nivelDaSimetria(e.simetria))}, ${Math.round(e.simetria * 100)}%`], [t('peso'), t('peso-' + ladoDoPeso(e.peso))],
      [t('exposicao'), `${tr(r.key)}, ${Math.round(r.med * 100)}%`], [t('faixa'), `${fmt(r.stops)} stops`], [t('direcao'), tr(r.dir)], [t('razao'), r.ratioL ? `≈ ${fmt(Math.round(r.ratioL * 2) / 2)} : 1` : '—'], [t('fundo'), tr(r.bg)], [t('fichaTom'), tr(r.warm)],
    ],
  };
}
function mostrarLado() {
  const b = $('compararQuadro'), caixa = $('lado');
  b.textContent = t(guardada ? 'compararFixo' : 'compararQuadro');
  b.setAttribute('aria-pressed', String(!!guardada));
  caixa.hidden = !guardada || !estrutura;
  if (!guardada || !estrutura || !ultima) return;
  const agora = fichaAtual(), faixa = (p: string[]) => `<div class="tons">${p.map((c) => `<i style="background:${esc(c)}"></i>`).join('')}</div>`;
  caixa.innerHTML = `<table><thead><tr><td></td>${[[guardada, t('guardado')], [agora, t('este')]].map(([f, r]) => `<th scope="col"><img src="${imagem((f as Ficha).imagem)}" alt=""><span>${r}: ${esc((f as Ficha).nome)}</span>${faixa((f as Ficha).paleta)}</th>`).join('')}</tr></thead><tbody>${agora.linhas.map(([k, v], i) => `<tr class="${v !== guardada!.linhas[i][1] ? 'muda' : ''}"><th scope="row">${k}</th><td>${esc(guardada!.linhas[i][1])}</td><td>${esc(v)}</td></tr>`).join('')}</tbody></table>`;
}
$('compararQuadro').addEventListener('click', () => {
  if (!ultima) return;
  guardada = guardada ? null : fichaAtual();
  if (guardada) avisar(t('compararDica2'));
  mostrarLado();
});

const impressoes = new Map<string, number[] | null>();
let pedidoParecidos = 0;
async function impressaoDe(id: string, src: string) {
  if (impressoes.has(id)) return impressoes.get(id)!;
  const im = new Image(); im.src = imagem(src);
  const ok = await im.decode().then(() => true).catch(() => false);
  let r: number[] | null = null;
  if (ok) {
    const c = document.createElement('canvas'); c.width = 80; c.height = Math.max(8, Math.round((80 * im.naturalHeight) / im.naturalWidth));
    const g = c.getContext('2d', { willReadFrequently: true })!; g.drawImage(im, 0, 0, c.width, c.height);
    r = impressao(g.getImageData(0, 0, c.width, c.height));
  }
  impressoes.set(id, r);
  return r;
}
async function mostrarParecidos(agora: number[]) {
  const meu = ++pedidoParecidos, p = obterProjeto(), achados: { nome: string; imagem: string; d: number }[] = [];
  for (const r of p.referencias) {
    const i = await impressaoDe(r.id, r.imagem);
    if (meu !== pedidoParecidos) return;
    const d = i ? distancia(agora, i) : 99;
    if (d > 2 && d < 20) { const f = p.filmes?.find((x) => x.id === r.filme); achados.push({ nome: f ? `${f.titulo}, ${r.nome}` : r.nome, imagem: r.imagem, d }); }
  }
  const melhores = achados.sort((a, b) => a.d - b.d).slice(0, 4);
  $('parecidosCaixa').hidden = !melhores.length;
  $('parecidos').innerHTML = melhores.map((m) => `<figure><img src="${imagem(m.imagem)}" alt=""><figcaption>${esc(t('parecidoN', { n: m.nome, p: Math.round(100 - m.d * 2.5) }))}</figcaption></figure>`).join('');
}

const analisarVisor = () => { linhasDaLente.recomecar(); $('stage').style.setProperty('--ar', String(view.width / view.height)); mostrar(analisar(view.width, view.height)); analisarExposicao(); mostrarLente(); medirEstrutura(); };

function atualizarTitulo() {
  $('eyebrow').textContent = `${t('titulo-ferramenta')} · ${t('tipo-' + tipo)}`;
  $('title').textContent = tipo === 'exemplo' ? t('quadroExemplo') : nomeArquivo;
}

const EXEMPLOS = [
  { capa: 'quadro', nome: 'exQuadro' }, { capa: 'lampiao', nome: 'exLampiao' }, { capa: 'moinho', nome: 'exMoinho' }, { capa: 'mar', nome: 'exMar', video: 'exemplos/mar.webm' },
] as const;

function montarExemplos() {
  $('exemplos').setAttribute('aria-label', t('exemplos'));
  $('exemplos').replaceChildren(...EXEMPLOS.map((e) => {
    const b = document.createElement('button'), img = new Image();
    b.type = 'button'; b.title = t(e.nome); b.setAttribute('aria-label', t(e.nome));
    img.src = `exemplos/${e.capa}.jpg`; img.alt = ''; img.loading = 'lazy'; b.append(img);
    b.onclick = () => ('video' in e ? abrirCena(e.video, t(e.nome)) : mostrarExemplo(e.capa));
    return b;
  }));
}

async function abrirCena(url: string, nome: string) {
  const r = await fetch(url).catch(() => null);
  if (!r?.ok) { $('srcnote').textContent = t('erroImagem'); return; }
  await abrirVideo(new File([await r.blob()], `${nome}.webm`, { type: 'video/webm' }));
  $('srcnote').textContent = t('notaExemplo');
}

function mostrarExemplo(capa: string) {
  trabalho++; tipo = 'exemplo'; vid.pause();
  $('video').classList.remove('on'); planos = []; coresAmostra = []; limparRostos(); $('escala').textContent = '—';
  void desenharExemplo(capa);
}

async function desenharExemplo(capa = 'quadro') {
  const img = new Image();
  img.src = `exemplos/${capa}.jpg`;
  await img.decode().catch(() => undefined);
  if (tipo !== 'exemplo') return;
  view.width = img.naturalWidth || 1280; view.height = img.naturalHeight || 720;
  if (img.naturalWidth) vctx.drawImage(img, 0, 0);
  tipo = 'exemplo'; atualizarTitulo();
  $('srcnote').textContent = t('notaExemplo');
  analisarVisor();
}

function definirNome(n: string, k: 'print' | 'trecho') { nomeArquivo = n.replace(/\.[^.]+$/, ''); tipo = k; atualizarTitulo(); }

function abrirImagem(f: File) {
  const url = URL.createObjectURL(f), img = new Image();
  img.onload = () => {
    const s = Math.min(1, 1600 / img.naturalWidth);
    view.width = Math.round(img.naturalWidth * s); view.height = Math.round(img.naturalHeight * s);
    vctx.drawImage(img, 0, 0, view.width, view.height); URL.revokeObjectURL(url);
    $('video').classList.remove('on'); planos = []; coresAmostra = []; limparRostos(); $('escala').textContent = '—';
    definirNome(f.name, 'print'); $('srcnote').textContent = t('notaLocal');
    analisarVisor();
  };
  img.onerror = () => { $('srcnote').textContent = t('erroImagem'); };
  img.src = url;
}

const vid = $<HTMLVideoElement>('vid');
let trabalho = 0;
const SAFARI = /^((?!chrome|android|crios|fxios).)*safari/i.test(navigator.userAgent);
/** O Safari avisa que chegou ao ponto antes de trocar o quadro. Sem esta espera, o desenho sai com o quadro anterior. */
const quadroNovo = (v: HTMLVideoElement) => {
  if (!SAFARI || !('requestVideoFrameCallback' in v)) return Promise.resolve();
  return new Promise<void>((ok) => { const fim = setTimeout(ok, 400); v.requestVideoFrameCallback(() => { clearTimeout(fim); ok(); }); });
};
const buscar = (s: number) => new Promise<void>((ok) => {
  const quadro = quadroNovo(vid);
  const feito = () => {
    if (vid.readyState < 2) { vid.addEventListener('loadeddata', feito, { once: true }); return; }
    vid.removeEventListener('seeked', feito); clearTimeout(limite); quadro.then(ok);
  };
  const limite = setTimeout(() => { vid.removeEventListener('seeked', feito); vid.removeEventListener('loadeddata', feito); ok(); }, 3000);
  vid.addEventListener('seeked', feito); vid.currentTime = s;
});
function capturar(maxW: number) { const s = Math.min(1, maxW / vid.videoWidth); view.width = Math.round(vid.videoWidth * s); view.height = Math.round(vid.videoHeight * s); vctx.drawImage(vid, 0, 0, view.width, view.height); }

async function abrirVideo(f: File) {
  const meu = ++trabalho; planos = []; coresAmostra = []; audio = null; amostras = []; mexe = [];
  $('ritmoCaixa').hidden = true; $('som').hidden = true; $('escalas').hidden = true; limparRostos();
  const lendoAudio = f.size < 700e6 ? lerAudio(f) : Promise.resolve(null);
  definirNome(f.name, 'trecho'); $('video').classList.add('on'); $('shots').innerHTML = ''; $('vstat').textContent = ''; $('roteiro').innerHTML = '';
  $('srcnote').textContent = t('notaLocal');
  vid.src = URL.createObjectURL(f);
  try { await new Promise((ok, erro) => { vid.onloadeddata = ok; vid.onerror = erro; }); }
  catch { $('vinfo').textContent = t('erroVideo'); return; }
  duracao = Math.min(vid.duration || 0, LIMITE);
  const passo = Math.max(0.2, duracao <= 180 ? duracao / 600 : duracao / 1800), n = Math.max(2, Math.floor(duracao / passo));
  $('vinfo').textContent = tc(vid.duration) + (vid.duration > LIMITE ? ' · ' + t('trintaMinutos') : '') + ' · ' + vid.videoWidth + '×' + vid.videoHeight;
  const sc = document.createElement('canvas'); sc.width = 64; sc.height = 36;
  const sx = sc.getContext('2d', { willReadFrequently: true })!;
  const barc = $<HTMLCanvasElement>('barc'); barc.width = n;
  const bx = barc.getContext('2d')!;
  $('bar').querySelectorAll('.cut,.sel').forEach((e) => e.remove());
  $('prog').style.visibility = 'visible';
  let anterior: Float32Array | null = null, anteriorPx: Uint8ClampedArray | null = null;
  const diffs: number[] = [], pix: number[] = [], tempos: number[] = [], luz: number[] = [];
  for (let k = 0; k < n; k++) {
    if (meu !== trabalho) return;
    const s = k * passo; await buscar(Math.min(s + passo / 2, duracao)); sx.drawImage(vid, 0, 0, 64, 36);
    const d = sx.getImageData(0, 0, 64, 36).data, h = new Float32Array(64);
    let r = 0, g = 0, b = 0;
    for (let i = 0; i < d.length; i += 4) { r += d[i]; g += d[i + 1]; b += d[i + 2]; h[(d[i] >> 6) * 16 + (d[i + 1] >> 6) * 4 + (d[i + 2] >> 6)]++; }
    const m = d.length / 4, cor = `rgb(${(r / m) | 0},${(g / m) | 0},${(b / m) | 0})`;
    coresAmostra.push(cor);
    bx.fillStyle = cor; bx.fillRect(k, 0, 1, 1);
    diffs.push(anterior ? histDiff(h, anterior, m) : 0); pix.push(anteriorPx ? pixDiff(d, anteriorPx) : 0); tempos.push(s); luz.push((0.2126 * r + 0.7152 * g + 0.0722 * b) / m / 255);
    anterior = h; anteriorPx = d;
    amostras.push(claridadeDe(d));
    if (k % 4 === 0) { ($('prog').firstElementChild as HTMLElement).style.width = (k / n) * 100 + '%'; $('vstat').textContent = t('lendo', { p: Math.round((k / n) * 100) }); }
  }
  luzes = luz; mexe = pix; passoDaAmostra = passo;
  planos = detectCuts(diffs, tempos, duracao, pix, luz);
  await montarPlanos(meu, lendoAudio);
}

function claridadeDe(d: Uint8ClampedArray) { const o = new Float32Array(d.length / 4); for (let i = 0; i < o.length; i++) o[i] = (0.2126 * d[i * 4] + 0.7152 * d[i * 4 + 1] + 0.0722 * d[i * 4 + 2]) / 255; return o; }

async function movimentoDo(p: Plano, fim: number): Promise<Movimento | undefined> {
  const W = 64, H = 36;
  if (passoDaAmostra <= 0.34) {
    const am = amostras.slice(p.k + 1, fim);
    return classificar(am.slice(1).map((a, i) => medirPasso(am[i], a, W, H))).tipo;
  }
  const c = document.createElement('canvas'); c.width = W; c.height = H;
  const g = c.getContext('2d', { willReadFrequently: true })!, dur = p.end - p.start, n = Math.min(6, Math.floor(dur / 0.2)), ini = (p.start + p.end) / 2 - (n * 0.2) / 2, am: Float32Array[] = [];
  for (let i = 0; i < n; i++) { await buscar(ini + i * 0.2); g.drawImage(vid, 0, 0, W, H); am.push(claridadeDe(g.getImageData(0, 0, W, H).data)); }
  return classificar(am.slice(1).map((a, i) => medirPasso(am[i], a, W, H)), Math.max(1, dur / (n * 0.2))).tipo;
}

/** Daqui em diante os planos podem vir dos cortes achados ou de uma linha do tempo importada. */
async function montarPlanos(meu: number, lendoAudio: Promise<AnaliseDeAudio | null>) {
  const n = coresAmostra.length;
  $('bar').querySelectorAll('.cut,.sel').forEach((e) => e.remove());
  $('shots').innerHTML = '';
  planos.forEach((p, i) => {
    const fim = i + 1 < planos.length ? planos[i + 1].k : n;
    p.cor = media(coresAmostra.slice(p.k, Math.max(p.k + 1, fim)));
  });
  planos.slice(1).forEach(({ k }) => { const e = document.createElement('div'); e.className = 'cut'; e.style.left = (k / n) * 100 + '%'; $('bar').appendChild(e); });
  $('vstat').textContent = t('planos', { n: planos.length, m: fmt(duracao / planos.length) });
  $('prog').style.visibility = 'hidden';
  desenharRoteiro();
  audio = await lendoAudio;
  if (meu !== trabalho) return;
  planos.forEach((p) => { p.silencio = audio ? silenceIn(audio, { inicio: p.start, fim: p.end }) : undefined; });
  desenharSom(); mostrarRitmo();
  const tcv = document.createElement('canvas'); tcv.width = 320; tcv.height = Math.round((320 * vid.videoHeight) / vid.videoWidth);
  const tx = tcv.getContext('2d')!;
  for (let i = 0; i < planos.length; i++) {
    if (meu !== trabalho) return;
    const p = planos[i];
    p.movimento = await movimentoDo(p, i + 1 < planos.length ? planos[i + 1].k : n);
    await buscar((p.start + p.end) / 2);
    if (meu !== trabalho) return;
    tx.drawImage(vid, 0, 0, tcv.width, tcv.height); p.thumb = tcv.toDataURL('image/jpeg', 0.7);
    const b = document.createElement('button'); b.type = 'button'; b.setAttribute('aria-pressed', 'false');
    const img = document.createElement('img'); img.src = p.thumb; img.alt = '';
    const l1 = document.createElement('b'); l1.textContent = t('plano', { n: i + 1 });
    const l2 = document.createElement('span'); l2.textContent = rotuloPlano(p);
    b.append(img, l1, l2); b.onclick = () => escolher(i); $('shots').appendChild(b);
  }
  escolher(0);
}

function rotuloPlano(p: Plano) {
  const partes = [tc(p.start) + '–' + tc(p.end), fmt(p.end - p.start) + ' s'];
  if (p.silencio !== undefined && p.silencio > 0.5) partes.push(t('silencioPlano', { p: Math.round(p.silencio * 100) }));
  if (p.escala) partes.push(t(`esc-${p.escala}`));
  if (p.movimento) partes.push(t('mov-' + p.movimento));
  return partes.join(' · ');
}

function atualizarRotulos() {
  $('shots').querySelectorAll('button span').forEach((s, i) => { if (planos[i]) s.textContent = rotuloPlano(planos[i]); });
}

async function lerAudio(f: File): Promise<AnaliseDeAudio | null> {
  try {
    const taxa = 16000;
    const buf = await new OfflineAudioContext(1, taxa, taxa).decodeAudioData(await f.arrayBuffer());
    const n = Math.min(buf.length, Math.round(buf.sampleRate * LIMITE)), mono = new Float32Array(n);
    for (let c = 0; c < buf.numberOfChannels; c++) { const d = buf.getChannelData(c); for (let i = 0; i < n; i++) mono[i] += d[i] / buf.numberOfChannels; }
    return analyzeAudio(mono, buf.sampleRate);
  } catch { return null; }
}

function desenharSom() {
  $('som').hidden = !audio;
  if (!audio) return;
  const c = $<HTMLCanvasElement>('somc'), n = audio.niveis.length;
  c.width = n;
  const g = c.getContext('2d')!;
  const acento = getComputedStyle(document.documentElement).getPropertyValue('--acento').trim() || '#fff';
  audio.niveis.forEach((db, i) => { g.globalAlpha = Math.max(0.06, Math.min(1, (db + 70) / 60)); g.fillStyle = acento; g.fillRect(i, 0, 1, 1); });
  g.globalAlpha = 1; g.fillStyle = 'rgba(0,0,0,.35)';
  audio.silencios.forEach((s) => g.fillRect(s.inicio / audio!.janela, 0, (s.fim - s.inicio) / audio!.janela, 1));
}

function ritmoAtual() { return rhythmStats(planos.map((p) => Math.min(p.end, duracao) - p.start)); }

function mostrarRitmo() {
  if (!planos.length) { $('ritmoCaixa').hidden = true; return; }
  $('ritmoCaixa').hidden = false;
  const r = ritmoAtual();
  $('rMedia').textContent = t('segundos', { n: fmt(r.duracaoMedia) });
  $('rMediana').textContent = t('segundos', { n: fmt(r.mediana) });
  $('rLongo').textContent = t('segundos', { n: fmt(r.maisLongo) });
  $('rSilencio').textContent = audio ? Math.round(audio.fracaoDeSilencio * 100) + '%' : t('semAudio');
  const max = Math.max(...planos.map((p) => p.end - p.start));
  $('duracoes').innerHTML = planos.map((p) => `<i class="${(p.silencio ?? 0) > 0.6 ? 'sil' : ''}" style="height:${Math.max(4, ((p.end - p.start) / max) * 100)}%"></i>`).join('');
  listarComparacoes();
  mostrarEscalas();
  desenharCurvas();
}

function desenharCurvas() {
  $('curvas').hidden = planos.length < 2;
  if (planos.length < 2) return;
  const c = curvas(planos, luzes, mexe, audio?.niveis ? Array.from(audio.niveis) : null, duracao), N = c.tensao.length;
  const linha = (v: number[]) => v.map((y, i) => `${i ? 'L' : 'M'}${((i / (N - 1)) * 1000).toFixed(1)} ${(152 - y * 144).toFixed(1)}`).join('');
  const quais = [['luz', c.luz], ['ritmo', c.ritmo], ...(c.som ? [['som', c.som]] : []), ['tensao', c.tensao]] as [string, number[]][];
  $('curvasSvg').innerHTML = `<path class="area" d="${linha(c.tensao)}L1000 160L0 160Z"/>` + quais.map(([k, v]) => `<path class="c-${k}" d="${linha(v)}"/>`).join('');
  $('curvasLegenda').innerHTML = [...quais].reverse().map(([k]) => `<span><svg viewBox="0 0 26 8" aria-hidden="true"><path class="c-${k}" d="M0 4H26"/></svg>${t('c-' + k)}</span>`).join('');
}

function listarComparacoes() {
  const sel = $<HTMLSelectElement>('compararCom'), atual = sel.value;
  const outras = obterProjeto().analises.filter((a) => a.ritmo?.duracaoMedia);
  sel.innerHTML = `<option value="">${t('compararNada')}</option>` + outras.map((a) => `<option value="${esc(a.id)}">${esc(a.nome)}</option>`).join('');
  sel.value = outras.some((a) => a.id === atual) ? atual : '';
  sel.hidden = !outras.length;
  compararRitmo();
}

function compararRitmo() {
  const a = obterProjeto().analises.find((x) => x.id === $<HTMLSelectElement>('compararCom').value);
  if (!planos.length) return;
  if (!a?.ritmo) { $('comparacao').textContent = $<HTMLSelectElement>('compararCom').hidden ? t('semComparar') : ''; return; }
  const c = compareRhythm(ritmoAtual(), { ...a.ritmo, desvio: 0, maisCurto: 0, maisLongo: 0, variacao: 0 });
  const r = fmt(c.razao >= 1 ? c.razao : 1 / c.razao);
  $('comparacao').textContent = t(c.maisLento === 'igual' ? 'ritmoIgual' : c.maisLento === 'a' ? 'maisLento' : 'maisRapido', { r, n: a.nome });
}

function mostrarEscalas() {
  if (!planos.some((p) => p.escala)) { $('escalas').hidden = true; return; }
  $('escalas').hidden = false;
  const d = distribuicao(planos.map((p) => ({ duracao: p.end - p.start, escala: p.escala })));
  $('escalasBarra').innerHTML = ESCALAS.filter((e) => d[e] > 0).map((e) => `<div style="flex:${d[e]};background:${CORES_ESCALA[e]}" title="${t(`esc-${e}`)}"></div>`).join('');
  $('escalasLegenda').innerHTML = ESCALAS.filter((e) => d[e] > 0).map((e) => `<span><i style="background:${CORES_ESCALA[e]}"></i>${t(`esc-${e}`)} ${Math.round(d[e] * 100)}%</span>`).join('');
}

function limparRostos() { palcoEl().querySelectorAll('.rostoBox').forEach((e) => e.remove()); }
const palcoEl = () => $('stage');

async function detector() {
  avisar(t('carregandoModelo'));
  try { return await carregarDetector(BASE_ROSTOS); } catch { avisar(t('erroModelo'), 5000); return null; }
}

function quadroParaDeteccao(): HTMLCanvasElement {
  const e = Math.min(1, 720 / view.width), c = document.createElement('canvas');
  c.width = Math.round(view.width * e); c.height = Math.round(view.height * e);
  c.getContext('2d')!.drawImage(view, 0, 0, c.width, c.height);
  return c;
}

function mostrarRostos(rostos: Rosto[]) {
  limparRostos();
  for (const r of rostos) {
    const b = document.createElement('div'); b.className = 'rostoBox';
    Object.assign(b.style, { left: r.x * 100 + '%', top: r.y * 100 + '%', width: r.w * 100 + '%', height: r.h * 100 + '%' });
    palcoEl().appendChild(b);
  }
  const area = ultima ? { y: ultima.act.y, h: ultima.act.h } : { y: 0, h: 1 };
  const escala = escalaDoQuadro(rostos, area);
  $('escala').textContent = t(`esc-${escala}`);
  $('escalas2').textContent = rostos.length ? t('rostos', { n: rostos.length, p: Math.round((Math.max(...rostos.map((r) => r.h)) / area.h) * 100) }) : t('semRostos');
  return escala;
}

function media(cores: string[]): string {
  let r = 0, g = 0, b = 0;
  for (const c of cores) { const [x, y, z] = c.match(/\d+/g)!.map(Number); r += x * x; g += y * y; b += z * z; }
  const n = cores.length || 1, h = (v: number) => Math.round(Math.sqrt(v / n)).toString(16).padStart(2, '0');
  return `#${h(r)}${h(g)}${h(b)}`;
}

function desenharRoteiro() {
  const caixa = $('roteiro');
  if (!planos.length) { caixa.innerHTML = ''; $('roteiroCaixa').hidden = true; return; }
  $('roteiroCaixa').hidden = false;
  caixa.innerHTML = planos.map((p, i) => `<button type="button" style="flex:${Math.max(0.2, p.end - p.start)};background:${p.cor}" title="${t('plano', { n: i + 1 })} · ${tc(p.start)}–${tc(p.end)} · ${p.cor}" data-i="${i}"></button>`).join('');
  caixa.querySelectorAll<HTMLButtonElement>('button').forEach((b) => b.addEventListener('click', () => escolher(+b.dataset.i!)));
}

function roteiroPng(): string {
  const W = 1600, H = 320, cv = document.createElement('canvas'); cv.width = W; cv.height = H;
  const g = cv.getContext('2d')!;
  let x = 0;
  planos.forEach((p) => { const w = ((p.end - p.start) / duracao) * W; g.fillStyle = p.cor!; g.fillRect(x, 0, Math.ceil(w), H); x += w; });
  return cv.toDataURL('image/png');
}

async function escolher(i: number) {
  const p = planos[i]; if (!p) return;
  const meu = trabalho;
  $('shots').querySelectorAll('button').forEach((b, k) => b.setAttribute('aria-pressed', String(k === i)));
  $('roteiro').querySelectorAll('button').forEach((b, k) => b.classList.toggle('sel', k === i));
  let sel = $('bar').querySelector<HTMLElement>('.sel');
  if (!sel) { sel = document.createElement('div'); sel.className = 'sel'; $('bar').appendChild(sel); }
  sel.style.left = (p.start / duracao) * 100 + '%'; sel.style.width = ((p.end - p.start) / duracao) * 100 + '%';
  await buscar((p.start + p.end) / 2); if (meu !== trabalho) return;
  capturar(1600); analisarVisor(); ultima!.shot = { n: i + 1, start: p.start, end: p.end };
  limparRostos();
  $('escala').textContent = p.escala ? t(`esc-${p.escala}`) : '—';
  $('srcnote').textContent = t('notaPlano', { n: i + 1, total: planos.length, t: tc((p.start + p.end) / 2) });
}

async function abrirExr(f: File) {
  try {
    const img = await readExr(await f.arrayBuffer());
    const c = img.atributos.chromaticities as number[] | undefined;
    const espaco = c && Math.abs(c[0] - 0.7347) < 0.01 ? 'aces2065-1' : c && Math.abs(c[0] - 0.713) < 0.01 ? 'acescg' : 'linear-rec709';
    const conv = criarConversao(espaco, 'srgb', { altasLuzes: 'suave' });
    const s = Math.min(1, 1600 / img.largura);
    const W = Math.round(img.largura * s), H = Math.round(img.altura * s);
    const aux = new ImageData(W, H), R = img.canais.R ?? img.canais.Y, G = img.canais.G ?? img.canais.Y, B = img.canais.B ?? img.canais.Y;
    if (!R || !G || !B) throw new Error(t('exrSemRgb'));
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const i = Math.min(img.altura - 1, Math.floor(y / s)) * img.largura + Math.min(img.largura - 1, Math.floor(x / s));
      const [r, g, b] = conv([R[i], G[i], B[i]]), o = (y * W + x) * 4;
      aux.data[o] = r * 255; aux.data[o + 1] = g * 255; aux.data[o + 2] = b * 255; aux.data[o + 3] = 255;
    }
    view.width = W; view.height = H; vctx.putImageData(aux, 0, 0);
    $('video').classList.remove('on'); planos = []; coresAmostra = []; limparRostos(); $('escala').textContent = '—';
    definirNome(f.name, 'print');
    $('srcnote').textContent = t('notaExr', { e: espaco === 'linear-rec709' ? 'Linear Rec.709' : espaco === 'acescg' ? 'ACEScg' : 'ACES2065-1', c: img.compressao });
    analisarVisor();
  } catch (e) { $('srcnote').textContent = (e as Error).message; }
}

function trechosDoVideo() {
  return planos.map((p, i) => ({ inicio: p.start, fim: Math.min(p.end, duracao), nome: t('plano', { n: i + 1 }), metadados: { cor: p.cor, escala: p.escala, movimento: p.movimento, silencio: p.silencio !== undefined ? +p.silencio.toFixed(3) : undefined } }));
}

function abrir(f?: File) {
  if (!f) return;
  trabalho++;
  if (/\.exr$/i.test(f.name)) abrirExr(f);
  else if (f.type.startsWith('video/')) abrirVideo(f);
  else if (f.type.startsWith('image/')) abrirImagem(f);
  else $('srcnote').textContent = t('envieArquivo');
}

$<HTMLInputElement>('file').addEventListener('change', (e) => { const a = e.target as HTMLInputElement; abrir(a.files?.[0]); a.value = ''; });
const palco = $('stage');
(['dragenter', 'dragover'] as const).forEach((ev) => document.addEventListener(ev, (e) => { e.preventDefault(); palco.classList.add('drag'); }));
(['dragleave', 'drop'] as const).forEach((ev) => document.addEventListener(ev, (e) => { e.preventDefault(); if (ev === 'drop' || !(e as DragEvent).relatedTarget) palco.classList.remove('drag'); }));
document.addEventListener('drop', (e) => abrir(e.dataTransfer?.files[0]));
document.addEventListener('paste', (e) => abrir([...(e.clipboardData?.files ?? [])][0]));

$('copy').addEventListener('click', async () => {
  if (!ultima) return;
  const r = ultima;
  const txt = [
    $('title').textContent + (r.shot ? ' · ' + t('plano', { n: r.shot.n }).toLowerCase() + ' (' + tc(r.shot.start) + '–' + tc(r.shot.end) + ')' : ''),
    t('fichaProporcao') + ': ' + $('ar').textContent,
    t('fichaComposicao') + ': ' + tr(r.comp) + ' (' + tr(r.compS) + ')',
    t('fichaExposicao') + ': ' + tr(r.key) + ', ' + fmt(r.stops) + ' stops',
    t('fichaLuz') + ': ' + tr(r.dir) + (r.ratioL ? ', ' + t('razao') + ' ≈ ' + fmt(Math.round(r.ratioL * 2) / 2) + ':1' : '') + ', ' + t('fundo').toLowerCase() + ' ' + tr(r.bg),
    t('fichaPaleta') + ': ' + r.palette.map((p: { hex: string; share: number }) => p.hex + ' ' + Math.round(p.share * 100) + '%').join(', '),
    t('fichaTom') + ': ' + tr(r.warm) + (r.cct ? ' (≈ ' + r.cct + ' K)' : ''),
  ].join('\n');
  try { await navigator.clipboard.writeText(txt); avisar(t('copiado')); } catch { avisar(t('naoCopiou')); }
});

$('salvar').addEventListener('click', () => {
  if (!ultima) return;
  const r = ultima, plano = $<HTMLSelectElement>('planoProjeto').value || undefined, filme = $<HTMLSelectElement>('filmeProjeto').value || undefined;
  const nome = (tipo === 'exemplo' ? t('quadroExemplo') : nomeArquivo) + (r.shot ? ` · ${t('plano', { n: r.shot.n })}` : '');
  const e = Math.min(1, 640 / view.width), cv = document.createElement('canvas');
  cv.width = Math.round(view.width * e); cv.height = Math.round(view.height * e);
  cv.getContext('2d')!.drawImage(view, 0, 0, cv.width, cv.height);
  let p = obterProjeto();
  p = addToProject(p, 'referencias', { id: novoId('ref'), plano, filme, nome, imagem: cv.toDataURL('image/jpeg', 0.85), origem: 'analisador' });
  p = addToProject(p, 'analises', {
    id: novoId('analise'), plano, filme, nome,
    proporcao: $('ar').textContent ?? undefined,
    paleta: r.palette.map((x: { hex: string }) => x.hex),
    luz: r.dir,
    cortes: planos.length ? planos.map((x) => +x.start.toFixed(2)) : undefined,
    faixaDeCor: planos.length ? planos.map((x) => x.cor!) : undefined,
    exposicao: expoAtual ? { media: +expoAtual.media.toFixed(3), contraste: +expoAtual.contraste.toFixed(3), zonas: expoAtual.zonas.map((z) => +z.toFixed(3)) } : undefined,
    ritmo: planos.length ? (({ planos: n, duracaoMedia, mediana }) => ({ planos: n, duracaoMedia, mediana }))(ritmoAtual()) : undefined,
    silencio: audio ? +audio.fracaoDeSilencio.toFixed(3) : undefined,
    escalas: planos.some((x) => x.escala) ? distribuicao(planos.map((x) => ({ duracao: x.end - x.start, escala: x.escala }))) : undefined,
  });
  const id = p.analises[p.analises.length - 1].id, extras = (p.extras ?? {}) as Record<string, any>, total = planos.filter((x) => x.movimento).reduce((x, y) => x + y.end - y.start, 0);
  const movimentos = planos.some((x) => x.movimento) ? Object.fromEntries([...new Set(planos.flatMap((x) => x.movimento ?? []))].map((m) => [m, +(planos.filter((x) => x.movimento === m).reduce((x, y) => x + y.end - y.start, 0) / total).toFixed(3)])) : undefined;
  p = { ...p, extras: { ...extras, estudo: { ...(extras.estudo ?? {}), [id]: { simetria: +estrutura!.simetria.toFixed(3), peso: +estrutura!.peso.toFixed(3), fuga: !!estrutura!.fuga, harmonia: estrutura!.harmonia, tom: r.warm, mediana: +r.med.toFixed(3), movimentos } } } };
  atualizarProjeto(p);
  avisar(t('salvo'));
});

$('compararCom').addEventListener('change', compararRitmo);
$('verExpo').addEventListener('change', desenharExposicao);
$('detectar').addEventListener('click', async () => {
  const d = await detector(); if (!d) return;
  const base = ultima, rostos = await d.detectar(quadroParaDeteccao());
  if (!base || base !== ultima) return;
  mostrar({ ...analisar(base.srcW, base.srcH, rostos), shot: base.shot });
  mostrarRostos(rostos);
});
$('detectarTodos').addEventListener('click', async () => {
  const d = await detector(); if (!d || !planos.length) return;
  const meu = trabalho, botao = $<HTMLButtonElement>('detectarTodos');
  botao.disabled = true;
  const area = ultima ? { y: ultima.act.y, h: ultima.act.h } : { y: 0, h: 1 };
  for (let i = 0; i < planos.length; i++) {
    if (meu !== trabalho) break;
    const p = planos[i];
    await buscar((p.start + p.end) / 2); capturar(720);
    p.escala = escalaDoQuadro(await d.detectar(quadroParaDeteccao()), area);
    botao.textContent = `${i + 1}/${planos.length}`;
  }
  botao.disabled = false; botao.textContent = t('detectarTodos');
  atualizarRotulos(); mostrarEscalas();
  const sel = $('shots').querySelector('[aria-pressed=true]');
  escolher(sel ? [...$('shots').children].indexOf(sel) : 0);
});

$('usarOtio').addEventListener('click', () => $('arquivoOtio').click());
$('arquivoOtio').addEventListener('change', async (e) => {
  const campo = e.target as HTMLInputElement, f = campo.files?.[0];
  campo.value = '';
  if (!f) return;
  if (!coresAmostra.length) { avisar(t('otioSemVideo')); return; }
  let novos: Plano[] = [];
  try {
    novos = fromOtio(await f.text()).trechos.filter((x) => Number.isFinite(x.inicio) && Number.isFinite(x.fim) && x.fim - x.inicio > 0.04 && x.inicio < duracao && x.inicio >= 0).sort((a, b) => a.inicio - b.inicio)
      .map((x) => ({ k: Math.min(coresAmostra.length - 1, Math.round(x.inicio / passoDaAmostra)), start: x.inicio, end: Math.min(duracao, x.fim) }));
  } catch { novos = []; }
  if (!novos.length) { avisar(t('otioRuim')); return; }
  planos = novos;
  avisar(t('otioUsado', { n: novos.length }));
  await montarPlanos(++trabalho, Promise.resolve(audio));
});
$('baixarOtio').addEventListener('click', () => baixar(new Blob([toOtio(trechosDoVideo(), { nome: nomeArquivo || 'trecho', fps: 24, midia: { url: nomeArquivo, duracao } })], { type: 'application/json' }), `${nomeArquivo || 'trecho'}.otio`));
$('baixarEdl').addEventListener('click', () => baixar(new Blob([toEdl(trechosDoVideo(), { nome: nomeArquivo || 'trecho', fps: 24, midia: { url: nomeArquivo } })], { type: 'text/plain' }), `${nomeArquivo || 'trecho'}.edl`));
$('baixarRoteiro').addEventListener('click', () => baixar(roteiroPng(), `${nomeArquivo || 'trecho'}-color-script.png`));

aoMudarProjeto((p) => {
  if (planos.length) listarComparacoes();
  const sf = $<HTMLSelectElement>('filmeProjeto'), af = sf.value;
  sf.innerHTML = `<option value="">${t('semFilme')}</option>` + (p.filmes ?? []).map((x) => `<option value="${esc(x.id)}">${esc(x.titulo)}</option>`).join('');
  sf.value = (p.filmes ?? []).some((x) => x.id === af) ? af : '';
  sf.hidden = !(p.filmes ?? []).length;
  const sel = $<HTMLSelectElement>('planoProjeto'), atual = sel.value || planoDoEndereco();
  sel.innerHTML = `<option value="">${t('semPlano')}</option>` + p.planos.map((x) => `<option value="${esc(x.id)}">${esc(x.nome)}</option>`).join('');
  sel.value = p.planos.some((x) => x.id === atual) ? atual : '';
});
atualizarProjeto(obterProjeto());
montarExemplos();
await desenharExemplo();
document.documentElement.dataset.pronto = idiomaAtual();
