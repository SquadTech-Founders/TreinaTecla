import { describe, expect, it } from 'vitest'

import { mount } from '@vue/test-utils'
import CampoTexto from '../CampoTexto.vue'

function montar(props: { erro?: string; dica?: string } = {}) {
  const wrapper = mount(CampoTexto, {
    props: { rotulo: 'Senha', modelValue: '', ...props },
    attrs: { type: 'password', autocomplete: 'new-password' },
  })
  return { wrapper, input: wrapper.get('input') }
}

describe('CampoTexto', () => {
  it('o rótulo é ligado ao campo, e os atributos vão para o input', () => {
    const { wrapper, input } = montar()
    expect(wrapper.get('label').attributes('for')).toBe(input.attributes('id'))
    expect(input.attributes('type')).toBe('password')
    expect(input.attributes('autocomplete')).toBe('new-password')
    expect(wrapper.find('.recado').exists()).toBe(false)
  })

  it('avisa quem usa o campo do que foi digitado', async () => {
    const { wrapper, input } = montar()
    await input.setValue('o gato comeu')
    expect(wrapper.emitted('update:modelValue')).toEqual([['o gato comeu']])
  })

  it('a dica dá lugar ao erro, e o leitor de tela lê os dois junto do campo', async () => {
    const { wrapper, input } = montar({ dica: 'Inventa uma frase.' })
    const recado = () => wrapper.get(`[id="${input.attributes('aria-describedby')}"]`)
    expect(recado().text()).toBe('Inventa uma frase.')
    expect(input.attributes('aria-invalid')).toBeUndefined()

    await wrapper.setProps({ erro: 'Faltou a senha.' })
    expect(recado().text()).toBe('Faltou a senha.')
    expect(input.attributes('aria-invalid')).toBe('true')
  })
})
