import { boxBlur, lab } from './analise';

interface Imagem { width: number; height: number; data: ArrayLike<number> }
export type Harmonia = 'neutra' | 'monocromatica' | 'analoga' | 'complementar' | 'triadica' | 'variada';

function claridade(im: Imagem) {
  const { width: w, height: h, data: d } = im, L = new Float32Array(w * h);
  for (let i = 0; i < w * h; i++) L[i] = lab(d[i * 4], d[i * 4 + 1], d[i * 4 + 2])[0];
  return { L, w, h };
}

/** Quanto o lado esquerdo espelha o direito, de 0 a 1. Um quadro liso não conta como simétrico. */
export function simetria(im: Imagem): number {
  const { L, w, h } = claridade(im), P = 4, cw = Math.floor(w / P), ch = Math.floor(h / P), c = new Float32Array(cw * ch);
  for (let y = 0; y < ch * P; y++) for (let x = 0; x < cw * P; x++) c[Math.floor(y / P) * cw + Math.floor(x / P)] += L[y * w + x] / (P * P);
  const m = c.reduce((a, v) => a + v, 0) / c.length;
  let num = 0, den = 0;
  for (let y = 0; y < ch; y++) for (let x = 0; x < cw; x++) { const a = c[y * cw + x] - m, b = c[y * cw + cw - 1 - x] - m; num += a * b; den += a * a; }
  return den / c.length < 4 ? 0 : Math.max(0, num / den);
}

/** Para onde o olhar pende: -1 é tudo à esquerda, 1 é tudo à direita. Pesa contraste com o entorno e cor viva. */
export function pesoVisual(im: Imagem): number {
  const { width: w, height: h, data: d } = im, P = Math.max(1, Math.round(w / 40)), cw = Math.floor(w / P), ch = Math.floor(h / P), cel: number[][] = [];
  for (let y = 0; y < ch; y++) for (let x = 0; x < cw; x++) { const i = (Math.floor((y + 0.5) * P) * w + Math.floor((x + 0.5) * P)) * 4; cel.push(lab(d[i], d[i + 1], d[i + 2])); }
  const m = [0, 1, 2].map((k) => cel.reduce((a, c) => a + c[k], 0) / cel.length);
  let soma = 0, lado = 0;
  cel.forEach((c, i) => { const p = Math.hypot(c[0] - m[0], 1.4 * (c[1] - m[1]), 1.4 * (c[2] - m[2])) ** 1.5; soma += p; lado += p * (((i % cw) + 0.5) / cw - 0.5) * 2; });
  return soma > 1e-3 ? lado / soma : 0;
}

/** O ponto para onde as linhas do cenário convergem, em fração do quadro. Null quando não há perspectiva clara. */
export function pontoDeFuga(im: Imagem): { x: number; y: number; forca: number } | null {
  const { L: cru, w, h } = claridade(im), L = boxBlur(boxBlur(cru, w, h, 1), w, h, 1), pts: { x: number; y: number; a: number; m: number }[] = [];
  for (let y = 2; y < h - 2; y++) for (let x = 2; x < w - 2; x++) {
    const k = y * w + x;
    const gx = L[k - w + 1] + 2 * L[k + 1] + L[k + w + 1] - L[k - w - 1] - 2 * L[k - 1] - L[k + w - 1], gy = L[k + w - 1] + 2 * L[k + w] + L[k + w + 1] - L[k - w - 1] - 2 * L[k - w] - L[k - w + 1], m = Math.hypot(gx, gy);
    if (m < 24) continue;
    const a = Math.atan2(gx, -gy), g = Math.abs((((a * 180) / Math.PI) % 90 + 90) % 90);
    if (g > 5 && g < 85) pts.push({ x, y, a, m: Math.min(m, 120) });
  }
  if (pts.length < 60) return null;
  pts.sort((a, b) => b.m - a.m);
  const us = pts.slice(0, 2400), total = us.reduce((s, p) => s + p.m, 0);
  const votar = (vx: number, vy: number) => {
    let s = 0, c = 0, sn = 0;
    for (const p of us) {
      const dx = vx - p.x, dy = vy - p.y, d = Math.hypot(dx, dy);
      if (d < w * 0.06) continue;
      const erro = Math.abs(dx * Math.sin(p.a) - dy * Math.cos(p.a)) / d;
      if (erro < 0.05) { s += p.m * (1 - erro / 0.05); c += p.m * Math.cos(2 * p.a); sn += p.m * Math.sin(2 * p.a); }
    }
    return { s, abertura: s ? 1 - Math.hypot(c, sn) / (s * 1.6) : 0 };
  };
  let melhor = { x: 0, y: 0, v: -1, s: 0 };
  const notas: number[] = [];
  const testar = (x: number, y: number) => { const r = votar(x * w, y * h), v = r.abertura > 0.12 ? r.s : 0; if (v > melhor.v) melhor = { x, y, v, s: r.s }; return v; };
  for (let y = -0.2; y <= 1.2; y += 0.05) for (let x = -0.2; x <= 1.2; x += 0.05) notas.push(testar(x, y));
  const grosso = { ...melhor };
  for (let y = -0.04; y <= 0.041; y += 0.01) for (let x = -0.04; x <= 0.041; x += 0.01) testar(grosso.x + x, grosso.y + y);
  const meio = notas.sort((a, b) => a - b)[notas.length >> 1], forca = melhor.v / total;
  return forca > 0.2 && melhor.v > meio * 2 ? { x: melhor.x, y: melhor.y, forca } : null;
}

