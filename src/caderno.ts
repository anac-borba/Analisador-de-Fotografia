import { addToProject, removeFromProject, novoId, type Projeto, type Filme } from 'cor-cinema';
import { esc, imagem, iniciar, t, idiomaAtual, avisar, baixar, obterProjeto, atualizarProjeto, aoMudarProjeto, miniatura, type Dicionario } from '../lumiere-ui/ui';
import { ESCALAS, CORES_ESCALA, type Escala } from './escala';
import { PAISES, SUGESTOES, decada } from './catalogo';
import { assinatura, type Traco } from './assinatura';
import { gerarPdf, dataUrlParaBytes, type QuadroPdf } from './pdf';

const TEXTOS: Dicionario = {
  "ficha": { pt: "Ficha em PDF", en: "PDF sheet" },
  "fichaDoFilme": { pt: "Ficha de estudo", en: "Study sheet" },
  "resumo": { pt: "Resumo", en: "Summary" },
  "assinaturaTitulo": { pt: "O que se repete, comparado ao resto do caderno", en: "What repeats, compared with the rest of the notebook" },
  "assinaturaFalta": { pt: "Salve análises de mais filmes, deste grupo e de outros, para ver o que se repete.", en: "Save analyses of more films, in this group and in others, to see what repeats." },
  "assinaturaIgual": { pt: "Nos números medidos, parecido com o resto do caderno.", en: "Similar to the rest of the notebook in the measured numbers." },
  "as-asl-mais": { pt: "Planos {r}x mais longos ({v} s)", en: "Shots {r}x longer ({v} s)" },
  "as-asl-menos": { pt: "Planos {r}x mais curtos ({v} s)", en: "Shots {r}x shorter ({v} s)" },
  "as-silencio-mais": { pt: "Mais silêncio ({p}%)", en: "More silence ({p}%)" },
  "as-silencio-menos": { pt: "Menos silêncio ({p}%)", en: "Less silence ({p}%)" },
  "as-contraste-mais": { pt: "Mais contraste ({p}%)", en: "More contrast ({p}%)" },
  "as-contraste-menos": { pt: "Menos contraste ({p}%)", en: "Less contrast ({p}%)" },
  "as-simetria-mais": { pt: "Quadros mais simétricos ({p}%)", en: "More symmetric frames ({p}%)" },
  "as-simetria-menos": { pt: "Quadros menos simétricos ({p}%)", en: "Less symmetric frames ({p}%)" },
  "as-perto-mais": { pt: "Mais perto dos rostos ({p}% do tempo)", en: "Closer to faces ({p}% of the time)" },
  "as-perto-menos": { pt: "Mais longe dos rostos ({p}% do tempo perto)", en: "Farther from faces ({p}% of the time close)" },
  "as-anda-mais": { pt: "A câmera se mexe mais ({p}% do tempo)", en: "The camera moves more ({p}% of the time)" },
  "as-anda-menos": { pt: "A câmera se mexe menos ({p}% do tempo)", en: "The camera moves less ({p}% of the time)" },
  "as-quente-mais": { pt: "Tons mais quentes ({p}% das análises)", en: "Warmer tones ({p}% of the analyses)" },
  "as-quente-menos": { pt: "Tons menos quentes ({p}% das análises)", en: "Less warm tones ({p}% of the analyses)" },
  porFoto: { pt: 'Colocar foto do filme', en: 'Add a photo from the film' },
  maisFotos: { pt: 'Colocar mais fotos', en: 'Add more photos' },
  soltarFoto: { pt: 'Arraste fotos ou prints do filme para cá. Elas ficam só neste navegador.', en: 'Drag photos or screenshots from the film here. They stay in this browser only.' },
  usarAbertura: { pt: 'Usar {n} na abertura', en: 'Use {n} as the opening photo' },
  tirarFoto: { pt: 'Tirar {n}', en: 'Remove {n}' },
  confirmarFoto: { pt: 'Tirar "{n}" do projeto?', en: 'Remove "{n}" from the project?' },
  fotoRuim: { pt: 'Não consegui abrir {n}. Use JPG, PNG ou WebP.', en: 'Could not open {n}. Use JPG, PNG or WebP.' },
  titulo: { pt: 'Caderno de cinema', en: 'Cinema notebook' },
  sub: { pt: 'Os filmes que você estuda, com os quadros, as paletas, o ritmo e os silêncios que salvou nas ferramentas.', en: 'The films you study, with the frames, palettes, rhythm and silences you saved in the tools.' },
  novoFilme: { pt: 'Novo filme', en: 'New film' },
  exemplo: { pt: 'Exemplo', en: 'Example' },
  baixarMd: { pt: 'Baixar (.md)', en: 'Download (.md)' },
  imprimir: { pt: 'Imprimir', en: 'Print' },
  fTitulo: { pt: 'Título', en: 'Title' },
  fDiretor: { pt: 'Direção', en: 'Director' },
  fAno: { pt: 'Ano', en: 'Year' },
  fFotografia: { pt: 'Direção de fotografia', en: 'Cinematography' },
  fPais: { pt: 'País', en: 'Country' },
  semPais: { pt: '—', en: '—' },
  decada: { pt: 'Década', en: 'Decade' },
  todos: { pt: 'Todos', en: 'All' },
  todas: { pt: 'Todas', en: 'All' },
  anos: { pt: 'anos {d}', en: '{d}s' },
  abaFilmes: { pt: 'Filmes', en: 'Films' },
  abaComparar: { pt: 'Comparar', en: 'Compare' },
  abaSugestoes: { pt: 'Sugestões', en: 'Suggestions' },
  agruparPor: { pt: 'Agrupar por', en: 'Group by' },
  porFotografia: { pt: 'Direção de fotografia', en: 'Cinematographer' },
  porPais: { pt: 'País', en: 'Country' },
  porDecada: { pt: 'Década', en: 'Decade' },
  porDiretor: { pt: 'Direção', en: 'Director' },
  compararDica: { pt: 'Os números juntam as análises salvas no Analisador para os filmes de cada grupo. Um grupo sem análises mostra só os filmes.', en: 'The numbers combine the analyses saved in the Analyzer for the films in each group. A group without analyses only lists the films.' },
  semGrupo: { pt: 'Sem informação', en: 'Unknown' },
  nenhumGrupo: { pt: 'Adicione filmes ao caderno para comparar.', en: 'Add films to the notebook to compare.' },
  filmesN: { pt: '{n} filme(s)', en: '{n} film(s)' },
  semAnalises: { pt: 'Ainda sem análises. Salve quadros ou trechos desses filmes no Analisador.', en: 'No analyses yet. Save frames or clips from these films in the Analyzer.' },
  contraste: { pt: 'Contraste', en: 'Contrast' },
  zonas: { pt: 'Zonas de exposição (0 a X)', en: 'Exposure zones (0 to X)' },
  sugestoesDica: { pt: 'Filmes conhecidos pela fotografia, de vários países e épocas, para começar a comparação.', en: 'Films known for their cinematography, from many countries and eras, to start comparing.' },
  adicionar: { pt: 'Adicionar', en: 'Add' },
  noCaderno: { pt: 'No caderno', en: 'In notebook' },
  fTags: { pt: 'Etiquetas', en: 'Tags' },
  fTagsDica: { pt: 'separadas por vírgula: luz natural, rostos, memória', en: 'comma separated: natural light, faces, memory' },
  guardar: { pt: 'Guardar', en: 'Save' },
  cancelar: { pt: 'Cancelar', en: 'Cancel' },
  editar: { pt: 'Editar', en: 'Edit' },
  remover: { pt: 'Remover', en: 'Remove' },
  confirmarRemover: { pt: 'Remover "{t}" do caderno? Os quadros e as análises continuam no projeto, só deixam de estar ligados ao filme.', en: 'Remove "{t}" from the notebook? Frames and analyses stay in the project, they are just unlinked from the film.' },
  notas: { pt: 'Anotações', en: 'Notes' },
  notasDica: { pt: 'O que você observou: luz, enquadramento, o que o silêncio faz numa cena…', en: 'What you noticed: light, framing, what silence does in a scene…' },
  vazio: { pt: 'Nenhum filme ainda. Crie um ou use o exemplo; depois, no Analisador, escolha o filme antes de salvar um quadro ou um trecho.', en: 'No films yet. Create one or use the example; then, in the Analyzer, pick the film before saving a frame or a clip.' },
  semQuadros: { pt: 'Nenhum quadro ligado. Salve quadros no Analisador escolhendo este filme, ou ligue os soltos abaixo.', en: 'No frames linked. Save frames in the Analyzer with this film selected, or link the loose ones below.' },
  semFilme: { pt: 'Sem filme', en: 'Without a film' },
  semFilmeDica: { pt: 'Quadros e análises do projeto que ainda não estão em nenhum filme.', en: 'Project frames and analyses not linked to any film yet.' },
  ligarA: { pt: 'Ligar a…', en: 'Link to…' },
  ritmo: { pt: 'Duração média do plano', en: 'Average shot length' },
  silencio: { pt: 'Silêncio', en: 'Silence' },
  quadros: { pt: 'Quadros', en: 'Frames' },
  analises: { pt: 'Análises', en: 'Analyses' },
  fot: { pt: 'fot.', en: 'DP' },
  salvo: { pt: 'Filme guardado.', en: 'Film saved.' },
  'esc-pp': { pt: 'Primeiríssimo plano', en: 'Extreme close-up' },
  'esc-close': { pt: 'Close', en: 'Close-up' },
  'esc-mc': { pt: 'Meio primeiro plano', en: 'Medium close-up' },
  'esc-medio': { pt: 'Plano médio', en: 'Medium shot' },
  'esc-americano': { pt: 'Plano americano', en: 'Cowboy shot' },
  'esc-geral': { pt: 'Plano geral ou sem rosto', en: 'Wide or no face' },
};

