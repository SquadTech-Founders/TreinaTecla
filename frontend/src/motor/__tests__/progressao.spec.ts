import { describe, expect, it } from 'vitest'

import { mapaDeCalor } from '../dominio'
import {
  avancoDaEtapa,
  degrauDaRevisao,
  fecharSeCompletou,
  metaPpmDaRevisao,
  motivosParaNaoQualificar,
  registrarRevisao,
  registrarSessao,
  revisoesPendentes,
  teclasInstaveis,
  teclasParaRecuperar,
} from '../progressao'
import type { DadosSessao, Dia, EstadoAluno } from '../tipos'
import { somarDias } from '../util'
import { contextoCom, CTX, digitar, estadoTreinado, treinada } from './dados'

const HOJE = '2026-12-14'
/** 200 caracteres sem erro, 200 ms entre as teclas (60 ppm): passa em qualquer teste. */
const PERFEITO = digitar('asdf '.repeat(40))

const diasEntre = (de: Dia, ate: Dia) => (Date.parse(ate) - Date.parse(de)) / 86_400_000

describe('registrarSessao', () => {
  it('treino nunca aprova (DEC-010): só atualiza as médias das teclas', () => {
    const { estado, resultado } = registrarSessao(CTX, estadoTreinado(0), PERFEITO, HOJE, {
      tipo: 'treino',
    })
    expect(resultado).toMatchObject({
      etapaId: 'asdf',
      tipo: 'treino',
      qualificou: false,
      motivos: [],
      avancou: false,
      progresso: null,
    })
    expect(estado.etapas).toEqual({})
    expect(estado.unidades.a?.tentativas).toBe(540) // 500 + 40 letras A
  })

  it('módulo 1: 2 testes aprovados, mesmo no mesmo dia, fecham o módulo', () => {
    const primeiro = registrarSessao(CTX, estadoTreinado(0), PERFEITO, HOJE)
    expect(primeiro.resultado).toMatchObject({
      tipo: 'teste',
      qualificou: true,
      avancou: false,
      progresso: {
        testes: 1,
        testesNecessarios: 2,
        dias: 1,
        diasNecessarios: 1,
        diasAprovados: [HOJE],
        esperaOutroDia: false,
      },
    })

    const segundo = registrarSessao(CTX, primeiro.estado, PERFEITO, HOJE)
    expect(segundo.resultado.avancou).toBe(true)
    expect(segundo.estado.etapaAtual).toBe(1)
    expect(segundo.estado.etapas.asdf).toMatchObject({
      status: 'dominada',
      dominadaEm: HOJE,
      revisao: null,
    })
    expect(segundo.estado.etapas.jklc).toMatchObject({
      status: 'em_treino',
      sessoesQualificadas: [],
    })
  })

  it('módulo 3 (integração): os testes precisam estar em 2 dias diferentes (RN15)', () => {
    const primeiro = registrarSessao(CTX, estadoTreinado(2), PERFEITO, HOJE)
    const mesmoDia = registrarSessao(CTX, primeiro.estado, PERFEITO, HOJE)
    expect(mesmoDia.resultado).toMatchObject({
      qualificou: true,
      avancou: false,
      progresso: { testes: 2, dias: 1, diasNecessarios: 2 },
    })

    const outroDia = registrarSessao(CTX, mesmoDia.estado, PERFEITO, somarDias(HOJE, 1))
    expect(outroDia.resultado.avancou).toBe(true)
    expect(outroDia.estado.etapaAtual).toBe(3)
  })

  it('módulo 5: teste com ajuda não vale (RN17); 3 testes em 3 dias abrem a escada de revisões', () => {
    const comAjuda = registrarSessao(CTX, estadoTreinado(4), PERFEITO, HOJE, { usouAjuda: true })
    expect(comAjuda.resultado.motivos).toEqual([{ tipo: 'usou_ajuda' }])

    let estado = comAjuda.estado
    estado = registrarSessao(CTX, estado, PERFEITO, HOJE).estado
    estado = registrarSessao(CTX, estado, PERFEITO, somarDias(HOJE, 1)).estado
    const terceiro = registrarSessao(CTX, estado, PERFEITO, somarDias(HOJE, 2))

    expect(terceiro.resultado.avancou).toBe(true)
    expect(terceiro.estado.etapaAtual).toBe(5) // linha central concluída
    expect(terceiro.estado.etapas.linha_central?.revisao).toEqual({
      nivel: 0,
      proxima: somarDias(HOJE, 3), // primeira revisão no dia seguinte
      falhas: 0,
    })
  })

  it('velocidade: o módulo 5 pede 15 ppm; nos módulos 1 a 4 ela não reprova (RN09)', () => {
    const lento = digitar('asdf '.repeat(40), 900) // cerca de 13,4 ppm
    expect(registrarSessao(CTX, estadoTreinado(4), lento, HOJE).resultado.motivos).toEqual([
      { tipo: 'velocidade', ppm: expect.closeTo(13.4, 1), meta: 15 },
    ])
    expect(registrarSessao(CTX, estadoTreinado(0), lento, HOJE).resultado.qualificou).toBe(true)
  })

  it('RN14: uma tecla fraca reprova, mesmo com todo o resto perfeito', () => {
    const estado = estadoTreinado(0)
    estado.unidades.d = treinada({ precisao: 0.94 })
    const semD = digitar('asf '.repeat(50))
    expect(registrarSessao(CTX, estado, semD, HOJE).resultado.motivos).toEqual([
      { tipo: 'teclas_instaveis', teclas: ['d'] },
    ])
  })

  it('depois da linha central concluída, a sessão só alimenta as médias', () => {
    const { resultado } = registrarSessao(CTX, estadoTreinado(5), PERFEITO, HOJE)
    expect(resultado).toMatchObject({ etapaId: null, qualificou: false, progresso: null })
  })

  it('não mexe no estado recebido (função pura)', () => {
    const estado = estadoTreinado(0)
    const antes = structuredClone(estado)
    registrarSessao(CTX, estado, PERFEITO, HOJE)
    expect(estado).toEqual(antes)
  })
})

