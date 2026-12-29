// Como a pessoa gosta de treinar: quem escolhe o formato da rodada, e o metrônomo do Ritmo. Fica
// salvo neste navegador, como o tema e o som.
import { defineStore } from 'pinia'
import { ref } from 'vue'

import { lerTexto, salvar } from './navegador'

/** Chave no localStorage. Dentro, um JSON: {"escolher":false,"metronomo":true,"somDaBatida":false}. */
export const CHAVE_TREINO = 'treinatecla.treino'

interface EscolhasDoTreino {
  /** false = o app sorteia o formato (o padrão). true = a pessoa escolhe antes de cada rodada. */
  escolher: boolean
  metronomo: boolean
  /** Começa desligado, como os outros sons (DEC-286): a batida já aparece na tela. */
  somDaBatida: boolean
}

export const TREINO_PADRAO: Readonly<EscolhasDoTreino> = {
  escolher: false,
  metronomo: true,
  somDaBatida: false,
}

/** O que está salvo, conferido campo por campo: o que não servir volta ao padrão. */
function lerEscolhas(): EscolhasDoTreino {
  let salvo: Partial<Record<keyof EscolhasDoTreino, unknown>> | null = null
  try {
    salvo = JSON.parse(lerTexto(CHAVE_TREINO) ?? 'null')
  } catch {
    // Alguém mexeu na mão
  }
  const valor = (campo: keyof EscolhasDoTreino) => {
    const lido = salvo?.[campo]
    return typeof lido === 'boolean' ? lido : TREINO_PADRAO[campo]
  }
  return {
    escolher: valor('escolher'),
    metronomo: valor('metronomo'),
    somDaBatida: valor('somDaBatida'),
  }
}

export const useTreinoStore = defineStore('treino', () => {
  const escolhas = ref(lerEscolhas())

  function mudar(mudancas: Partial<EscolhasDoTreino>) {
    escolhas.value = { ...escolhas.value, ...mudancas }
    salvar(CHAVE_TREINO, JSON.stringify(escolhas.value))
  }

  return { escolhas, mudar }
})