const $ = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as T;
const fmt = (n: number, d = 1) => Number(n).toLocaleString(idiomaAtual() === 'pt' ? 'pt-BR' : 'en-US', { maximumFractionDigits: d });

iniciar({ ferramenta: 'caderno', titulo: { pt: 'Caderno de cinema', en: 'Cinema notebook' }, textos: TEXTOS, offline: './sw.js', aoTrocarIdioma: () => { preencherFiltros(); desenhar(obterProjeto()); } });

function resumoDoFilme(p: Projeto, f: Filme) {
  const refs = p.referencias.filter((r) => r.filme === f.id);
  const analises = p.analises.filter((a) => a.filme === f.id);
  const comRitmo = analises.filter((a) => a.ritmo?.duracaoMedia);
  const totalPlanos = comRitmo.reduce((s, a) => s + a.ritmo!.planos, 0);
  const asl = totalPlanos ? comRitmo.reduce((s, a) => s + a.ritmo!.duracaoMedia * a.ritmo!.planos, 0) / totalPlanos : 0;
  const comSom = analises.filter((a) => typeof a.silencio === 'number');
  const silencio = comSom.length ? comSom.reduce((s, a) => s + a.silencio!, 0) / comSom.length : null;
  const escalas = Object.fromEntries(ESCALAS.map((e) => [e, 0])) as Record<Escala, number>;
  const comEscala = analises.filter((a) => a.escalas);
  comEscala.forEach((a) => ESCALAS.forEach((e) => { escalas[e] += (a.escalas![e] ?? 0) / comEscala.length; }));
  const paleta = analises.flatMap((a) => (a.paleta ?? []).slice(0, 4));
  const comExpo = analises.filter((a) => a.exposicao);
  const contraste = comExpo.length ? comExpo.reduce((s, a) => s + a.exposicao!.contraste, 0) / comExpo.length : null;
  const zonas = comExpo.length ? Array.from({ length: 11 }, (_, i) => comExpo.reduce((s, a) => s + (a.exposicao!.zonas[i] ?? 0), 0) / comExpo.length) : null;
  return { refs, analises, asl, silencio, escalas: comEscala.length ? escalas : null, paleta, contraste, zonas, planos: totalPlanos };
}

