export type Ponto = [number, number];
export type Segmento = [Ponto, Ponto];
export interface Lente { hfov: number; fullFrame: number; super35: number; faixa: [number, number] }
export type SemLente = 'paralelas' | 'direcoes';

export const LARGURA_FF = 36, LARGURA_S35 = 24.89;

type Reta = [number, number, number];
const reta = ([a, b]: Segmento): Reta => [a[1] - b[1], b[0] - a[0], a[0] * b[1] - b[0] * a[1]];
const cruzar = (a: Reta, b: Reta): Reta => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];

/**
 * A focal, em larguras do quadro. Cada par de linhas paralelas no mundo se encontra num ponto da imagem. Se os dois pares formam um ângulo reto,
 * os raios da câmera até os dois pontos também formam, e só uma focal faz isso acontecer.
 */
function focalRelativa(a: [Segmento, Segmento], b: [Segmento, Segmento], centro: Ponto, largura: number): number | SemLente {
  const noCentro = (s: Segmento) => s.map(([x, y]) => [(x - centro[0]) / largura, (y - centro[1]) / largura]) as unknown as Segmento;
  const fuga = (p: [Segmento, Segmento]) => cruzar(reta(noCentro(p[0])), reta(noCentro(p[1])));
  const u = fuga(a), v = fuga(b);
  const longe = (p: Reta) => Math.hypot(p[0], p[1]) >= 25 * Math.abs(p[2]);
  if (longe(u) || longe(v)) return 'paralelas';
  const f2 = -(u[0] * v[0] + u[1] * v[1]) / (u[2] * v[2]);
  return f2 > 0.05 && f2 < 400 ? Math.sqrt(f2) : 'direcoes';
}

/** `folga` é quanto a ponta de cada linha pode ter ficado fora do lugar, em larguras do quadro. A faixa cobre 80% dos sorteios dentro dela. */
export function estimarLente(a: [Segmento, Segmento], b: [Segmento, Segmento], centro: Ponto, largura: number, folga = 0.0015): Lente | SemLente {
  const f = focalRelativa(a, b, centro, largura);
  if (typeof f === 'string') return f;
  let s = 7;
  const sorte = () => { s = (s * 48271) % 2147483647; return (s / 2147483647 - 0.5) * 2 * folga * largura; };
  const mexer = (p: [Segmento, Segmento]) => p.map((seg) => seg.map(([x, y]) => [x + sorte(), y + sorte()])) as [Segmento, Segmento];
  const outras = Array.from({ length: 300 }, () => focalRelativa(mexer(a), mexer(b), centro, largura)).filter((x) => typeof x === 'number').sort((x, y) => x - y);
  if (outras.length < 200) return 'paralelas';
  const mm = (x: number) => x * LARGURA_FF;
  return { hfov: (2 * Math.atan(0.5 / f) * 180) / Math.PI, fullFrame: mm(f), super35: f * LARGURA_S35, faixa: [mm(outras[Math.floor(outras.length * 0.1)]), mm(outras[Math.floor(outras.length * 0.9)])] };
}
