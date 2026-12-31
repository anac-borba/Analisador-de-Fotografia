const LIN = new Float32Array(256);
for (let i = 0; i < 256; i++) { const c = i / 255; LIN[i] = c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; }
const fLab = (t) => (t > 0.008856 ? Math.cbrt(t) : 7.787 * t + 16 / 116);
export function lab(r, g, b) {
  const R = LIN[r], G = LIN[g], B = LIN[b];
  const x = (0.4124 * R + 0.3576 * G + 0.1805 * B) / 0.95047, y = 0.2126 * R + 0.7152 * G + 0.0722 * B, z = (0.0193 * R + 0.1192 * G + 0.9505 * B) / 1.08883;
  const fx = fLab(x), fy = fLab(y), fz = fLab(z);
  return [116 * fy - 16, 500 * (fx - fy), 200 * (fy - fz)];
}
const hex = (r, g, b) => '#' + [r, g, b].map((v) => Math.round(v).toString(16).padStart(2, '0')).join('').toUpperCase();

export function boxBlur(src, w, h, r) {
  const tmp = new Float32Array(w * h), out = new Float32Array(w * h);
  for (let y = 0; y < h; y++) { let s = 0; const o = y * w;
    for (let x = -r; x <= r; x++) s += src[o + Math.min(w - 1, Math.max(0, x))];
    for (let x = 0; x < w; x++) { tmp[o + x] = s / (2 * r + 1); s += src[o + Math.min(w - 1, x + r + 1)] - src[o + Math.max(0, x - r)]; } }
  for (let x = 0; x < w; x++) { let s = 0;
    for (let y = -r; y <= r; y++) s += tmp[Math.min(h - 1, Math.max(0, y)) * w + x];
    for (let y = 0; y < h; y++) { out[y * w + x] = s / (2 * r + 1); s += tmp[Math.min(h - 1, y + r + 1) * w + x] - tmp[Math.max(0, y - r) * w + x]; } }
  return out;
}

const RATIOS = [1.33, 1.37, 1.43, 1.5, 1.66, 1.78, 1.85, 2, 2.2, 2.35, 2.39, 2.76];
export interface Area { x: number; y: number; w: number; h: number }

export function corpoPeloRosto(rostos: Area[]): Area | null {
  if (!rostos.length) return null;
  const r = rostos.reduce((a, b) => (b.w * b.h > a.w * a.h ? b : a)), w = r.w * 2.6;
  const x0 = Math.max(0, r.x + r.w / 2 - w / 2), x1 = Math.min(1, r.x + r.w / 2 + w / 2);
  const y0 = Math.max(0, r.y - r.h * 0.3), y1 = Math.min(1, r.y + r.h * 4.2);
  return { x: x0, y: y0, w: x1 - x0, h: y1 - y0 };
}

