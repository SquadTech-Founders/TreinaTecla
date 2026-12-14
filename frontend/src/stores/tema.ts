// Tema da interface: escuro ou claro.
//
// A escolha fica salva no localStorage deste navegador e vira o atributo
// data-tema da tag <html>. As cores de cada tema estão em
// src/assets/identidade.css.
import { defineStore } from 'pinia'
import { ref, watch } from 'vue'

export type Tema = 'escuro' | 'claro'

/** Chave no localStorage. O script do index.html lê a mesma chave. */
export const CHAVE_TEMA = 'treinatecla.tema'

/** Tema da primeira visita, antes de a pessoa escolher: o escuro, a cara do TreinaTecla. */
export const TEMA_PADRAO: Tema = 'escuro'

function ehTema(valor: unknown): valor is Tema {
  return valor === 'escuro' || valor === 'claro'
}

/** O tema salvo, ou null. Navegador que bloqueia o localStorage não quebra o app. */
function lerTemaSalvo(): Tema | null {
  try {
    const salvo = localStorage.getItem(CHAVE_TEMA)
    return ehTema(salvo) ? salvo : null
  } catch {
    return null
  }
}

function salvarTema(tema: Tema) {
  try {
    localStorage.setItem(CHAVE_TEMA, tema)
  } catch {
    // Sem localStorage: o tema vale até fechar a aba.
  }
}

/** Liga o tema na página: as variáveis de identidade.css mudam na hora. */
function aplicarNaPagina(tema: Tema) {
  document.documentElement.dataset.tema = tema
}

export const useTemaStore = defineStore('tema', () => {
  const tema = ref<Tema>(lerTemaSalvo() ?? TEMA_PADRAO)
  aplicarNaPagina(tema.value)

  // Toda troca é aplicada e salva na mesma hora ("sync"), venha de onde vier.
  watch(
    tema,
    (novo) => {
      aplicarNaPagina(novo)
      salvarTema(novo)
    },
    { flush: 'sync' },
  )

  function alternar() {
    tema.value = tema.value === 'escuro' ? 'claro' : 'escuro'
  }

  return { tema, alternar }
})