const estudo = (p: Projeto, id: string): Record<string, any> | null => { const e = p.extras?.estudo as Record<string, any> | undefined; return e && Object.hasOwn(e, id) && e[id] && typeof e[id] === 'object' ? e[id] : null; };
function tracos(p: Projeto, f: Filme): Traco {
  const r = resumoDoFilme(p, f), es = r.analises.map((a) => estudo(p, a.id)).filter((e) => e !== null), media = (v: unknown[]) => { const u = v.filter((x): x is number => typeof x === 'number' && Number.isFinite(x)); return u.length ? u.reduce((a, b) => a + b, 0) / u.length : null; };
  return {
    asl: r.asl || null, silencio: r.silencio, contraste: r.contraste, simetria: media(es.map((e) => e.simetria)),
    perto: r.escalas ? r.escalas.pp + r.escalas.close + r.escalas.mc : null, anda: media(es.map((e) => (e.movimentos && typeof e.movimentos === 'object' ? 1 - (+e.movimentos.parada || 0) : null))),
    quente: media(es.map((e) => (typeof e.tom === 'string' ? +(e.tom === 'quente') : null))),
  };
}
function textoDaAssinatura(p: Projeto, filmes: Filme[]): string {
  const resto = p.filmes.filter((f) => !filmes.includes(f)).map((f) => tracos(p, f)), grupo = filmes.map((f) => tracos(p, f)), tem = (l: Traco[]) => l.some((x) => Object.values(x).some((v) => v !== null));
  if (!tem(grupo) || !tem(resto)) return `<p class="dica">${t('assinaturaFalta')}</p>`;
  const notas = assinatura(grupo, resto);
  return `<div class="assinatura"><small>${t('assinaturaTitulo')}</small>${notas.length ? `<ul>${notas.slice(0, 5).map((n) => `<li>${t(`as-${n.traco}-${n.sentido}`, { r: fmt(n.razao ?? 0), v: fmt(n.valor), p: Math.round(n.valor * 100) })}</li>`).join('')}</ul>` : `<p>${t('assinaturaIgual')}</p>`}</div>`;
}

