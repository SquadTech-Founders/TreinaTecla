// O layout do teclado, descoberto na checagem (tela /checar-teclado).
//
// Fica salvo no localStorage deste navegador: a checagem acontece uma vez só,
// antes do primeiro treino (o router cuida disso).
import { defineStore } from 'pinia'
import { ref } from 'vue'

import type { Layout } from '@/teclado/checagem'

/** Chave no localStorage. */
export const CHAVE_TECLADO = 'treinatecla.teclado'

/** O layout salvo, ou null. Navegador que bloqueia o localStorage não quebra o app. */
function lerLayoutSalvo(): Layout | null {
  try {
    const salvo = localStorage.getItem(CHAVE_TECLADO)
    return salvo === 'abnt2' || salvo === 'outro' ? salvo : null
  } catch {
    return null
  }
}

export const useTecladoStore = defineStore('teclado', () => {
  /** null = ainda não passou pela checagem. */
  const layout = ref<Layout | null>(lerLayoutSalvo())

  function guardar(novo: Layout) {
    layout.value = novo
    try {
      localStorage.setItem(CHAVE_TECLADO, novo)
    } catch {
      // Sem localStorage: vale até fechar a aba.
    }
  }

  return { layout, guardar }
})
