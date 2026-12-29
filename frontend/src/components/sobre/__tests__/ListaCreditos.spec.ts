import { flushPromises, mount } from '@vue/test-utils'
import { describe, expect, it, vi } from 'vitest'

import type { Credito } from '@/creditos'
import ListaCreditos from '../ListaCreditos.vue'

const credito: Credito = {
  nome: 'Coisa',
  autor: 'Fulana',
  site: 'https://exemplo.com',
  paraQue: 'Faz a coisa.',
  licenca: 'MIT',
}

const montar = (mais: Partial<Credito>) =>
  mount(ListaCreditos, { props: { titulo: 'As coisas', creditos: [{ ...credito, ...mais }] } })

/** Abre ou fecha. Quem avisa a tela, com o evento toggle, é o próprio <details>, um instante depois. */
async function alternar(wrapper: ReturnType<typeof montar>, aberto: boolean) {
  const { element } = wrapper.get('details')
  const avisou = new Promise((pronto) => element.addEventListener('toggle', pronto, { once: true }))
  element.open = aberto
  await avisou
  await flushPromises()
}

describe('ListaCreditos', () => {
  it('diz o nome, com link, o autor, para que serve e a licença', () => {
    const wrapper = montar({ linkDaLicenca: 'https://exemplo.com/licenca' })
    expect(wrapper.get('h3').text()).toBe('As coisas')
    expect(wrapper.text()).toContain('Coisa, de Fulana')
    expect(wrapper.text()).toContain('Faz a coisa.')
    expect(wrapper.findAll('a').map((link) => link.attributes('href'))).toEqual([
      'https://exemplo.com',
      'https://exemplo.com/licenca',
    ])
    expect(wrapper.find('details').exists()).toBe(false)
  })

  it('só baixa o texto da licença quando a pessoa abre, e uma vez só', async () => {
    const texto = vi
      .fn<NonNullable<Credito['texto']>>()
      .mockResolvedValue({ default: 'Copyright Fulana' })
    const wrapper = montar({ texto })
    expect(texto).not.toHaveBeenCalled()
    await alternar(wrapper, true)
    expect(wrapper.get('pre').text()).toBe('Copyright Fulana')
    await alternar(wrapper, false)
    await alternar(wrapper, true)
    expect(texto).toHaveBeenCalledTimes(1)
  })

  it('sem internet, avisa, e abrir de novo tenta outra vez', async () => {
    const texto = vi
      .fn<NonNullable<Credito['texto']>>()
      .mockRejectedValueOnce(new Error('sem rede'))
      .mockResolvedValueOnce({ default: 'Copyright Fulana' })
    const wrapper = montar({ texto })
    await alternar(wrapper, true)
    expect(wrapper.get('[role="alert"]').text()).toContain('Não deu pra abrir')
    await alternar(wrapper, false)
    expect(texto).toHaveBeenCalledTimes(1) // fechar não baixa nada
    await alternar(wrapper, true)
    expect(wrapper.find('[role="alert"]').exists()).toBe(false)
    expect(wrapper.get('pre').text()).toBe('Copyright Fulana')
  })
})
