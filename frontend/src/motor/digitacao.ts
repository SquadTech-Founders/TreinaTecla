// Digitação no modo travado (doc 02, seção 3): o que acontece a cada caractere.
//
// Modo travado (aulas, treinos, testes e revisões):
//   - acertou: o cursor anda;
//   - errou: o cursor NÃO anda até a tecla certa sair;
//   - a posição que teve erro fica marcada, mesmo depois de corrigida (RN07).
//
// Aqui só existem caracteres e tempos. Quem escuta o teclado é o composable
// useCapturaTeclas; quem desenha é a AreaTreino. Os jogos (src/jogos/) usam estas
// mesmas funções, com outro desenho por cima.

import type { ContextoMotor, Evento } from './tipos'
import { semAcento } from './util'

/** Uma digitação em andamento. Nunca muda: cada tecla devolve uma nova. */
export interface Digitacao {
  /** O texto pedido, um caractere por posição. */
  readonly alvos: readonly string[]
  /** Onde está o cursor. Igual a alvos.length = terminou. */
  readonly posicao: number
  /** O que saiu errado na posição do cursor. null = nada errado agora. */
  readonly errado: string | null
  /** Posições em que houve erro (ficam marcadas no texto). */
  readonly posicoesComErro: ReadonlySet<number>
  /** Um evento por tecla, no formato que o motor analisa. */
  readonly eventos: readonly Evento[]
  /** Houve uma pausa depois da última tecla. */
  readonly voltandoDePausa: boolean
  /** O cursor acabou de pular um pedaço do texto (pularPara), e a tecla seguinte ainda não saiu. */
  readonly pulou: boolean
  /** Quanto o relógio da sessão está adiantado em relação ao do navegador (ver digitarCaractere). */
  readonly ajusteMs: number
}

export function iniciarDigitacao(texto: string): Digitacao {
  return {
    // NFC: "á" vira sempre um caractere só, e não "a" + acento solto
    alvos: [...texto.normalize('NFC')],
    posicao: 0,
    errado: null,
    posicoesComErro: new Set(),
    eventos: [],
    voltandoDePausa: false,
    pulou: false,
    ajusteMs: 0,
  }
}

/** Mais texto no fim, sem mexer no que já foi digitado: num jogo, ninguém sabe quanto vai precisar. */
export function continuarDigitacao(digitacao: Digitacao, texto: string): Digitacao {
  return { ...digitacao, alvos: [...digitacao.alvos, ...texto.normalize('NFC')] }
}

/**
 * O cursor vai direto para esta posição: num jogo, a palavra caiu antes de a pessoa terminar. As letras
 * que ficaram para trás não contam nem como certas nem como erradas, porque ninguém digitou elas.
 */
export function pularPara(digitacao: Digitacao, posicao: number): Digitacao {
  return { ...digitacao, posicao, errado: null, pulou: true }
}

export function terminouDigitacao(digitacao: Digitacao): boolean {
  return digitacao.posicao >= digitacao.alvos.length
}

/** Marca uma pausa: a próxima tecla vai contar como volta de pausa. */
export function pausarDigitacao(digitacao: Digitacao): Digitacao {
  return { ...digitacao, voltandoDePausa: true }
}

/**
 * A pessoa digitou um caractere no instante t (em milissegundos). Devolve a
 * digitação nova, com mais um evento { esperado, digitado, t }.
 *
 * Pausa curta: o motor só trata como pausa um intervalo maior que PAUSA_MS. Sem
 * cuidado, pausar por 2 segundos viraria uma travada e deixaria "lenta" a tecla
 * seguinte. Por isso, na volta de uma pausa, o relógio da sessão é adiantado o
 * que faltar para o intervalo passar de PAUSA_MS: ele fica fora das médias e
 * conta 3 s na duração, igual a uma pausa longa.
 */
export function digitarCaractere(
  ctx: ContextoMotor,
  digitacao: Digitacao,
  caractere: string,
  t: number,
): Digitacao {
  const { alvos, posicao, eventos } = digitacao
  const esperado = alvos[posicao]
  if (esperado === undefined) return digitacao // já terminou: ignora tecla a mais

  let { ajusteMs } = digitacao
  const ultimo = eventos[eventos.length - 1]
  if (digitacao.voltandoDePausa && ultimo) {
    const intervalo = t + ajusteMs - ultimo.t
    ajusteMs += Math.max(0, ctx.config.PAUSA_MS + 1 - intervalo)
  }

  const acertou = caractere === esperado
  return {
    ...digitacao,
    posicao: acertou ? posicao + 1 : posicao,
    errado: acertou ? null : caractere,
    posicoesComErro: acertou
      ? digitacao.posicoesComErro
      : new Set([...digitacao.posicoesComErro, posicao]),
    eventos: [
      ...eventos,
      {
        esperado,
        digitado: caractere,
        t: t + ajusteMs,
        ...(digitacao.pulou && { pulou: true as const }),
      },
    ],
    voltandoDePausa: false,
    pulou: false,
    ajusteMs,
  }
}

/**
 * Quantos erros seguidos na letra em que o cursor está. No modo travado, enquanto a tecla
 * certa não sai, todo evento do fim da lista é dela. Acertou ou pulou: volta para zero.
 */
export function errosSeguidos({ eventos, pulou }: Digitacao): number {
  if (pulou) return 0
  let erros = 0
  for (const evento of [...eventos].reverse()) {
    if (evento.digitado === evento.esperado) break
    erros++
    if (evento.pulou) break // os erros de antes são da palavra que caiu
  }
  return erros
}

/**
 * O tipo do erro, para a tela explicar o que houve:
 *   'era_minuscula'  pediu "a" e saiu "A"
 *   'era_maiuscula'  pediu "A" e saiu "a"
 *   'sobrou_acento'  pediu "a" e saiu "ã"
 *   'faltou_acento'  pediu "á" e saiu "a"
 *   'tecla'          saiu outra tecla
 * Nos quatro primeiros o dedo foi na letra certa; o problema foi o Shift, o Caps
 * Lock ou a tecla de acento. Todos contam como erro.
 */
export type TipoErro =
  'era_minuscula' | 'era_maiuscula' | 'sobrou_acento' | 'faltou_acento' | 'tecla'

export function tipoDoErro(esperado: string, digitado: string): TipoErro {
  const pedida = esperado.toLowerCase()
  const saiu = digitado.toLowerCase()
  if (saiu === pedida) return esperado === pedida ? 'era_minuscula' : 'era_maiuscula'
  if (semAcento(saiu) === pedida) return 'sobrou_acento'
  if (saiu === semAcento(pedida)) return 'faltou_acento'
  return 'tecla'
}
