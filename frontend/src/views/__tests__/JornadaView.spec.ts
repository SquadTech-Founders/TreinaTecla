import { beforeEach, describe, expect, it } from 'vitest'

import { montarNaRota } from '@/__tests__/montar'
import { CHAVE_TECLADO } from '@/stores/teclado'
import JornadaView from '../JornadaView.vue'

// A lista de módulos chama a API e tem os testes dela
const stubs = { ListaModulos: true }

beforeEach(() => {
  localStorage.clear()
})

describe('JornadaView', () => {
  it('quem seguiu sem ABNT2 vê o aviso, com o caminho pra refazer a checagem', async () => {
    localStorage.setItem(CHAVE_TECLADO, 'outro')
    const { wrapper } = await montarNaRota(JornadaView, '/jornada', { stubs })
    expect(wrapper.text()).toContain('Seu teclado ainda não tá em ABNT2')
    expect(wrapper.get('a[href="/checar-teclado"]').text()).toBe('Refazer a checagem')
  })

  it('com ABNT2 confirmado, ou antes da checagem, não tem aviso', async () => {
    const antes = await montarNaRota(JornadaView, '/jornada', { stubs })
    expect(antes.wrapper.text()).not.toContain('ABNT2')

    localStorage.setItem(CHAVE_TECLADO, 'abnt2')
    const depois = await montarNaRota(JornadaView, '/jornada', { stubs })
    expect(depois.wrapper.text()).not.toContain('ABNT2')
  })
})
