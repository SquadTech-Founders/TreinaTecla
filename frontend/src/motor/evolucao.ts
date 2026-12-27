// A evolução do aluno (H22): a precisão e o PPM de cada dia, para os gráficos da tela Progresso.
//
// Os números de vários treinos juntos saem da soma das teclas e do tempo, e não da média das
// sessões: uma rodada de 200 teclas pesa mais que uma de 20.
import { calcularPpm } from './analise'
import type { ContextoMotor, Dia } from './tipos'
import { porDia, soma } from './util'

/** O que a conta precisa de cada sessão. */
export interface SessaoMedida {
  dia: Dia
  acertos: number
  erros: number
  caracteres: number
  duracaoMs: number
}

export interface Desempenho {
  /** De 0 a 1. */
  precisao: number
  ppm: number
}

export interface DiaDaEvolucao extends Desempenho {
  dia: Dia
}

/** A precisão e o PPM de várias sessões juntas. null = nenhuma tecla digitada. */
export function desempenho(sessoes: readonly SessaoMedida[]): Desempenho | null {
  const acertos = soma(sessoes.map((s) => s.acertos))
  const tentativas = acertos + soma(sessoes.map((s) => s.erros))
  if (tentativas === 0) return null
  return {
    precisao: acertos / tentativas,
    ppm: calcularPpm(soma(sessoes.map((s) => s.caracteres)), soma(sessoes.map((s) => s.duracaoMs))),
  }
}

/** Um ponto por dia treinado, do mais antigo ao mais novo. Dia sem treino não entra. */
export function evolucaoPorDia(sessoes: readonly SessaoMedida[]): DiaDaEvolucao[] {
  return porDia(sessoes).flatMap(([dia, doDia]) => {
    const numeros = desempenho(doDia)
    return numeros ? [{ dia, ...numeros }] : []
  })
}

/**
 * Quanto mudou dos primeiros dias treinados para os últimos (EVOLUCAO_DIAS_COMPARADOS de cada lado,
 * ou menos, para nenhum dia entrar nos dois). null = ainda não há dois dias para comparar.
 */
export function compararComeco(
  { config }: Pick<ContextoMotor, 'config'>,
  sessoes: readonly SessaoMedida[],
): Desempenho | null {
  const dias = porDia(sessoes)
  const quantos = Math.min(config.EVOLUCAO_DIAS_COMPARADOS, Math.floor(dias.length / 2))
  if (quantos === 0) return null
  const juntar = (parte: typeof dias) => desempenho(parte.flatMap(([, doDia]) => doDia))
  const antes = juntar(dias.slice(0, quantos))
  const agora = juntar(dias.slice(-quantos))
  if (!antes || !agora) return null
  return { precisao: agora.precisao - antes.precisao, ppm: agora.ppm - antes.ppm }
}