export function analyzePixels(px, W, H, srcW, srcH, rostos: Area[] = []) {
  const Y = new Float32Array(W * H);
  for (let i = 0; i < W * H; i++) Y[i] = (0.2126 * px[i * 4] + 0.7152 * px[i * 4 + 1] + 0.0722 * px[i * 4 + 2]) / 255;

  const isBarRow = (y) => { let s = 0, q = 0; for (let x = 0; x < W; x++) { const v = Y[y * W + x]; s += v; q += v * v; } const m = s / W; return m < 0.035 && q / W - m * m < 0.0003; };
  const isBarCol = (x, t, b) => { let s = 0, q = 0, n = b - t + 1; for (let y = t; y <= b; y++) { const v = Y[y * W + x]; s += v; q += v * v; } const m = s / n; return m < 0.035 && q / n - m * m < 0.0003; };
  let top = 0, bot = H - 1, lef = 0, rig = W - 1;
  while (top < H * 0.3 && isBarRow(top)) top++;
  while (bot > H * 0.7 && isBarRow(bot)) bot--;
  while (lef < W * 0.3 && isBarCol(lef, top, bot)) lef++;
  while (rig > W * 0.7 && isBarCol(rig, top, bot)) rig--;
  if (top < 2) top = 0; if (H - 1 - bot < 2) bot = H - 1; if (lef < 2) lef = 0; if (W - 1 - rig < 2) rig = W - 1;
  const barT = top, barB = H - 1 - bot, barL = lef, barR = W - 1 - rig;
  if (Math.abs(barT - barB) > Math.max(2, 0.25 * Math.max(barT, barB))) { top = 0; bot = H - 1; }
  if (Math.abs(barL - barR) > Math.max(2, 0.25 * Math.max(barL, barR))) { lef = 0; rig = W - 1; }
  const aw = rig - lef + 1, ah = bot - top + 1;
  const ratio = (aw / W * srcW) / (ah / H * srcH);
  const near = RATIOS.reduce((a, b) => (Math.abs(b - ratio) < Math.abs(a - ratio) ? b : a));
  const bars = top > 0 || lef > 0 || bot < H - 1 || rig < W - 1;

  const N = aw * ah, L = new Float32Array(N), A = new Float32Array(N), B = new Float32Array(N), Lum = new Float32Array(N);
  let mL = 0, mA = 0, mB = 0;
  for (let y = 0; y < ah; y++) for (let x = 0; x < aw; x++) {
    const i = ((y + top) * W + x + lef) * 4, j = y * aw + x;
    const [l, a, b] = lab(px[i], px[i + 1], px[i + 2]);
    L[j] = l; A[j] = a; B[j] = b; mL += l; mA += a; mB += b;
    Lum[j] = 0.2126 * LIN[px[i]] + 0.7152 * LIN[px[i + 1]] + 0.0722 * LIN[px[i + 2]];
  }
  mL /= N; mA /= N; mB /= N;

  const hist: number[] = new Array(48).fill(0); const sortedY: number[] = [];
  for (let y = 0; y < ah; y++) for (let x = 0; x < aw; x++) { const v = Y[(y + top) * W + x + lef]; hist[Math.min(47, Math.floor(v * 48))]++; sortedY.push(v); }
  sortedY.sort((a, b) => a - b);
  const pct = (arr, p) => arr[Math.min(arr.length - 1, Math.floor(p * arr.length))];
  const med = pct(sortedY, 0.5);
  const lumS = Array.from(Lum).sort((a, b) => a - b);
  const stops = Math.log2((pct(lumS, 0.98) + 0.002) / (pct(lumS, 0.02) + 0.002));
  const crushed = sortedY.filter((v) => v < 0.02).length / N, clipped = sortedY.filter((v) => v > 0.98).length / N;
  const key = med < 0.28 ? 'Chave baixa' : med > 0.6 ? 'Chave alta' : 'Chave média';

  const step = Math.max(1, Math.floor(N / 5000)), S: number[] = [];
  for (let j = 0; j < N; j += step) S.push(j);
  let seed = 7; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  const d2 = (j, c) => (L[j] - c[0]) ** 2 + (A[j] - c[1]) ** 2 + (B[j] - c[2]) ** 2;
  const C = [[L[S[0]], A[S[0]], B[S[0]]]];
  while (C.length < 5) {
    const ds = S.map((j) => Math.min(...C.map((c) => d2(j, c)))); const tot = ds.reduce((a, b) => a + b, 0) || 1;
    let r = rnd() * tot, k = 0; while (k < ds.length - 1 && (r -= ds[k]) > 0) k++;
    C.push([L[S[k]], A[S[k]], B[S[k]]]);
  }
  let asg = new Int32Array(S.length);
  for (let it = 0; it < 10; it++) {
    const acc = C.map(() => [0, 0, 0, 0]);
    S.forEach((j, n) => { let bi = 0, bd = Infinity; C.forEach((c, k) => { const d = d2(j, c); if (d < bd) { bd = d; bi = k; } }); asg[n] = bi; const a = acc[bi]; a[0] += L[j]; a[1] += A[j]; a[2] += B[j]; a[3]++; });
    acc.forEach((a, k) => { if (a[3]) C[k] = [a[0] / a[3], a[1] / a[3], a[2] / a[3]]; });
  }
  const rgbAcc = C.map(() => [0, 0, 0, 0]);
  S.forEach((j, n) => { const x = j % aw, y = (j / aw) | 0, i = ((y + top) * W + x + lef) * 4, a = rgbAcc[asg[n]]; a[0] += px[i]; a[1] += px[i + 1]; a[2] += px[i + 2]; a[3]++; });
  const palette = rgbAcc.filter((a) => a[3]).map((a) => ({ hex: hex(a[0] / a[3], a[1] / a[3], a[2] / a[3]), share: a[3] / S.length })).sort((a, b) => b.share - a.share);

  let tr = 0, tg = 0, tb = 0, ta = 0, tbb = 0, tn = 0;
  for (let j = 0; j < N; j += step) if (L[j] > 25 && L[j] < 85) { const x = j % aw, y = (j / aw) | 0, i = ((y + top) * W + x + lef) * 4; tr += LIN[px[i]]; tg += LIN[px[i + 1]]; tb += LIN[px[i + 2]]; ta += A[j]; tbb += B[j]; tn++; }
  let cct: number | null = null, warm = 'neutro';
  if (tn > 50) {
    tr /= tn; tg /= tn; tb /= tn; ta /= tn; tbb /= tn;
    const X = 0.4124 * tr + 0.3576 * tg + 0.1805 * tb, Yy = 0.2126 * tr + 0.7152 * tg + 0.0722 * tb, Z = 0.0193 * tr + 0.1192 * tg + 0.9505 * tb, sum = X + Yy + Z;
    if (sum > 0) { const x = X / sum, y = Yy / sum, n = (x - 0.332) / (0.1858 - y); cct = Math.round(Math.min(12000, Math.max(1800, 449 * n ** 3 + 3525 * n ** 2 + 6823.3 * n + 5520.33)) / 100) * 100; }
    warm = tbb > 6 ? 'quente' : tbb < -4 ? 'frio' : 'neutro';
  }

  const r1 = Math.max(2, Math.round(aw / 60)), r2 = Math.max(6, Math.round(aw / 10));
  const Ls = boxBlur(L, aw, ah, r1), As = boxBlur(A, aw, ah, r1), Bs = boxBlur(B, aw, ah, r1);
  const Ll = boxBlur(L, aw, ah, r2), Al = boxBlur(A, aw, ah, r2), Bl = boxBlur(B, aw, ah, r2);
  let sal = new Float32Array(N);
  for (let y = 0; y < ah; y++) for (let x = 0; x < aw; x++) { const j = y * aw + x, dx = x / aw - 0.5, dy = y / ah - 0.5;
    sal[j] = Math.sqrt(0.5 * (Ls[j] - Ll[j]) ** 2 + (As[j] - Al[j]) ** 2 + (Bs[j] - Bl[j]) ** 2) * (0.75 + 0.25 * (1 - 2 * (dx * dx + dy * dy))); }
  sal = boxBlur(sal, aw, ah, r1);
  const thr = Array.from(sal).sort((a, b) => a - b)[Math.floor(N * 0.86)];
  const seen = new Uint8Array(N), comps: any[] = [];
  for (let s0 = 0; s0 < N; s0++) {
    if (seen[s0] || sal[s0] < thr) continue;
    const q = [s0]; seen[s0] = 1; let sum = 0, x0 = aw, x1 = 0, y0 = ah, y1 = 0, n = 0, sx = 0, sy = 0;
    while (q.length) { const j = q.pop()!, x = j % aw, y = (j / aw) | 0; sum += sal[j]; n++; sx += x * sal[j]; sy += y * sal[j];
      if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y;
      for (const k of [j - 1, j + 1, j - aw, j + aw]) if (k >= 0 && k < N && !seen[k] && sal[k] >= thr && Math.abs((k % aw) - x) <= 1) { seen[k] = 1; q.push(k); } }
    comps.push({ sum, x0, x1, y0, y1, sx, sy });
  }
  comps.sort((a, b) => b.sum - a.sum);
  let best = comps[0] ? { ...comps[0] } : null;
  if (best) {
    const gap = 0.05 * aw; let grew = true;
    while (grew) { grew = false;
      for (const o of comps) { if (o.used || o === comps[0] || o.sum < 0.25 * comps[0].sum) continue;
        const gx = Math.max(0, o.x0 - best.x1, best.x0 - o.x1), gy = Math.max(0, o.y0 - best.y1, best.y0 - o.y1);
        if (gx <= gap && gy <= gap) { o.used = true; grew = true; best.sum += o.sum; best.sx += o.sx; best.sy += o.sy;
          best.x0 = Math.min(best.x0, o.x0); best.x1 = Math.max(best.x1, o.x1); best.y0 = Math.min(best.y0, o.y0); best.y1 = Math.max(best.y1, o.y1); } } }
    best.cx = best.sx / best.sum / aw; best.cy = best.sy / best.sum / ah;
  }
  let subj: any = null;
  if (best) { const area = (best.x1 - best.x0 + 1) * (best.y1 - best.y0 + 1) / N; if (area > 0.004 && area < 0.7) subj = best; }
  const corpo = corpoPeloRosto(rostos);
  if (corpo) {
    const lx = (v: number) => Math.min(aw - 1, Math.max(0, Math.round(v * W) - lef)), ly = (v: number) => Math.min(ah - 1, Math.max(0, Math.round(v * H) - top));
    const x0 = lx(corpo.x), x1 = lx(corpo.x + corpo.w), y0 = ly(corpo.y), y1 = ly(corpo.y + corpo.h);
    if (x1 - x0 > 3 && y1 - y0 > 3) subj = { x0, x1, y0, y1, cx: (x0 + x1) / 2 / aw, cy: (y0 + y1) / 2 / ah };
  }

  const ccx = subj ? subj.cx : 0.5, ccy = subj ? subj.cy : 0.5;
  let comp, compS;
  if (!subj) { comp = 'Sem sujeito claro'; compS = 'atenção espalhada pelo quadro'; }
  else {
    const side = ccx < 0.42 ? 'esquerda' : ccx > 0.58 ? 'direita' : 'centro';
    const third = Math.min(Math.abs(ccx - 1 / 3), Math.abs(ccx - 2 / 3)) < 0.07;
    comp = third ? 'Regra dos terços' : Math.abs(ccx - 0.5) < 0.07 ? 'Centralizada' : 'Livre';
    compS = side === 'centro' ? 'sujeito no centro' : 'sujeito à ' + side + ', espaço livre à ' + (side === 'esquerda' ? 'direita' : 'esquerda');
  }

  const bx0 = subj ? subj.x0 : 0, bx1 = subj ? subj.x1 : aw - 1, by0 = subj ? subj.y0 : 0, by1 = subj ? subj.y1 : ah - 1;
  let out = 0, nout = 0, oL = 0, oA = 0, oB = 0; const pad = Math.round(aw * 0.06);
  for (let y = Math.max(0, by0 - pad); y <= Math.min(ah - 1, by1 + pad); y++) for (let x = Math.max(0, bx0 - pad); x <= Math.min(aw - 1, bx1 + pad); x++) if (x < bx0 || x > bx1 || y < by0 || y > by1) { const j = y * aw + x; out += Lum[j]; oL += L[j]; oA += A[j]; oB += B[j]; nout++; }
  out /= nout || 1; oL /= nout || 1; oA /= nout || 1; oB /= nout || 1;
  const bw = bx1 - bx0 + 1, mask = new Uint8Array(bw * (by1 - by0 + 1)); let maxd = 0;
  const dist = (j) => Math.sqrt(0.5 * (L[j] - oL) ** 2 + (A[j] - oA) ** 2 + (B[j] - oB) ** 2);
  for (let y = by0; y <= by1; y++) for (let x = bx0; x <= bx1; x++) maxd = Math.max(maxd, dist(y * aw + x));
  const cut = subj && nout ? Math.max(10, maxd * 0.35) : -1;
  let mx = 0, my = 0, nm = 0;
  for (let y = by0; y <= by1; y++) for (let x = bx0; x <= bx1; x++) if (dist(y * aw + x) > cut) { mask[(y - by0) * bw + x - bx0] = 1; mx += x; my += y; nm++; }
  const mid = nm ? mx / nm : (bx0 + bx1) / 2, midy = nm ? my / nm : (by0 + by1) / 2;
  let le = 0, ri = 0, to = 0, bo = 0, nl = 0, nr = 0, nt = 0, nb = 0, inS = 0, nin = 0;
  for (let y = by0; y <= by1; y++) for (let x = bx0; x <= bx1; x++) { if (!mask[(y - by0) * bw + x - bx0]) continue; const v = Lum[y * aw + x]; if (x < mid) { le += v; nl++; } else { ri += v; nr++; } if (y < midy) { to += v; nt++; } else { bo += v; nb++; } inS += v; nin++; }
  le /= nl || 1; ri /= nr || 1; to /= nt || 1; bo /= nb || 1; inS /= nin || 1;
  if (subj) {
    let soma = 0, n = 0;
    const qx = Math.round(bw * 0.25), qy = Math.round((by1 - by0 + 1) * 0.25);
    for (let y = by0 + qy; y <= by1 - qy; y++) for (let x = bx0 + qx; x <= bx1 - qx; x++) { soma += Lum[y * aw + x]; n++; }
    if (n) inS = soma / n;
  }
  const dx = (le - ri) / (le + ri + 1e-6), dy = (to - bo) / (to + bo + 1e-6);
  const ratioL = Math.max(le, ri) / Math.max(1e-4, Math.min(le, ri));
  let dir;
  if (Math.abs(dx) < 0.12 && Math.abs(dy) < 0.3) dir = 'Frontal ou uniforme';
  else { const h = Math.abs(dx) >= 0.12 ? (dx > 0 ? 'esquerda' : 'direita') : '', v = Math.abs(dy) >= 0.3 ? (dy > 0 ? 'cima' : 'baixo') : ''; dir = 'Da ' + (v && h ? v + ', à ' + h : v || h); dir = dir.replace('Da cima', 'De cima').replace('Da baixo', 'De baixo'); }
  const bg = subj ? (out > inS * 1.6 ? 'mais claro (contraluz)' : out < inS / 1.6 ? 'mais escuro que o sujeito' : 'parecido com o sujeito') : '—';

  return { peloRosto: !!corpo, srcW, srcH, ratio, near, bars, act: { x: lef / W, y: top / H, w: aw / W, h: ah / H }, subj: subj && { x: subj.x0 / aw, y: subj.y0 / ah, w: (subj.x1 - subj.x0 + 1) / aw, h: (subj.y1 - subj.y0 + 1) / ah },
    comp, compS, key, med, stops, crushed, clipped, hist, palette, cct, warm, dir, dx, dy, ratioL: subj ? ratioL : null, bg };
}

