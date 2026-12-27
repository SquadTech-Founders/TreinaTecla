import { describe, expect, it } from 'vitest'

import { analisarSessao } from '../analise'
import {
  continuarDigitacao,
  digitarCaractere,
  errosSeguidos,
  iniciarDigitacao,
  pausarDigitacao,
  pularPara,
  terminouDigitacao,
  tipoDoErro,
  type Digitacao,
} from '../digitacao'
import { CTX } from './dados'

/** Digita vários caracteres, um a cada 200 ms, a partir do instante dado. */
function digitarTudo(digitacao: Digitacao, caracteres: string, inicio = 0): Digitacao {
  return [...caracteres].reduce(
    (atual, caractere, i) => digitarCaractere(CTX, atual, caractere, inicio + i * 200),
    digitacao,
  )
}

describe('digitação no modo travado', () => {
  it('acertou: o cursor anda e sai um evento por tecla', () => {
    const d = digitarTudo(iniciarDigitacao('as d'), 'as ')
    expect(d.posicao).toBe(3)
    expect(d.eventos).toEqual([
      { esperado: 'a', digitado: 'a', t: 0 },
      { esperado: 's', digitado: 's', t: 200 },
      { esperado: ' ', digitado: ' ', t: 400 },
    ])
  })

  it('errou: o cursor espera a tecla certa, e cada tentativa vira evento', () => {
    const d = digitarTudo(iniciarDigitacao('as'), 'adf')
    expect(d).toMatchObject({ posicao: 1, errado: 'f' })
    expect(d.eventos.slice(1)).toEqual([
      { esperado: 's', digitado: 'd', t: 200 },
      { esperado: 's', digitado: 'f', t: 400 },
    ])
  })

  it('corrigiu: o cursor anda, mas a posição continua marcada (RN07)', () => {
    const d = digitarTudo(iniciarDigitacao('asd'), 'afs')
    expect(d).toMatchObject({ posicao: 2, errado: null })
    expect([...d.posicoesComErro]).toEqual([1])
  })

  it('termina no último caractere e ignora tecla a mais', () => {
    const d = digitarTudo(iniciarDigitacao('as'), 'as')
    expect(terminouDigitacao(d)).toBe(true)
    expect(digitarCaractere(CTX, d, 'd', 900)).toBe(d)
  })

  it('não mexe na digitação que recebeu', () => {
    const antes = iniciarDigitacao('as')
    digitarCaractere(CTX, antes, 'x', 0)
    expect(antes).toMatchObject({ posicao: 0, errado: null, eventos: [] })
    expect(antes.posicoesComErro.size).toBe(0)
  })

  it('letra acentuada é um alvo só, mesmo se o texto vier com o acento separado', () => {
    expect(iniciarDigitacao('na\u0303o').alvos).toEqual(['n', 'ã', 'o'])
  })
})

describe('pausa', () => {
  it('pausa curta não vira travada nem deixa a tecla seguinte lenta', () => {
    let d = digitarTudo(iniciarDigitacao('asdfas'), 'asdf') // última tecla em 600 ms
    d = pausarDigitacao(d)
    d = digitarTudo(d, 'as', 2100) // voltou 1,5 s depois

    const resumo = analisarSessao(CTX, d.eventos)
    expect(resumo.taxaHesitacao).toBe(0)
    expect(resumo.porUnidade.a?.tempoMedioMs).toBeNull() // o intervalo da pausa ficou de fora
    expect(resumo.duracaoMs).toBe(600 + 3000 + 200) // a pausa conta 3 s, como no doc 02
  })

  it('depois da pausa, os intervalos voltam ao normal', () => {
    let d = pausarDigitacao(digitarTudo(iniciarDigitacao('asdf'), 'a'))
    d = digitarTudo(d, 'sdf', 500)
    const [, s, letraD, f] = d.eventos.map((evento) => evento.t)
    expect(letraD! - s!).toBe(200)
    expect(f! - letraD!).toBe(200)
  })

  it('pausa longa já passa de 3 s sozinha: o relógio não é mexido', () => {
    const d = pausarDigitacao(digitarTudo(iniciarDigitacao('as'), 'a'))
    expect(digitarCaractere(CTX, d, 's', 60_000).eventos[1]?.t).toBe(60_000)
  })

  it('pausa antes da primeira tecla não muda nada', () => {
    const d = pausarDigitacao(iniciarDigitacao('as'))
    expect(digitarCaractere(CTX, d, 'a', 50).eventos).toEqual([
      { esperado: 'a', digitado: 'a', t: 50 },
    ])
  })
})

