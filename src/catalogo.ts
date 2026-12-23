export const PAISES: Record<string, { pt: string; en: string }> = {
  BR: { pt: 'Brasil', en: 'Brazil' }, AR: { pt: 'Argentina', en: 'Argentina' }, MX: { pt: 'México', en: 'Mexico' }, US: { pt: 'Estados Unidos', en: 'United States' },
  CA: { pt: 'Canadá', en: 'Canada' }, GB: { pt: 'Reino Unido', en: 'United Kingdom' }, IE: { pt: 'Irlanda', en: 'Ireland' }, FR: { pt: 'França', en: 'France' },
  IT: { pt: 'Itália', en: 'Italy' }, ES: { pt: 'Espanha', en: 'Spain' }, PT: { pt: 'Portugal', en: 'Portugal' }, DE: { pt: 'Alemanha', en: 'Germany' },
  SE: { pt: 'Suécia', en: 'Sweden' }, DK: { pt: 'Dinamarca', en: 'Denmark' }, NO: { pt: 'Noruega', en: 'Norway' }, FI: { pt: 'Finlândia', en: 'Finland' },
  PL: { pt: 'Polônia', en: 'Poland' }, RU: { pt: 'Rússia / URSS', en: 'Russia / USSR' }, GR: { pt: 'Grécia', en: 'Greece' }, HU: { pt: 'Hungria', en: 'Hungary' },
  IR: { pt: 'Irã', en: 'Iran' }, IN: { pt: 'Índia', en: 'India' }, CN: { pt: 'China', en: 'China' }, HK: { pt: 'Hong Kong', en: 'Hong Kong' },
  TW: { pt: 'Taiwan', en: 'Taiwan' }, JP: { pt: 'Japão', en: 'Japan' }, KR: { pt: 'Coreia do Sul', en: 'South Korea' }, SN: { pt: 'Senegal', en: 'Senegal' },
};

export interface Sugestao { pt: string; en: string; diretor: string; ano: number; pais: string; fotografia: string }

export const SUGESTOES: Sugestao[] = [
  { pt: 'Metrópolis', en: 'Metropolis', diretor: 'Fritz Lang', ano: 1927, pais: 'DE', fotografia: 'Karl Freund e Günther Rittau' },
  { pt: 'Rashomon', en: 'Rashomon', diretor: 'Akira Kurosawa', ano: 1950, pais: 'JP', fotografia: 'Kazuo Miyagawa' },
  { pt: 'Era Uma Vez em Tóquio', en: 'Tokyo Story', diretor: 'Yasujirō Ozu', ano: 1953, pais: 'JP', fotografia: 'Yūharu Atsuta' },
  { pt: 'Contos da Lua Vaga', en: 'Ugetsu', diretor: 'Kenji Mizoguchi', ano: 1953, pais: 'JP', fotografia: 'Kazuo Miyagawa' },
  { pt: 'O Sétimo Selo', en: 'The Seventh Seal', diretor: 'Ingmar Bergman', ano: 1957, pais: 'SE', fotografia: 'Gunnar Fischer' },
  { pt: 'Morangos Silvestres', en: 'Wild Strawberries', diretor: 'Ingmar Bergman', ano: 1957, pais: 'SE', fotografia: 'Gunnar Fischer' },
  { pt: 'Acossado', en: 'Breathless', diretor: 'Jean-Luc Godard', ano: 1960, pais: 'FR', fotografia: 'Raoul Coutard' },
  { pt: 'Oito e Meio', en: '8½', diretor: 'Federico Fellini', ano: 1963, pais: 'IT', fotografia: 'Gianni Di Venanzo' },
  { pt: 'Vidas Secas', en: 'Barren Lives', diretor: 'Nelson Pereira dos Santos', ano: 1963, pais: 'BR', fotografia: 'Luiz Carlos Barreto e José Rosa' },
  { pt: 'Deus e o Diabo na Terra do Sol', en: 'Black God, White Devil', diretor: 'Glauber Rocha', ano: 1964, pais: 'BR', fotografia: 'Waldemar Lima' },
  { pt: 'A Mulher da Areia', en: 'Woman in the Dunes', diretor: 'Hiroshi Teshigahara', ano: 1964, pais: 'JP', fotografia: 'Hiroshi Segawa' },
  { pt: 'Persona', en: 'Persona', diretor: 'Ingmar Bergman', ano: 1966, pais: 'SE', fotografia: 'Sven Nykvist' },
  { pt: 'O Conformista', en: 'The Conformist', diretor: 'Bernardo Bertolucci', ano: 1970, pais: 'IT', fotografia: 'Vittorio Storaro' },
  { pt: 'Aguirre, a Cólera dos Deuses', en: 'Aguirre, the Wrath of God', diretor: 'Werner Herzog', ano: 1972, pais: 'DE', fotografia: 'Thomas Mauch' },
  { pt: 'Gritos e Sussurros', en: 'Cries and Whispers', diretor: 'Ingmar Bergman', ano: 1972, pais: 'SE', fotografia: 'Sven Nykvist' },
  { pt: 'O Casamento de Maria Braun', en: 'The Marriage of Maria Braun', diretor: 'Rainer Werner Fassbinder', ano: 1979, pais: 'DE', fotografia: 'Michael Ballhaus' },
  { pt: 'Fanny e Alexander', en: 'Fanny and Alexander', diretor: 'Ingmar Bergman', ano: 1982, pais: 'SE', fotografia: 'Sven Nykvist' },
  { pt: 'Paris, Texas', en: 'Paris, Texas', diretor: 'Wim Wenders', ano: 1984, pais: 'DE', fotografia: 'Robby Müller' },
  { pt: 'Asas do Desejo', en: 'Wings of Desire', diretor: 'Wim Wenders', ano: 1987, pais: 'DE', fotografia: 'Henri Alekan' },
  { pt: 'Central do Brasil', en: 'Central Station', diretor: 'Walter Salles', ano: 1998, pais: 'BR', fotografia: 'Walter Carvalho' },
  { pt: 'Cidade de Deus', en: 'City of God', diretor: 'Fernando Meirelles', ano: 2002, pais: 'BR', fotografia: 'César Charlone' },
  { pt: 'Ventos da Liberdade', en: 'The Wind That Shakes the Barley', diretor: 'Ken Loach', ano: 2006, pais: 'IE', fotografia: 'Barry Ackroyd' },
  { pt: 'Apenas uma Vez', en: 'Once', diretor: 'John Carney', ano: 2007, pais: 'IE', fotografia: 'Tim Fleming' },
  { pt: 'Os Banshees de Inisherin', en: 'The Banshees of Inisherin', diretor: 'Martin McDonagh', ano: 2022, pais: 'IE', fotografia: 'Ben Davis' },
];

export const decada = (ano?: number) => (ano ? Math.floor(ano / 10) * 10 : undefined);
