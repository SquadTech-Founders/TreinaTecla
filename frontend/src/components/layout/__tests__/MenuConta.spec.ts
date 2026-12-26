import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { acessoDe, ANA, semInternet, usarLoginDeMentira } from '@/__tests__/apiDaConta'
import { esperarRota, montarNaRota } from '@/__tests__/montar'
import { salvarProgresso } from '@/__tests__/progresso'
import { useContaStore } from '@/stores/conta'
import { useProgressoStore } from '@/stores/progresso'
import { flushPromises } from '@vue/test-utils'
import CabecalhoApp from '../CabecalhoApp.vue'

beforeEach(() => {
  localStorage.clear()
})
afterEach(() => {
  vi.unstubAllGlobals()
  document.body.innerHTML = ''
})

/** O cabeçalho com a Ana logada (é nele que o menu vive). */
async function montarLogado(
  caminho = '/jornada',
  logout = () => new Response(null, { status: 204 }),
) {
  usarLoginDeMentira({ login: () => acessoDe(ANA), logout })
  const { wrapper, router } = await montarNaRota(CabecalhoApp, caminho, { naPagina: true })
  await useContaStore().entrar({ email: ANA.email, senha: 'x', continuarConectado: true })
  await flushPromises()
  const circulo = wrapper.get<HTMLButtonElement>('.circulo')
  const painel = () => wrapper.find('#painel-da-conta')
  const sair = () => wrapper.get('button.item')
  return { wrapper, router, circulo, painel, sair }
}

describe('MenuConta', () => {
  it('logado, o círculo com a inicial toma o lugar do "Entrar" e do atalho', async () => {
    for (const caminho of ['/', '/jornada', '/sobre']) {
      const { wrapper, circulo } = await montarLogado(caminho)
      expect(circulo.text()).toBe('A')
      expect(circulo.attributes('aria-label')).toBe('Conta de Ana')
      expect(wrapper.find('a[href="/entrar"]').exists()).toBe(false)
      expect(wrapper.find('.perfil').exists()).toBe(false)
      wrapper.unmount()
    }
  })

  it('abre com o nome, o e-mail (só texto), Configurações e Sair', async () => {
    const { circulo, painel } = await montarLogado()
    expect(painel().exists()).toBe(false)
    expect(circulo.attributes('aria-expanded')).toBe('false')

    await circulo.trigger('click')
    expect(circulo.attributes('aria-expanded')).toBe('true')
    expect(painel().get('.quem').text()).toBe('Anaana@teste.com')
    expect(painel().find('.quem a, .quem button').exists()).toBe(false)
    expect(painel().get('a').attributes('href')).toBe('/configuracoes')
    expect(painel().get('button').text()).toBe('Sair')

    await circulo.trigger('click')
    expect(painel().exists()).toBe(false)
  })

  it('Esc fecha e devolve o foco para o círculo', async () => {
    const { circulo, painel, sair } = await montarLogado()
    await circulo.trigger('click')
    ;(sair().element as HTMLElement).focus()
    await sair().trigger('keydown', { key: 'Escape' })
    expect(painel().exists()).toBe(false)
    expect(document.activeElement).toBe(circulo.element)
  })

  it('clicar fora fecha; clicar no nome, não', async () => {
    const { wrapper, circulo, painel } = await montarLogado()
    await circulo.trigger('click')
    await wrapper.get('.quem .nome').trigger('pointerdown')
    expect(painel().exists()).toBe(true)
    document.body.dispatchEvent(new Event('pointerdown', { bubbles: true }))
    await flushPromises()
    expect(painel().exists()).toBe(false)
  })

  it('sair do menu com o Tab fecha', async () => {
    const { wrapper, circulo, painel, sair } = await montarLogado()
    await circulo.trigger('click')
    await sair().trigger('focusout', { relatedTarget: circulo.element })
    expect(painel().exists()).toBe(true)
    await sair().trigger('focusout', { relatedTarget: wrapper.get('a').element })
    expect(painel().exists()).toBe(false)
  })

  it('Configurações troca de tela e fecha o menu', async () => {
    const { router, circulo, painel } = await montarLogado()
    await circulo.trigger('click')
    await painel().get('a').trigger('click')
    await esperarRota(router, 'configuracoes')
    expect(painel().exists()).toBe(false)
  })

  it('Sair desloga e leva para a página inicial, com o "Entrar" de volta', async () => {
    const { wrapper, router, circulo, sair } = await montarLogado()
    await circulo.trigger('click')
    await sair().trigger('click')
    await esperarRota(router, 'inicio')
    await flushPromises()
    expect(wrapper.find('.circulo').exists()).toBe(false)
    expect(wrapper.get('a[href="/entrar"]').text()).toBe('Entrar')
  })

  it('o último treino não tinha subido: antes de sair, manda de novo, sem esperar o relógio', async () => {
    const { router, circulo, sair } = await montarLogado()
    const pedidos: string[] = []
    vi.mocked(fetch).mockImplementation(async (url, opcoes) => {
      if (!opcoes?.method) semInternet() // a busca não interessa aqui
      pedidos.push(String(url))
      if (pedidos.length === 1) semInternet()
      return new Response(null, { status: 204 })
    })
    salvarProgresso({}, ANA.id) // este navegador já conversou com a conta
    useProgressoStore().concluirModulo0()
    await flushPromises()
    expect(pedidos).toEqual(['/api/progresso'])

    await circulo.trigger('click')
    await sair().trigger('click')
    await esperarRota(router, 'inicio')
    expect(pedidos).toEqual(['/api/progresso', '/api/progresso', '/api/auth/logout'])
    expect(useProgressoStore().modulo0Concluido).toBe(false) // sumiu da tela
  })

  it('sem internet, avisa que não saiu e continua logado', async () => {
    const { router, circulo, painel, sair } = await montarLogado('/jornada', semInternet)
    await circulo.trigger('click')
    await sair().trigger('click')
    await flushPromises()
    expect(painel().get('[role="alert"]').text()).toContain('Não deu pra falar com o servidor')
    expect(sair().text()).toBe('Sair')
    expect(circulo.text()).toBe('A')
    expect(router.currentRoute.value.name).toBe('jornada')
  })
})
