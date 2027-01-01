# Mudanças

Todas as versões do projeto, da mais nova para a mais antiga.

## 2.10.0 — 2027-01-01

- **Movimento de câmera** de cada plano do vídeo: parada, panorâmica, tilt, aproximação ou câmera na mão.
- **Importar `.otio`.** Os cortes da sua linha do tempo entram no lugar dos detectados.
- **Comparar dois quadros** lado a lado, com todas as medidas.
- **Composição.** Simetria, linhas de fuga e peso visual sobre o quadro.
- Harmonia da paleta e quadros parecidos entre os que você já salvou.
- **Curva de tensão** do trecho, feita com o ritmo dos cortes, o som e o movimento.
- **Assinatura do diretor** e **ficha do filme em PDF** no Caderno.
- Vídeos de até 30 minutos, em vez de 3.
- Um passeio curto pela ferramenta na primeira visita, e de novo no botão "?".

## 2.9.0 — 2027-01-01

- **Refazer na Previs.** Leva o quadro, sem as tarjas pretas, para o lado do set da Previs, com a lente estimada e a proporção já ajustadas.
- Correção: o site guardado para uso sem internet agora se renova com qualquer arquivo que mude, não só com o código.
- A página de rotular quadros também está em inglês.

## 2.8.0 — 2027-01-01

- Quatro exemplos de *A Carruagem Fantasma* (1921) embaixo do quadro, um deles em vídeo, para experimentar sem ter um arquivo.
- A altura da luz saiu da ferramenta: medida em filmes, errava mais do que um chute. Fica o lado da luz, e a altura continua na medição.
- Página de rotular quadros com o visual do Lumière, no claro e no escuro.
- Quem recebe o link da ferramenta no LinkedIn ou no WhatsApp vê uma imagem dela.
- Correção: um vídeo que surge do preto, ou some nele, contava um plano a mais.
- Estimativa da lente: você põe quatro linhas sobre bordas do cenário, e a ferramenta calcula a focal e a faixa em que ela pode estar. Numa mesa renderizada no Blender com 32 mm, erra menos de 1 mm.
- O painel de ritmo mostra, para comparar, a duração média dos planos por época, segundo Cutting e outros (2011).
- Correção: com o computador ocupado, a primeira amostra de um vídeo podia sair preta e escurecer a cor do primeiro plano. A leitura agora usa o meio de cada intervalo.
- O exemplo agora é um quadro de *A Carruagem Fantasma* (1921), e o visor respeita a altura da tela em imagens 4:3.
- Novo visual, inspirado no visor de uma câmera de cinema: a imagem ocupa a tela, e os dados técnicos ficam no topo. A fonte agora é a Archivo, servida pelo próprio site. Vale também para o Caderno.
- Quadro de exemplo novo, renderizado na Previs.

## 2.7.0 — 2026-12-25

- Vários projetos: cada projeto fica guardado no navegador, e a [central](https://anac-borba.github.io/Gerador-de-LUT/projetos.html) abre, duplica e exclui qualquer um deles. “Novo projeto” não apaga mais o anterior.
- Correção: com o armazenamento do navegador cheio, o projeto deixava de ser salvo sem aviso. Agora ele passa para o IndexedDB, que tem muito mais espaço, e, se nem isso funcionar, a ferramenta avisa.
- A central abre o Analisador com o plano já escolhido.
- **Segurança:** nomes e imagens de um arquivo `.lumiere` iam para a página sem tratamento, e um projeto preparado por outra pessoa podia rodar código nela. Agora todo texto do projeto é tratado, só imagens embutidas são aceitas e a página recusa scripts de fora. Um teste abre um projeto hostil a cada mudança.
- Biblioteca Cor Cinema atualizada: um EXR cortado não congela mais a página, e o código de tempo em 23,976 e 29,97 quadros por segundo conta quadros inteiros.
- Abre EXR com compressão PIZ.
- Um projeto salvo que não pode ser lido é guardado numa cópia em vez de apagado.
- Acessibilidade: a página passa no axe (WCAG 2.1 AA) no celular e no computador, no claro e no escuro, e o CI barra qualquer problema novo.
- A página inteira fica dentro da região principal, e o diagrama de luz tem nome.

## 2.6.0 — 2026-12-23

- "Detectar rostos" agora também define o sujeito, e a luz e o fundo são medidos na pessoa certa. Nos filmes de teste, o sujeito foi de 39% para 57% de acerto e o fundo, de 47% para 63%.
- O detector usa uma imagem maior e acha mais rostos.
- A tela avisa que a direção da luz é a medida menos confiável.

## 2.5.1 — 2026-12-23

- Primeira medição com filmes de verdade: 51 quadros de 17 filmes, com as respostas de referência em `eval/rotulos.json`. O README traz o acerto de cada medida e o que ainda não é confiável.

## 2.5.0 — 2026-12-23

- Visual novo em preto, branco e cinza, igual nas quatro ferramentas, no caderno e na página do projeto.
- Barra do topo mais compacta no celular.
- O campo do nome mostra "Dar nome ao projeto" enquanto o projeto não tem nome.

## 2.4.0 — 2026-12-23

- Caderno com visual novo, em preto, branco e cinza, com um quadro grande abrindo cada filme.
- Fotos do filme direto no caderno: escolher ou arrastar, trocar a abertura e tirar.
- Zonas de exposição de cada filme em uma régua de cinzas.
- O modo offline agora se atualiza quando só o caderno muda.

## 2.3.0 — 2026-12-23

- Falsa cor, zonas e estatísticas de exposição.
- Caderno: comparação por fotógrafo, país, década e direção; sugestões de filmes.

## 2.2.0 — 2026-12-23

- Ritmo da montagem e comparação entre trechos.
- Leitura do áudio, silêncios por plano.
- Detecção de rostos e escala do plano.
- Caderno de cinema, com filmes ligados ao projeto.

## 2.0.0 — 2026-12-23

- Color script: a cor média de cada plano do trecho, na duração dele, com exportação em PNG.
- Salva o quadro e a análise (paleta, luz, proporção, cortes e color script) no projeto Lumière; o Gerador de LUT usa o quadro como referência.
- Medição num conjunto sintético de 400 quadros com valores conhecidos (`npm run sintetico`).
- Correção: o fundo era classificado como "mais claro" quando o sujeito tinha brilho parecido com o fundo (acerto de 67% para 100% no conjunto sintético).
- Interface em português e inglês, modo claro e escuro, funciona offline.
- Código em TypeScript; teste de ponta a ponta com um vídeo de três planos.

## Ainda não lançado

- Cortes entre planos escuros agora são detectados: além do histograma de cor, o analisador compara pixel a pixel. Em dois trechos conferidos com o PySceneDetect, foi de 17 para 26 dos 26 cortes secos.
- Página para rotular quadros de filmes e medir o acerto de cada medida (`rotular.html` e `npm run eval`).

## 1.0.0 — 22/12/2026

Primeira versão estável.

- Mede proporção de tela, composição (regra dos terços), paleta e direção da luz em quadros de filmes.
- Analisa imagens e trechos de vídeo direto no navegador.
