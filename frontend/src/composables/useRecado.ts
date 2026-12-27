// O que dizer quando a tecla sai errada, no treino e nos jogos: qual saiu, qual era para sair e, se
// o dedo acertou a letra, o que sobrou ou faltou (Shift, Caps Lock ou acento). Quem mostra é o
// components/treino/RecadoTecla.vue.
import { computed, type Ref } from 'vue'

import { nomeTecla, semAcento, tipoDoErro, type Digitacao } from '@/motor'

const TEXTOS = {
  capsLock: 'O Caps Lock tá ligado. Aperta ele de novo pra desligar.',
  eraMinuscula: 'Aqui é letra minúscula: solta o Shift.',
  eraMaiuscula: 'Aqui é letra maiúscula: segura o Shift.',
  acentoEsperando: 'Isso aí é um acento: ele tá esperando a próxima letra.',
  sobrouAcento: (letra: string) => `Saiu com acento, mas aqui é ${letra} sem acento.`,
  faltouAcento: (letra: string) => `Faltou o acento: aqui é ${letra}.`,
}

export function useRecado(
  digitacao: Readonly<Ref<Digitacao>>,
  capsLock: Readonly<Ref<boolean>>,
  acentoEsperando: Readonly<Ref<boolean>>,
) {
  /** O erro de agora: o que saiu, o que era para sair e de que tipo foi. */
  const erro = computed(() => {
    const { alvos, posicao, errado } = digitacao.value
    const esperado = alvos[posicao]
    if (errado === null || esperado === undefined) return null
    return {
      saiu: nomeTecla(errado),
      era: nomeTecla(esperado),
      tipo: tipoDoErro(esperado, errado),
    }
  })

  /** Apertou um acento numa letra que não pede acento: nada aparece, e parece que travou. */
  const acentoSemQuerer = computed(() => {
    const { alvos, posicao } = digitacao.value
    const esperado = alvos[posicao] ?? ''
    return acentoEsperando.value && esperado === semAcento(esperado)
  })

  /** O dedo acertou a letra, mas sobrou ou faltou Shift, Caps Lock ou acento: explica o quê. */
  const aviso = computed(() => {
    if (acentoSemQuerer.value) return TEXTOS.acentoEsperando
    if (capsLock.value) return TEXTOS.capsLock
    switch (erro.value?.tipo) {
      case 'era_minuscula':
        return TEXTOS.eraMinuscula
      case 'era_maiuscula':
        return TEXTOS.eraMaiuscula
      case 'sobrou_acento':
        return TEXTOS.sobrouAcento(erro.value.era)
      case 'faltou_acento':
        return TEXTOS.faltouAcento(erro.value.era)
      default:
        return null
    }
  })

  return { erro, aviso }
}
