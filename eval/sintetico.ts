import { writeFileSync } from 'node:fs';
import { analyzePixels } from '../src/analise.ts';
import { resposta, tabela, FORMATOS } from '../src/avaliacao.ts';

const W = 480, H = 270, N = Number(process.argv[2] ?? 400);
let semente = 20261223;
const rnd = () => ((semente = (semente * 16807) % 2147483647) / 2147483647);
const escolher = <T,>(xs: T[]) => xs[Math.floor(rnd() * xs.length)];
const rotuloFormato = (r: number) => (FORMATOS.find((f) => f[1].includes(r)) ?? ['outro'])[0];

interface Cena { proporcao: number; sx: number; sy: number; sw: number; sh: number; luz: 'esquerda' | 'direita' | 'nenhum'; chave: 'alta' | 'baixa' | 'media'; fundo: 'claro' | 'escuro' | 'parecido'; matiz: number[] }

function gerar(): Cena {
  const chave = escolher(['alta', 'baixa', 'media'] as const);
  const opcoes = chave === 'alta' ? (['claro', 'parecido'] as const) : chave === 'baixa' ? (['escuro', 'parecido'] as const) : (['claro', 'escuro', 'parecido'] as const);
  return {
    proporcao: escolher([1.78, 1.85, 2.39, 1.33]),
    sx: escolher([1 / 3, 0.5, 2 / 3]) + (rnd() - 0.5) * 0.04,
    sy: 0.45 + (rnd() - 0.5) * 0.1,
    sw: 0.12 + rnd() * 0.08,
    sh: 0.4 + rnd() * 0.2,
    luz: escolher(['esquerda', 'direita', 'nenhum'] as const),
    chave,
    fundo: escolher([...opcoes]),
    matiz: [0.9 + rnd() * 0.2, 0.9 + rnd() * 0.2, 0.9 + rnd() * 0.2],
  };
}

function renderizar(c: Cena) {
  const px = new Uint8ClampedArray(W * H * 4);
  let ax0 = 0, ax1 = W, ay0 = 0, ay1 = H;
  if (c.proporcao > W / H + 0.02) { const h = Math.round(W / c.proporcao); ay0 = Math.round((H - h) / 2); ay1 = ay0 + h; }
  else if (c.proporcao < W / H - 0.02) { const w = Math.round(H * c.proporcao); ax0 = Math.round((W - w) / 2); ax1 = ax0 + w; }
  const aw = ax1 - ax0, ah = ay1 - ay0;
  const fundo = c.chave === 'alta' ? 0.7 + rnd() * 0.2 : c.chave === 'baixa' ? 0.08 + rnd() * 0.12 : 0.34 + rnd() * 0.2;
  const sujeito = c.fundo === 'claro' ? fundo / 2.4 : c.fundo === 'escuro' ? Math.min(0.95, fundo * 2.4) : fundo * (0.92 + rnd() * 0.16);
  const lado = c.luz === 'nenhum' ? 0 : c.luz === 'esquerda' ? 1 : -1;
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const i = (y * W + x) * 4;
    let v = 0;
    if (x >= ax0 && x < ax1 && y >= ay0 && y < ay1) {
      const u = (x - ax0) / aw, w = (y - ay0) / ah;
      const dx = (u - c.sx) / (c.sw / 2), dy = (w - c.sy) / (c.sh / 2);
      if (dx * dx + dy * dy <= 1) {
        const k = lado === 0 ? 1 : 1 + 0.45 * -lado * dx;
        v = sujeito * k;
      } else v = fundo * (0.9 + 0.2 * w);
      v *= 0.96 + rnd() * 0.08;
    }
    const g = Math.max(0, Math.min(1, v)) * 255;
    px[i] = g * c.matiz[0]; px[i + 1] = g * c.matiz[1]; px[i + 2] = g * c.matiz[2]; px[i + 3] = 255;
  }
  const rotulo = {
    formato: rotuloFormato(c.proporcao),
    sujeito: { x: (ax0 + c.sx * aw) / W, y: (ay0 + c.sy * ah) / H },
    lado: c.luz,
    altura: 'nenhuma',
    fundo: c.fundo,
    chave: c.chave,
  };
  return { px, rotulo };
}

const itens = [];
for (let n = 0; n < N; n++) {
  const { px, rotulo } = renderizar(gerar());
  const pred = resposta(analyzePixels(px, W, H, W * 4, H * 4));
  itens.push({ filme: `sintetico-${n}`, rotulo, pred });
}
const md = `Conjunto sintético: ${N} quadros gerados com valores conhecidos (proporção, posição do sujeito, lado da luz, fundo e chave), semente fixa.\n\n${tabela(itens)}\n`;
console.log(md);
if (process.env.CONFUSAO) console.log(JSON.stringify((await import("../src/avaliacao.ts")).medir(itens).filter((m) => m.id === "fundo" || m.id === "lado").map((m) => [m.id, m.confusao])));
if (process.argv[3]) writeFileSync(process.argv[3], md);
