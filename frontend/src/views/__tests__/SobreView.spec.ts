// A página Sobre (H37). Quais créditos precisam estar nela, quem confere é o creditos.spec.ts.
import { afterEach, describe, expect, it, vi } from 'vitest'

import { montarNaRota } from '@/__tests__/montar'
import { BIBLIOTECAS, FONTES, PALAVRAS } from '@/creditos'

afterEach(() => {
  vi.doUnmock('@/legal')
  vi.resetModules()
})

async function abrir(contato: string | null = null) {
  vi.resetModules()
  vi.doMock('@/legal', async (original) => ({
    ...(await original<typeof import('@/legal')>()),
    CONTATO: contato,
  }))
  const { default: SobreView } = await import('../SobreView.vue')
  return (await montarNaRota(SobreView, '/sobre')).wrapper
}

describe('SobreView', () => {
  it('é a tela do endereço /sobre', async () => {
    const { rotas } = await import('@/router')
    const tela = rotas.find(({ name }) => name === 'sobre')!.component as () => Promise<unknown>
    expect(await tela()).toBe(await import('../SobreView.vue'))
  })

  it('diz quem faz, com o link da SquadTech, e leva para a Jornada', async () => {
    const wrapper = await abrir()
    expect(wrapper.get('h1').text()).toBe('Quem faz o TreinaTecla')
    expect(wrapper.get('.equipe').text()).toContain('Um produto SquadTech Founders')
    expect(wrapper.get('.equipe a').attributes('href')).toBe(
      'https://github.com/SquadTech-Founders',
    )
    expect(wrapper.get('.chamada a').attributes('href')).toBe('/jornada')
  })

  it('mostra todos os créditos e abre a nossa lista de palavras', async () => {
    const wrapper = await abrir()
    const texto = wrapper.text()
    for (const { nome, autor } of [...PALAVRAS, ...FONTES, ...BIBLIOTECAS]) {
      expect(texto).toContain(`${nome}, de ${autor}`)
    }
    const [arquivo, licenca] = wrapper.findAll('.lista-de-palavras a')
    expect(arquivo!.attributes('href')).toMatch(/TreinaTecla\/blob\/main\/.*R__vocabulario\.sql$/)
    expect(licenca!.attributes('href')).toContain('creativecommons.org/licenses/by-sa/4.0')
  })

  it('só convida a escrever quando tem e-mail de contato', async () => {
    expect((await abrir()).text()).not.toContain('Fala com a gente')
    const com = await abrir('oi@teste.com')
    expect(com.text()).toContain('Fala com a gente')
    expect(com.get('.chamada a').attributes('href')).toBe('mailto:oi@teste.com')
  })
})
