export interface Traco { asl: number | null; silencio: number | null; contraste: number | null; simetria: number | null; perto: number | null; anda: number | null; quente: number | null }
export type Nota = { traco: keyof Traco; sentido: 'mais' | 'menos'; valor: number; razao?: number };

const media = (v: (number | null)[]) => { const u = v.filter((x): x is number => x !== null); return u.length ? u.reduce((a, b) => a + b, 0) / u.length : null; };
export const juntar = (l: Traco[]): Traco => Object.fromEntries((['asl', 'silencio', 'contraste', 'simetria', 'perto', 'anda', 'quente'] as const).map((k) => [k, media(l.map((x) => x[k]))])) as unknown as Traco;

/** No que estes filmes se afastam dos outros do caderno. O mais marcante vem primeiro. */
export function assinatura(grupo: Traco[], resto: Traco[]): Nota[] {
  const a = juntar(grupo), b = juntar(resto), notas: (Nota & { peso: number })[] = [];
  if (a.asl && b.asl) { const r = a.asl / b.asl; if (r > 1.25 || r < 0.8) notas.push({ traco: 'asl', sentido: r > 1 ? 'mais' : 'menos', valor: a.asl, razao: r > 1 ? r : 1 / r, peso: Math.abs(Math.log2(r)) }); }
  for (const k of ['silencio', 'contraste', 'simetria', 'perto', 'anda', 'quente'] as const) {
    if (a[k] === null || b[k] === null) continue;
    const d = a[k]! - b[k]!;
    if (Math.abs(d) >= 0.1) notas.push({ traco: k, sentido: d > 0 ? 'mais' : 'menos', valor: a[k]!, peso: Math.abs(d) * 2.5 });
  }
  return notas.sort((x, y) => y.peso - x.peso).map(({ peso, ...n }) => n);
}
