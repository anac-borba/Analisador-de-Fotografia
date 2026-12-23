import { addToProject, novoId } from 'cor-cinema';
import { iniciar, t, idiomaAtual, avisar, baixar, obterProjeto, atualizarProjeto, aoMudarProjeto } from '../lumiere-ui/ui';
import { analyzePixels, detectCuts, histDiff, pixDiff } from './analise';
import { TEXTOS, traduzirAnalise } from './textos';

type Analise = ReturnType<typeof analyzePixels> & { shot?: { n: number; start: number; end: number } };
interface Plano { k: number; start: number; end: number; thumb?: string; cor?: string }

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

iniciar({ ferramenta: 'analisador', titulo: { pt: 'Analisador de fotografia', en: 'Cinematography analyzer' }, textos: TEXTOS, offline: './sw.js', aoTrocarIdioma: () => { atualizarTitulo(); if (ultima) mostrar(ultima); desenharRoteiro(); } });

function analisar(srcW: number, srcH: number): Analise {
  const W = Math.min(320, srcW), H = Math.max(1, Math.round((srcH * W) / srcW));
  const c = document.createElement('canvas'); c.width = W; c.height = H;
  const cx = c.getContext('2d', { willReadFrequently: true })!;
  cx.drawImage(view, 0, 0, W, H);
  return analyzePixels(cx.getImageData(0, 0, W, H).data, W, H, srcW, srcH);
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
  const plana = r.dir.startsWith('Frontal'), ang = plana ? -Math.PI / 2 : Math.atan2(-(r.dy || 0.0001) * 1.6, -(r.dx || 0.0001));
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

const analisarVisor = () => mostrar(analisar(view.width, view.height));

function atualizarTitulo() {
  $('eyebrow').textContent = `${t('titulo-ferramenta')} · ${t('tipo-' + tipo)}`;
  $('title').textContent = tipo === 'exemplo' ? t('quadroExemplo') : nomeArquivo;
}

function desenharExemplo() {
  view.width = 1280; view.height = 720;
  const g = vctx, topo = 92, h = 536;
  g.fillStyle = '#000'; g.fillRect(0, 0, 1280, 720);
  g.save(); g.beginPath(); g.rect(0, topo, 1280, h); g.clip();
  let gr = g.createLinearGradient(0, topo, 1280, topo); gr.addColorStop(0, '#2a2824'); gr.addColorStop(0.3, '#1d2a33'); gr.addColorStop(1, '#0f171c'); g.fillStyle = gr; g.fillRect(0, topo, 1280, h);
  gr = g.createRadialGradient(60, topo + 90, 10, 60, topo + 90, 300); gr.addColorStop(0, 'rgba(233,200,150,.35)'); gr.addColorStop(1, 'rgba(233,200,150,0)'); g.fillStyle = gr; g.fillRect(0, topo, 1280, h);
  g.fillStyle = '#2b3d47'; g.fillRect(880, topo + 90, 260, 300); g.fillStyle = '#3e5866'; g.fillRect(896, topo + 106, 228, 268);
  g.fillStyle = '#121a1f'; g.fillRect(0, topo + 440, 1280, 96);
  gr = g.createLinearGradient(330, 0, 520, 0); gr.addColorStop(0, '#d6a777'); gr.addColorStop(0.55, '#8a6a4e'); gr.addColorStop(1, '#22313a');
  g.fillStyle = gr; g.beginPath(); g.ellipse(425, topo + 520, 150, 170, 0, Math.PI, 0); g.fill();
  g.beginPath(); g.arc(425, topo + 230, 72, 0, Math.PI * 2); g.fill();
  g.fillStyle = '#1b2329'; g.fillRect(400, topo + 290, 50, 70);
  g.restore();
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
    $('video').classList.remove('on'); planos = []; coresAmostra = [];
    definirNome(f.name, 'print'); $('srcnote').textContent = t('notaLocal');
    analisarVisor();
  };
  img.onerror = () => { $('srcnote').textContent = t('erroImagem'); };
  img.src = url;
}

const vid = $<HTMLVideoElement>('vid');
let trabalho = 0;
const buscar = (s: number) => new Promise<void>((ok) => {
  const feito = () => { vid.removeEventListener('seeked', feito); clearTimeout(limite); ok(); };
  const limite = setTimeout(feito, 3000);
  vid.addEventListener('seeked', feito); vid.currentTime = s;
});
function capturar(maxW: number) { const s = Math.min(1, maxW / vid.videoWidth); view.width = Math.round(vid.videoWidth * s); view.height = Math.round(vid.videoHeight * s); vctx.drawImage(vid, 0, 0, view.width, view.height); }