const quebrar = (s: string, n = 58) => s.split('\n').flatMap((l) => l.split(/\s+/).reduce<string[]>((o, w) => { const u = o[o.length - 1]; if (u !== undefined && (u + ' ' + w).length <= n) o[o.length - 1] = `${u} ${w}`; else o.push(w); return o; }, []));
async function fichaPdf(f: Filme) {
  const p = obterProjeto(), r = resumoDoFilme(p, f), LINHAS = 8;
  const tons = document.createElement('canvas'); tons.width = 717; tons.height = 300;
  const g = tons.getContext('2d')!, cores = r.paleta.length ? r.paleta : ['#2a2a2a'];
  cores.forEach((c, i) => { g.fillStyle = c; g.fillRect((i * 717) / cores.length, 0, 717 / cores.length + 1, 300); });
  const faixa = dataUrlParaBytes(tons.toDataURL('image/jpeg', 0.9)), texto = (titulo: string, linhas: string[]): QuadroPdf[] => Array.from({ length: Math.ceil(linhas.length / LINHAS) }, (_, i) => ({ jpeg: faixa, largura: 717, altura: 300, titulo: i ? `${titulo} (${i + 1})` : titulo, linhas: linhas.slice(i * LINHAS, (i + 1) * LINHAS) }));
  const resumo = [f.fotografia && `${t('fFotografia')}: ${f.fotografia}`, f.tags?.length && `${t('fTags')}: ${f.tags.join(', ')}`, r.asl && `${t('ritmo')}: ${fmt(r.asl)} s`, r.silencio !== null && `${t('silencio')}: ${Math.round(r.silencio * 100)}%`, r.contraste !== null && `${t('contraste')}: ${Math.round(r.contraste * 100)}%`, ...(r.escalas ? ESCALAS.filter((e) => r.escalas![e] > 0.05).map((e) => `${t(`esc-${e}`)}: ${Math.round(r.escalas![e] * 100)}%`) : [])].filter(Boolean).flatMap((l) => quebrar(l as string));
  const quadros: QuadroPdf[] = [];
  for (const ref of r.refs.slice(0, 24)) {
    const im = new Image(); im.src = imagem(ref.imagem);
    if (!(await im.decode().then(() => true).catch(() => false))) continue;
    const a = r.analises.find((x) => x.nome === ref.nome);
    quadros.push({ jpeg: dataUrlParaBytes(miniatura(im, im.naturalWidth, im.naturalHeight, 900, 0.85)), largura: Math.round(im.naturalWidth * Math.min(1, 900 / im.naturalWidth)), altura: Math.round(im.naturalHeight * Math.min(1, 900 / im.naturalWidth)), titulo: ref.nome.slice(0, 44), linhas: a ? [[a.proporcao, a.exposicao && `${t('contraste')} ${Math.round(a.exposicao.contraste * 100)}%`].filter(Boolean).join(' · ')].filter(Boolean) : [] });
  }
  const pdf = gerarPdf(`${f.titulo}${f.ano ? ` (${f.ano})` : ''}`, [t('fichaDoFilme'), f.diretor, f.pais ? nomePais(f.pais) : ''].filter(Boolean).join(' · '), [...texto(t('resumo'), resumo.length ? resumo : ['—']), ...texto(t('notas'), f.notas?.trim() ? quebrar(f.notas.trim()) : []), ...quadros]);
  baixar(new Blob([pdf as Uint8Array<ArrayBuffer>], { type: 'application/pdf' }), `${f.titulo.normalize('NFD').replace(/[^\w ]/g, '').trim().replace(/ +/g, '-').toLowerCase() || 'filme'}.pdf`);
}

function cartao(p: Projeto, f: Filme): string {
  const r = resumoDoFilme(p, f);
  const linha = [f.diretor, f.ano, f.pais ? nomePais(f.pais) : '', f.fotografia ? `${t('fot')} ${f.fotografia}` : ''].filter(Boolean).map((x) => esc(String(x))).join(' · ');
  const escolher = (texto: string, classe: string) => `<label class="${classe}"><input type="file" accept="image/*" multiple data-fotos>${texto}</label>`;
  const capa = r.refs[0];
  const abertura = capa
    ? `<div class="abertura"><img src="${imagem(capa.imagem)}" alt="${esc(capa.nome)}"></div>`
    : `<div class="abertura sem-foto">${escolher(t('porFoto'), 'por-foto')}<p>${t('soltarFoto')}</p></div>`;
  const quadros = capa
    ? `<div class="quadros">${r.refs.map((q) => `<figure><button type="button" data-abertura="${esc(q.id)}" aria-label="${esc(t('usarAbertura', { n: q.nome }))}" aria-pressed="${q === capa}"><img src="${imagem(q.imagem)}" alt="" loading="lazy"></button><figcaption><span>${esc(q.nome)}</span><button type="button" data-tirar="${esc(q.id)}" aria-label="${esc(t('tirarFoto', { n: q.nome }))}">×</button></figcaption></figure>`).join('')}</div>${escolher(t('maisFotos'), 'mais-fotos')}`
    : '';
  const zonas = r.zonas ? `<div class="regua"><small>${t('zonas')}</small><div>${r.zonas.map((z, i) => `<i style="background:rgb(${Array(3).fill(Math.round(8 + i * 24.4)).join()});color:${i < 5 ? '#fff' : '#000'}">${Math.round(z * 100)}%</i>`).join('')}</div></div>` : '';
  const paleta = r.paleta.length ? `<div class="paleta">${r.paleta.map((c) => `<i style="background:${esc(c)}" title="${esc(c)}"></i>`).join('')}</div>` : '';
  const numeros = [
    r.asl ? `<div><small>${t('ritmo')}</small><b>${fmt(r.asl)} s</b></div>` : '',
    r.silencio !== null ? `<div><small>${t('silencio')}</small><b>${Math.round(r.silencio * 100)}%</b></div>` : '',
    r.contraste !== null ? `<div><small>${t('contraste')}</small><b>${Math.round(r.contraste * 100)}%</b></div>` : '',
    `<div><small>${t('quadros')}</small><b>${r.refs.length}</b></div>`,
    `<div><small>${t('analises')}</small><b>${r.analises.length}</b></div>`,
  ].join('');
  const escalas = r.escalas
    ? `<div class="escalas">${ESCALAS.filter((e) => r.escalas![e] > 0.01).map((e) => `<div style="flex:${r.escalas![e]};background:${CORES_ESCALA[e]}" title="${t(`esc-${e}`)} ${Math.round(r.escalas![e] * 100)}%"></div>`).join('')}</div>
       <div class="legenda">${ESCALAS.filter((e) => r.escalas![e] > 0.01).map((e) => `<span><i style="background:${CORES_ESCALA[e]}"></i>${t(`esc-${e}`)} ${Math.round(r.escalas![e] * 100)}%</span>`).join('')}</div>`
    : '';
  const tags = f.tags?.length ? `<div class="tags">${f.tags.filter(Boolean).map((x, i) => esc(i ? x : String(x)[0].toUpperCase() + String(x).slice(1))).join(', ')}</div>` : '';
  return `<article class="filme" data-id="${esc(f.id)}">
    ${abertura}
    <div class="ficha"><header><h2>${esc(f.titulo)}</h2><p class="linha">${linha}</p>${tags}
      <div class="mini-acoes"><button class="pequeno" data-acao="editar">${t('editar')}</button><button class="pequeno" data-acao="ficha">${t('ficha')}</button><button class="pequeno" data-acao="remover">${t('remover')}</button></div></header>
    <label class="notas"><span>${t('notas')}</span><textarea data-notas rows="4" placeholder="${t('notasDica')}">${esc(f.notas ?? '')}</textarea></label></div>
    ${quadros}${zonas}${paleta}<div class="numeros">${numeros}</div>${escalas}
  </article>`;
}

