import { afterEach, beforeEach, expect, it, vi } from 'vitest'

import { mount } from '@vue/test-utils'
import { createPinia } from 'pinia'
import { teclar } from '@/__tests__/teclado'
import { contraORelogio, semErrar, sobrevivencia } from '@/jogos/cacaLetras'
import { classica } from '@/jogos/chuva'
import type { Jogo, Partida } from '@/jogos/tipos'
import { criarEstado, type ConfigMotor } from '@/motor'
import { contextoCom, PALAVRAS_EXEMPLO } from '@/motor/__tests__/dados'
import AreaJogo from '../AreaJogo.vue'

beforeEach(() => {
  vi.useFakeTimers()
})
afterEach(() => {
  vi.useRealTimers()
})

function montar(jogo: Jogo, ajustes: Partial<ConfigMotor> = {}) {
  const wrapper = mount(AreaJogo, {
    props: {
      jogo,
      pedido: {
        ctx: contextoCom(ajustes),
        aluno: criarEstado(),
        teclas: [...'asdf '],
        palavras: PALAVRAS_EXEMPLO,
      },
    },
    global: { plugins: [createPinia()] },
    attachTo: document.body,
  })
  const quadros = () => wrapper.findAll('.placar div').map((quadro) => quadro.text())
  return { wrapper, quadros }
}

it('avisa o fim uma vez só, com a partida inteira, mesmo se a tela demorar a trocar', async () => {
  const { wrapper } = montar(contraORelogio, { JOGO_DURACAO_MS: 3000 })
  teclar(wrapper.get('textarea').element, 'a', { t: 0 })
  for (let i = 0; i < 80; i++) {
    vi.advanceTimersByTime(100)
    await wrapper.vm.$nextTick()
  }
  expect(wrapper.emitted('terminou')).toHaveLength(1)
  const [partida] = wrapper.emitted('terminou')![0] as [Partida]
  expect(partida.digitacao.eventos).toHaveLength(1)
  expect(partida.tempoMs).toBeGreaterThanOrEqual(3000)
  expect(wrapper.find('.pausa').exists()).toBe(false) // acabou, e não pausou
  wrapper.unmount()
})

it('a tecla que chega depois do fim não conta, mesmo antes de o relógio da tela perceber', () => {
  const { wrapper } = montar(contraORelogio, { JOGO_DURACAO_MS: 3050 })
  const campo = wrapper.get('textarea').element
  teclar(campo, 'a', { t: 0 })
  vi.advanceTimersByTime(3070) // o relógio da tela parou em 3.000
  teclar(campo, 'a', { t: 3070 })
  expect(wrapper.emitted('terminou')).toHaveLength(1)
  const [partida] = wrapper.emitted('terminou')![0] as [Partida]
  expect(partida.digitacao.eventos).toHaveLength(1)
  wrapper.unmount()
})

it('o erro tirou mais tempo do que havia: o placar mostra zero, e não um número negativo', async () => {
  const { wrapper, quadros } = montar(sobrevivencia, { CACA_FOLEGO_INICIAL_MS: 1000 })
  teclar(wrapper.get('textarea').element, 'j', { t: 0 })
  await wrapper.vm.$nextTick()
  expect(quadros()[3]).toBe('Tempo0:00')
  wrapper.unmount()
})

it('jogo sem relógio e sem conta de letras: o quadro nem aparece', () => {
  const { wrapper, quadros } = montar({ ...semErrar, faltam: () => null })
  expect(quadros()).toHaveLength(3)
  wrapper.unmount()
})

it('jogo com vidas: um coração por vida, e quantas restam para o leitor de tela', () => {
  const { wrapper, quadros } = montar(classica)
  expect(quadros()).toEqual(['Pontos0', 'Palavras0', 'Precisão-', 'Tempo2:00', 'Vidas'])
  expect(wrapper.get('.vidas').attributes('aria-label')).toBe('3 de 3')
  expect(wrapper.findAll('.vidas svg')).toHaveLength(3)
  wrapper.unmount()
})
