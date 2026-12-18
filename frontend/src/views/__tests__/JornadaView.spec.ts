import { beforeEach, describe, expect, it } from 'vitest'

import { montarNaRota } from '@/__tests__/montar'
import { CHAVE_MODULO0 } from '@/stores/comeco'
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

  it('antes do Módulo 0: ele é o primeiro passo, e o treino fica em segundo plano', async () => {
    const { wrapper } = await montarNaRota(JornadaView, '/jornada', { stubs })
    const modulo0 = wrapper.get('.modulo0')
    expect(modulo0.get('h2').text()).toBe('Módulo 0 · Posicionamento das mãos')
    expect(modulo0.text()).toContain('Comece por aqui: onde cada dedo mora. Sem nota.')
    expect(modulo0.get('a[href="/modulo-0"]').text()).toBe('Fazer o Módulo 0')
    expect(modulo0.get('a').classes()).toContain('primario')
    expect(wrapper.get('a[href="/treino"]').classes()).toContain('secundario')
  })

  it('com o Módulo 0 concluído: dá pra rever, e o treino vira o botão principal', async () => {
    localStorage.setItem(CHAVE_MODULO0, 'concluido')
    const { wrapper } = await montarNaRota(JornadaView, '/jornada', { stubs })
    const modulo0 = wrapper.get('.modulo0')
    expect(modulo0.classes()).toContain('concluido')
    expect(modulo0.text()).toContain('Concluído. F e J já são de casa.')
    expect(modulo0.get('a[href="/modulo-0"]').text()).toBe('Rever')
    expect(wrapper.get('a[href="/treino"]').classes()).toContain('primario')
  })
})
