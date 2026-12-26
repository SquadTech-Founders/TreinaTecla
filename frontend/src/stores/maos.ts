// Onde o aluno quer ver as mãos na ajuda completa (nível 1).
//
// Cada pessoa olha para um canto da tela, então quem escolhe é ela. A escolha fica
// salva no localStorage deste navegador e vale para todos os treinos.
import { defineStore } from 'pinia'
import { ref } from 'vue'

/** lado: entre o texto e o teclado · cima: por cima das teclas · baixo: embaixo do teclado */
export type PosicaoMaos = 'lado' | 'cima' | 'baixo'

/** Os nomes na tela de treino e nas Configurações. */
export const OPCOES_MAOS: readonly { valor: PosicaoMaos; texto: string }[] = [
  { valor: 'lado', texto: 'do lado' },
  { valor: 'cima', texto: 'em cima' },
  { valor: 'baixo', texto: 'embaixo' },
]

/** Chave no localStorage. */
export const CHAVE_MAOS = 'treinatecla.maos'

/** Antes de escolher: do lado da dica, a posição que cabe inteira num notebook. */
export const POSICAO_PADRAO: PosicaoMaos = 'lado'

/** A posição salva, ou null. Navegador que bloqueia o localStorage não quebra o app. */
function lerPosicaoSalva(): PosicaoMaos | null {
  try {
    const salva = localStorage.getItem(CHAVE_MAOS)
    return salva === 'lado' || salva === 'cima' || salva === 'baixo' ? salva : null
  } catch {
    return null
  }
}

export const useMaosStore = defineStore('maos', () => {
  const posicao = ref<PosicaoMaos>(lerPosicaoSalva() ?? POSICAO_PADRAO)

  function escolher(nova: PosicaoMaos) {
    posicao.value = nova
    try {
      localStorage.setItem(CHAVE_MAOS, nova)
    } catch {
      // Sem localStorage: vale até fechar a aba.
    }
  }

  return { posicao, escolher }
})