async function abrirVideo(f: File) {
  const meu = ++trabalho; planos = []; coresAmostra = [];
  definirNome(f.name, 'trecho'); $('video').classList.add('on'); $('shots').innerHTML = ''; $('vstat').textContent = ''; $('roteiro').innerHTML = '';
  $('srcnote').textContent = t('notaLocal');
  vid.src = URL.createObjectURL(f);
  try { await new Promise((ok, erro) => { vid.onloadeddata = ok; vid.onerror = erro; }); }
  catch { $('vinfo').textContent = t('erroVideo'); return; }
  duracao = Math.min(vid.duration || 0, 180);
  const passo = Math.max(0.2, duracao / 600), n = Math.max(2, Math.floor(duracao / passo));
  $('vinfo').textContent = tc(vid.duration) + (vid.duration > 180 ? ' · ' + t('tresMinutos') : '') + ' · ' + vid.videoWidth + '×' + vid.videoHeight;
  const sc = document.createElement('canvas'); sc.width = 64; sc.height = 36;
  const sx = sc.getContext('2d', { willReadFrequently: true })!;
  const barc = $<HTMLCanvasElement>('barc'); barc.width = n;
  const bx = barc.getContext('2d')!;
  $('bar').querySelectorAll('.cut,.sel').forEach((e) => e.remove());
  $('prog').style.visibility = 'visible';
  let anterior: Float32Array | null = null, anteriorPx: Uint8ClampedArray | null = null;
  const diffs: number[] = [], pix: number[] = [], tempos: number[] = [];
  for (let k = 0; k < n; k++) {
    if (meu !== trabalho) return;
    const s = k * passo; await buscar(s); sx.drawImage(vid, 0, 0, 64, 36);
    const d = sx.getImageData(0, 0, 64, 36).data, h = new Float32Array(64);
    let r = 0, g = 0, b = 0;
    for (let i = 0; i < d.length; i += 4) { r += d[i]; g += d[i + 1]; b += d[i + 2]; h[(d[i] >> 6) * 16 + (d[i + 1] >> 6) * 4 + (d[i + 2] >> 6)]++; }
    const m = d.length / 4, cor = `rgb(${(r / m) | 0},${(g / m) | 0},${(b / m) | 0})`;
    coresAmostra.push(cor);
    bx.fillStyle = cor; bx.fillRect(k, 0, 1, 1);
    diffs.push(anterior ? histDiff(h, anterior, m) : 0); pix.push(anteriorPx ? pixDiff(d, anteriorPx) : 0); tempos.push(s);
    anterior = h; anteriorPx = d;
    if (k % 4 === 0) { ($('prog').firstElementChild as HTMLElement).style.width = (k / n) * 100 + '%'; $('vstat').textContent = t('lendo', { p: Math.round((k / n) * 100) }); }
  }
  planos = detectCuts(diffs, tempos, duracao, pix);
  planos.forEach((p, i) => {
    const fim = i + 1 < planos.length ? planos[i + 1].k : coresAmostra.length;
    p.cor = media(coresAmostra.slice(p.k, Math.max(p.k + 1, fim)));
  });
  planos.slice(1).forEach(({ k }) => { const e = document.createElement('div'); e.className = 'cut'; e.style.left = (k / n) * 100 + '%'; $('bar').appendChild(e); });
  $('vstat').textContent = t('planos', { n: planos.length, m: fmt(duracao / planos.length) });
  $('prog').style.visibility = 'hidden';
  desenharRoteiro();
  const tcv = document.createElement('canvas'); tcv.width = 320; tcv.height = Math.round((320 * vid.videoHeight) / vid.videoWidth);
  const tx = tcv.getContext('2d')!;
  for (let i = 0; i < planos.length; i++) {
    if (meu !== trabalho) return;
    const p = planos[i]; await buscar((p.start + p.end) / 2);
    tx.drawImage(vid, 0, 0, tcv.width, tcv.height); p.thumb = tcv.toDataURL('image/jpeg', 0.7);
    const b = document.createElement('button'); b.type = 'button'; b.setAttribute('aria-pressed', 'false');
    const img = document.createElement('img'); img.src = p.thumb; img.alt = '';
    const l1 = document.createElement('b'); l1.textContent = t('plano', { n: i + 1 });
    const l2 = document.createElement('span'); l2.textContent = tc(p.start) + '–' + tc(p.end) + ' · ' + fmt(p.end - p.start) + ' s';
    b.append(img, l1, l2); b.onclick = () => escolher(i); $('shots').appendChild(b);
  }
  escolher(0);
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
  $('srcnote').textContent = t('notaPlano', { n: i + 1, total: planos.length, t: tc((p.start + p.end) / 2) });
}

function abrir(f?: File) {
  if (!f) return;
  trabalho++;
  if (f.type.startsWith('video/')) abrirVideo(f);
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
  const r = ultima, plano = $<HTMLSelectElement>('planoProjeto').value || undefined;
  const nome = (tipo === 'exemplo' ? t('quadroExemplo') : nomeArquivo) + (r.shot ? ` · ${t('plano', { n: r.shot.n })}` : '');
  const e = Math.min(1, 640 / view.width), cv = document.createElement('canvas');
  cv.width = Math.round(view.width * e); cv.height = Math.round(view.height * e);
  cv.getContext('2d')!.drawImage(view, 0, 0, cv.width, cv.height);
  let p = obterProjeto();
  p = addToProject(p, 'referencias', { id: novoId('ref'), plano, nome, imagem: cv.toDataURL('image/jpeg', 0.85), origem: 'analisador' });
  p = addToProject(p, 'analises', {
    id: novoId('analise'), plano, nome,
    proporcao: $('ar').textContent ?? undefined,
    paleta: r.palette.map((x: { hex: string }) => x.hex),
    luz: r.dir,
    cortes: planos.length ? planos.map((x) => +x.start.toFixed(2)) : undefined,
    faixaDeCor: planos.length ? planos.map((x) => x.cor!) : undefined,
  });
  atualizarProjeto(p);
  avisar(t('salvo'));
});

$('baixarRoteiro').addEventListener('click', () => baixar(roteiroPng(), `${nomeArquivo || 'trecho'}-color-script.png`));

aoMudarProjeto((p) => {
  const sel = $<HTMLSelectElement>('planoProjeto'), atual = sel.value;
  sel.innerHTML = `<option value="">${t('semPlano')}</option>` + p.planos.map((x) => `<option value="${x.id}">${x.nome}</option>`).join('');
  sel.value = p.planos.some((x) => x.id === atual) ? atual : '';
});
atualizarProjeto(obterProjeto());
desenharExemplo();
document.documentElement.dataset.pronto = idiomaAtual();