describe('avancoDaEtapa: X testes em Y dias (RN15, critério da H14)', () => {
  const [D1, D2, D3] = [HOJE, somarDias(HOJE, 1), somarDias(HOJE, 5)]
  const pedindo = (testes: number, dias: number) => ({
    ...CTX.etapas[4]!,
    sessoesNecessarias: testes,
    diasNecessarios: dias,
  })

  it('o módulo 5 exige 3 dias diferentes: 5 testes num dia só não fecham', () => {
    const chefao = CTX.etapas[4]!
    expect(avancoDaEtapa(chefao, [D1, D1, D1, D1, D1], D1)).toMatchObject({
      testes: 5,
      dias: 1,
      diasAprovados: [D1],
      esperaOutroDia: true,
      fechou: false,
    })
    expect(avancoDaEtapa(chefao, [D1, D2, D2], D2).fechou).toBe(false)
    // Os dias não precisam ser seguidos
    expect(avancoDaEtapa(chefao, [D1, D2, D3], D3)).toMatchObject({
      esperaOutroDia: false,
      fechou: true,
    })
  })

  it('só espera outro dia se hoje já contou', () => {
    expect(avancoDaEtapa(pedindo(3, 3), [], D1).esperaOutroDia).toBe(false)
    expect(avancoDaEtapa(pedindo(3, 3), [D1], D1).esperaOutroDia).toBe(true)
    expect(avancoDaEtapa(pedindo(3, 3), [D1], D2).esperaOutroDia).toBe(false)
  })

  it('módulo de um dia só nunca espera', () => {
    expect(avancoDaEtapa(pedindo(2, 1), [D1], D1)).toMatchObject({
      esperaOutroDia: false,
      fechou: false,
    })
  })

  it('pedindo mais testes que dias, outro teste hoje ainda adianta', () => {
    expect(avancoDaEtapa(pedindo(4, 2), [D1], D1).esperaOutroDia).toBe(false)
    expect(avancoDaEtapa(pedindo(4, 2), [D1, D1, D1], D1).esperaOutroDia).toBe(true)
  })
})

describe('motivosParaNaoQualificar', () => {
  it('lista tudo o que faltou, com os números (o texto fica para a tela de resultado)', () => {
    const dados: DadosSessao = {
      caracteres: 100,
      acertos: 95,
      erros: 5,
      precisao: 0.95,
      ppm: 1, // lento, mas no módulo 2 a velocidade não reprova
      taxaHesitacao: 0.1,
      duracaoMs: 60_000,
      porUnidade: {},
    }
    const estado = estadoTreinado(1, ['a', 's', 'd', 'f', ' ']) // J, K, L e Ç nunca vistas
    expect(motivosParaNaoQualificar(CTX, estado, dados, 1)).toEqual([
      { tipo: 'teste_curto', caracteres: 100, minimo: 150 },
      { tipo: 'precisao', precisao: 0.95, meta: 0.96 },
      { tipo: 'travadas', taxa: 0.1, maximo: 0.08 },
      { tipo: 'teclas_instaveis', teclas: ['j', 'k', 'l', 'ç'] },
    ])
  })
})

