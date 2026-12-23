# Analisador de fotografia

[![Testes](https://github.com/anac-borba/Analisador-de-Fotografia/actions/workflows/testes.yml/badge.svg)](https://github.com/anac-borba/Analisador-de-Fotografia/actions/workflows/testes.yml)
![JavaScript](https://img.shields.io/badge/JavaScript-sem%20depend%C3%AAncias-F7DF1E)
![Licença MIT](https://img.shields.io/badge/licen%C3%A7a-MIT-555)

*Read in English: [README.en.md](README.en.md)*

Ferramenta para estudar a fotografia de filmes. Você envia um print ou um trecho de vídeo, e ela mostra a proporção de tela, a composição, a paleta, a exposição e a direção da luz. No vídeo, também separa os planos pelos cortes.

Tudo roda no navegador: o arquivo não sai do computador e não existe servidor.

**[Abrir o analisador](https://anac-borba.github.io/Analisador-de-Fotografia/)**

<img src="docs/print.png" alt="Análise de um quadro: letterbox 2,39:1, sujeito no terço esquerdo, paleta e luz vindo da esquerda" width="100%">

<img src="docs/trecho.png" alt="Análise de um trecho: faixa de cores, três planos detectados e a ficha do plano escolhido" width="100%">

## Por que fiz

Estudo fotografia de cinema por conta própria e queria um jeito rápido de analisar um plano: quanto contraste ele usa, de onde vem a luz, qual é a paleta. Este é o primeiro módulo de um projeto maior, que vai do estudo de referências à pré-visualização da cena em 3D.

## O que ele mede

```mermaid
flowchart LR
  in["Quadro ou trecho de vídeo"] --> canvas["Pixels no canvas"]
  canvas --> prop["Proporção de tela"]
  canvas --> sal["Saliência em Lab"] --> comp["Sujeito e composição"] --> luz["Direção da luz"]
  canvas --> pal["Paleta<br/>k-means em Lab"]
  canvas --> exp["Exposição e tom"]
  canvas --> cortes["Cortes no vídeo"]
```

| Item | Como é calculado |
|---|---|
| Proporção de tela | Procura faixas pretas uniformes e simétricas nas bordas (letterbox e pillarbox) e arredonda para o formato de cinema mais próximo, como 1,85 ou 2,39 |
| Sujeito e composição | Mapa de saliência por diferença centro-entorno em Lab, em duas escalas, e a maior região de destaque. A posição dela define regra dos terços, centralizada ou livre |
| Paleta | k-means com 5 grupos no espaço Lab, que separa cores do jeito que o olho percebe |
| Exposição | Histograma de luminância, chave baixa/média/alta pela mediana, stops usados entre os percentis 2 e 98, áreas pretas e estouradas |
| Luz | Compara o brilho dos dois lados do sujeito, usando só os pixels que se diferenciam do fundo, e o brilho do fundo em volta para identificar contraluz |
| Tom | Cor média dos meios-tons, convertida para temperatura equivalente (fórmula de McCamy) |
| Cortes no vídeo | Compara cada amostra com a anterior de dois jeitos: pelo histograma de cor e pixel a pixel. Um corte é um salto muito maior que a variação dos quadros vizinhos, o que evita confundir movimento com corte |

## Decisões

| Decisão | Motivo | Custo |
|---|---|---|
| Algoritmos clássicos em vez de rede neural | Rodam em milissegundos no navegador, sem baixar modelo, e cada número tem explicação | Erram mais em cenas cheias, onde um modelo treinado acertaria o sujeito |
| Tudo no navegador | Privacidade e custo zero de servidor | Vídeos longos ficam lentos; por isso o limite de 3 minutos |
| Análise numa versão de 320 px do quadro | Rápida o bastante para analisar cada plano de um vídeo | Detalhes pequenos somem |
| Sem framework | Uma tela só, carrega na hora | Com mais telas, eu passaria para React |

## Limites conhecidos

- A detecção do sujeito pode falhar em cenas com muitos elementos ou fundo detalhado.
- Luz de cima ou de baixo é a medida menos confiável, porque o formato do corpo engana a comparação.
- A temperatura é da cor média da imagem, depois da correção de cor, não da luz usada no set.
- Uma cena noturna com barras pretas reais e céu totalmente preto pode confundir a proporção.
- Ainda não estima o tipo de plano nem a lente: é a próxima etapa.

## Testes

```bash
npm test
```

Os testes geram imagens sintéticas com resultado conhecido (letterbox, sujeito no terço, luz lateral, contraluz, cortes) e conferem cada medida. Rodam a cada push no GitHub Actions.

## Cortes, comparados com o PySceneDetect

Usei o [PySceneDetect](https://github.com/Breakthrough/PySceneDetect) como referência em dois trechos de vídeo que ele usa nos próprios testes (1 min 48 s no total) e conferi no olho cada discordância. Só com o histograma de cor, o analisador achava 17 dos 26 cortes secos: quando dois planos escuros se seguem, as cores caem nas mesmas caixas e o salto some. Com a comparação pixel a pixel, acha os 26.

Os limiares foram ajustados nesses mesmos trechos, então o acerto em outros filmes pode ser menor. Fusões e fades continuam sendo marcados às vezes, e às vezes não.

## Medir com filmes de verdade

Imagem sintética mostra que a conta está certa, não que ela funciona em cinema. Para isso existe a [página de rotulagem](https://anac-borba.github.io/Analisador-de-Fotografia/rotular.html): você responde o que vê em cada quadro, sem ver o que o analisador mediu, e ela calcula o acerto de cada medida.

- Quadros do mesmo filme ficam sempre no mesmo grupo. Cerca de 40% dos filmes vão para o **teste**, que não é usado para ajustar o algoritmo.
- Cada acerto vem com a faixa provável de 95% e com o resultado de chutar sempre a resposta mais comum. Uma medida só presta se passar desse chute.
- Só os rótulos vão para o repositório (`eval/rotulos.json`). Os quadros são dos filmes e não são publicados.

```bash
npm run eval
```

Os resultados entram aqui quando os primeiros 50 quadros estiverem rotulados.

## Rodar no computador

```bash
npm run dev
```

Abre em http://localhost:8000. Precisa do Python 3, só para servir os arquivos.

## Estrutura

```
index.html     tela, leitura do arquivo e do vídeo
analise.js     cálculos, sem dependências (usado pela tela e pelos testes)
rotular.html   página para rotular quadros e medir o acerto
avaliacao.js   comparação entre rótulos e análise
eval/          rótulos exportados e script de medição
tests/         testes com imagens sintéticas
```

## Próximos passos

1. Estimar o tipo de plano (detecção de rosto e corpo) e a lente aproximada.
2. Testar com quadros reais rotulados à mão e publicar o acerto de cada medida.
3. Botão "recriar este plano", que leva a análise para a pré-visualização 3D.

## Licença

MIT. Veja [LICENSE](LICENSE).

Quer contribuir? Veja o [CONTRIBUTING.md](CONTRIBUTING.md).
