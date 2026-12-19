import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { enableAutoUnmount, flushPromises } from '@vue/test-utils'
import { montarNaRota } from '@/__tests__/montar'
import { teclar } from '@/__tests__/teclado'
import type { Vocabulario } from '@/api/vocabulario'
import { mascaraDasTeclas } from '@/curso/vocabulario'
import { ETAPAS, PALAVRAS_EXEMPLO } from '@/motor/__tests__/dados'
import { CHAVE_TECLADO } from '@/stores/teclado'
import TreinoView from '../TreinoView.vue'

enableAutoUnmount(afterEach)

/** Um vocabulário pequeno, só com palavras da linha central, no formato da API. */
const VOCABULARIO: Vocabulario = {
  versao: 'teste',
  total: PALAVRAS_EXEMPLO.length,
  palavras: PALAVRAS_EXEMPLO.map((texto) => ({ texto, mascara: mascaraDasTeclas(texto), zipf: 4 })),
}
/** As do vocabulário que só usam A, S, D e F: as únicas que o módulo 1 pode mostrar. */
const DO_MODULO_1 = PALAVRAS_EXEMPLO.filter((texto) => /^[asdf]+$/u.test(texto))

/** A API de mentira devolve o contrato de verdade (os 5 módulos) e o vocabulário acima. */
beforeEach(() => {
  localStorage.clear()
  localStorage.setItem(CHAVE_TECLADO, 'abnt2') // já passou pela checagem do teclado
  vi.stubGlobal(
    'fetch',
    vi.fn<typeof fetch>(async (endereco) => {
      const corpo = String(endereco) === '/api/vocabulario' ? VOCABULARIO : ETAPAS
      return new Response(JSON.stringify(corpo))
    }),
  )
})
afterEach(() => {
  vi.unstubAllGlobals()
})

async function montarTreino() {
  const { wrapper } = await montarNaRota(TreinoView, '/treino', { naPagina: true })
  await flushPromises()
  const texto = () => wrapper.get('.texto').element.textContent ?? ''
  /** Digita o texto inteiro da rodada, uma tecla a cada 300 ms. */
  async function digitarTudo() {
    const campo = wrapper.get('textarea').element
    ;[...texto()].forEach((letra, i) => teclar(campo, letra, { t: i * 300 }))
    await wrapper.vm.$nextTick()
  }
  return { wrapper, texto, digitarTudo }
}