describe('revisões espaçadas', () => {
  /** Aluno com a linha central concluída e a revisão do módulo 5 no degrau dado. */
  function comRevisao(nivel: number, proxima: Dia, falhas = 0): EstadoAluno {
    const estado = estadoTreinado(5)
    estado.etapas.linha_central = {
      status: 'dominada',
      sessoesQualificadas: ['2026-12-01', '2026-12-02', '2026-12-03'],
      dominadaEm: '2026-12-03',
      revisao: { nivel, proxima, falhas },
    }
    return estado
  }

  it('revisoesPendentes mostra só as que já venceram', () => {
    const estado = comRevisao(0, HOJE)
    expect(revisoesPendentes(CTX, estado, somarDias(HOJE, -1))).toEqual([])
    expect(revisoesPendentes(CTX, estado, HOJE)).toEqual([
      { indice: 4, etapaId: 'linha_central', venceuEm: HOJE },
    ])
  })

  it('passou: sobe um degrau (1, 3, 7, 14, 30, 60 dias) e depois fica na manutenção a cada 90', () => {
    let estado = comRevisao(0, HOJE)
    let hoje = HOJE
    const degraus: [number, number, boolean][] = []
    for (let i = 0; i < 7; i++) {
      const { estado: novo, resultado } = registrarRevisao(CTX, estado, 4, PERFEITO, hoje)
      degraus.push([resultado.nivel, diasEntre(hoje, resultado.proxima), resultado.emManutencao])
      estado = novo
      hoje = resultado.proxima
    }
    expect(degraus).toEqual([
      [1, 3, false],
      [2, 7, false],
      [3, 14, false],
      [4, 30, false],
      [5, 60, false],
      [6, 90, true],
      [6, 90, true], // a escada acabou: fica na manutenção
    ])
  })

  const CURTO = digitar('asdf '.repeat(20)) // 100 caracteres: a revisão pede 120

  /** Faz as revisões uma atrás da outra, no mesmo dia. Devolve o degrau depois de cada uma. */
  function emSeguida(nivel: number, tentativas: ('passa' | 'falha')[]) {
    let estado = comRevisao(nivel, HOJE)
    const resultados = tentativas.map((tentativa) => {
      const eventos = tentativa === 'passa' ? PERFEITO : CURTO
      const registro = registrarRevisao(CTX, estado, 4, eventos, HOJE)
      estado = registro.estado
      return registro.resultado
    })
    return { estado, resultados, niveis: resultados.map((r) => r.nivel) }
  }

  it('não passou: desce um degrau só, e a revisão continua esperando', () => {
    const { estado, resultados } = emSeguida(4, ['falha'])
    expect(resultados[0]).toMatchObject({
      conta: true,
      passou: false,
      nivelAntes: 4,
      nivel: 3,
      proxima: HOJE,
      motivos: [{ tipo: 'teste_curto', caracteres: 100, minimo: 120 }],
    })
    expect(degrauDaRevisao(estado.etapas.linha_central!.revisao!)).toBe(3)
    expect(revisoesPendentes(CTX, estado, HOJE)).toHaveLength(1)
  })

  it('falhou e passou em seguida: recupera o degrau, sem subir além dele', () => {
    const { resultados } = emSeguida(4, ['falha', 'passa'])
    expect(resultados[1]).toMatchObject({
      passou: true,
      recuperou: true,
      nivelAntes: 3,
      nivel: 4,
      proxima: somarDias(HOJE, 30),
    })
    expect(emSeguida(4, ['passa']).resultados[0]).toMatchObject({ recuperou: false, nivel: 5 })
  })

  it('cada falha desce mais um; passar sobe um de cada vez', () => {
    expect(emSeguida(4, ['falha', 'falha', 'passa']).niveis).toEqual([3, 2, 3])
    expect(emSeguida(6, ['falha', 'passa']).niveis).toEqual([5, 6]) // na manutenção também
  })

  it('no primeiro degrau não há de onde cair: falhou e passou, revisa de novo amanhã', () => {
    const { resultados } = emSeguida(0, ['falha', 'passa'])
    expect(resultados.map((r) => r.nivel)).toEqual([0, 0])
    expect(resultados[1]?.proxima).toBe(somarDias(HOJE, 1))
    expect(emSeguida(1, ['falha', 'falha', 'falha', 'passa']).niveis).toEqual([0, 0, 0, 0])
  })

  it('pediu ajuda: é só prática, a escada não sobe nem desce, mas as médias mudam', () => {
    const antes = comRevisao(4, HOJE, 1)
    for (const eventos of [PERFEITO, CURTO]) {
      const { estado, resultado } = registrarRevisao(CTX, antes, 4, eventos, HOJE, {
        usouAjuda: true,
      })
      expect(resultado).toMatchObject({ conta: false, passou: false, motivos: [], nivel: 3 })
      expect(estado.etapas).toEqual(antes.etapas)
      expect(estado.unidades.a?.tentativas).toBeGreaterThan(500)
    }
  })

  it('revisão que ainda não venceu também é só prática', () => {
    const { resultado } = registrarRevisao(
      CTX,
      comRevisao(2, somarDias(HOJE, 1)),
      4,
      PERFEITO,
      HOJE,
    )
    expect(resultado).toMatchObject({ conta: false, nivel: 2, proxima: somarDias(HOJE, 1) })
  })

  it('pede 95% e 85% da velocidade do módulo, para cima: 13 PPM no módulo 5', () => {
    expect(metaPpmDaRevisao(CTX, CTX.etapas[4]!)).toBe(13)
    const motivos = (intervalo: number) =>
      registrarRevisao(CTX, comRevisao(2, HOJE), 4, digitar('asdf '.repeat(30), intervalo), HOJE)
        .resultado.motivos
    expect(motivos(900)).toEqual([]) // cerca de 13,4 PPM
    expect(motivos(950)).toMatchObject([{ tipo: 'velocidade', meta: 13 }]) // cerca de 12,7

    const comErros = PERFEITO.flatMap((evento, i) =>
      i % 15 === 14 ? [{ ...evento, digitado: 'x', t: evento.t - 50 }, evento] : [evento],
    )
    const { resultado } = registrarRevisao(CTX, comRevisao(2, HOJE), 4, comErros, HOJE)
    expect(resultado.motivos).toMatchObject([{ tipo: 'precisao', meta: 0.95 }])
  })

  it('no degrau 3 (passou nas revisões de 1, 3 e 7 dias), as teclas estáveis viram consolidadas', () => {
    const { estado } = registrarRevisao(CTX, comRevisao(2, HOJE), 4, PERFEITO, HOJE)
    expect(new Set(Object.values(mapaDeCalor(CTX, estado)))).toEqual(new Set(['consolidada']))
    expect(estado.unidades.g?.consolidadaEm).toBe(HOJE)
  })

  it('antes do degrau 3, nenhuma tecla é marcada como consolidada', () => {
    const { estado } = registrarRevisao(CTX, comRevisao(1, HOJE), 4, PERFEITO, HOJE)
    expect(Object.values(estado.unidades).every((u) => u.consolidadaEm === null)).toBe(true)
  })

  it('módulo sem revisão agendada dá erro', () => {
    expect(() => registrarRevisao(CTX, estadoTreinado(1), 0, PERFEITO, HOJE)).toThrow(
      'não tem revisão agendada',
    )
  })

  it('não mexe no estado recebido (função pura)', () => {
    const estado = comRevisao(2, HOJE)
    const antes = structuredClone(estado)
    registrarRevisao(CTX, estado, 4, PERFEITO, HOJE)
    expect(estado).toEqual(antes)
  })
})

