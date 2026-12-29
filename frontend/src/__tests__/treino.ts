// Ajudante dos testes: a rodada de treino, seja qual for o formato sorteado (H27).
import type { VueWrapper } from '@vue/test-utils'

import AreaTreino from '@/components/treino/AreaTreino.vue'
import { teclar } from './teclado'

/** O texto inteiro da rodada: nem todo formato mostra ele de uma vez. */
export function textoDaRodada(wrapper: VueWrapper): string {
  return wrapper.getComponent(AreaTreino).props('conteudo').texto
}

/** Digita tudo sem errar, uma tecla a cada intervalo. Não serve para a Memória, que faz esperar. */
export async function digitarRodada(wrapper: VueWrapper, intervalo = 300) {
  const campo = wrapper.get('textarea').element
  ;[...textoDaRodada(wrapper)].forEach((letra, i) => teclar(campo, letra, { t: i * intervalo }))
  await wrapper.vm.$nextTick()
}

/** O cartão de um formato, na escolha. */
export function cartaoDoFormato(wrapper: VueWrapper, nome: string) {
  return wrapper.findAll('.formatos li button').find((b) => b.get('strong').text() === nome)!
}

/** Troca o formato antes da primeira tecla. */
export async function trocarFormato(wrapper: VueWrapper, nome: string) {
  if (!wrapper.find('.formatos li').exists()) await wrapper.get('button.trocar').trigger('click')
  await cartaoDoFormato(wrapper, nome).trigger('click')
}

/** Um formato simples que não seja o da rodada anterior: os testes de outras histórias usam ele. */
export async function trocarParaSimples(wrapper: VueWrapper) {
  await wrapper.get('button.trocar').trigger('click')
  const linha = cartaoDoFormato(wrapper, 'Linha corrida')
  const livre = linha.attributes('disabled') === undefined
  await (livre ? linha : cartaoDoFormato(wrapper, 'Ritmo')).trigger('click')
}
