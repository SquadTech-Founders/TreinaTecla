// Os sons do treino: o barulhinho de tecla e o som de quando erra. Começam desligados (DEC-286):
// ninguém leva susto na escola nem no trabalho. A escolha fica salva neste navegador.
import { defineStore } from 'pinia'
import { ref } from 'vue'

import { tocar, type Barulho } from '@/som/sintetizador'
import { lerTexto, salvar } from './navegador'

/** Chave no localStorage. Dentro, um JSON: {"tecla":false,"erro":false,"volume":60}. */
export const CHAVE_SOM = 'treinatecla.som'

interface EscolhaSom {
  tecla: boolean
  erro: boolean
  /** De 0 a 100. */
  volume: number
}

export const SOM_PADRAO: Readonly<EscolhaSom> = { tecla: false, erro: false, volume: 60 }

/** O que está salvo, conferido campo por campo: o que não servir volta ao padrão. */
function lerEscolha(): EscolhaSom {
  let salvo: Partial<Record<keyof EscolhaSom, unknown>> | null = null
  try {
    salvo = JSON.parse(lerTexto(CHAVE_SOM) ?? 'null')
  } catch {
    // Alguém mexeu na mão
  }
  const { tecla, erro, volume } = salvo ?? {}
  const volumeServe = typeof volume === 'number' && volume >= 0 && volume <= 100
  return {
    tecla: typeof tecla === 'boolean' ? tecla : SOM_PADRAO.tecla,
    erro: typeof erro === 'boolean' ? erro : SOM_PADRAO.erro,
    volume: volumeServe ? volume : SOM_PADRAO.volume,
  }
}

export const useSomStore = defineStore('som', () => {
  const escolha = ref(lerEscolha())

  function mudar(mudancas: Partial<EscolhaSom>) {
    escolha.value = { ...escolha.value, ...mudancas }
    salvar(CHAVE_SOM, JSON.stringify(escolha.value))
  }

  /** Uma amostra, para a pessoa ouvir o que escolheu. */
  function amostra(barulho: Barulho) {
    tocar(barulho, escolha.value.volume)
  }

  /** Saiu uma tecla no treino. O som do erro, se ligado, toma o lugar do da tecla. */
  function aoDigitar(errou: boolean) {
    if (errou && escolha.value.erro) amostra('erro')
    else if (escolha.value.tecla) amostra('tecla')
  }

  return { escolha, mudar, amostra, aoDigitar }
})