describe('treino num módulo já dominado (H12a)', () => {
  it('o treino fica no módulo em que foi feito', () => {
    const { resultado } = registrarSessao(CTX, estadoTreinado(1), PERFEITO, HOJE, {
      tipo: 'treino',
      indice: 0,
    })
    expect(resultado.etapaId).toBe('asdf')
  })

  it('o teste é sempre do módulo atual, mesmo pedindo outro', () => {
    const { resultado } = registrarSessao(CTX, estadoTreinado(1), PERFEITO, HOJE, {
      tipo: 'teste',
      indice: 0,
    })
    expect(resultado.etapaId).toBe('jklc')
  })
})

describe('teclasInstaveis', () => {
  it('as que estão abaixo do que o teste cobra, e as nunca vistas', () => {
    const estado = estadoTreinado(0, ['a', 's', ' '])
    estado.unidades.s = treinada({ precisao: 0.94 })
    expect(teclasInstaveis(CTX, estado, 0)).toEqual(['s', 'd', 'f'])
    expect(teclasInstaveis(CTX, estadoTreinado(0), 0)).toEqual([])
  })
})

describe('teclasParaRecuperar (H16)', () => {
  /** Módulo 2, com estas médias por cima de tudo treinado. */
  function com(medias: Record<string, number>): EstadoAluno {
    const estado = estadoTreinado(1)
    for (const [tecla, precisao] of Object.entries(medias)) {
      estado.unidades[tecla] = treinada({ precisao })
    }
    return estado
  }

  it('as duas de menor média entre as que reprovariam, da pior para a melhor', () => {
    const estado = com({ j: 0.93, k: 0.8, ç: 0.9, l: 0.95 })
    expect(teclasParaRecuperar(CTX, estado, 1)).toEqual(['k', 'ç'])
    const tres = contextoCom({ QTD_TECLAS_RECUPERACAO: 3 })
    expect(teclasParaRecuperar(tres, estado, 1)).toEqual(['k', 'ç', 'j'])
  })

  it('tecla nunca vista vem antes de todas', () => {
    const estado = com({ j: 0.6 })
    delete estado.unidades.k
    expect(teclasParaRecuperar(CTX, estado, 1)).toEqual(['k', 'j'])
  })

  it('o espaço fica de fora, e só valem as teclas até o módulo', () => {
    expect(teclasParaRecuperar(CTX, com({ ' ': 0.5 }), 1)).toEqual([])
    expect(teclasParaRecuperar(CTX, com({ k: 0.5 }), 0)).toEqual([])
  })

  it('vai no resultado do teste e no da revisão, com a média de depois da sessão', () => {
    const quase = com({ k: 0.949 })
    const { resultado } = registrarSessao(CTX, quase, digitar('jk lç '.repeat(3)), HOJE)
    expect(resultado.paraRecuperar).toEqual([]) // acertou 3 vezes e passou da meta
    expect(registrarSessao(CTX, com({ k: 0.7 }), PERFEITO, HOJE).resultado.paraRecuperar).toEqual([
      'k',
    ])

    const estado = estadoTreinado(5)
    estado.unidades.g = treinada({ precisao: 0.7 })
    estado.etapas.linha_central = {
      status: 'dominada',
      sessoesQualificadas: [HOJE],
      dominadaEm: HOJE,
      revisao: { nivel: 0, proxima: HOJE, falhas: 0 },
    }
    const revisao = registrarRevisao(CTX, estado, 4, PERFEITO, HOJE)
    expect(revisao.resultado.paraRecuperar).toEqual(['g'])
  })
})

