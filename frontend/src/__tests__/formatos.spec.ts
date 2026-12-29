import { describe, expect, it } from 'vitest'

import {
  formatarDiaDaSemana,
  formatarHoras,
  formatarPontos,
  formatarPpm,
  formatarPrazo,
  inicialDoNome,
  listarTeclas,
  formatarPrecisao,
  formatarPrecisaoExata,
  formatarSegundos,
  formatarTempo,
  formatarTravadas,
  formatarTreinos,
} from '../formatos'

describe('formatos', () => {
  it('pontos e segundos, no padrão brasileiro', () => {
    expect([0, 1, 1240].map(formatarPontos)).toEqual(['0 pontos', '1 ponto', '1.240 pontos'])
    expect([612, 1000].map(formatarSegundos)).toEqual(['0,6s', '1,0s'])
  })

  it('precisão em porcentagem inteira', () => {
    expect(formatarPrecisao(0.964)).toBe('96%')
    expect(formatarPrecisao(1)).toBe('100%')
  })

  it('precisão exata: uma casa, sempre para baixo (95,96% ainda não é 96%)', () => {
    expect(formatarPrecisaoExata(0.9596)).toBe('95,9%')
    expect(formatarPrecisaoExata(0.96)).toBe('96%')
    expect(formatarPrecisaoExata(0.29)).toBe('29%') // 0.29 * 1000 dá 289.99999999999994
    expect(formatarPrecisaoExata(1)).toBe('100%')
  })

  it('travadas: uma casa, sempre para cima (8,04% já passou do máximo de 8%)', () => {
    expect(formatarTravadas(0.0804)).toBe('8,1%')
    expect(formatarTravadas(0.08)).toBe('8%')
    expect(formatarTravadas(0.07)).toBe('7%') // 0.07 * 1000 dá 70.00000000000001
    expect(formatarTravadas(0)).toBe('0%')
  })

  it('velocidade em PPM inteiro', () => {
    expect(formatarPpm(13.6)).toBe('14 PPM')
  })

  it('tempo em minutos e segundos', () => {
    expect(formatarTempo(102_000)).toBe('1:42')
    expect(formatarTempo(5_400)).toBe('0:05')
    expect(formatarTempo(59_700)).toBe('1:00')
  })

  it('horas de treino, em minutos inteiros', () => {
    expect(formatarHoras(8_100_000)).toBe('2h 15min')
    expect(formatarHoras(7_200_000)).toBe('2h')
    expect(formatarHoras(3_599_999)).toBe('59 min')
    expect(formatarHoras(0)).toBe('0 min')
  })

  it('quantos treinos', () => {
    expect(formatarTreinos(1)).toBe('1 treino')
    expect(formatarTreinos(14)).toBe('14 treinos')
    expect(formatarTreinos(1200)).toBe('1.200 treinos')
  })

  it('o dia da semana, sem o "-feira"', () => {
    expect(formatarDiaDaSemana('2026-12-31')).toBe('quinta')
    expect(formatarDiaDaSemana('2027-01-02')).toBe('sábado')
  })

  it('prazo de um link, como a gente fala', () => {
    expect(formatarPrazo(1440)).toBe('24 horas')
    expect(formatarPrazo(60)).toBe('1 hora')
    expect(formatarPrazo(90)).toBe('90 minutos')
    expect(formatarPrazo(30)).toBe('30 minutos')
    expect(formatarPrazo(1)).toBe('1 minuto')
  })
})

it('lista de teclas em português', () => {
  expect(listarTeclas(['f'])).toBe('F')
  expect(listarTeclas(['a', 'ç'])).toBe('A e Ç')
  expect(listarTeclas(['f', 'g', 'h', ' '])).toBe('F, G, H e espaço')
})

describe('inicialDoNome', () => {
  it('a primeira letra, maiúscula, com acento e com emoji inteiro', () => {
    expect(inicialDoNome('ana')).toBe('A')
    expect(inicialDoNome('érica')).toBe('É')
    expect(inicialDoNome('\u{1F98A} raposa')).toBe('\u{1F98A}')
  })
})
