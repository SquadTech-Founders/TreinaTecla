import { describe, expect, it } from 'vitest'

import { montarNaRota } from '@/__tests__/montar'
import InicioView from '../InicioView.vue'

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

  it('"Bora começar" leva pra Jornada e "Já tenho conta" pra Entrar', async () => {
    const { wrapper } = await montarNaRota(InicioView, '/')
    expect(wrapper.get('a[href="/jornada"]').text()).toBe('Bora começar — sem cadastro')
    expect(wrapper.get('a[href="/entrar"]').text()).toBe('Já tenho conta')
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
