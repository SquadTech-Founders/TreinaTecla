import { beforeEach, describe, expect, it } from 'vitest'

import { createPinia, setActivePinia } from 'pinia'
import { CHAVE_TREINO, TREINO_PADRAO, useTreinoStore } from '../treino'

/** Abre a store de novo, como quem recarrega a página. */
function abrir() {
  setActivePinia(createPinia())
  return useTreinoStore()
}

beforeEach(() => {
  localStorage.clear()
})

describe('store do treino', () => {
  it('no começo, o app escolhe o formato e o metrônomo bate sem som', () => {
    expect(abrir().escolhas).toEqual({ escolher: false, metronomo: true, somDaBatida: false })
  })

  it('a escolha fica salva, sem mexer nas outras', () => {
    abrir().mudar({ escolher: true })
    abrir().mudar({ metronomo: false })
    expect(abrir().escolhas).toEqual({ escolher: true, metronomo: false, somDaBatida: false })
  })

  it.each(['{ torto', 'null', '3', '{"escolher":"sim","metronomo":0,"somDaBatida":null}'])(
    'mexeram na mão (%s): volta ao padrão',
    (salvo) => {
      localStorage.setItem(CHAVE_TREINO, salvo)
      expect(abrir().escolhas).toEqual(TREINO_PADRAO)
    },
  )
})