const nomePais = (c: string) => PAISES[c]?.[idiomaAtual()] ?? c;

function chaveDoGrupo(f: Filme, por: string): string {
  if (por === 'pais') return f.pais ? nomePais(f.pais) : '';
  if (por === 'decada') return decada(f.ano) ? t('anos', { d: decada(f.ano)! }) : '';
  if (por === 'diretor') return f.diretor ?? '';
  return f.fotografia ?? '';
}

function desenharGrupos(p: Projeto) {
  const por = $<HTMLSelectElement>('agrupar').value;
  const grupos = new Map<string, Filme[]>();
  for (const f of p.filmes ?? []) { const k = chaveDoGrupo(f, por) || t('semGrupo'); grupos.set(k, [...(grupos.get(k) ?? []), f]); }
  const ordem = [...grupos.keys()].sort((a, b) => (por === 'decada' ? a.localeCompare(b, undefined, { numeric: true }) : a.localeCompare(b)));
  if (!ordem.length) { $('grupos').innerHTML = `<p class="vazio">${t('nenhumGrupo')}</p>`; return; }
  $('grupos').innerHTML = ordem.map((k) => {
    const filmes = grupos.get(k)!, rs = filmes.map((f) => resumoDoFilme(p, f));
    const planos = rs.reduce((s, r) => s + r.planos, 0);
    const asl = planos ? rs.reduce((s, r) => s + r.asl * r.planos, 0) / planos : 0;
    const comSil = rs.filter((r) => r.silencio !== null), comCon = rs.filter((r) => r.contraste !== null), comZ = rs.filter((r) => r.zonas), comE = rs.filter((r) => r.escalas);
    const paleta = rs.flatMap((r) => r.paleta.slice(0, 6));
    const zonas = comZ.length ? Array.from({ length: 11 }, (_, i) => comZ.reduce((s, r) => s + r.zonas![i], 0) / comZ.length) : null;
    const escalas = comE.length ? Object.fromEntries(ESCALAS.map((e) => [e, comE.reduce((s, r) => s + r.escalas![e], 0) / comE.length])) as Record<Escala, number> : null;
    const temDados = asl || comSil.length || comCon.length || paleta.length || escalas;
    const nums = [
      asl ? `<div><small>${t('ritmo')}</small><b>${fmt(asl)} s</b></div>` : '',
      comSil.length ? `<div><small>${t('silencio')}</small><b>${Math.round((comSil.reduce((s, r) => s + r.silencio!, 0) / comSil.length) * 100)}%</b></div>` : '',
      comCon.length ? `<div><small>${t('contraste')}</small><b>${Math.round((comCon.reduce((s, r) => s + r.contraste!, 0) / comCon.length) * 100)}%</b></div>` : '',
    ].join('');
    const mz = zonas ? Math.max(...zonas, 0.001) : 1;
    return `<article class="grupo"><h3>${esc(k)}</h3><p class="titulos">${t('filmesN', { n: filmes.length })}: ${filmes.map((f) => esc(f.titulo) + (f.ano ? ` (${esc(f.ano)})` : '')).join(', ')}</p>
      ${paleta.length ? `<div class="paleta">${paleta.map((c) => `<i style="background:${esc(c)}"></i>`).join('')}</div>` : ''}
      ${nums ? `<div class="numeros">${nums}</div>` : ''}
      ${zonas ? `<div class="mini-zonas" title="${t('zonas')}">${zonas.map((z, i) => `<i style="height:${(z / mz) * 100}%;opacity:${0.35 + i * 0.065}"></i>`).join('')}</div>` : ''}
      ${escalas ? `<div class="escalas">${ESCALAS.filter((e) => escalas[e] > 0.01).map((e) => `<div style="flex:${escalas[e]};background:${CORES_ESCALA[e]}" title="${t(`esc-${e}`)}"></div>`).join('')}</div>` : ''}
      ${temDados && (por === 'diretor' || por === 'fotografia') && k !== t('semGrupo') ? textoDaAssinatura(p, filmes) : ''}
      ${temDados ? '' : `<p class="dica">${t('semAnalises')}</p>`}</article>`;
  }).join('');
}

