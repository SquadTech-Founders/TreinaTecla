import { describe, expect, it } from 'vitest'

import { progressoCom, TESTE_REPROVADO } from '@/__tests__/progresso'
import type { EstadoAluno, MetricaUnidade, RegistroEtapa, Revisao } from '@/motor'
import { novoCodigo, type MissaoRespondida, type SessaoSalva } from '../formato'
import { juntarProgressos, receberDaConta } from '../juntar'

const TREINANDO: RegistroEtapa = {
  status: 'em_treino',
  sessoesQualificadas: [],
  dominadaEm: null,
  revisao: null,
}
const dominada = (dia: string, revisao: Revisao | null = null): RegistroEtapa => ({
  status: 'dominada',
  sessoesQualificadas: [dia, dia],
  dominadaEm: dia,
  revisao,
})
const tecla = (tentativas: number, mudancas: Partial<MetricaUnidade> = {}): MetricaUnidade => ({
  tentativas,
  acertos: tentativas,
  precisao: 0.9,
  tempoMs: 300,
  consolidadaEm: null,
  ...mudancas,
})
const aluno = (mudancas: Partial<EstadoAluno>): EstadoAluno => ({
  etapaAtual: 0,
  unidades: {},
  etapas: {},
  ...mudancas,
})
/** Uma sessão do módulo 1 feita às tantas horas do dia 22/12. */
const as = (hora: number, mudancas: Partial<SessaoSalva> = {}): SessaoSalva => ({
  ...TESTE_REPROVADO,
  codigo: novoCodigo(),
  tipo: 'treino',
  iniciadaEm: `2026-12-22T${String(hora).padStart(2, '0')}:00:00.000Z`,
  ...mudancas,
})

