export type Escala = 'pp' | 'close' | 'mc' | 'medio' | 'americano' | 'geral';
export const ESCALAS: Escala[] = ['pp', 'close', 'mc', 'medio', 'americano', 'geral'];

export const CORES_ESCALA: Record<Escala, string> = { pp: '#f2c14e', close: '#e8833a', mc: '#c2553a', medio: '#7a8fb8', americano: '#4f6d8a', geral: '#38404f' };

export interface Rosto { x: number; y: number; w: number; h: number; confianca: number }

export function escalaPeloRosto(alturaRosto: number): Escala {
  if (alturaRosto >= 0.45) return 'pp';
  if (alturaRosto >= 0.25) return 'close';
  if (alturaRosto >= 0.14) return 'mc';
  if (alturaRosto >= 0.08) return 'medio';
  if (alturaRosto >= 0.045) return 'americano';
  return 'geral';
}

export function escalaDoQuadro(rostos: Rosto[], areaUtil = { y: 0, h: 1 }): Escala {
  if (!rostos.length) return 'geral';
  const maior = rostos.reduce((a, b) => (b.h > a.h ? b : a));
  return escalaPeloRosto(maior.h / Math.max(0.01, areaUtil.h));
}

export function distribuicao(planos: { duracao: number; escala?: Escala }[]): Record<Escala, number> {
  const out = Object.fromEntries(ESCALAS.map((e) => [e, 0])) as Record<Escala, number>;
  const total = planos.reduce((a, p) => a + (p.escala ? p.duracao : 0), 0);
  if (!total) return out;
  for (const p of planos) if (p.escala) out[p.escala] += p.duracao / total;
  return out;
}

let modelo: Promise<{ detectar(c: HTMLCanvasElement): Promise<Rosto[]> }> | null = null;

export function carregarDetector(base: string) {
  modelo ??= (async () => {
    const fa = await import(/* @vite-ignore */ `${base}face-api.esm.js`);
    await fa.nets.tinyFaceDetector.loadFromUri(base);
    const opcoes = new fa.TinyFaceDetectorOptions({ inputSize: 416, scoreThreshold: 0.45 });
    return {
      async detectar(c: HTMLCanvasElement): Promise<Rosto[]> {
        const r = await fa.detectAllFaces(c, opcoes);
        return r.map((d: { box: { x: number; y: number; width: number; height: number }; score: number }) => ({
          x: d.box.x / c.width, y: d.box.y / c.height, w: d.box.width / c.width, h: d.box.height / c.height, confianca: d.score,
        }));
      },
    };
  })();
  modelo.catch(() => { modelo = null; });
  return modelo;
}