function desenharSugestoes(p: Projeto) {
  const fp = $<HTMLSelectElement>('sPais').value, fd = $<HTMLSelectElement>('sDecada').value;
  const lingua = idiomaAtual();
  const ja = new Set((p.filmes ?? []).map((f) => `${f.ano}|${f.diretor}`));
  const lista = SUGESTOES.filter((s) => (!fp || s.pais === fp) && (!fd || String(decada(s.ano)) === fd));
  $('sugestoes').innerHTML = lista.map((s) => {
    const i = SUGESTOES.indexOf(s), tem = ja.has(`${s.ano}|${s.diretor}`) && (p.filmes ?? []).some((f) => f.titulo === s.pt || f.titulo === s.en);
    return `<li><div><b>${esc(s[lingua])}</b><small>${esc(s.diretor)} · ${s.ano} · ${nomePais(s.pais)} · ${t('fot')} ${esc(s.fotografia)}</small></div><button class="pequeno" data-sugestao="${i}" ${tem ? 'disabled' : ''}>${tem ? t('noCaderno') : t('adicionar')}</button></li>`;
  }).join('');
}

function preencherFiltros() {
  const lingua = idiomaAtual();
  const opcoesPais = (vazio: string) => `<option value="">${vazio}</option>` + Object.entries(PAISES).sort((a, b) => a[1][lingua].localeCompare(b[1][lingua])).map(([c, n]) => `<option value="${c}">${n[lingua]}</option>`).join('');
  const fp = $<HTMLSelectElement>('fPais').value, sp = $<HTMLSelectElement>('sPais').value, sd = $<HTMLSelectElement>('sDecada').value;
  $('fPais').innerHTML = opcoesPais(t('semPais'));
  const paisesSug = [...new Set(SUGESTOES.map((s) => s.pais))];
  $('sPais').innerHTML = `<option value="">${t('todos')}</option>` + paisesSug.map((c) => [c, nomePais(c)]).sort((a, b) => a[1].localeCompare(b[1])).map(([c, n]) => `<option value="${c}">${n}</option>`).join('');
  $('sDecada').innerHTML = `<option value="">${t('todas')}</option>` + [...new Set(SUGESTOES.map((s) => decada(s.ano)!))].sort().map((d) => `<option value="${d}">${t('anos', { d })}</option>`).join('');
  $<HTMLSelectElement>('fPais').value = fp; $<HTMLSelectElement>('sPais').value = sp; $<HTMLSelectElement>('sDecada').value = sd;
}

function desenhar(p: Projeto) {
  desenharGrupos(p); desenharSugestoes(p);
  const filmes = p.filmes ?? [];
  $('vazio').hidden = filmes.length > 0;
  const foco = document.activeElement as HTMLTextAreaElement | null;
  const focoId = foco?.dataset?.notas !== undefined ? foco.closest<HTMLElement>('.filme')?.dataset.id : null;
  if (focoId) return;
  $('filmes').innerHTML = filmes.map((f) => cartao(p, f)).join('');
  const soltos = [
    ...p.referencias.filter((r) => !r.filme).map((r) => ({ tipo: 'referencias' as const, id: r.id, nome: r.nome, img: r.imagem })),
    ...p.analises.filter((a) => !a.filme && !p.referencias.some((r) => r.nome === a.nome)).map((a) => ({ tipo: 'analises' as const, id: a.id, nome: a.nome, img: '' })),
  ];
  $('soltos').hidden = !soltos.length || !filmes.length;
  const opcoes = `<option value="">${t('ligarA')}</option>` + filmes.map((f) => `<option value="${esc(f.id)}">${esc(f.titulo)}</option>`).join('');
  $('soltosLista').innerHTML = soltos.map((s) => `<div class="solto">${s.img ? `<img src="${imagem(s.img)}" alt="">` : '<div class="sem-img"></div>'}<span>${esc(s.nome)}</span><select data-tipo="${s.tipo}" data-id="${esc(s.id)}">${opcoes}</select></div>`).join('');
}

function ligar(p: Projeto, tipo: 'referencias' | 'analises', id: string, filme: string): Projeto {
  const nome = p[tipo].find((x) => x.id === id)?.nome;
  const marcar = <T extends { id: string; nome: string; filme?: string }>(lista: T[]) => lista.map((x) => (x.id === id || (nome && x.nome === nome && !x.filme) ? { ...x, filme } : x));
  return { ...p, referencias: marcar(p.referencias), analises: marcar(p.analises), atualizadoEm: new Date().toISOString() };
}

function abrirForm(f?: Filme) {
  $('form').hidden = false;
  $<HTMLInputElement>('fId').value = f?.id ?? '';
  $<HTMLInputElement>('fTitulo').value = f?.titulo ?? '';
  $<HTMLInputElement>('fDiretor').value = f?.diretor ?? '';
  $<HTMLInputElement>('fAno').value = f?.ano ? String(f.ano) : '';
  $<HTMLInputElement>('fFotografia').value = f?.fotografia ?? '';
  $<HTMLSelectElement>('fPais').value = f?.pais ?? '';
  $<HTMLInputElement>('fTags').value = (f?.tags ?? []).join(', ');
  $<HTMLInputElement>('fTitulo').focus();
}

