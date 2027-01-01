# Analisador de fotografia

[![Testes](https://github.com/anac-borba/Analisador-de-Fotografia/actions/workflows/testes.yml/badge.svg)](https://github.com/anac-borba/Analisador-de-Fotografia/actions/workflows/testes.yml)
![TypeScript](https://img.shields.io/badge/TypeScript-3178C6)
![Licença MIT](https://img.shields.io/badge/licen%C3%A7a-MIT-555)

*Read in English: [README.en.md](README.en.md)*

**Situação:** estável e completo. Daqui para a frente, só correções.

Ferramenta para estudar a fotografia de filmes. Você envia um print ou um trecho de vídeo, e ela mostra a proporção de tela, a composição, a paleta, a exposição e a direção da luz. No vídeo, também separa os planos pelos cortes.

Tudo roda no navegador: o arquivo não sai do computador e não existe servidor.

**[Abrir o analisador](https://anac-borba.github.io/Analisador-de-Fotografia/)**

<img src="docs/print.png" alt="Análise de um quadro de A Carruagem Fantasma: sujeito à esquerda e luz vindo da direita" width="100%">

<img src="docs/trecho.png" alt="Análise de um trecho: faixa de cores, três planos detectados e a ficha do plano escolhido" width="100%">


Os projetos das quatro ferramentas ficam na **[central do Lumière](https://anac-borba.github.io/Gerador-de-LUT/projetos.html)**, que junta tudo por plano e gera o dossiê em PDF.

Faz parte do **[Projeto Lumière](https://anac-borba.github.io/projeto-lumiere/)**: as quatro ferramentas compartilham um arquivo de projeto `.lumiere` e a biblioteca de cor [cor-cinema](https://github.com/anac-borba/Gerador-de-LUT/tree/main/pacote). Interface em português e inglês, modo claro e escuro, funciona offline. Código em TypeScript.

## Que lente foi usada

Bordas paralelas no mundo se aproximam na imagem, e o quanto elas se aproximam depende da lente. Você põe duas linhas sobre bordas paralelas do cenário e outras duas sobre bordas que formam ângulo reto com as primeiras, como os lados de uma mesa. A ferramenta mostra a focal em Full Frame e em Super 35 e a faixa em que ela pode estar.

Em 200 cenas sorteadas, com até 1 pixel de erro em cada ponta, o erro do meio foi de 1,2%, e em nove de cada dez ficou abaixo de 3,5%. Um teste refaz a conta numa mesa renderizada no Blender com lente conhecida. Num filme de verdade o erro é maior, porque o quadro pode ter sido cortado, a lente pode distorcer e as anamórficas esticam a imagem.

## Novo na versão 2.10

- **Movimento de câmera** de cada plano do vídeo: parada, panorâmica, tilt, aproximação ou câmera na mão.
- **Importar `.otio`.** Os cortes da sua linha do tempo entram no lugar dos detectados.
- **Comparar dois quadros** lado a lado, com todas as medidas.
- **Composição.** Simetria, linhas de fuga e peso visual sobre o quadro.
- Harmonia da paleta e quadros parecidos entre os que você já salvou.
- **Curva de tensão** do trecho, feita com o ritmo dos cortes, o som e o movimento.
- **Assinatura do diretor** e **ficha do filme em PDF** no Caderno.
- Vídeos de até 30 minutos, em vez de 3.

## Novo na versão 2.9

- **Refazer na Previs.** Leva o quadro, sem as tarjas pretas, para o lado do set da Previs, com a lente estimada e a proporção já ajustadas.

## Novo na versão 2.3

- Falsa cor e zonas de Ansel Adams sobre o quadro, com o histograma das zonas, o contraste e a porcentagem de pretos cortados e brancos estourados.
- No Caderno, comparação por direção de fotografia, país, década ou direção, com paleta, ritmo, silêncio, contraste, zonas e escalas de cada grupo.
- Sugestões de filmes conhecidos pela fotografia, de vários países e épocas, para começar a comparação.

## Novo na versão 2.2

- Ritmo da montagem: duração média e mediana dos planos, o plano mais longo e um gráfico com a duração de cada um. Dá para comparar o ritmo com outros trechos salvos no projeto.
- Som e silêncio: o áudio do trecho é lido no navegador, os silêncios aparecem numa faixa embaixo da linha do tempo e cada plano mostra quanto dele é silêncio.
- Rostos e escala do plano: um detector de rostos (face-api, com o modelo Tiny Face Detector, carregado só quando você pede) estima a escala de cada plano pelo tamanho do maior rosto, do primeiríssimo plano ao plano geral.
- Caderno de cinema (`caderno.html`): os filmes que você estuda, com os quadros, as paletas, o ritmo, o silêncio e as escalas salvos nas ferramentas, além de anotações. Também dá para colocar fotos do filme direto na página. Exporta em Markdown e imprime.

## Novo na versão 2.0

- **Color script.** A cor média de cada plano do trecho, na duração dele, com exportação em PNG.
- **Projeto Lumière.** Salva o quadro e a análise (paleta, luz, proporção, cortes e color script) no projeto; o Gerador de LUT usa o quadro como referência.
- **Medição sintética.** Em 400 quadros gerados com valores conhecidos: proporção de tela, sujeito, chave e fundo acima de 99%, lado da luz 86% ([`eval/sintetico.md`](eval/sintetico.md), `npm run sintetico`). A medição revelou um erro no fundo (67%), já corrigido.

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
| Tudo no navegador | Privacidade e custo zero de servidor | Vídeos longos demoram; por isso o limite de 30 minutos |
| Análise numa versão de 320 px do quadro | Rápida o bastante para analisar cada plano de um vídeo | Detalhes pequenos somem |
| Sem framework | Uma tela só, carrega na hora | Com mais telas, eu passaria para React |

## Limites conhecidos

- Sem rosto no quadro, a detecção do sujeito pode falhar em cenas com muitos elementos ou fundo detalhado.
- A ferramenta mostra só o lado da luz. Luz de cima ou de baixo errou demais quando foi medida em filmes, porque o formato do corpo engana a comparação.
- A temperatura é da cor média da imagem, depois da correção de cor, não da luz usada no set.
- Uma cena noturna com barras pretas reais e céu totalmente preto pode confundir a proporção.
- A escala do plano sai do tamanho do rosto, então falha quando ninguém mostra o rosto. A lente só é estimada quando o cenário tem bordas retas para marcar.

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

Resultado no grupo de teste (24 quadros de 8 filmes, de um total de 51 quadros de 17 filmes). A coluna "Antes" é a primeira medição, sem o detector de rostos:

| Medida | Quadros | Antes | Com rostos | Faixa provável (95%) | Chutar sempre o mais comum |
|---|---|---|---|---|---|
| Sujeito | 23 | 39% | **57%** | 37% a 74% | - |
| Luz: lado | 9 | 22% | **56%** | 27% a 81% | 44% |
| Luz: altura | 9 | 33% | **33%** | 12% a 65% | 56% |
| Fundo | 19 | 47% | **63%** | 41% a 81% | 53% |
| Chave | 24 | 75% | **75%** | 55% a 88% | 63% |
| Tom | 24 | 71% | **71%** | 51% a 85% | 42% |

- **Referência definida antes:** as 51 respostas foram registradas antes de o analisador rodar e não mudaram depois de ver o resultado.
- **Teste separado:** o grupo de cada filme sai de uma conta sobre o nome dele, não de escolha. A tabela mostra só os filmes que não serviram para ajuste.
- **Dúvida fica de fora:** quando não dava para afirmar algo sobre o quadro, a resposta ficou em branco e não entrou na conta.
- **Dá para refazer:** as respostas e o que o analisador mediu estão em `eval/rotulos.json`, e `npm run eval` recalcula a tabela.
- **Limite da referência:** ela vem de um avaliador só, um modelo multimodal (Claude). O próximo passo é comparar com avaliadores humanos independentes.
- **Revisão humana:** revisei 15 quadros sorteados, partindo das respostas do modelo. Mantive as que ele deu e completei a direção da luz em 11 quadros que ele tinha deixado em branco. Está em `eval/revisao.json` e não entra na tabela, porque foi feita depois da medição.
- **Quadros:** três por filme, quase todos escolhidos por posição fixa na galeria do [Screenmusings](https://screenmusings.org/movie/).
- **O que mudou:** a maioria dos erros vinha de olhar para o lugar errado do quadro. Agora, quando há um rosto, o sujeito é a pessoa. O sujeito e o fundo melhoraram sem mexer em nenhum limiar deles. A mudança foi escolhida só com os filmes de ajuste (sujeito de 14 para 20 acertos em 25, fundo de 10 para 15 em 23).
- **O que dá para usar:** o tom passa bem do chute. A chave e o fundo passam por pouco.
- **O que ainda não é confiável:** a altura da luz fica abaixo do chute, por isso não aparece na ferramenta. Ela continua na medição, para quem quiser melhorar. O lado da luz subiu, mas são só 9 quadros, e nos filmes de ajuste ele não mudou. Use como pista.
- **Cuidado ao ler:** é a segunda vez que o grupo de teste é medido, e as faixas são largas. Para afirmar mais, faltam filmes novos.
- A proporção de tela não entra na tabela: o rótulo sairia do próprio arquivo e o acerto não provaria nada.

## Rodar no computador

```bash
npm ci
npm run build && python3 -m http.server 8000 -d site   # abre em http://localhost:8000
npm test                                                # testes, tipos e teste de ponta a ponta no Chrome
```

Abre em http://localhost:8000. Precisa do Python 3, só para servir os arquivos.

## Estrutura

```
index.html        tela
src/app.ts        leitura do arquivo e do vídeo, color script e projeto
src/analise.ts    cálculos, sem dependências (usado pela tela e pelos testes)
src/avaliacao.ts  comparação entre rótulos e análise
rotular.html      página para rotular quadros e medir o acerto
eval/             medição sintética e script para rótulos reais
tests/            testes com imagens sintéticas e teste de ponta a ponta
```

## Próximos passos

1. Rotular filmes novos, com mais avaliadores, para confirmar o ganho no sujeito e no fundo.
2. Achar um jeito melhor de medir a altura da luz.

## Licença

MIT. Veja [LICENSE](LICENSE).

Quer contribuir? Veja o [CONTRIBUTING.md](CONTRIBUTING.md).