describe('fecharSeCompletou (H19): depois de juntar dois progressos', () => {
  const com = (etapaAtual: number, id: string, sessoesQualificadas: string[]) => ({
    ...estadoTreinado(etapaAtual),
    etapas: {
      [id]: { status: 'em_treino' as const, sessoesQualificadas, dominadaEm: null, revisao: null },
    },
  })

  it('os testes dos dois completam o módulo: domina e abre o próximo', () => {
    const antes = com(0, 'asdf', ['2026-12-20', '2026-12-22'])
    const depois = fecharSeCompletou(CTX, antes, '2026-12-25')
    expect(depois.etapaAtual).toBe(1)
    expect(depois.etapas.asdf).toMatchObject({ status: 'dominada', dominadaEm: '2026-12-25' })
    expect(depois.etapas.jklc?.status).toBe('em_treino')
    expect(antes.etapaAtual).toBe(0) // não mexe no que recebeu
  })

  it('no Módulo 5, a primeira revisão fica para amanhã', () => {
    const dias = ['2026-12-20', '2026-12-21', '2026-12-22']
    const depois = fecharSeCompletou(CTX, com(4, 'linha_central', dias), '2026-12-25')
    expect(depois.etapas.linha_central?.revisao).toEqual({
      nivel: 0,
      proxima: '2026-12-26',
      falhas: 0,
    })
  })

  it('falta teste, falta dia ou o curso acabou: fica como está', () => {
    for (const estado of [
      com(0, 'asdf', ['2026-12-20']),
      com(2, 'integracao', ['2026-12-20', '2026-12-20']),
      estadoTreinado(0),
      estadoTreinado(5),
    ]) {
      expect(fecharSeCompletou(CTX, estado, '2026-12-25')).toBe(estado)
    }
  })
})