describe('juntarProgressos: junta, e nada anda para trás (DEC-266)', () => {
  it('conta nova: leva tudo o que foi feito sem conta', () => {
    const semConta = progressoCom({
      comeco: { papoRetoVisto: true, modulo0Concluido: true },
      aulas: { asdf: { partesFeitas: 9, concluida: true } },
      aluno: aluno({
        etapaAtual: 1,
        unidades: { f: tecla(80) },
        etapas: { asdf: dominada('2026-12-20') },
      }),
      sessoes: [as(10), as(11)],
    })
    const junto = juntarProgressos(progressoCom({ mudancas: 0 }), semConta)
    expect(junto).toMatchObject({
      comeco: semConta.comeco,
      aulas: semConta.aulas,
      aluno: { etapaAtual: 1, unidades: semConta.aluno.unidades },
      sessoes: [{ mudanca: 1 }, { mudanca: 2 }],
      mudancas: 3,
      enviadas: 0,
    })
  })

  it('o começo e as aulas: o que já foi feito continua feito', () => {
    const conta = progressoCom({
      comeco: { papoRetoVisto: true },
      aulas: {
        asdf: { partesFeitas: 9, concluida: true },
        jklc: { partesFeitas: 2, concluida: false },
      },
    })
    const chega = progressoCom({
      comeco: { modulo0Concluido: true },
      aulas: {
        asdf: { partesFeitas: 3, concluida: false },
        jklc: { partesFeitas: 5, concluida: false },
        gh: { partesFeitas: 1, concluida: false },
      },
    })
    const junto = juntarProgressos(conta, chega)
    expect(junto.comeco).toEqual({ papoRetoVisto: true, modulo0Concluido: true })
    expect(junto.aulas).toEqual({
      asdf: { partesFeitas: 9, concluida: true },
      jklc: { partesFeitas: 5, concluida: false },
      gh: { partesFeitas: 1, concluida: false },
    })
  })

  it('a conta no Módulo 4 e o navegador no 2: continua no 4, em qualquer ordem', () => {
    const conta = progressoCom({
      aluno: aluno({
        etapaAtual: 3,
        etapas: { asdf: dominada('2026-12-10'), jklc: dominada('2026-12-12') },
      }),
    })
    const chega = progressoCom({
      aluno: aluno({ etapaAtual: 1, etapas: { asdf: dominada('2026-12-20'), jklc: TREINANDO } }),
    })
    for (const junto of [juntarProgressos(conta, chega), juntarProgressos(chega, conta)]) {
      expect(junto.aluno.etapaAtual).toBe(3)
      expect(junto.aluno.etapas).toMatchObject({
        asdf: { status: 'dominada', dominadaEm: '2026-12-10' },
        jklc: { status: 'dominada', dominadaEm: '2026-12-12' },
      })
    }
  })

  it('na tecla, vale a foto de quem treinou mais, mesmo se a média é pior', () => {
    const conta = progressoCom({
      aluno: aluno({
        unidades: {
          a: tecla(200, { precisao: 0.88 }),
          f: tecla(50, { consolidadaEm: '2026-12-18' }),
          j: tecla(10),
        },
      }),
    })
    const chega = progressoCom({
      aluno: aluno({
        unidades: {
          a: tecla(30, { precisao: 0.99 }),
          f: tecla(90, { precisao: 0.7, consolidadaEm: '2026-12-20' }),
          k: tecla(5),
        },
      }),
    })
    expect(juntarProgressos(conta, chega).aluno.unidades).toEqual({
      a: tecla(200, { precisao: 0.88 }),
      f: tecla(90, { precisao: 0.7, consolidadaEm: '2026-12-18' }),
      j: tecla(10),
      k: tecla(5),
    })
  })

  const ADIANTE: Revisao = { nivel: 2, falhas: 0, proxima: '2026-12-27' }
  it.each<[string, Revisao | null, Revisao | null, Revisao | null]>([
    ['uma só', null, ADIANTE, ADIANTE],
    ['a de data mais longe', { nivel: 5, falhas: 3, proxima: '2026-12-10' }, ADIANTE, ADIANTE],
    ['mesma data: a que já falhou', ADIANTE, { ...ADIANTE, falhas: 1 }, { ...ADIANTE, falhas: 1 }],
    ['nenhuma', null, null, null],
  ])('na revisão, vale a feita por último: %s', (_nome, a, b, fica) => {
    const com = (revisao: Revisao | null) =>
      progressoCom({ aluno: aluno({ etapas: { linha_central: dominada('2026-12-01', revisao) } }) })
    for (const junto of [juntarProgressos(com(a), com(b)), juntarProgressos(com(b), com(a))]) {
      expect(junto.aluno.etapas.linha_central?.revisao).toEqual(fica)
    }
  })

  it('as sessões somam, na ordem em que foram feitas, e as que chegam faltam ir para a conta', () => {
    const conta = progressoCom({
      sessoes: [as(10, { mudanca: 1 }), as(14, { mudanca: 2 })],
      mudancas: 5,
      enviadas: 5,
    })
    const junto = juntarProgressos(conta, progressoCom({ sessoes: [as(9), as(12)] }))
    expect(junto.sessoes.map((s) => s.iniciadaEm.slice(11, 13))).toEqual(['09', '10', '12', '14'])
    expect(junto.sessoes.map((s) => s.mudanca)).toEqual([6, 1, 7, 2])
    expect(junto).toMatchObject({ mudancas: 8, enviadas: 5 })
  })

  it('juntar duas vezes (a aba fechou no meio) não dobra nem as sessões nem os testes', () => {
    const aprovado = as(10, { tipo: 'teste', qualificou: true })
    const semConta = progressoCom({
      aluno: aluno({ etapas: { asdf: { ...TREINANDO, sessoesQualificadas: ['2026-12-22'] } } }),
      sessoes: [
        aprovado,
        as(11, { tipo: 'revisao', qualificou: true }), // passar na revisão não é teste aprovado
        as(12, { tipo: 'teste' }),
      ],
    })
    const conta = progressoCom({
      aluno: aluno({ etapas: { asdf: { ...TREINANDO, sessoesQualificadas: ['2026-12-23'] } } }),
    })
    const uma = juntarProgressos(conta, semConta)
    const duas = juntarProgressos(uma, semConta)
    for (const junto of [uma, duas]) {
      expect(junto.sessoes).toHaveLength(3)
      expect(junto.aluno.etapas.asdf?.sessoesQualificadas).toEqual(['2026-12-22', '2026-12-23'])
    }
  })

  it('não mexe nos dois que recebeu', () => {
    const a = progressoCom({ aluno: aluno({ unidades: { f: tecla(1) } }), sessoes: [as(10)] })
    const b = progressoCom({ aluno: aluno({ unidades: { f: tecla(9) } }), sessoes: [as(11)] })
    const antes = JSON.stringify([a, b])
    juntarProgressos(a, b)
    expect(JSON.stringify([a, b])).toBe(antes)
  })
})

describe('levar para a conta que já recomeçou (H34)', () => {
  it('continua no recomeço da conta, e o convidado não traz o dele', () => {
    const conta = progressoCom({ recomecos: 3 })
    expect(juntarProgressos(conta, progressoCom({ sessoes: [as(8)] })).recomecos).toBe(3)
  })
})

