import { estimarLente, type Lente, type Ponto, type Segmento, type SemLente } from './lente';

const INICIO: Segmento[] = [[[0.282, 0.496], [0.478, 0.714]], [[0.513, 0.367], [0.717, 0.493]], [[0.274, 0.433], [0.435, 0.357]], [[0.556, 0.724], [0.724, 0.556]]];

/** As quatro linhas que a pessoa ajusta sobre o quadro, com o mouse, o dedo ou as setas do teclado. */
export function criarLinhas(palco: HTMLElement, rotulo: (linha: number, ponta: number) => string, mudou: () => void) {
  let linhas: Segmento[] = structuredClone(INICIO), mexidas = false;
  const camada = document.createElement('div');
  camada.id = 'linhasLente';
  camada.hidden = true;
  camada.innerHTML = `<svg preserveAspectRatio="none" viewBox="0 0 1 1" aria-hidden="true">${linhas.map((_, i) => `<line class="${i < 2 ? 'par1' : 'par2'}"/>`).join('')}</svg>`;
  const tracos = [...camada.querySelectorAll('line')];
  const pontas = linhas.flatMap((_, i) => [0, 1].map((k) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = i < 2 ? 'par1' : 'par2';
    const mover = (x: number, y: number) => { linhas[i][k] = [Math.min(1, Math.max(0, x)), Math.min(1, Math.max(0, y))]; mexidas = true; desenhar(); mudou(); };
    b.addEventListener('pointerdown', (e) => { b.setPointerCapture(e.pointerId); e.preventDefault(); b.focus(); });
    b.addEventListener('pointermove', (e) => {
      if (!b.hasPointerCapture(e.pointerId)) return;
      const r = camada.getBoundingClientRect();
      mover((e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height);
    });
    b.addEventListener('keydown', (e) => {
      const d = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key];
      if (!d) return;
      e.preventDefault();
      const r = camada.getBoundingClientRect(), passo = e.shiftKey ? 10 : 1, [x, y] = linhas[i][k];
      mover(x + (d[0] * passo) / r.width, y + (d[1] * passo) / r.height);
    });
    camada.append(b);
    return { b, i, k };
  }));
  function desenhar() {
    tracos.forEach((l, i) => { const [a, b] = linhas[i]; l.setAttribute('x1', String(a[0])); l.setAttribute('y1', String(a[1])); l.setAttribute('x2', String(b[0])); l.setAttribute('y2', String(b[1])); });
    pontas.forEach(({ b, i, k }) => { b.style.left = linhas[i][k][0] * 100 + '%'; b.style.top = linhas[i][k][1] * 100 + '%'; b.setAttribute('aria-label', rotulo(i + 1, k + 1)); });
  }
  desenhar();
  palco.append(camada);
  return {
    mostrar(sim: boolean) { camada.hidden = !sim; desenhar(); },
    recomecar() { linhas = structuredClone(INICIO); mexidas = false; desenhar(); },
    mexidas: () => mexidas,
    /** `area` é a parte do quadro com imagem, sem as barras pretas: o centro da lente fica no meio dela. */
    medir(largura: number, altura: number, area: { x: number; y: number; w: number; h: number }): Lente | SemLente {
      const [a, b, c, d] = linhas.map((s) => s.map(([x, y]) => [x * largura, y * altura] as Ponto) as unknown as Segmento);
      return estimarLente([a, b], [c, d], [(area.x + area.w / 2) * largura, (area.y + area.h / 2) * altura], area.w * largura);
    },
  };
}