describe('tipoDoErro', () => {
  it('separa maiúscula/minúscula trocada de tecla errada', () => {
    expect(tipoDoErro('a', 'A')).toBe('era_minuscula')
    expect(tipoDoErro('A', 'a')).toBe('era_maiuscula')
    expect(tipoDoErro('ç', 'Ç')).toBe('era_minuscula')
    expect(tipoDoErro('a', 's')).toBe('tecla')
    expect(tipoDoErro('a', 'S')).toBe('tecla')
  })

  it('separa acento sobrando ou faltando de tecla errada', () => {
    expect(tipoDoErro('a', 'ã')).toBe('sobrou_acento')
    expect(tipoDoErro('a', 'Á')).toBe('sobrou_acento')
    expect(tipoDoErro('á', 'a')).toBe('faltou_acento')
    expect(tipoDoErro('á', 'ã')).toBe('tecla') // o acento errado é a tecla errada
    expect(tipoDoErro('s', 'ã')).toBe('tecla')
  })

  it('ç e c são teclas diferentes: a cedilha não é acento', () => {
    expect(tipoDoErro('ç', 'c')).toBe('tecla')
    expect(tipoDoErro('c', 'ç')).toBe('tecla')
  })

  it('maiúscula no lugar de minúscula conta como erro', () => {
    const d = digitarTudo(iniciarDigitacao('a'), 'Aa')
    expect(analisarSessao(CTX, d.eventos)).toMatchObject({ erros: 1, acertos: 0, caracteres: 1 })
  })
})

describe('errosSeguidos (a dica do nível 4)', () => {
  it('conta os erros na letra do cursor e zera quando a certa sai', () => {
    const inicio = iniciarDigitacao('asa')
    expect(errosSeguidos(inicio)).toBe(0)
    expect(errosSeguidos(digitarTudo(inicio, 'dd'))).toBe(2)
    expect(errosSeguidos(digitarTudo(inicio, 'dda'))).toBe(0)
    expect(errosSeguidos(digitarTudo(inicio, 'ddad'))).toBe(1) // letra nova, conta nova
  })
})

describe('continuarDigitacao (jogos)', () => {
  it('põe mais texto no fim sem mexer no que já foi digitado, erro no meio inclusive', () => {
    const antes = digitarTudo(iniciarDigitacao('as'), 'ax')
    const depois = continuarDigitacao(antes, 'fa\u0301')
    expect(depois).toEqual({ ...antes, alvos: ['a', 's', 'f', '\u00E1'] }) // o acento vem junto
    expect(antes.alvos).toHaveLength(2)
    expect(terminouDigitacao(digitarTudo(depois, 's'))).toBe(false)
  })
})

describe('pularPara (a palavra caiu no chão)', () => {
  const comErro = digitarTudo(iniciarDigitacao('sala fada '), 'sax')

  it('o cursor vai para a próxima palavra, sem erro pendente', () => {
    const pulou = pularPara(comErro, 5)
    expect(errosSeguidos(comErro)).toBe(1)
    expect(pulou).toMatchObject({ posicao: 5, errado: null })
    expect(errosSeguidos(pulou)).toBe(0)
  })

  it('os erros da palavra que caiu não se somam aos da nova', () => {
    const errouNaNova = digitarTudo(pularPara(comErro, 5), 'jk', 1000)
    expect(errosSeguidos(errouNaNova)).toBe(2)
    expect(errosSeguidos(digitarTudo(errouNaNova, 'f', 1400))).toBe(0)
  })

  it('na análise: o que faltou não conta, e a letra nova não emenda na antiga', () => {
    const { eventos } = digitarTudo(pularPara(comErro, 5), 'fa', 600)
    const resumo = analisarSessao(CTX, eventos)
    // s, a, f e a certas; o l errado; nem o a, que ninguém tentou
    expect(resumo).toMatchObject({ acertos: 4, erros: 1, caracteres: 4 })
    expect(resumo.porUnidade).not.toHaveProperty('af')
    expect(resumo.porUnidade.f).toMatchObject({ tentativas: 1, tempoMedioMs: null })
    expect(resumo.porUnidade.fa).toMatchObject({ tentativas: 1, tempoMedioMs: 200 })
  })
})
