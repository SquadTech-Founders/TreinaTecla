// O que o app sabe do teclado da pessoa. O router consulta antes de abrir o treino.
//
// - Tem teclado físico? No computador, sim. Num celular ou tablet, só depois de uma tecla
//   apertada na tela /sem-teclado.
// - Qual é o layout? Descoberto na checagem (/checar-teclado), uma vez só: fica salvo no
//   localStorage deste navegador.
import { defineStore } from 'pinia'
import { ref } from 'vue'

import type { Layout } from '@/teclado/checagem'
import { telaDeToque } from '@/teclado/fisico'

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

  /** Uma tecla de verdade foi apertada na tela do aviso. Vale até fechar a aba. */
  const teclaFisicaVista = ref(false)

  /** Quem já fez a checagem apertou uma tecla de verdade nela: não vê o aviso de novo. */
  function temTecladoFisico(): boolean {
    return layout.value !== null || teclaFisicaVista.value || !telaDeToque()
  }

  function marcarTeclaFisica() {
    teclaFisicaVista.value = true
  }

  return { layout, guardar, temTecladoFisico, marcarTeclaFisica }
})
