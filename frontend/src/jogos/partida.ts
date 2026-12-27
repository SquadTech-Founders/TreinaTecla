// O motor de jogos: o que acontece numa partida, igual para todos os jogos. Funções puras.
//
//   iniciarPartida      pede o primeiro conteúdo e zera o placar
//   teclarNaPartida     modo travado do motor + o placar do jogo + mais conteúdo, se está acabando
//   passarTempo         o relógio andou: em alguns jogos, algo acontece mesmo sem tecla
//
// No fim, os eventos da digitação vão para o registrarSessao, como num treino: jogo mexe nas médias
// das teclas e nunca aprova módulo (DEC-010).
import {
  continuarDigitacao,
  digitarCaractere,
  errosSeguidos,
  iniciarDigitacao,
  type Digitacao,
  type ItemConteudo,
} from '@/motor'
import type { Jogada, Jogo, Partida, PedidoDeConteudo } from './tipos'

export function iniciarPartida(jogo: Jogo, pedido: PedidoDeConteudo): Partida {
  const itens = pedirMais(jogo, pedido)
  return {
    digitacao: iniciarDigitacao(juntar(jogo, itens)),
    itens,
    placar: jogo.comecar(pedido.ctx, pedido.aluno),
    tempoMs: 0,
    letraDesdeMs: 0,
  }
}

/**
 * A pessoa digitou um caractere no instante t (event.timeStamp). O relógio da partida tem que estar
 * em dia (passarTempo): é ele que diz se a letra saiu no prazo.
 */
export function teclarNaPartida(
  jogo: Jogo,
  pedido: PedidoDeConteudo,
  partida: Partida,
  caractere: string,
  t: number,
): Partida {
  if (jogo.ignorar?.(pedido.ctx, partida, caractere)) return partida
  const antes = partida.digitacao
  const digitacao = digitarCaractere(pedido.ctx, antes, caractere, t)
  const { tempoMs } = partida
  const placar = jogo.aoTeclar(pedido.ctx, partida.placar, {
    jogada: jogadaDe(antes, digitacao),
    pedida: antes.alvos[antes.posicao]!,
    levouMs: tempoMs - partida.letraDesdeMs,
    tempoMs,
  })
  const letraDesdeMs = digitacao.errado === null ? tempoMs : partida.letraDesdeMs
  return completar(jogo, pedido, { ...partida, digitacao, placar, letraDesdeMs })
}

export function passarTempo(
  jogo: Jogo,
  pedido: PedidoDeConteudo,
  partida: Partida,
  tempoMs: number,
): Partida {
  if (!jogo.aoPassarTempo) return { ...partida, tempoMs }
  return completar(jogo, pedido, jogo.aoPassarTempo(pedido.ctx, partida, tempoMs))
}

/** Está acabando? Pede mais, para nunca faltar o que digitar. */
function completar(jogo: Jogo, pedido: PedidoDeConteudo, partida: Partida): Partida {
  const { digitacao, itens } = partida
  if (digitacao.alvos.length - digitacao.posicao > jogo.reserva) return partida
  const novos = pedirMais(jogo, { ...pedido, anteriores: itens })
  return {
    ...partida,
    digitacao: continuarDigitacao(digitacao, juntar(jogo, novos)),
    itens: [...itens, ...novos],
  }
}

function pedirMais(jogo: Jogo, pedido: PedidoDeConteudo): ItemConteudo[] {
  const itens = jogo.pedirConteudo(pedido)
  if (itens.length === 0) throw new Error('O jogo não trouxe conteúdo nenhum.')
  return itens
}

function jogadaDe(antes: Digitacao, depois: Digitacao): Jogada {
  const jaTinhaErro = errosSeguidos(antes) > 0
  if (depois.errado !== null) return jaTinhaErro ? 'repetido' : 'erro'
  return jaTinhaErro ? 'corrigida' : 'certa'
}

function juntar({ separador }: Jogo, itens: readonly ItemConteudo[]): string {
  return itens.map((item) => item.texto + separador).join('')
}
