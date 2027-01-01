export interface Curvas { ritmo: number[]; som: number[] | null; luz: number[]; movimento: number[]; tensao: number[] }

const suavizar = (v: number[], r: number) => v.map((_, i) => { let s = 0, n = 0; for (let j = Math.max(0, i - r); j <= Math.min(v.length - 1, i + r); j++) { const p = 1 - Math.abs(i - j) / (r + 1); s += v[j] * p; n += p; } return s / n; });
const normal = (v: number[]) => { const o = [...v].sort((a, b) => a - b), a = o[Math.floor(o.length * 0.03)], b = o[Math.floor((o.length - 1) * 0.97)]; return v.map((x) => (b - a < 1e-6 ? 0.5 : Math.max(0, Math.min(1, (x - a) / (b - a))))); };

/** Cortes, som, movimento e luz na mesma régua, de 0 a 1. A tensão junta cortes rápidos, som alto e movimento. */
export function curvas(planos: { start: number; end: number }[], luz: number[], movimento: number[], niveis: number[] | null, duracao: number, pontos = 160): Curvas {
  const n = pontos, t = (i: number) => ((i + 0.5) / n) * duracao, r = Math.max(2, Math.round(n / 24));
  const amostra = (v: number[]) => Array.from({ length: n }, (_, i) => { const a = Math.floor((i / n) * v.length), b = Math.max(a + 1, Math.floor(((i + 1) / n) * v.length)); return v.slice(a, b).reduce((s, x) => s + x, 0) / (b - a) || 0; });
  const ritmo = normal(suavizar(Array.from({ length: n }, (_, i) => { const p = planos.find((q) => t(i) < q.end) ?? planos[planos.length - 1]; return -Math.log(Math.max(0.2, p.end - p.start)); }), r));
  const som = niveis?.length ? normal(suavizar(amostra(niveis.map((d) => Math.max(-70, d))), r)) : null, mov = normal(suavizar(amostra(movimento), r)), claro = suavizar(amostra(luz), 1).map((v) => Math.min(1, v));
  const tensao = suavizar(ritmo.map((v, i) => (som ? v * 0.4 + som[i] * 0.35 + mov[i] * 0.25 : v * 0.6 + mov[i] * 0.4)), 1);
  return { ritmo, som, luz: claro, movimento: mov, tensao };
}
