import { afterEach, beforeEach, describe, expect, it } from 'vitest'

import { enableAutoUnmount, mount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import { apertar, type OpcoesTecla } from '@/__tests__/teclado'
import TesteDaCasa from '../TesteDaCasa.vue'

enableAutoUnmount(afterEach)
beforeEach(() => {
  localStorage.clear()
})

function montarTeste(sequencia = [...'sç ']) {
  const pinia = createPinia()
  setActivePinia(pinia)
  const wrapper = mount(TesteDaCasa, {
    props: { sequencia },
    global: { plugins: [pinia] },
    attachTo: document.body,
  })
  const caixa = wrapper.get('.caixa').element as HTMLElement
  async function tecla(key: string, code: string, opcoes: OpcoesTecla = {}) {
    const evento = apertar(caixa, key, { code, ...opcoes })
    await wrapper.vm.$nextTick()
    return evento
  }
  const destaque = () => wrapper.findAll('.tecla.destaque').map((t) => t.text())
  const recado = () => wrapper.find('.recado').text()
  const contador = () => wrapper.get('.contador').text().replace(/\s+/g, ' ')
  return { wrapper, caixa, tecla, destaque, recado, contador }
}

describe('TesteDaCasa', () => {
  it('abre escutando, com a primeira tecla acesa e o dedo dela', async () => {
    const { wrapper, caixa, destaque, contador } = await montarTeste()
    expect(document.activeElement).toBe(caixa)
    expect(destaque()).toEqual(['S'])
    expect(wrapper.get('.dica').text().replace(/\s+/g, ' ')).toBe(
      'Próxima: S · dedo anelar da mão esquerda',
    )
    expect(contador()).toBe('0 de 3')
  })

  it('a tecla certa passa pra próxima; no fim, avisa que terminou', async () => {
    const { wrapper, tecla, destaque, contador } = await montarTeste()
    await tecla('s', 'KeyS')
    expect(destaque()).toEqual(['Ç'])
    expect(contador()).toBe('1 de 3')
    await tecla('ç', 'Semicolon')
    expect(wrapper.emitted('terminou')).toBeUndefined()
    const espaco = await tecla(' ', 'Space')
    expect(espaco.defaultPrevented).toBe(true) // o espaço não rola a página
    expect(contador()).toBe('3 de 3')
    expect(wrapper.emitted('terminou')).toHaveLength(1)
  })

  it('vale a posição da tecla: num teclado fora do ABNT2, o ; conta como Ç', async () => {
    const { tecla, contador } = await montarTeste([...'ç'])
    await tecla(';', 'Semicolon')
    expect(contador()).toBe('1 de 1')
  })

  it('errou: diz qual foi, não avança e não conta nada', async () => {
    const { tecla, destaque, recado, contador } = await montarTeste()
    const evento = await tecla('l', 'KeyL')
    expect(evento.defaultPrevented).toBe(true)
    expect(recado()).toBe('Essa aí foi L. A certa é a que tá brilhando.')
    expect(destaque()).toEqual(['S'])
    expect(contador()).toBe('0 de 3')

    await tecla(' ', 'Space')
    expect(recado()).toBe('Essa aí foi o espaço. A certa é a que tá brilhando.')

    await tecla('s', 'KeyS')
    expect(recado()).toBe('') // acertou: o recado some
  })

  it('Tab e Shift seguem normais; tecla segurada e atalho não contam', async () => {
    const { tecla, contador, recado } = await montarTeste()
    expect((await tecla('Tab', 'Tab')).defaultPrevented).toBe(false)
    expect((await tecla('Shift', 'ShiftLeft')).defaultPrevented).toBe(false)
    await tecla('s', 'KeyS', { repeat: true })
    expect(contador()).toBe('0 de 3')
    expect(recado()).toBe('')
  })

  it('sem foco, para de escutar e pede um clique (RN20)', async () => {
    const { wrapper, caixa, recado, contador } = await montarTeste()
    caixa.blur()
    await wrapper.vm.$nextTick()
    expect(recado()).toBe(
      'Clica aqui pra continuar: as teclas só contam com esta caixa selecionada.',
    )
    apertar(document.body, 's', { code: 'KeyS' })
    await wrapper.vm.$nextTick()
    expect(contador()).toBe('0 de 3')
  })

  it('diz o que acontece com as teclas', async () => {
    const { wrapper } = await montarTeste()
    expect(wrapper.get('.privacidade').text()).toBe(
      'A gente só olha qual tecla foi, e só com esta caixa selecionada. Nada é salvo.',
    )
  })
})