$('novo').addEventListener('click', () => abrirForm());
$('cancelar').addEventListener('click', () => { $('form').hidden = true; });
$('form').addEventListener('submit', (e) => {
  e.preventDefault();
  const id = $<HTMLInputElement>('fId').value;
  const dados: Filme = {
    id: id || novoId('filme'),
    titulo: $<HTMLInputElement>('fTitulo').value.trim(),
    diretor: $<HTMLInputElement>('fDiretor').value.trim() || undefined,
    ano: +$<HTMLInputElement>('fAno').value || undefined,
    fotografia: $<HTMLInputElement>('fFotografia').value.trim() || undefined,
    pais: $<HTMLSelectElement>('fPais').value || undefined,
    tags: $<HTMLInputElement>('fTags').value.split(',').map((x) => x.trim()).filter(Boolean),
    criadoEm: new Date().toISOString(),
  };
  let p = obterProjeto();
  if (id) p = { ...p, filmes: p.filmes.map((f) => (f.id === id ? { ...f, ...dados, notas: f.notas, criadoEm: f.criadoEm } : f)), atualizadoEm: new Date().toISOString() };
  else p = addToProject(p, 'filmes', dados);
  atualizarProjeto(p);
  $('form').hidden = true;
  avisar(t('salvo'));
});

$('exemplo').addEventListener('click', async () => {
  const pt = idiomaAtual() === 'pt', criadoEm = new Date().toISOString();
  const tem = (...titulos: string[]) => obterProjeto().filmes.some((f) => titulos.includes(f.titulo));
  if (!tem('A Carruagem Fantasma', 'The Phantom Carriage')) {
    const filme = novoId('filme');
    atualizarProjeto(addToProject(obterProjeto(), 'filmes', {
      id: filme, titulo: pt ? 'A Carruagem Fantasma' : 'The Phantom Carriage', diretor: 'Victor Sjöström', ano: 1921, fotografia: 'Julius Jaenzon', pais: 'SE',
      tags: pt ? ['noite', 'sobreposição', 'cinema mudo'] : ['night', 'double exposure', 'silent film'], notas: '', criadoEm,
    }));
    const foto = await fetch('exemplos/quadro.jpg').then((r) => (r.ok ? r.blob() : null)).catch(() => null);
    if (foto) await porFotos(filme, [new File([foto], pt ? 'Quadro do filme.jpg' : 'Film frame.jpg', { type: 'image/jpeg' })]);
  }
  if (!tem('Morangos Silvestres', 'Wild Strawberries')) {
    atualizarProjeto(addToProject(obterProjeto(), 'filmes', {
      id: novoId('filme'), titulo: pt ? 'Morangos Silvestres' : 'Wild Strawberries', diretor: 'Ingmar Bergman', ano: 1957, fotografia: 'Gunnar Fischer', pais: 'SE',
      tags: pt ? ['memória', 'luz do verão', 'rostos', 'sonho'] : ['memory', 'summer light', 'faces', 'dream'], notas: '', criadoEm,
    }));
  }
});

$('filmes').addEventListener('click', (e) => {
  const b = (e.target as HTMLElement).closest<HTMLButtonElement>('button[data-acao]');
  if (!b) return;
  const id = b.closest<HTMLElement>('.filme')!.dataset.id!, p = obterProjeto(), f = p.filmes.find((x) => x.id === id)!;
  if (b.dataset.acao === 'editar') abrirForm(f);
  else if (b.dataset.acao === 'ficha') void fichaPdf(f);
  else if (confirm(t('confirmarRemover', { t: f.titulo }))) {
    const solta = <T extends { filme?: string }>(l: T[]) => l.map((x) => (x.filme === id ? { ...x, filme: undefined } : x));
    atualizarProjeto({ ...p, filmes: p.filmes.filter((x) => x.id !== id), referencias: solta(p.referencias), analises: solta(p.analises), looks: solta(p.looks), comparacoes: solta(p.comparacoes), atualizadoEm: new Date().toISOString() });
  }
});

async function porFotos(filme: string, arquivos: File[]) {
  for (const arq of arquivos) {
    const nome = arq.name.replace(/\.[^.]+$/, '');
    let foto: ImageBitmap;
    try { foto = await createImageBitmap(arq); } catch { avisar(t('fotoRuim', { n: arq.name }), 6000); continue; }
    const imagem = miniatura(foto, foto.width, foto.height, 1280, 0.82);
    foto.close();
    atualizarProjeto(addToProject(obterProjeto(), 'referencias', { id: novoId('ref'), filme, nome, imagem, origem: 'caderno' }));
  }
}

