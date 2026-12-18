// O começo do curso, uma vez só: o "Papo reto antes de começar" (passo 2 do onboarding,
// depois da checagem do teclado) e o Módulo 0. Fica salvo no localStorage deste
// navegador, como o layout do teclado. Na H17, entra no progresso salvo com versão.
import { defineStore } from 'pinia'
import { ref } from 'vue'

/** Chaves no localStorage. */
export const CHAVE_PAPO_RETO = 'treinatecla.papo-reto'
export const CHAVE_MODULO0 = 'treinatecla.modulo0'

/** true se a chave tem o valor. Navegador que bloqueia o localStorage não quebra o app. */
function salvo(chave: string, valor: string): boolean {
  try {
    return localStorage.getItem(chave) === valor
  } catch {
    return false
  }
}

function salvar(chave: string, valor: string) {
  try {
    localStorage.setItem(chave, valor)
  } catch {
    // Sem localStorage: vale até fechar a aba.
  }
}

export const useComecoStore = defineStore('comeco', () => {
  /** Já clicou em "Entendi" no papo reto: o onboarding terminou. */
  const papoRetoVisto = ref(salvo(CHAVE_PAPO_RETO, 'visto'))
  /** Chegou ao fim do Módulo 0 (ele não tem nota: concluir é ter feito as três partes). */
  const modulo0Concluido = ref(salvo(CHAVE_MODULO0, 'concluido'))

  function marcarPapoReto() {
    papoRetoVisto.value = true
    salvar(CHAVE_PAPO_RETO, 'visto')
  }

  function concluirModulo0() {
    modulo0Concluido.value = true
    salvar(CHAVE_MODULO0, 'concluido')
  }

  return { papoRetoVisto, modulo0Concluido, marcarPapoReto, concluirModulo0 }
})
