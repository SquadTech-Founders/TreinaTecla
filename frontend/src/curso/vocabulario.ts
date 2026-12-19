// Quais palavras do vocabulário o aluno já pode digitar (RN01).
//
// Cada palavra chega da API com a MÁSCARA das teclas que ela exige: um número
// em que cada tecla é um bit (o "a" é o bit 0, o "d" o bit 3...). Com as teclas
// já ensinadas viradas numa máscara também, a regra inteira vira uma conta:
//
//     (mascara da palavra & ~mascara das ensinadas) === 0
//
// "Nenhuma tecla que a palavra exige ficou de fora." É a mesma conta do SQL
// (doc 02 §9.1), e ela já conta a tecla morta do acento e o Shift: "não" exige
// o bit do ~, e "você" também o do Shift.

import type { PalavraDoVocabulario } from '@/api/vocabulario'

/**
 * O bit de cada tecla na máscara. É uma cópia da coluna bit da tabela tecla
 * (V2) e um teste confere que as duas são iguais.
 *
 * São 31 teclas, do bit 0 ao 30: o JavaScript faz conta de bits com números
 * de 32 bits, e o 31 viraria sinal. Quando o curso passar de 31 teclas (H55),
 * esta conta passa para BigInt.
 */
export const BIT_DA_TECLA: Readonly<Record<string, number>> = {
  a: 0,
  b: 1,
  c: 2,
  d: 3,
  e: 4,
  f: 5,
  g: 6,
  h: 7,
  i: 8,
  j: 9,
  k: 10,
  l: 11,
  m: 12,
  n: 13,
  o: 14,
  p: 15,
  q: 16,
  r: 17,
  s: 18,
  t: 19,
  u: 20,
  v: 21,
  w: 22,
  x: 23,
  y: 24,
  z: 25,
  ç: 26,
  '´': 27,
  '~': 28,
  shift: 29,
  ' ': 30,
}

/** A máscara de um conjunto de teclas: ['d', 'e'] → bit 3 + bit 4 = 8 + 16 = 24. */
export function mascaraDasTeclas(teclas: Iterable<string>): number {
  let mascara = 0
  for (const tecla of teclas) {
    const bit = BIT_DA_TECLA[tecla]
    if (bit === undefined) throw new Error(`Tecla sem bit na máscara: "${tecla}"`)
    mascara |= 1 << bit
  }
  return mascara
}

/** As palavras que dá para digitar só com estas teclas, na ordem em que vieram (RN01). */
export function palavrasLiberadas(
  palavras: readonly PalavraDoVocabulario[],
  teclas: Iterable<string>,
): string[] {
  const liberadas = mascaraDasTeclas(teclas)
  return palavras.filter((p) => (p.mascara & ~liberadas) === 0).map((p) => p.texto)
}
