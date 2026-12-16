// Teclas mortas do ABNT2 (´ ` ~ ^ e o trema): são as teclas de acento, que não escrevem
// nada sozinhas e esperam a próxima letra.
//
// Quando o acento e a letra não combinam, cada sistema resolve de um jeito: no
// ´ + s, o Windows entrega dois caracteres ("´s") e o Linux, um só (um s com o
// acento em cima). Aqui tudo vira "´s", para o treino contar igual em qualquer
// computador (doc 02, seção 2.2).

/** As letras com acento que existem em português. O ç não entra: ele tem tecla própria. */
const LETRAS_COM_ACENTO = new Set('áéíóúâêôãõàÁÉÍÓÚÂÊÔÃÕÀ')

/** O acento grudado na letra (um caractere invisível do Unicode) → a tecla dele. */
const TECLA_DO_ACENTO: Readonly<Record<string, string>> = {
  '\u0301': '´',
  '\u0300': '`',
  '\u0303': '~',
  '\u0302': '^',
  '\u0308': '\u00A8', // trema
}

/** O texto é só um acento, ainda sem letra? */
export function soAcento(texto: string): boolean {
  return Object.values(TECLA_DO_ACENTO).includes(texto)
}

/**
 * Separa o texto nos caracteres que valem como digitados. "á" continua um só;
 * uma combinação que não existe em português, como um s com acento, vira "´" e "s".
 */
export function separarCaracteres(texto: string): string[] {
  return [...texto.normalize('NFC')].flatMap((caractere) => {
    if (LETRAS_COM_ACENTO.has(caractere)) return [caractere]
    const partes = [...caractere.normalize('NFD')]
    const acento = partes.find((parte) => parte in TECLA_DO_ACENTO)
    if (!acento) return [caractere]
    const letra = partes.filter((parte) => parte !== acento).join('')
    return [TECLA_DO_ACENTO[acento] as string, letra.normalize('NFC')]
  })
}