/** A relação entre os matizes da paleta, com o peso de cada cor no quadro. */
export function harmonia(paleta: { hex: string; share: number }[]): { tipo: Harmonia; matizes: number[] } {
  const cores = paleta.map((p) => { const n = parseInt(p.hex.slice(1), 16), [, a, b] = lab(n >> 16, (n >> 8) & 255, n & 255), c = Math.hypot(a, b); return { h: ((Math.atan2(b, a) * 180) / Math.PI + 360) % 360, p: p.share * c, c }; }).filter((c) => c.c > 9);
  const forte = cores.reduce((s, c) => s + c.p, 0);
  if (!cores.length || forte < 3) return { tipo: 'neutra', matizes: [] };
  const usadas = cores.filter((c) => c.p > forte * 0.08).sort((a, b) => b.p - a.p), dist = (a: number, b: number) => Math.abs(((a - b + 540) % 360) - 180);
  const grupos: number[] = [];
  for (const c of usadas) if (!grupos.some((g) => dist(g, c.h) < 28)) grupos.push(c.h);
  const maior = Math.max(0, ...grupos.flatMap((a) => grupos.map((b) => dist(a, b))));
  const tipo: Harmonia = grupos.length === 1 ? 'monocromatica' : maior <= 75 ? 'analoga' : grupos.length === 2 && maior >= 135 ? 'complementar' : grupos.length === 3 && grupos.every((a, i) => grupos.every((b, j) => i === j || Math.abs(dist(a, b) - 120) < 32)) ? 'triadica' : maior >= 150 && grupos.length === 2 ? 'complementar' : 'variada';
  return { tipo, matizes: grupos.map(Math.round) };
}

/** Resumo de um quadro para achar outros parecidos: cor e claridade em doze pedaços, mais a média. */
export function impressao(im: Imagem): number[] {
  const { width: w, height: h, data: d } = im, s = Array.from({ length: 12 }, () => [0, 0, 0, 0]);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const i = (y * w + x) * 4, c = lab(d[i], d[i + 1], d[i + 2]), g = s[Math.min(2, Math.floor((y / h) * 3)) * 4 + Math.min(3, Math.floor((x / w) * 4))];
    g[0] += c[0]; g[1] += c[1]; g[2] += c[2]; g[3]++;
  }
  return s.flatMap(([a, b, c, n]) => [a / n, b / n, c / n]);
}
/** 0 é igual; acima de uns 25 já são quadros bem diferentes. */
export function distancia(a: number[], b: number[]): number {
  let s = 0;
  for (let i = 0; i < a.length; i += 3) s += Math.hypot(a[i] - b[i], 1.6 * (a[i + 1] - b[i + 1]), 1.6 * (a[i + 2] - b[i + 2]));
  return s / (a.length / 3);
}
