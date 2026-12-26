// O tamanho do texto que a pessoa digita (treino, aula, teste, recuperação e revisão). Só ele muda:
// para aumentar a página inteira, o zoom do navegador já resolve.
import { defineStore } from 'pinia'
import { computed, ref } from 'vue'

import { lerSalvo, salvar } from './navegador'

export type TamanhoTexto = 'menor' | 'normal' | 'maior'

/** Na ordem da tela Configurações. escala: quantas vezes o tamanho normal. */
export const OPCOES_TEXTO: readonly { valor: TamanhoTexto; texto: string; escala: number }[] = [
  { valor: 'menor', texto: 'Menor', escala: 0.8 },
  { valor: 'normal', texto: 'Normal', escala: 1 },
  { valor: 'maior', texto: 'Maior', escala: 1.25 },
]

/** Chave no localStorage. */
export const CHAVE_TEXTO = 'treinatecla.texto'

export const useTextoStore = defineStore('texto', () => {
  const tamanho = ref<TamanhoTexto>(
    lerSalvo(
      CHAVE_TEXTO,
      OPCOES_TEXTO.map(({ valor }) => valor),
    ) ?? 'normal',
  )
  const escala = computed(
    () => OPCOES_TEXTO.find(({ valor }) => valor === tamanho.value)?.escala ?? 1,
  )

  function escolher(novo: TamanhoTexto) {
    tamanho.value = novo
    salvar(CHAVE_TEXTO, novo)
  }

  return { tamanho, escala, escolher }
})