describe('TreinoView', () => {
  it('monta uma rodada de 30 itens do módulo 1, só com as teclas dele', async () => {
    const { wrapper, texto } = await montarTreino()
    expect(wrapper.get('h1').text()).toBe('Módulo 1 · ASDF (mão esquerda) — Treino')
    expect(texto().split(' ')).toHaveLength(30)
    expect(texto()).toMatch(/^[asdf ]+$/)
  })

  it('usa as palavras reais do vocabulário que o módulo 1 libera (H10)', async () => {
    const { wrapper } = await montarTreino()
    expect(fetch).toHaveBeenCalledWith('/api/vocabulario')

    const palavras = wrapper.findAll('.item:not(.motor)').map((item) => item.text())
    expect(palavras.length).toBeGreaterThan(0)
    expect(DO_MODULO_1).toEqual(expect.arrayContaining(palavras))
    // O F só aparece em "fada" e "fadas": tecla com menos de 3 palavras ganha exercício motor
    expect(wrapper.findAll('.item.motor').length).toBeGreaterThan(0)
  })

  it('sem palavra liberada nenhuma, a rodada inteira é exercício motor (RN12)', async () => {
    vi.mocked(fetch).mockImplementation(async (endereco) => {
      const vazio: Vocabulario = { versao: 'vazio', total: 0, palavras: [] }
      return new Response(JSON.stringify(String(endereco) === '/api/vocabulario' ? vazio : ETAPAS))
    })
    const { wrapper } = await montarTreino()
    expect(wrapper.findAll('.item.motor')).toHaveLength(30)
  })

  it('avisa que está gravando, e pausa e continua pelo cabeçalho', async () => {
    const { wrapper } = await montarTreino()
    const botao = () => wrapper.findAll('header button')[0]!
    expect(wrapper.get('.gravacao').text()).toBe('Gravando teclas só nesta área')
    expect(botao().text()).toBe('Pausar')

    await botao().trigger('click')
    expect(wrapper.get('.gravacao').text()).toBe('Nada sendo gravado agora')
    expect(botao().text()).toBe('Começar') // ainda não digitou nada

    await botao().trigger('click')
    expect(wrapper.get('.gravacao').text()).toBe('Gravando teclas só nesta área')
  })

  it('mostra os números ao vivo, com o PPM só depois de 10 caracteres', async () => {
    const { wrapper, texto } = await montarTreino()
    expect(wrapper.get('.ao-vivo').text()).toBe('— PPM · —% · 0:00')

    const campo = wrapper.get('textarea').element
    ;[...texto()].slice(0, 11).forEach((letra, i) => teclar(campo, letra, { t: i * 300 }))
    await wrapper.vm.$nextTick()
    // 11 caracteres em 3 s = 2,2 palavras em 1/20 de minuto = 44 PPM
    expect(wrapper.get('.ao-vivo').text()).toBe('44 PPM · 100% · 0:03')
  })

  it('terminou: mostra o resumo, e "Mais uma rodada" monta outro texto', async () => {
    const { wrapper, texto, digitarTudo } = await montarTreino()
    const primeiro = texto()
    await digitarTudo()

    expect(wrapper.find('.area').exists()).toBe(false)
    expect(wrapper.get('.resumo').text()).toContain('Fechou a rodada!')
    expect(wrapper.findAll('.resumo dd')[0]?.text()).toBe('100%')

    await wrapper.get('.resumo button').trigger('click')
    expect(wrapper.get('.barra').text()).toContain('Rodada 2')
    expect(texto()).not.toBe(primeiro)
    expect(wrapper.get('.gravacao').text()).toBe('Gravando teclas só nesta área')
  })

  it('abre na ajuda completa, só com as teclas do módulo 1 acesas no desenho', async () => {
    const { wrapper } = await montarTreino()
    expect(wrapper.get('.barra').text()).toContain('Ajuda: completa (nível 1)')
    expect(wrapper.get('.dica').text()).toMatch(/^Próxima:/)
    const acesas = wrapper.findAll('.colorida:not(.apagada)').map((tecla) => tecla.text())
    expect(acesas).toEqual(['A', 'S', 'D', 'F', 'espaço'])
  })

  it('trocar as mãos de lugar no meio da rodada não pausa', async () => {
    const { wrapper } = await montarTreino()
    expect(wrapper.find('.entre-maos .mao').exists()).toBe(true)

    const emCima = wrapper.findAll('.escolha button')[1]!
    const clique = new MouseEvent('mousedown', { bubbles: true, cancelable: true })
    emCima.element.dispatchEvent(clique)
    expect(clique.defaultPrevented).toBe(true) // é isso que segura o foco na área
    await emCima.trigger('click')

    expect(wrapper.findAll('.teclado .dedo')).toHaveLength(10)
    expect(wrapper.get('.gravacao').text()).toBe('Gravando teclas só nesta área')
  })

  it('a ajuda diminui sozinha, e só entre uma rodada e outra', async () => {
    const { wrapper, texto } = await montarTreino()
    const nivel = () => /nível (\d)/.exec(wrapper.get('.barra').text())![1]!
    const niveis = new Set<string>()
    for (let rodada = 1; rodada <= 6; rodada++) {
      const noComeco = nivel()
      niveis.add(noComeco)
      const campo = wrapper.get('textarea').element
      const letras = [...texto()]
      const ultima = letras.pop()!
      letras.forEach((letra, i) => teclar(campo, letra, { t: i * 300 }))
      await wrapper.vm.$nextTick()
      expect(nivel()).toBe(noComeco) // falta uma tecla: ainda é a mesma ajuda

      teclar(campo, ultima, { t: letras.length * 300 })
      await wrapper.vm.$nextTick()
      expect(wrapper.get('.barra').text()).not.toContain('Ajuda') // no resumo, o selo sai
      await wrapper.get('.resumo button').trigger('click')
    }
    expect([...niveis]).toEqual(['1', '2', '3'])
    expect(wrapper.find('.escolha').exists()).toBe(false) // sem mãos, não há o que escolher
  })

  it('vocabulário fora do ar: mostra o mesmo aviso da API', async () => {
    vi.mocked(fetch).mockImplementation(async (endereco) =>
      String(endereco) === '/api/vocabulario'
        ? new Response('', { status: 500 })
        : new Response(JSON.stringify(ETAPAS)),
    )
    const { wrapper } = await montarTreino()
    expect(wrapper.get('[role="alert"]').text()).toContain('Opa, a API não respondeu')
  })

  it('API fora do ar: mostra o aviso e "Tentar de novo" monta o treino', async () => {
    vi.mocked(fetch).mockRejectedValueOnce(new TypeError('Failed to fetch'))
    const { wrapper } = await montarTreino()
    expect(wrapper.get('[role="alert"]').text()).toContain('Opa, a API não respondeu')

    await wrapper.get('[role="alert"] button').trigger('click')
    await flushPromises()
    expect(wrapper.find('.area').exists()).toBe(true)
  })
})
