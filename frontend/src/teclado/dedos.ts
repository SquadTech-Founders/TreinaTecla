// Qual dedo aperta cada tecla do ABNT2 (a técnica dos dez dedos).
//
// O navegador informa a tecla apertada, nunca o dedo: aqui está o dedo CERTO, o que a
// tela ensina. São os mesmos dados das colunas "mao" e "dedo" da tabela tecla do banco,
// e um teste confere que os dois batem.

export type Dedo = 'mindinho' | 'anelar' | 'medio' | 'indicador' | 'polegar'
export type Mao = 'esquerda' | 'direita'

/** Quem aperta uma tecla. mao null = tanto faz (o espaço é de qualquer polegar). */
export interface DedoDaTecla {
  dedo: Dedo
  mao: Mao | null
}

/** As teclas de cada dedo, pelo event.code, da fileira de cima para a de baixo. */
const TECLAS_DE_CADA_DEDO: readonly [Mao, Dedo, string][] = [
  ['esquerda', 'mindinho', 'Backquote Digit1 KeyQ KeyA IntlBackslash KeyZ'],
  ['esquerda', 'anelar', 'Digit2 KeyW KeyS KeyX'],
  ['esquerda', 'medio', 'Digit3 KeyE KeyD KeyC'],
  ['esquerda', 'indicador', 'Digit4 Digit5 KeyR KeyT KeyF KeyG KeyV KeyB'],
  ['direita', 'indicador', 'Digit6 Digit7 KeyY KeyU KeyH KeyJ KeyN KeyM'],
  ['direita', 'medio', 'Digit8 KeyI KeyK Comma'],
  ['direita', 'anelar', 'Digit9 KeyO KeyL Period'],
  ['direita', 'mindinho', 'Digit0 Minus Equal KeyP BracketLeft BracketRight'],
  ['direita', 'mindinho', 'Semicolon Quote Backslash Slash IntlRo'],
]

const DEDO_POR_TECLA = new Map<string, DedoDaTecla>([
  ['Space', { dedo: 'polegar', mao: null }],
  ...TECLAS_DE_CADA_DEDO.flatMap(([mao, dedo, codigos]) =>
    codigos.split(' ').map((codigo): [string, DedoDaTecla] => [codigo, { dedo, mao }]),
  ),
])

/** O dedo da tecla, ou null nas que não são de escrever (Tab, Ctrl, Enter...). */
export function dedoDaTecla(codigo: string): DedoDaTecla | null {
  return DEDO_POR_TECLA.get(codigo) ?? null
}

/** A casa dos dedos: onde cada um descansa, da esquerda para a direita. */
export const TECLAS_DA_CASA = [
  'KeyA',
  'KeyS',
  'KeyD',
  'KeyF',
  'KeyJ',
  'KeyK',
  'KeyL',
  'Semicolon',
] as const

/** Cor de cada tipo de dedo, igual nas duas mãos (DEC-028). O valor está em identidade.css. */
export const COR_DO_DEDO: Readonly<Record<Dedo, string>> = {
  mindinho: 'var(--dedo-mindinho)',
  anelar: 'var(--dedo-anelar)',
  medio: 'var(--dedo-medio)',
  indicador: 'var(--dedo-indicador)',
  polegar: 'var(--dedo-polegar)',
}

/** Como o nome do dedo aparece na tela (o código não usa acento: 'medio'). */
export const NOME_DO_DEDO: Readonly<Record<Dedo, string>> = {
  mindinho: 'mindinho',
  anelar: 'anelar',
  medio: 'médio',
  indicador: 'indicador',
  polegar: 'polegar',
}

/** { medio, esquerda } → "dedo médio da mão esquerda". */
export function descreverDedo({ dedo, mao }: DedoDaTecla): string {
  if (!mao) return 'qualquer um dos polegares'
  return `dedo ${NOME_DO_DEDO[dedo]} da mão ${mao}`
}
