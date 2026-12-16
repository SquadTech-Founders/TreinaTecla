// Checagem do layout (doc 02, seção 2.3): a pessoa aperta a tecla logo à direita
// do L. Pela posição da tecla e pelo caractere que saiu, dá para saber se o
// teclado está em ABNT2. Funciona igual em todo navegador.

/** 'outro' = qualquer layout que não seja o ABNT2 (o mais comum é o US-Internacional). */
export type Layout = 'abnt2' | 'outro'

/**
 * A tecla logo à direita do L. O navegador dá o mesmo nome para ela em qualquer
 * layout, porque event.code é a posição física, e não o que está impresso.
 */
export const TECLA_DA_CHECAGEM = 'Semicolon'

/** O layout do teclado, ou null se a pessoa apertou outra tecla. Caractere '' = saiu um acento. */
export function layoutPelaTecla(codigo: string, caractere: string): Layout | null {
  if (codigo !== TECLA_DA_CHECAGEM) return null
  return caractere.toLowerCase() === 'ç' ? 'abnt2' : 'outro'
}