$('filmes').addEventListener('change', (e) => {
  const campo = e.target as HTMLInputElement;
  if (campo.dataset.fotos === undefined) return;
  void porFotos(campo.closest<HTMLElement>('.filme')!.dataset.id!, [...campo.files!]);
});
$('filmes').addEventListener('dragover', (e) => { if ((e.target as HTMLElement).closest('.filme')) e.preventDefault(); });
$('filmes').addEventListener('drop', (e) => {
  const filme = (e.target as HTMLElement).closest<HTMLElement>('.filme');
  if (!filme || !e.dataTransfer?.files.length) return;
  e.preventDefault();
  void porFotos(filme.dataset.id!, [...e.dataTransfer.files]);
});
$('filmes').addEventListener('click', (e) => {
  const b = (e.target as HTMLElement).closest<HTMLButtonElement>('button[data-abertura],button[data-tirar]');
  if (!b) return;
  const p = obterProjeto(), id = b.dataset.abertura ?? b.dataset.tirar!, ref = p.referencias.find((x) => x.id === id)!;
  if (b.dataset.tirar) { if (confirm(t('confirmarFoto', { n: ref.nome }))) atualizarProjeto(removeFromProject(p, 'referencias', id)); return; }
  atualizarProjeto({ ...p, referencias: [ref, ...p.referencias.filter((x) => x !== ref)], atualizadoEm: new Date().toISOString() });
});

let espera = 0;
$('filmes').addEventListener('input', (e) => {
  const area = e.target as HTMLTextAreaElement;
  if (area.dataset.notas === undefined) return;
  const id = area.closest<HTMLElement>('.filme')!.dataset.id!;
  clearTimeout(espera);
  espera = window.setTimeout(() => {
    const p = obterProjeto();
    atualizarProjeto({ ...p, filmes: p.filmes.map((f) => (f.id === id ? { ...f, notas: area.value } : f)), atualizadoEm: new Date().toISOString() });
  }, 400);
});
$('filmes').addEventListener('focusout', () => setTimeout(() => desenhar(obterProjeto()), 450));

$('soltosLista').addEventListener('change', (e) => {
  const s = e.target as HTMLSelectElement;
  if (s.value) atualizarProjeto(ligar(obterProjeto(), s.dataset.tipo as 'referencias', s.dataset.id!, s.value));
});

function markdown(p: Projeto): string {
  const partes = [`# ${t('titulo')} · ${p.titulo}`, ''];
  for (const f of p.filmes) {
    const r = resumoDoFilme(p, f);
    partes.push(`## ${f.titulo}${f.ano ? ` (${f.ano})` : ''}`, '');
    const meta = [f.diretor && `${t('fDiretor')}: ${f.diretor}`, f.pais && `${t('fPais')}: ${nomePais(f.pais)}`, f.fotografia && `${t('fFotografia')}: ${f.fotografia}`, f.tags?.length && `${t('fTags')}: ${f.tags.join(', ')}`].filter(Boolean);
    if (meta.length) partes.push(meta.map((m) => `- ${m}`).join('\n'), '');
    const num = [r.asl && `- ${t('ritmo')}: ${fmt(r.asl)} s`, r.silencio !== null && `- ${t('silencio')}: ${Math.round(r.silencio * 100)}%`, r.paleta.length && `- Paleta: ${r.paleta.join(' ')}`].filter(Boolean);
    if (num.length) partes.push(num.join('\n'), '');
    if (r.escalas) partes.push(ESCALAS.filter((e) => r.escalas![e] > 0.01).map((e) => `- ${t(`esc-${e}`)}: ${Math.round(r.escalas![e] * 100)}%`).join('\n'), '');
    if (f.notas?.trim()) partes.push(f.notas.trim(), '');
    if (r.refs.length) partes.push(`${t('quadros')}: ${r.refs.map((q) => q.nome).join('; ')}`, '');
  }
  return partes.join('\n');
}

document.querySelectorAll<HTMLButtonElement>('.abas button').forEach((b) => b.addEventListener('click', () => {
  document.querySelectorAll<HTMLButtonElement>('.abas button').forEach((x) => x.setAttribute('aria-selected', String(x === b)));
  document.querySelectorAll<HTMLElement>('[data-painel]').forEach((p) => { p.hidden = p.dataset.painel !== b.dataset.aba; });
}));
$('agrupar').addEventListener('change', () => desenharGrupos(obterProjeto()));
['sPais', 'sDecada'].forEach((id) => $(id).addEventListener('change', () => desenharSugestoes(obterProjeto())));
$('sugestoes').addEventListener('click', (e) => {
  const b = (e.target as HTMLElement).closest<HTMLButtonElement>('button[data-sugestao]');
  if (!b) return;
  const s = SUGESTOES[+b.dataset.sugestao!];
  atualizarProjeto(addToProject(obterProjeto(), 'filmes', { id: novoId('filme'), titulo: s[idiomaAtual()], diretor: s.diretor, ano: s.ano, pais: s.pais, fotografia: s.fotografia, tags: [], notas: '', criadoEm: new Date().toISOString() }));
});

$('baixarMd').addEventListener('click', () => baixar(new Blob([markdown(obterProjeto())], { type: 'text/markdown' }), 'caderno-de-cinema.md'));
$('imprimir').addEventListener('click', () => window.print());

aoMudarProjeto(desenhar);
preencherFiltros();
desenhar(obterProjeto());
document.documentElement.dataset.pronto = idiomaAtual();
