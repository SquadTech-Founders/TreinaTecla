// Análise de uma sessão (doc 02, seção 4): eventos de teclado → métricas.
//
// Modo travado: se a pessoa erra, o cursor não anda até ela acertar. Cada alvo
// do texto é UMA tentativa: acerto de primeira ou erro. Errar 3 vezes o mesmo
// alvo conta 1 erro, e o erro continua na estatística depois de corrigido (RN07).

import { mediana } from './util'
import type { ContextoMotor, Evento, MetricaSessaoUnidade, Observacao, ResumoSessao } from './tipos'

/** Definição de PPM: uma "palavra" tem 5 caracteres. */
const CARACTERES_POR_PALAVRA = 5
const MS_POR_MINUTO = 60_000

export interface OpcoesAnalise {
  /**
   * Cada letra só aparece depois da anterior, como no Caça às letras. O tempo mede quanto a pessoa
   * levou para ler e reagir, e não o ritmo dela, e duas letras seguidas não são uma transição. Por
   * isso só a precisão de cada tecla é observada: com o tempo junto, jogar deixaria a tecla "lenta".
   */
  letrasSoltas?: boolean
}

export function analisarSessao(
  ctx: ContextoMotor,
  eventos: readonly Evento[],
  { letrasSoltas = false }: OpcoesAnalise = {},
): ResumoSessao {
  const { PAUSA_MS, FATOR_HESITACAO } = ctx.config
  const observacoes: Observacao[] = []
  const intervalosValidos: number[] = []
  let caracteres = 0
  let acertos = 0
  let erros = 0
  let duracaoMs = 0

  let anterior: string | null = null // último alvo concluído
  let tAnteriorCorreto: number | null = null
  let tUltimoEvento: number | null = null
  let errouNesteAlvo = false

  for (const ev of eventos) {
    // Pausa longa conta no máximo PAUSA_MS na duração
    if (tUltimoEvento !== null) duracaoMs += Math.min(ev.t - tUltimoEvento, PAUSA_MS)
    tUltimoEvento = ev.t

    // Pulou um pedaço do texto: esta letra não vem depois da anterior nem tem os erros dela
    if (ev.pulou) {
      anterior = null
      tAnteriorCorreto = null
      errouNesteAlvo = false
    }

    const alvo = ev.esperado
    // Bigrama = transição entre duas letras; o espaço não forma bigrama
    const formaBigrama = !letrasSoltas && anterior !== null && anterior !== ' ' && alvo !== ' '
    const bigrama = formaBigrama ? anterior + alvo : null

    if (ev.digitado === alvo) {
      if (!errouNesteAlvo) {
        acertos++
        let intervalo: number | null = null
        if (tAnteriorCorreto !== null) {
          const dt = ev.t - tAnteriorCorreto
          if (dt <= PAUSA_MS) {
            if (!letrasSoltas) intervalo = dt
            intervalosValidos.push(dt)
          }
        }
        observacoes.push({ unidade: alvo, acertou: true, intervalo })
        if (bigrama) observacoes.push({ unidade: bigrama, acertou: true, intervalo })
      }
      caracteres++
      anterior = alvo
      tAnteriorCorreto = ev.t
      errouNesteAlvo = false
    } else if (!errouNesteAlvo) {
      // Só o PRIMEIRO erro em cada alvo conta
      erros++
      observacoes.push({ unidade: alvo, acertou: false, intervalo: null })
      if (bigrama) observacoes.push({ unidade: bigrama, acertou: false, intervalo: null })
      errouNesteAlvo = true
    }
  }

  const tentativas = acertos + erros
  const referencia = mediana(intervalosValidos)
  const travadas =
    referencia === null
      ? 0
      : intervalosValidos.filter((intervalo) => intervalo > FATOR_HESITACAO * referencia).length

  return {
    caracteres,
    acertos,
    erros,
    precisao: tentativas ? acertos / tentativas : 0,
    ppm: calcularPpm(caracteres, duracaoMs),
    taxaHesitacao: intervalosValidos.length ? travadas / intervalosValidos.length : 0,
    duracaoMs,
    porUnidade: agregarPorUnidade(observacoes),
    observacoes,
  }
}

export function calcularPpm(caracteres: number, duracaoMs: number): number {
  return duracaoMs > 0 ? caracteres / CARACTERES_POR_PALAVRA / (duracaoMs / MS_POR_MINUTO) : 0
}

/** Junta as observações por unidade: o histórico da sessão (tabela metrica_sessao_unidade). */
function agregarPorUnidade(
  observacoes: readonly Observacao[],
): Record<string, MetricaSessaoUnidade> {
  const somas: Record<
    string,
    { tentativas: number; erros: number; tempo: number; medidos: number }
  > = {}
  for (const o of observacoes) {
    const s = (somas[o.unidade] ??= { tentativas: 0, erros: 0, tempo: 0, medidos: 0 })
    s.tentativas++
    if (!o.acertou) s.erros++
    if (o.intervalo !== null) {
      s.tempo += o.intervalo
      s.medidos++
    }
  }
  return Object.fromEntries(
    Object.entries(somas).map(([unidade, s]) => [
      unidade,
      {
        tentativas: s.tentativas,
        erros: s.erros,
        tempoMedioMs: s.medidos ? s.tempo / s.medidos : null,
      },
    ]),
  )
}
