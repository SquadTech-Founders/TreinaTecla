// Caça às letras (Localização): aparece uma letra, e a pessoa acha a tecla sem olhar pro teclado.
//
// Funciona com tecla solta, então serve para o J e o K, que quase não têm palavra. A H24 traz o anel
// de tempo em volta da letra e a dificuldade que se ajusta.
import { gerarLetras } from '@/motor'
import type { Jogo } from './tipos'

export const cacaLetras: Jogo = {
  id: 'caca-letras',
  habilidade: 'localizacao',
  letrasSoltas: true,

  pedirConteudo: ({ ctx, aluno, teclas, anterior, rng }) =>
    gerarLetras(ctx, aluno, {
      teclas,
      quantidade: ctx.config.CACA_LETRAS_POR_VEZ,
      anterior: anterior?.texto,
      rng,
    }),

  aoTeclar({ config }, placar, jogada) {
    if (jogada === 'erro') {
      const pontos = Math.max(0, placar.pontos - config.JOGO_PONTOS_ERRO)
      return { ...placar, pontos, sequencia: 0 }
    }
    // Corrigir não dá ponto: só deixa seguir
    if (jogada !== 'certa') return placar
    const sequencia = placar.sequencia + 1
    return {
      pontos: placar.pontos + config.JOGO_PONTOS_ACERTO,
      sequencia,
      melhorSequencia: Math.max(sequencia, placar.melhorSequencia),
    }
  },

  terminou: ({ config }, { tempoMs }) => tempoMs >= config.JOGO_DURACAO_MS,
}
