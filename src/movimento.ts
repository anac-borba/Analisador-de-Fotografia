export type Movimento = 'parada' | 'direita' | 'esquerda' | 'cima' | 'baixo' | 'aproxima' | 'afasta' | 'mao';
export interface Passo { dx: number; dy: number; zoom: number; certeza: number }

/** Quanto a imagem andou e cresceu de `a` para `b`, em fração da largura. Quem se mexe no quadro pesa pouco. */
export function medirPasso(a: Float32Array, b: Float32Array, w: number, h: number): Passo {
  const cx = w / 2, cy = h / 2;
  let p = [0, 0, 0], certeza = 0;
  const em = (m: Float32Array, x: number, y: number) => { const x0 = Math.floor(x), y0 = Math.floor(y), u = x - x0, v = y - y0, k = y0 * w + x0; return (m[k] * (1 - u) + m[k + 1] * u) * (1 - v) + (m[k + w] * (1 - u) + m[k + w + 1] * u) * v; };
  const reduzir = (m: Float32Array) => { const o = new Float32Array(w * h); for (let y = 2; y < h - 2; y++) for (let x = 2; x < w - 2; x++) { let s = 0; for (let j = -2; j <= 2; j++) for (let i = -2; i <= 2; i++) s += m[(y + j) * w + x + i]; o[y * w + x] = s / 25; } return o; };
  for (const [A, B, borda, voltas] of [[reduzir(a), reduzir(b), 3, 12], [a, b, 1, 8]] as const) {
    for (let it = 0; it < voltas; it++) {
      const H = [0, 0, 0, 0, 0, 0], g = [0, 0, 0], res: number[] = [], linhas: number[][] = [];
      for (let y = borda + 1; y < h - borda - 2; y++) for (let x = borda + 1; x < w - borda - 2; x++) {
        const X = x + p[0] + p[2] * (x - cx), Y = y + p[1] + p[2] * (y - cy);
        if (X < borda + 1 || Y < borda + 1 || X >= w - borda - 2 || Y >= h - borda - 2) continue;
        const gx = (em(B, X + 1, Y) - em(B, X - 1, Y)) / 2, gy = (em(B, X, Y + 1) - em(B, X, Y - 1)) / 2;
        linhas.push([gx, gy, gx * (x - cx) + gy * (y - cy), A[y * w + x] - em(B, X, Y)]);
        res.push(Math.abs(linhas[linhas.length - 1][3]));
      }
      if (linhas.length < 50) return { dx: 0, dy: 0, zoom: 0, certeza: 0 };
      const corte = 4.7 * Math.max(0.004, res.sort((i, j) => i - j)[res.length >> 1] * 1.48);
      let textura = 0, bons = 0;
      for (const [i, j, k, e] of linhas) {
        const u = e / corte, q = Math.abs(u) < 1 ? (1 - u * u) ** 2 : 0;
        textura += i * i + j * j; bons += q;
        H[0] += q * i * i; H[1] += q * i * j; H[2] += q * i * k; H[3] += q * j * j; H[4] += q * j * k; H[5] += q * k * k;
        g[0] += q * i * e; g[1] += q * j * e; g[2] += q * k * e;
      }
      certeza = textura / linhas.length > 2e-4 ? bons / linhas.length : 0;
      H[0] += 1e-6; H[3] += 1e-6; H[5] += 1e-4;
      const [m, n, o, q, r, s] = H, det = m * (q * s - r * r) - n * (n * s - r * o) + o * (n * r - q * o);
      if (Math.abs(det) < 1e-14) break;
      const d = [((q * s - r * r) * g[0] + (o * r - n * s) * g[1] + (n * r - o * q) * g[2]) / det, ((o * r - n * s) * g[0] + (m * s - o * o) * g[1] + (n * o - m * r) * g[2]) / det, ((n * r - o * q) * g[0] + (n * o - m * r) * g[1] + (m * q - n * n) * g[2]) / det];
      p = p.map((v, i) => v + Math.max(-4, Math.min(4, d[i])));
      if (Math.hypot(d[0], d[1], d[2] * cx) < 0.003) break;
    }
  }
  return { dx: p[0] / w, dy: p[1] / w, zoom: p[2], certeza };
}

/** Sem textura que dê para seguir, o tipo fica indefinido. O movimento de um plano inteiro, a partir dos passos entre quadros vizinhos. `escala` estende a medida quando só parte do plano foi lida. */
export function classificar(passos: Passo[], escala = 1): { tipo: Movimento | undefined; quanto: number } {
  const bons = passos.filter((p) => p.certeza > 0.25);
  if (bons.length < passos.length * 0.3 || !bons.length) return { tipo: undefined, quanto: 0 };
  const k = (escala * passos.length) / bons.length, soma = (f: (p: Passo) => number) => bons.reduce((a, p) => a + f(p), 0) * k;
  const x = -soma((p) => p.dx), y = soma((p) => p.dy), z = Math.exp(soma((p) => p.zoom)) - 1, tremor = (bons.reduce((a, p) => a + Math.hypot(p.dx, p.dy), 0) * k) / Math.max(1, passos.length * escala);
  const forcas: [number, Movimento][] = [[Math.abs(x), x > 0 ? 'direita' : 'esquerda'], [Math.abs(y), y > 0 ? 'cima' : 'baixo'], [Math.abs(z) * 0.8, z > 0 ? 'aproxima' : 'afasta']];
  const [v, tipo] = forcas.sort((a, b) => b[0] - a[0])[0];
  if (v < 0.035) return tremor > 0.004 ? { tipo: 'mao', quanto: tremor } : { tipo: 'parada', quanto: 0 };
  return { tipo, quanto: tipo === 'aproxima' || tipo === 'afasta' ? Math.abs(z) : v };
}