describe('receberDaConta: o que a conta tem entra neste navegador (H20)', () => {
  /** O que falta mandar: os códigos, na ordem. */
  const faltam = ({ sessoes, enviadas }: ReturnType<typeof progressoCom>) =>
    sessoes.filter((s) => s.mudanca > enviadas).map((s) => s.codigo)

  it('computador novo: chega tudo, e nada precisa voltar para a API', () => {
    const conta = progressoCom({
      comeco: { papoRetoVisto: true, modulo0Concluido: true },
      aulas: { asdf: { partesFeitas: 9, concluida: true } },
      aluno: aluno({
        etapaAtual: 1,
        unidades: { f: tecla(80) },
        etapas: { asdf: dominada('2026-12-22') },
      }),
      sessoes: [as(10), as(11)],
    })
    const junto = receberDaConta(progressoCom({ mudancas: 0 }), conta)
    expect(junto).toMatchObject({ comeco: conta.comeco, aulas: conta.aulas })
    expect(junto.aluno).toMatchObject({ etapaAtual: 1, unidades: conta.aluno.unidades })
    expect(junto.sessoes.map((s) => s.codigo)).toEqual(conta.sessoes.map((s) => s.codigo))
    expect(faltam(junto)).toEqual([])
    expect(junto.mudancas).toBe(junto.enviadas)
  })

  it('o que faltava mandar continua faltando, e só isso', () => {
    const mandada = as(10, { mudanca: 1 })
    const faltando = as(12, { mudanca: 3 })
    const aqui = progressoCom({ sessoes: [mandada, faltando], mudancas: 4, enviadas: 2 })
    const deLa = as(11)
    const junto = receberDaConta(aqui, progressoCom({ sessoes: [mandada, deLa] }))
    expect(junto.sessoes.map((s) => s.codigo)).toEqual([
      mandada.codigo,
      deLa.codigo,
      faltando.codigo,
    ])
    expect(faltam(junto)).toEqual([faltando.codigo])
    expect(junto.mudancas - junto.enviadas).toBe(aqui.mudancas - aqui.enviadas)
  })

  it('nunca mandou nada, e o que chega também não pode parecer que falta', () => {
    const daqui = as(12, { mudanca: 1 })
    const aqui = progressoCom({ sessoes: [daqui], mudancas: 1, enviadas: 0 })
    const junto = receberDaConta(aqui, progressoCom({ sessoes: [as(9)] }))
    expect(faltam(junto)).toEqual([daqui.codigo])
    expect(junto.sessoes.every((s) => s.mudanca >= 1)).toBe(true) // o formato não aceita 0
  })

  it('buscar de novo a mesma coisa não muda nada', () => {
    const conta = progressoCom({
      aluno: aluno({ etapas: { asdf: dominada('2026-12-22') } }),
      sessoes: [as(10, { tipo: 'teste', qualificou: true })],
    })
    const uma = receberDaConta(progressoCom({ mudancas: 0 }), conta)
    const duas = receberDaConta(uma, conta)
    expect(duas.sessoes).toHaveLength(1)
    expect(duas.aluno).toEqual(uma.aluno)
    expect(faltam(duas)).toEqual([])
  })

  it('no empate, vale o da conta: é o que deixa os dois computadores iguais', () => {
    const daConta = { nivel: 2, falhas: 0, proxima: '2026-12-27' }
    const com = (precisao: number, revisao: Revisao) =>
      progressoCom({
        aluno: aluno({
          unidades: { f: tecla(90, { precisao }) },
          etapas: { linha_central: dominada('2026-12-01', revisao) },
        }),
      })
    const junto = receberDaConta(com(0.91234567, { ...daConta, nivel: 1 }), com(0.88, daConta))
    expect(junto.aluno.unidades.f?.precisao).toBe(0.88)
    expect(junto.aluno.etapas.linha_central?.revisao).toEqual(daConta)
  })

  it('treinou mais aqui: a tecla daqui continua valendo', () => {
    const com = (tentativas: number, precisao: number) =>
      progressoCom({ aluno: aluno({ unidades: { f: tecla(tentativas, { precisao }) } }) })
    expect(receberDaConta(com(91, 0.7), com(90, 0.9)).aluno.unidades.f?.precisao).toBe(0.7)
    expect(receberDaConta(com(90, 0.7), com(91, 0.9)).aluno.unidades.f?.precisao).toBe(0.9)
  })

  it('a resposta do dedo dada em outro computador chega; a daqui, que falta mandar, não some', () => {
    const respostas = (aqui: SessaoSalva['dedoCerto'], conta: SessaoSalva['dedoCerto']) => {
      const sessao = as(10)
      const junto = receberDaConta(
        progressoCom({ sessoes: [{ ...sessao, dedoCerto: aqui }] }),
        progressoCom({ sessoes: [{ ...sessao, dedoCerto: conta }] }),
      )
      return junto.sessoes[0]?.dedoCerto
    }
    expect(respostas(null, 'as-vezes')).toBe('as-vezes')
    expect(respostas('sim', null)).toBe('sim')
    expect(respostas('sim', 'as-vezes')).toBe('sim') // trocou a resposta aqui, e ainda não subiu
    expect(respostas(null, null)).toBeNull()
  })

  it('o "não são meus" é deste navegador, e continua valendo', () => {
    expect(receberDaConta(progressoCom({ recusou: 4 }), progressoCom()).recusou).toBe(4)
  })

  it('o tecla por tecla do que falta mandar fica até a sessão subir', () => {
    const faltando = as(12, { mudanca: 1, porUnidade: { f: [3, 1, 200] } })
    const junto = receberDaConta(
      progressoCom({ sessoes: [faltando], mudancas: 1 }),
      progressoCom({ sessoes: [as(9)] }),
    )
    expect(junto.sessoes[1]?.porUnidade).toEqual({ f: [3, 1, 200] })
  })

  it('apagaram em outro computador: a cópia daqui sai, e fica o que a conta tem (H34)', () => {
    const aqui = progressoCom({
      comeco: { modulo0Concluido: true },
      aulas: { asdf: { partesFeitas: 9, concluida: true } },
      aluno: aluno({ etapaAtual: 3, unidades: { f: tecla(900) } }),
      sessoes: [as(8), as(9)],
      mudancas: 40,
      enviadas: 38,
      recusou: 4,
      recomecos: 0,
    })
    const deLa = as(20, { mudanca: 1 })
    const conta = progressoCom({ sessoes: [deLa], recomecos: 1 })
    const junto = receberDaConta(aqui, conta)
    expect(junto).toEqual({ ...conta, recusou: 4, mudancas: 41, enviadas: 41 })
    expect(receberDaConta(junto, conta).sessoes).toHaveLength(1)
  })

  it('primeira conversa com a conta: junta, e passa a saber em qual recomeço ela está', () => {
    const junto = receberDaConta(
      progressoCom({ sessoes: [as(8)] }),
      progressoCom({ sessoes: [as(9)], recomecos: 5 }),
    )
    expect(junto).toMatchObject({ recomecos: 5, sessoes: [{}, {}] })
  })
})

