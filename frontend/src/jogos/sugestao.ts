// A "Sugestão de hoje" (DEC-204): qual tecla o Caça às letras ajudaria agora.
import type { ContextoMotor, EstadoAluno } from '@/motor'
import { teclasDificeis } from './cacaLetras'

/**
 * As teclas raras que ficaram para trás, da mais fraca para a menos. Rara é a que quase não tem
 * palavra (o J e o K, na linha central), então o treino com palavras demora para pegar nela. Só
 * entram as que o modo Só as difíceis traria: a sugestão leva para ele.
 *
 * @param teclas as já ensinadas
 * @param palavras as que dá para digitar só com essas teclas
 */
export function rarasAtrasadas(
  ctx: ContextoMotor,
  aluno: EstadoAluno,
  teclas: readonly string[],
  palavras: readonly string[],
): string[] {
  const { MIN_PALAVRAS_POR_TECLA, PRECISAO_POR_TECLA } = ctx.config
  return teclasDificeis({ ctx, aluno, teclas }).filter(
    (tecla) =>
      (aluno.unidades[tecla]?.precisao ?? 0) < PRECISAO_POR_TECLA &&
      palavras.filter((palavra) => palavra.includes(tecla)).length < MIN_PALAVRAS_POR_TECLA,
  )
}
