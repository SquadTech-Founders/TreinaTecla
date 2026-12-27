// O motor de jogos: o que acontece numa partida, igual para todos os jogos. Funções puras.
//
//   iniciarPartida      pede o primeiro conteúdo e zera o placar
//   teclarNaPartida     modo travado do motor + o placar do jogo + mais conteúdo, se está acabando
//   passarTempo         o relógio andou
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

/** Faltando tantas letras, pede mais. */
const FALTANDO = 5

export type PedidoInicial = Omit<PedidoDeConteudo, 'anterior'>

export function iniciarPartida(jogo: Jogo, pedido: PedidoInicial): Partida {
  const itens = jogo.pedirConteudo(pedido)
  return {
    digitacao: iniciarDigitacao(juntar(itens)),
    ultimoItem: ultimo(itens),
    placar: jogo.comecar(pedido.ctx),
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
  pedido: PedidoInicial,
  partida: Partida,
  caractere: string,
  t: number,
): Partida {
  const digitacao = digitarCaractere(pedido.ctx, partida.digitacao, caractere, t)
  const { tempoMs } = partida
  const placar = jogo.aoTeclar(pedido.ctx, partida.placar, {
    jogada: jogadaDe(partida.digitacao, digitacao),
    levouMs: tempoMs - partida.letraDesdeMs,
    tempoMs,
  })
  const letraDesdeMs = digitacao.errado === null ? tempoMs : partida.letraDesdeMs
  const nova = { ...partida, digitacao, placar, letraDesdeMs }
  if (digitacao.alvos.length - digitacao.posicao > FALTANDO) return nova

  const itens = jogo.pedirConteudo({ ...pedido, anterior: partida.ultimoItem })
  return {
    ...nova,
    digitacao: continuarDigitacao(digitacao, juntar(itens)),
    ultimoItem: ultimo(itens),
  }
}

export function passarTempo(partida: Partida, tempoMs: number): Partida {
  return { ...partida, tempoMs }
}

function jogadaDe(antes: Digitacao, depois: Digitacao): Jogada {
  const jaTinhaErro = errosSeguidos(antes) > 0
  if (depois.errado !== null) return jaTinhaErro ? 'repetido' : 'erro'
  return jaTinhaErro ? 'corrigida' : 'certa'
}

function juntar(itens: readonly ItemConteudo[]): string {
  return itens.map((item) => item.texto).join('')
}

function ultimo(itens: readonly ItemConteudo[]): ItemConteudo {
  const item = itens[itens.length - 1]
  if (!item) throw new Error('O jogo não trouxe conteúdo nenhum.')
  return item
}
