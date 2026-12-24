import { describe, expect, it } from 'vitest'

import { mount } from '@vue/test-utils'
import { CONFIG_PADRAO, registrarSessao, type ResultadoSessao, type ResultadoTecla } from '@/motor'
import { CTX, digitar, estadoTreinado } from '@/motor/__tests__/dados'
import TeclaPorTecla from '../TeclaPorTecla.vue'

const { resultado: BASE } = registrarSessao(CTX, estadoTreinado(0), digitar('asdf'), '2026-12-23')

function tecla(mudancas: Partial<ResultadoTecla>): ResultadoTecla {
  return {
    tecla: 's',
    antes: 0.97,
    precisao: 0.97,
    tentativas: 30,
    erros: 0,
    naMeta: true,
    ...mudancas,
  }
}

function montar(mudancas: Partial<ResultadoSessao>, onde = 'neste teste') {
  return mount(TeclaPorTecla, {
    props: { resultado: { ...BASE, ...mudancas }, config: CONFIG_PADRAO, onde },
  })
}

describe('TeclaPorTecla', () => {
  it('mostra a média que aprova e, embaixo, os erros deste teste', () => {
    const wrapper = montar({
      porTecla: [
        tecla({ precisao: 0.9399, naMeta: false }),
        tecla({ tecla: 'f', erros: 1 }),
        tecla({ tecla: 'd', erros: 2 }),
        tecla({ tecla: 'a', tentativas: 0 }),
        tecla({ tecla: ' ', antes: null, precisao: null, tentativas: 0, naMeta: false }),
      ],
    })
    const linhas = wrapper.findAll('li').map((li) => li.findAll('li > *').map((x) => x.text()))
    expect(linhas).toEqual([
      ['S', '93,9%', 'sem erro neste teste'],
      ['F', '97%', '1 erro neste teste'],
      ['D', '97%', '2 erros neste teste'],
      ['A', '97%', 'não caiu neste teste'],
      ['espaço', '—', 'ainda não treinou'],
    ])
    expect(wrapper.findAll('li').map((li) => li.classes('abaixo'))).toEqual([
      true,
      false,
      false,
      false,
      true,
    ])
    expect(wrapper.text()).toContain('contando os treinos. A meta é 95%.')
  })

  it('no treino, fala da rodada', () => {
    const wrapper = montar({ porTecla: [tecla({})] }, 'nesta rodada')
    expect(wrapper.text()).toContain('sem erro nesta rodada')
  })

  it('destaca só a tecla que chegou na meta com o maior salto', () => {
    const wrapper = montar({
      porTecla: [
        tecla({ tecla: 'a', antes: 0.91, precisao: 0.96 }),
        tecla({ tecla: 's', antes: 0.89, precisao: 0.962 }),
        tecla({ tecla: 'd', antes: 0.5, precisao: 0.8, naMeta: false }),
      ],
    })
    expect(wrapper.get('.virou').text()).toBe('O S virou o jogo: saiu de 89% pra 96,2%.')
  })

  it('de 94,8% para 95,1% não é virada, e quem já tava na meta também não', () => {
    const porTecla = [
      tecla({ antes: 0.948, precisao: 0.951 }),
      tecla({ tecla: 'f', antes: 0.955, precisao: 0.99 }),
    ]
    expect(montar({ porTecla }).find('.virou').exists()).toBe(false)
  })

  it('transições lentas: uma, duas ou nenhuma', () => {
    expect(montar({ transicoesLentas: [] }).find('.lentas').exists()).toBe(false)
    expect(
      montar({ transicoesLentas: ['df'] })
        .get('.lentas')
        .text(),
    ).toBe('Transição mais lenta: df. Você acerta, mas ainda pensa antes.')
    expect(
      montar({ transicoesLentas: ['df', 'fd'] })
        .get('.lentas')
        .text(),
    ).toBe('Transições mais lentas: df e fd. Você acerta, mas ainda pensa antes.')
  })
})
