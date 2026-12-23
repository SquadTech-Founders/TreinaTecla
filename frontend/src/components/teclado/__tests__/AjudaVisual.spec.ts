import { beforeEach, describe, expect, it } from 'vitest'

import { mount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import type { NivelAjuda } from '@/motor'
import { useMaosStore, type PosicaoMaos } from '@/stores/maos'
import AjudaVisual from '../AjudaVisual.vue'

beforeEach(() => {
  localStorage.clear()
})

function montarAjuda(
  nivel: NivelAjuda,
  {
    proxima = 'd',
    temRecado = false,
    maos = 'lado' as PosicaoMaos,
    travou = false,
    teste = false,
  } = {},
) {
  const pinia = createPinia()
  setActivePinia(pinia)
  useMaosStore().escolher(maos)
  const wrapper = mount(AjudaVisual, {
    props: { nivel, proxima, temRecado, travou, teste, liberadas: [...'asdfjklç '] },
    slots: { recado: '<p class="recado"></p>' },
    global: { plugins: [pinia] },
  })
  const dica = () => wrapper.get('.dica').text().replace(/\s+/g, ' ')
  const destaque = () => wrapper.findAll('.tecla.destaque').map((tecla) => tecla.text())
  /** Os dedos acesos em cada mão desenhada: [esquerda, direita]. */
  const acesos = () =>
    wrapper
      .findAll('.mao')
      .map((mao) =>
        mao.findAll('.aceso').map((d) => /--dedo-(\w+)/.exec(d.attributes('style')!)![1]),
      )
  return { wrapper, dica, destaque, acesos }
}

describe('nível 1: a próxima tecla e o dedo (critério da H08)', () => {
  it.each([
    ['a', 'A', 'dedo mindinho da mão esquerda', [['mindinho'], []]],
    ['s', 'S', 'dedo anelar da mão esquerda', [['anelar'], []]],
    ['d', 'D', 'dedo médio da mão esquerda', [['medio'], []]],
    ['f', 'F', 'dedo indicador da mão esquerda', [['indicador'], []]],
    ['g', 'G', 'dedo indicador da mão esquerda', [['indicador'], []]],
    ['h', 'H', 'dedo indicador da mão direita', [[], ['indicador']]],
    ['j', 'J', 'dedo indicador da mão direita', [[], ['indicador']]],
    ['k', 'K', 'dedo médio da mão direita', [[], ['medio']]],
    ['l', 'L', 'dedo anelar da mão direita', [[], ['anelar']]],
    ['ç', 'Ç', 'dedo mindinho da mão direita', [[], ['mindinho']]],
    [' ', 'espaço', 'qualquer um dos polegares', [['polegar'], ['polegar']]],
  ])('"%s": tecla acesa, frase e dedo aceso na mão certa', (proxima, tecla, frase, dedos) => {
    const ajuda = montarAjuda(1, { proxima })
    expect(ajuda.destaque()).toEqual([tecla])
    expect(ajuda.dica()).toBe(`Próxima: ${tecla} · ${frase}`)
    expect(ajuda.acesos()).toEqual(dedos)
    expect(ajuda.wrapper.get('[role="img"]').attributes('aria-label')).toContain(
      `em destaque: ${tecla}.`,
    )
  })

  it('as mãos aparecem onde o aluno escolheu, em um lugar só', () => {
    const onde = (maos: PosicaoMaos) => {
      const { wrapper } = montarAjuda(1, { maos })
      return {
        lado: wrapper.findAll('.entre-maos .mao').length,
        cima: wrapper.findAll('.teclado .dedo').length,
        baixo: wrapper.findAll('.embaixo .mao').length,
      }
    }
    expect(onde('lado')).toEqual({ lado: 2, cima: 0, baixo: 0 })
    expect(onde('cima')).toEqual({ lado: 0, cima: 10, baixo: 0 })
    expect(onde('baixo')).toEqual({ lado: 0, cima: 0, baixo: 2 })
  })

  it('com recado de erro, a frase sai, mas a tecla e o dedo continuam acesos', () => {
    const { wrapper, destaque, acesos } = montarAjuda(1, { temRecado: true })
    expect(wrapper.find('.dica').exists()).toBe(false)
    expect(destaque()).toEqual(['D'])
    expect(acesos()).toEqual([['medio'], []])
  })

  it('texto terminado ou caractere sem tecla própria: nada acende, nada quebra', () => {
    for (const proxima of ['', 'ã']) {
      const { wrapper, destaque, acesos } = montarAjuda(1, { proxima })
      expect(destaque()).toEqual([])
      expect(acesos()).toEqual([[], []])
      expect(wrapper.find('.dica').exists()).toBe(false)
    }
  })
})

describe('a ajuda vai sumindo', () => {
  it('nível 2: teclado colorido, sem mãos e sem dizer qual é a próxima', () => {
    const { wrapper, dica, destaque } = montarAjuda(2)
    expect(wrapper.findAll('.colorida').length).toBeGreaterThan(40)
    expect(destaque()).toEqual([])
    expect(wrapper.find('.mao').exists()).toBe(false)
    expect(dica()).toBe('A próxima tecla não acende mais: agora é com os seus dedos.')
  })

  it('nível 2 com as mãos em cima: os dedos também somem', () => {
    expect(montarAjuda(2, { maos: 'cima' }).wrapper.find('.dedo').exists()).toBe(false)
  })

  it('nível 3: sem teclado; o botão traz ele de volta, sem acender a próxima', async () => {
    const { wrapper, destaque } = montarAjuda(3)
    expect(wrapper.find('.teclado').exists()).toBe(false)

    await wrapper.get('button').trigger('click')
    expect(wrapper.find('.teclado').exists()).toBe(true)
    expect(destaque()).toEqual([])
    expect(wrapper.find('button').exists()).toBe(false)
  })

  it('nível 3 no teste: outro texto, e pedir ajuda avisa a tela', async () => {
    const { wrapper, dica } = montarAjuda(3, { teste: true })
    expect(dica()).toBe('Sem teclado na tela agora. Confia nos dedos.')
    expect(wrapper.get('button').text()).toBe('Preciso de ajuda')
    await wrapper.get('button').trigger('click')
    expect(wrapper.emitted('pediu')).toHaveLength(1)
    expect(dica()).toBe('Tá na mão: ele fica aqui até o fim do teste.')
  })

  it('nível 4: só o texto, até errar seguido a mesma tecla', () => {
    const antes = montarAjuda(4)
    expect(antes.wrapper.find('.teclado').exists()).toBe(false)
    expect(antes.wrapper.find('button').exists()).toBe(false)
    expect(antes.dica()).toContain('Sem teclado agora.')

    // Travou: a dica aparece junto com o recado do erro, e o teclado continua fora
    const depois = montarAjuda(4, { travou: true, temRecado: true })
    expect(depois.dica()).toBe('Dica: D · dedo médio da mão esquerda')
    expect(depois.wrapper.find('.recado').exists()).toBe(true)
    expect(depois.wrapper.find('.teclado').exists()).toBe(false)
  })

  it('nível 5: só o texto, mesmo travando', () => {
    const { wrapper } = montarAjuda(5, { travou: true })
    expect(wrapper.find('.teclado').exists()).toBe(false)
    expect(wrapper.find('.dica').exists()).toBe(false)
    expect(wrapper.find('button').exists()).toBe(false)
  })
})
