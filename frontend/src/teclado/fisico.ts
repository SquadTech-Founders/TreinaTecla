// Tem teclado físico aqui? (doc 02, seção 2.3)
//
// O navegador não responde isso direto. São duas pistas:
//   1. o jeito principal de apontar é o dedo (celular e tablet): deve ser sem teclado;
//   2. chegou uma tecla com a posição dela (event.code): só teclado de verdade manda isso.
// A segunda vale mais que a primeira: no Firefox do Windows, um notebook com tela de toque
// pode se apresentar como tablet (bug 1949734 da Mozilla), e é a tecla que desfaz o engano.

/** O dedo é o jeito principal de apontar, e não o mouse: celular ou tablet. */
export function telaDeToque(): boolean {
  return window.matchMedia('(pointer: coarse)').matches
}

/** O event.code de uma tecla de verdade. O teclado da tela do celular manda vazio. */
export function ehTeclaFisica(codigo: string): boolean {
  return codigo !== '' && codigo !== 'Unidentified'
}
