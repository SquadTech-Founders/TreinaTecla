import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { enableAutoUnmount, flushPromises } from '@vue/test-utils'
import { usarApiDeMentira, vocabularioCom } from '@/__tests__/api'
import { montarNaRota } from '@/__tests__/montar'
import { AULA_FEITA, progressoSalvo, salvarProgresso } from '@/__tests__/progresso'
import { teclar } from '@/__tests__/teclado'
import { criarEstado } from '@/motor'
import { CHAVE_TECLADO } from '@/stores/teclado'
import AulaView from '../AulaView.vue'

enableAutoUnmount(afterEach)
beforeEach(() => {
  localStorage.clear()
  localStorage.setItem(CHAVE_TECLADO, 'abnt2')
  usarApiDeMentira()
})
afterEach(() => {
  vi.unstubAllGlobals()
})

async function montarAula() {
  const { wrapper } = await montarNaRota(AulaView, '/aula', { naPagina: true })
  await flushPromises()
  const passo = () => wrapper.get('[aria-current="step"]').text()
  const principal = () => wrapper.get('.aula .botoes .primario')
  const texto = () => wrapper.get('.texto').element.textContent ?? ''
  const feitas = () => wrapper.findAll('.duplas .feita').map((d) => d.text().slice(0, 3))
  async function seguir() {
    await principal().trigger('click')
    await flushPromises()
  }
  async function digitarTudo() {
    const campo = wrapper.get('textarea').element
    ;[...texto()].forEach((letra, i) => teclar(campo, letra, { t: i * 300 }))
    await flushPromises()
  }
  return { wrapper, passo, principal, texto, feitas, seguir, digitarTudo }
}

describe('AulaView', () => {
  it('do começo ao fim: duplas, tudo junto, palavras reais, e o treino no fim', async () => {
    const { wrapper, passo, principal, texto, feitas, seguir, digitarTudo } = await montarAula()
    expect(wrapper.get('h1').text()).toBe('Módulo 1 · ASDF (mão esquerda) — Aula')
    expect(passo()).toBe('1 · Apresentação')
    expect(wrapper.get('.quem').text()).toMatch(/^F\s*Dedo indicador\s*mão esquerda$/)
    expect(wrapper.findAll('.tecla.destaque').map((t) => t.text())).toEqual(['F'])

    await seguir()
    expect(wrapper.get('.quem').text()).toContain('Dedo médio')
    await seguir()
    expect(wrapper.get('.quem').text()).toMatch(/Polegar\s*de qualquer mão/)
    expect(principal().text()).toBe('Bora praticar: F e D')

    // Dupla 1
    await seguir()
    expect(passo()).toBe('2 · Aquisição')
    expect(texto()).toMatch(/^[fd ]+$/)
    expect(wrapper.find('.mao').exists()).toBe(true) // ajuda completa
    expect(feitas()).toEqual([])
    await digitarTudo()
    expect(feitas()).toEqual(['F D'])
    expect(document.activeElement?.tagName).toBe('H2') // espaço no embalo não pula a parte

    // Dupla 2
    await seguir()
    await seguir()
    await seguir()
    expect(texto()).toMatch(/^[sa ]+$/)
    await digitarTudo()
    expect(feitas()).toEqual(['F D', 'S A'])

    await seguir()
    expect(passo()).toBe('3 · Combinação')
    for (const letra of 'asdf') expect(texto()).toContain(letra)
    await digitarTudo()

    await seguir()
    expect(passo()).toBe('4 · Palavras reais')
    expect(wrapper.find('.motor').exists()).toBe(false)
    expect(texto()).toMatch(/^[asdf ]+$/)
    await digitarTudo()

    expect(wrapper.get('.feito h2').text()).toContain('Aula feita!')
    expect(principal().attributes('href')).toBe('/treino')
    expect(progressoSalvo()?.aulas).toEqual(AULA_FEITA)
  })

  it('é sem nota: não entra nas médias nem no histórico', async () => {
    salvarProgresso({ aulas: { asdf: { partesFeitas: 3, concluida: false } } })
    const { digitarTudo } = await montarAula()
    await digitarTudo()
    expect(progressoSalvo()?.sessoes).toEqual([])
    expect(progressoSalvo()?.aluno).toEqual(criarEstado())
  })

  it('fechou o navegador no meio: volta na parte em que parou, com o "feito" da dupla', async () => {
    const antes = await montarAula()
    for (let i = 0; i < 3; i++) await antes.seguir()
    await antes.digitarTudo()
    antes.wrapper.unmount()

    const depois = await montarAula()
    expect(depois.wrapper.get('.quem').text()).toContain('anelar') // a tecla S
    expect(depois.feitas()).toEqual(['F D'])
  })

  it('rever a aula pronta começa do zero, e ela continua concluída', async () => {
    salvarProgresso({ aulas: AULA_FEITA })
    const { wrapper, seguir } = await montarAula()
    expect(wrapper.get('.quem').text()).toContain('indicador')
    await seguir()
    expect(progressoSalvo()?.aulas).toEqual(AULA_FEITA)
  })

  it('"Voltar uma parte" e "Repetir"', async () => {
    const { wrapper, texto, seguir, digitarTudo } = await montarAula()
    expect(wrapper.find('.aula .botoes .secundario').exists()).toBe(false)
    await seguir()
    await wrapper.get('.aula .botoes .secundario').trigger('click')
    expect(wrapper.get('.quem').text()).toContain('indicador')

    for (let i = 0; i < 3; i++) await seguir()
    await digitarTudo()
    await wrapper.get('.feito .secundario').trigger('click')
    expect(texto()).toMatch(/^[fd ]+$/)
  })

  it('sem palavra liberada nenhuma, a última parte vira exercício motor (RN13)', async () => {
    usarApiDeMentira(vocabularioCom([]))
    salvarProgresso({ aulas: { asdf: { partesFeitas: 8, concluida: false } } })
    const { wrapper, texto } = await montarAula()
    expect(texto()).toMatch(/^[asdf ]+$/)
    expect(wrapper.find('.motor').exists()).toBe(true)
  })

  it('API fora do ar: mostra o aviso', async () => {
    vi.mocked(fetch).mockRejectedValue(new TypeError('Failed to fetch'))
    const { wrapper } = await montarAula()
    expect(wrapper.get('[role="alert"]').text()).toContain('Opa, a API não respondeu')
  })
})
