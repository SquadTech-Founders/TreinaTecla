import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { montarNaRota } from '@/__tests__/montar'
import { salvarProgresso } from '@/__tests__/progresso'
import { CHAVE_PROGRESSO, VERSAO_PROGRESSO } from '@/progresso/formato'
import { CHAVE_TECLADO } from '@/stores/teclado'
import JornadaView from '../JornadaView.vue'

// A lista de módulos chama a API e tem os testes dela
const stubs = { ListaModulos: true }

beforeEach(() => {
  localStorage.clear()
})
afterEach(() => {
  vi.restoreAllMocks()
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
    salvarProgresso({ comeco: { modulo0Concluido: true } })
    const { wrapper } = await montarNaRota(JornadaView, '/jornada', { stubs })
    const modulo0 = wrapper.get('.modulo0')
    expect(modulo0.classes()).toContain('concluido')
    expect(modulo0.text()).toContain('Concluído. F e J já são de casa.')
    expect(modulo0.get('a[href="/modulo-0"]').text()).toBe('Rever')
    expect(wrapper.get('a[href="/treino"]').classes()).toContain('primario')
  })
})

describe('JornadaView: onde o progresso mora (H17)', () => {
  it('no dia a dia, só a faixa discreta', async () => {
    const { wrapper } = await montarNaRota(JornadaView, '/jornada', { stubs })
    expect(wrapper.get('.salvo').text()).toContain(
      'Seu progresso fica salvo neste navegador. Limpar os dados do navegador (ou usar janela anônima) apaga ele.',
    )
    expect(wrapper.find('.caixa-aviso').exists()).toBe(false)
  })

  it('navegador que não deixa salvar: a faixa vira o aviso amarelo', async () => {
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new DOMException('localStorage bloqueado', 'SecurityError')
    })
    const { wrapper } = await montarNaRota(JornadaView, '/jornada', { stubs })
    const aviso = wrapper.get('.caixa-aviso')
    expect(aviso.text()).toContain('Seu navegador não tá deixando salvar')
    expect(aviso.text()).toContain('o progresso some quando fechar a aba')
    expect(wrapper.find('.salvo').exists()).toBe(false)
  })

  it('progresso de uma versão mais nova: pede pra recarregar', async () => {
    localStorage.setItem(CHAVE_PROGRESSO, JSON.stringify({ versao: VERSAO_PROGRESSO + 1 }))
    const { wrapper } = await montarNaRota(JornadaView, '/jornada', { stubs })
    const aviso = wrapper.get('.caixa-aviso')
    expect(aviso.text()).toContain('Tem uma versão mais nova do TreinaTecla aberta')
    // O clique chama o location.reload, que o navegador de mentira dos testes não tem
    expect(aviso.get('button').text()).toBe('Recarregar a página')
  })

  it('progresso estragado: conta que começou do zero', async () => {
    localStorage.setItem(CHAVE_PROGRESSO, '{ isso não é JSON')
    const { wrapper } = await montarNaRota(JornadaView, '/jornada', { stubs })
    expect(wrapper.get('.caixa-aviso').text()).toContain('Não deu pra ler o progresso salvo')
  })
})
