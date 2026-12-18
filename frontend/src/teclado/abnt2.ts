// O desenho do teclado ABNT2, linha por linha, para o TecladoVirtual.
//
// Cada tecla é identificada pelo event.code, a posição física: é o mesmo código
// da coluna "codigo" da tabela tecla do banco. Qual dedo aperta cada uma está em dedos.ts.

import { nomeTecla } from '@/motor'

export interface TeclaDesenhada {
  /** event.code da tecla. */
  codigo: string
  /** O que aparece escrito nela. */
  rotulo: string
  /** Largura em relação a uma tecla de letra (1). */
  largura: number
}

function tecla(codigo: string, rotulo: string, largura = 1): TeclaDesenhada {
  return { codigo, rotulo, largura }
}

/** Uma tecla para cada letra: 'QWE' → KeyQ, KeyW, KeyE. */
function letras(sequencia: string): TeclaDesenhada[] {
  return [...sequencia].map((letra) => tecla(`Key${letra}`, letra))
}

/** Uma tecla para cada número da fileira de cima. */
function numeros(sequencia: string): TeclaDesenhada[] {
  return [...sequencia].map((numero) => tecla(`Digit${numero}`, numero))
}

export const LINHAS_ABNT2: readonly (readonly TeclaDesenhada[])[] = [
  [
    tecla('Backquote', "'"),
    ...numeros('1234567890'),
    tecla('Minus', '-'),
    tecla('Equal', '='),
    tecla('Backspace', '\u232B', 2),
  ],
  [
    tecla('Tab', 'Tab', 1.5),
    ...letras('QWERTYUIOP'),
    tecla('BracketLeft', '´'),
    tecla('BracketRight', '['),
    tecla('Enter', 'Enter', 1.5),
  ],
  [
    tecla('CapsLock', 'Caps', 1.75),
    ...letras('ASDFGHJKL'),
    tecla('Semicolon', 'Ç'),
    tecla('Quote', '~'),
    tecla('Backslash', ']'),
    tecla('EnterBaixo', '', 1.25), // a parte de baixo do Enter, que ocupa duas linhas
  ],
  [
    tecla('ShiftLeft', 'Shift', 1.25),
    tecla('IntlBackslash', '\\'),
    ...letras('ZXCVBNM'),
    tecla('Comma', ','),
    tecla('Period', '.'),
    tecla('Slash', ';'),
    tecla('IntlRo', '/'),
    tecla('ShiftRight', 'Shift', 1.75),
  ],
  [
    tecla('ControlLeft', 'Ctrl', 1.25),
    tecla('MetaLeft', 'Win', 1.25),
    tecla('AltLeft', 'Alt', 1.25),
    tecla('Space', 'espaço', 6.25),
    tecla('AltRight', 'AltGr', 1.25),
    tecla('Fn', 'Fn', 1.25),
    tecla('ContextMenu', 'Menu', 1.25),
    tecla('ControlRight', 'Ctrl', 1.25),
  ],
]

const TECLA_POR_ROTULO = new Map(LINHAS_ABNT2.flat().map((tecla) => [tecla.rotulo, tecla]))
const TECLA_POR_CODIGO = new Map(LINHAS_ABNT2.flat().map((tecla) => [tecla.codigo, tecla]))

/** O que está escrito na tecla: 'KeyK' → 'K', 'Semicolon' → 'Ç'. null se ela não está no desenho. */
export function rotuloDaTecla(codigo: string): string | null {
  return TECLA_POR_CODIGO.get(codigo)?.rotulo ?? null
}

/**
 * O event.code da tecla que escreve o caractere: 'ç' → 'Semicolon', ' ' → 'Space'.
 * null se não houver. Só teclas sozinhas: quando o curso chegar no Shift e nos acentos
 * (M7), um caractere vai pedir duas teclas.
 */
export function codigoDoCaractere(caractere: string): string | null {
  return TECLA_POR_ROTULO.get(nomeTecla(caractere))?.codigo ?? null
}