const PRETO = 0.035, DURACAO_FADE = 2.5;

/** A imagem que surge do preto aos poucos, ou some nele, ainda é o mesmo plano. O corte seco para o preto continua sendo corte. */
function noFade(luz: number[], times: number[], k: number): boolean {
  const perto = (i: number) => i >= 0 && i < luz.length && Math.abs(times[i] - times[k]) <= DURACAO_FADE;
  const rampa = (de: number, passo: 1 | -1) => {
    let i = de, subidas = 0;
    while (perto(i + passo) && luz[i + passo] >= luz[i] * 1.03 + 0.002) { i += passo; subidas++; }
    return subidas >= 2 && luz[de] < luz[i] * 0.7 ? i : -1;
  };
  let a = k - 1; while (perto(a) && luz[a] >= PRETO && luz[a] <= luz[a + 1]) a--;
  if (perto(a) && luz[a] < PRETO && rampa(a + 1, 1) >= k) return true;
  let d = k; while (perto(d) && luz[d] >= PRETO && luz[d] <= luz[d - 1]) d++;
  return perto(d) && luz[d] < PRETO && rampa(d - 1, -1) >= 0 && rampa(d - 1, -1) < k;
}

export function detectCuts(diffs, times, dur, pix, luz?: number[]) {
  const cuts = [0];
  for (let k = 1; k < diffs.length; k++) {
    const win = diffs.slice(Math.max(1, k - 8), k).concat(diffs.slice(k + 1, k + 9));
    const base = win.length ? win.reduce((a, b) => a + b, 0) / win.length : 0;
    const cor = diffs[k] > 0.3 && diffs[k] > base * 3 + 0.05;
    let forma = false;
    if (pix && pix[k] > 0.12) {
      const viz = pix.slice(Math.max(1, k - 8), k).concat(pix.slice(k + 1, k + 9)).sort((a, b) => a - b);
      forma = pix[k] > (viz[viz.length >> 1] || 0) * 6;
    }
    if ((cor || forma) && !(luz && noFade(luz, times, k)) && times[k] - times[cuts[cuts.length - 1]] >= 0.5) cuts.push(k);
  }
  return cuts.map((k, i) => ({ k, start: times[k], end: i + 1 < cuts.length ? times[cuts[i + 1]] : dur }));
}

export function histDiff(a, b, total) {
  let d = 0;
  for (let i = 0; i < a.length; i++) d += Math.abs(a[i] - b[i]);
  return d / total / 2;
}

export function pixDiff(a, b) {
  let d = 0;
  for (let i = 0; i < a.length; i += 4) d += Math.abs(a[i] - b[i]) + Math.abs(a[i + 1] - b[i + 1]) + Math.abs(a[i + 2] - b[i + 2]);
  return d / (a.length / 4 * 3) / 255;
}
