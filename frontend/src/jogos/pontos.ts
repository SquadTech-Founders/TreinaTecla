// Quanto vale cada tecla, igual em todos os jogos: errar custa mais do que demorar (P01, DEC-323).
import type { ConfigMotor } from '@/motor'
import type { Placar } from './tipos'

export const PLACAR_ZERADO: Placar = {
  pontos: 0,
  sequencia: 0,
  melhorSequencia: 0,
  certas: 0,
  palavras: 0,
  altura: null,
  vidas: null,
  limiteMs: null,
  prazoMs: null,
}

/** @param valePonto falso quando a letra saiu fora do prazo: foi certa, mas não dá ponto */
export function somarCerta<P extends Placar>(c: ConfigMotor, placar: P, valePonto = true): P {
  const sequencia = placar.sequencia + 1
  return {
    ...placar,
    pontos: placar.pontos + (valePonto ? c.JOGO_PONTOS_ACERTO : 0),
    sequencia,
    melhorSequencia: Math.max(sequencia, placar.melhorSequencia),
    certas: placar.certas + 1,
  }
}

/** @param tiraPonto falso no modo que acaba no erro: ele já custou a partida */
export function descontarErro<P extends Placar>(c: ConfigMotor, placar: P, tiraPonto = true): P {
  return {
    ...placar,
    pontos: tiraPonto ? Math.max(0, placar.pontos - c.JOGO_PONTOS_ERRO) : placar.pontos,
    sequencia: 0,
  }
}