describe('as missões (H28): uma resposta por semana, a que foi dada por último', () => {
  const resposta = (
    inicio: string,
    hora: number,
    qual: MissaoRespondida['resposta'],
  ): MissaoRespondida => ({
    inicio,
    missao: 'vida-real',
    resposta: qual,
    respondidaEm: `2026-12-26T${hora}:00:00.000Z`,
  })
  const com = (...missoes: MissaoRespondida[]) => progressoCom({ missoes })

  it.each([
    ['levar o que foi feito sem conta', juntarProgressos],
    ['receber da conta', (conta, aqui) => receberDaConta(aqui, conta)],
  ] as [string, typeof juntarProgressos][])('%s', (_nome, juntar) => {
    const cedo = resposta('2026-12-20', 10, 'nenhum')
    const tarde = resposta('2026-12-20', 11, 'todos')
    const outra = resposta('2026-12-13', 12, 'um-ou-dois')
    expect(juntar(com(cedo), com(tarde, outra)).missoes).toEqual([outra, tarde])
    expect(juntar(com(tarde, outra), com(cedo)).missoes).toEqual([outra, tarde])
    // No mesmo instante, vale a da conta
    const empate = { ...cedo, resposta: 'todos' } as const
    expect(juntar(com(cedo), com(empate)).missoes).toEqual([cedo])
  })

  it('apagaram em outro computador: as respostas daqui também saem', () => {
    const aqui = progressoCom({ recomecos: 0, missoes: [resposta('2026-12-20', 10, 'todos')] })
    expect(receberDaConta(aqui, progressoCom({ recomecos: 1 })).missoes).toEqual([])
  })
})
