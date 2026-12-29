// O que não é nosso e chega no navegador do aluno: de quem é, com qual licença e para que serve (H37).
// Biblioteca nova no package.json? Entra aqui também: o creditos.spec.ts confere, inclusive o que vai
// de carona no app pronto.

/** Traz o texto de uma licença. Só é baixado quando a pessoa abre. */
type TextoDaLicenca = () => Promise<{ default: string }>

export interface Credito {
  nome: string
  autor: string
  site: string
  /** O que ele faz no TreinaTecla. */
  paraQue: string
  licenca: string
  /**
   * O texto inteiro da licença, direto do pacote instalado: atualizou a biblioteca, o texto vai junto.
   * A MIT e a OFL pedem que ele acompanhe o app.
   */
  texto?: TextoDaLicenca
  /** Onde ler a licença, quando o texto não vai no app. */
  linkDaLicenca?: string
  /** Os pacotes do npm que este crédito cobre. */
  pacotes?: string[]
}

/** De onde vêm as palavras (H10, DEC-045). */
export const PALAVRAS: Credito[] = [
  {
    nome: 'VERO',
    autor: 'Raimundo Santos Moura e equipe',
    site: 'https://github.com/LibreOffice/dictionaries/tree/master/pt_BR',
    paraQue: 'O dicionário de português do LibreOffice. Diz quais palavras existem.',
    licenca: 'LGPL 3 e MPL',
    linkDaLicenca: 'https://github.com/LibreOffice/dictionaries/blob/master/pt_BR/README_pt_BR.txt',
  },
  {
    nome: 'wordfreq',
    autor: 'Robyn Speer',
    site: 'https://github.com/rspeer/wordfreq',
    paraQue:
      'Diz quanto cada palavra é usada, pra ficar só com as que a gente vê por aí. Junta dados da ' +
      'Wikipédia, do Google Books Ngrams, do OpenSubtitles, do SUBTLEX (de Marc Brysbaert e ' +
      'colegas, aberto pra todo mundo), do Leeds Internet Corpus, do ParaCrawl e de outros.',
    licenca: 'CC BY-SA 4.0 (os dados)',
    linkDaLicenca: 'https://creativecommons.org/licenses/by-sa/4.0/deed.pt-br',
  },
]

/** A nossa lista vem das duas de cima, então segue a mesma licença: qualquer um pode usar. */
export const LISTA_DE_PALAVRAS = {
  arquivo:
    'https://github.com/SquadTech-Founders/TreinaTecla/blob/main/backend/src/main/resources/db/migration/R__vocabulario.sql',
  licenca: 'https://creativecommons.org/licenses/by-sa/4.0/deed.pt-br',
}

export const FONTES: Credito[] = [
  {
    nome: 'Chakra Petch',
    autor: 'The Chakra Petch Project Authors',
    site: 'https://github.com/m4rc1e/Chakra-Petch',
    paraQue: 'A letra dos títulos.',
    licenca: 'SIL Open Font License 1.1',
    texto: () => import('../node_modules/@fontsource/chakra-petch/LICENSE?raw'),
    pacotes: ['@fontsource/chakra-petch'],
  },
  {
    nome: 'JetBrains Mono',
    autor: 'The JetBrains Mono Project Authors',
    site: 'https://github.com/JetBrains/JetBrainsMono',
    paraQue: 'A letra do texto que você digita.',
    licenca: 'SIL Open Font License 1.1',
    texto: () => import('../node_modules/@fontsource/jetbrains-mono/LICENSE?raw'),
    pacotes: ['@fontsource/jetbrains-mono'],
  },
]

export const BIBLIOTECAS: Credito[] = [
  {
    nome: 'Vue',
    autor: 'Yuxi (Evan) You',
    site: 'https://vuejs.org',
    paraQue: 'Monta as telas.',
    licenca: 'MIT',
    texto: () => import('../node_modules/vue/LICENSE?raw'),
    pacotes: ['vue', '@vue/reactivity', '@vue/runtime-core', '@vue/runtime-dom', '@vue/shared'],
  },
  {
    nome: 'Vue Router',
    autor: 'Eduardo San Martin Morote',
    site: 'https://router.vuejs.org',
    paraQue: 'Leva de uma tela pra outra.',
    licenca: 'MIT',
    texto: () => import('../node_modules/vue-router/LICENSE?raw'),
    pacotes: ['vue-router'],
  },
  {
    nome: 'Pinia',
    autor: 'Eduardo San Martin Morote',
    site: 'https://pinia.vuejs.org',
    paraQue: 'Guarda o que as telas têm em comum.',
    licenca: 'MIT',
    texto: () => import('../node_modules/pinia/LICENSE?raw'),
    pacotes: ['pinia'],
  },
  {
    nome: 'Chart.js',
    autor: 'Chart.js Contributors',
    site: 'https://www.chartjs.org',
    paraQue: 'Desenha os gráficos do Progresso.',
    licenca: 'MIT',
    texto: () => import('../node_modules/chart.js/LICENSE.md?raw'),
    pacotes: ['chart.js'],
  },
  {
    nome: '@kurkle/color',
    autor: 'Jukka Kurkela',
    site: 'https://github.com/kurkle/color',
    paraQue: 'Cuida das cores do Chart.js.',
    licenca: 'MIT',
    texto: () => import('../node_modules/@kurkle/color/LICENSE?raw'),
    pacotes: ['@kurkle/color'],
  },
]
