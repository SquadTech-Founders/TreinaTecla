import { beforeEach, describe, expect, it } from 'vitest'

import { montarNaRota } from '@/__tests__/montar'
import { salvarProgresso } from '@/__tests__/progresso'
import { CHAVE_TECLADO } from '@/stores/teclado'
import InicioView from '../InicioView.vue'

beforeEach(() => {
  localStorage.clear()
})

describe('InicioView', () => {
  it('apresenta o curso', async () => {
    const { wrapper } = await montarNaRota(InicioView, '/')
    expect(wrapper.get('h1').text()).toBe(
      'Aprenda a digitar com os dez dedos. Sem olhar pro teclado.',
    )
    expect(wrapper.findAll('h2').map((titulo) => titulo.text())).toEqual([
      'Precisão antes da velocidade',
      'Revisão pra não enferrujar',
      'Nada de treino repetitivo',
    ])
  })

  it('na primeira vez, "Bora começar" leva pra checagem do teclado', async () => {
    const { wrapper } = await montarNaRota(InicioView, '/')
    expect(wrapper.get('a[href="/checar-teclado"]').text()).toBe('Bora começar — sem cadastro')
    expect(wrapper.get('a[href="/entrar"]').text()).toBe('Já tenho conta')
  })

  it('com o teclado conferido, mas sem o papo reto, "Bora começar" leva pro passo 2', async () => {
    localStorage.setItem(CHAVE_TECLADO, 'abnt2')
    const { wrapper } = await montarNaRota(InicioView, '/')
    expect(wrapper.get('a[href="/papo-reto"]').text()).toBe('Bora começar — sem cadastro')
  })

  it('com o onboarding feito, "Bora começar" vai direto pra Jornada', async () => {
    localStorage.setItem(CHAVE_TECLADO, 'abnt2')
    salvarProgresso({ comeco: { papoRetoVisto: true } })
    const { wrapper } = await montarNaRota(InicioView, '/')
    expect(wrapper.get('a[href="/jornada"]').text()).toBe('Bora começar — sem cadastro')
  })

  it('a demonstração tem o teclado colorido, com o S como próxima tecla', async () => {
    const { wrapper } = await montarNaRota(InicioView, '/')
    expect(wrapper.get('.tecla.destaque').text()).toBe('S')
    const acesas = wrapper.findAll('.colorida:not(.apagada)').map((tecla) => tecla.text())
    expect(acesas.join('')).toBe('ASDFJKLÇespaço')
  })

  it('mostra a legenda com as cores dos cinco dedos', async () => {
    const { wrapper } = await montarNaRota(InicioView, '/')
    expect(wrapper.findAll('.legenda li').map((dedo) => dedo.text())).toEqual([
      'Mindinho',
      'Anelar',
      'Médio',
      'Indicador',
      'Polegar',
    ])
  })
})
