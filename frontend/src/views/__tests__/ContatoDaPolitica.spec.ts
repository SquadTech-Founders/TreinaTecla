// O e-mail de contato ainda não foi escolhido (CONTATO = null). O que muda nas páginas quando for.
import { afterEach, describe, expect, it, vi } from 'vitest'

import { montarNaRota } from '@/__tests__/montar'

afterEach(() => {
  vi.doUnmock('@/legal')
  vi.resetModules()
})

async function abrirCom(contato: string | null, tela: 'PrivacidadeView' | 'TermosView') {
  vi.resetModules()
  vi.doMock('@/legal', async (original) => ({
    ...(await original<typeof import('@/legal')>()),
    CONTATO: contato,
  }))
  const { default: componente } = await import(`../${tela}.vue`)
  return (await montarNaRota(componente, '/privacidade')).wrapper
}

describe('o contato da política', () => {
  it.each(['PrivacidadeView', 'TermosView'] as const)(
    'sem ele, a %s é rascunho; com ele, o selo some',
    async (tela) => {
      expect((await abrirCom(null, tela)).find('.rascunho').exists()).toBe(true)
      expect((await abrirCom('oi@teste.com', tela)).find('.rascunho').exists()).toBe(false)
    },
  )

  it('sem ele, a página diz que falta; com ele, vira um link de e-mail', async () => {
    const sem = await abrirCom(null, 'PrivacidadeView')
    expect(sem.get('.contato').text()).toContain('entra aqui antes do beta público')
    expect(sem.find('.contato a').exists()).toBe(false)
    const com = await abrirCom('oi@teste.com', 'PrivacidadeView')
    expect(com.get('.contato a').attributes('href')).toBe('mailto:oi@teste.com')
    expect(com.get('.contato').text()).not.toContain('entra aqui')
  })
})
