import { describe, expect, it } from 'vitest'

import { criarEstado, type NivelAjuda, type ResultadoSessao } from '@/motor'
import { simular } from '@/motor/__tests__/simulacao'
import { CTX } from '@/motor/__tests__/dados'
import {
  chaveDaGaveta,
  deChavesAntigas,
  lerProgresso,
  novoCodigo,
  progressoVazio,
  resumirSessao,
  VERSAO_PROGRESSO,
  type ProgressoSalvo,
  type SessaoSalva,
} from '../formato'

/** Uma sessão salva qualquer, com o que mudar por cima. */
function sessao(mudancas: Partial<SessaoSalva> = {}): SessaoSalva {
  return {
    codigo: '11111111-1111-4111-8111-111111111111',
    mudanca: 1,
    tipo: 'treino',
    etapaId: 'asdf',
    iniciadaEm: '2026-12-19T21:57:00.000Z',
    dia: '2026-12-19',
    nivelAjuda: 1,
    usouAjuda: false,
    caracteres: 150,
    acertos: 145,
    erros: 5,
    ppm: 12.3,
    precisao: 0.9667,
    taxaHesitacao: 0.05,
    duracaoMs: 180_000,
    metaMin: 5,
    qualificou: false,
    teclaFraca: false,
    dedoCerto: null,
    jogo: null,
    pontos: null,
    formato: (mudancas.tipo ?? 'treino') === 'treino' ? 'linha-corrida' : null,
    porUnidade: { f: [30, 1, 412.4], fj: [2, 2, null] },
    ...mudancas,
  }
}

/** Um progresso válido, com um pouco de tudo: tecla, bigrama, espaço, revisão e sessão. */
const BASE: ProgressoSalvo = {
  versao: VERSAO_PROGRESSO,
  comeco: { papoRetoVisto: true, modulo0Concluido: true },
  aulas: { asdf: { partesFeitas: 9, concluida: true } },
  aluno: {
    etapaAtual: 1,
    unidades: {
      f: { tentativas: 80, acertos: 78, precisao: 0.91, tempoMs: 420, consolidadaEm: null },
      fj: { tentativas: 12, acertos: 12, precisao: 0.68, tempoMs: null, consolidadaEm: null },
      ' ': {
        tentativas: 90,
        acertos: 90,
        precisao: 0.95,
        tempoMs: 300,
        consolidadaEm: '2026-12-18',
      },
    },
    etapas: {
      asdf: {
        status: 'dominada',
        sessoesQualificadas: ['2026-12-18', '2026-12-18'],
        dominadaEm: '2026-12-18',
        revisao: { nivel: 0, proxima: '2026-12-19', falhas: 0 },
      },
      jklc: { status: 'em_treino', sessoesQualificadas: [], dominadaEm: null, revisao: null },
    },
  },
  sessoes: [sessao()],
  missoes: [],
  mudancas: 4,
  enviadas: 1,
  recusou: 0,
  recomecos: 2,
}

/** O texto salvo do BASE com um campo trocado (undefined = campo apagado). Ex.: 'aluno.etapaAtual'. */
function estragar(caminho: string, valor: unknown): string {
  const dados = JSON.parse(JSON.stringify(BASE)) as Record<string, unknown>
  const partes = caminho.split('.')
  const ultima = partes.pop() as string
  let alvo = dados
  for (const parte of partes) alvo = alvo[parte] as Record<string, unknown>
  if (valor === undefined) Reflect.deleteProperty(alvo, ultima)
  else alvo[ultima] = valor
  return JSON.stringify(dados)
}

describe('progressoVazio', () => {
  it('é o de quem nunca fez nada: na versão atual, começando o módulo 1', () => {
    expect(progressoVazio()).toEqual({
      versao: VERSAO_PROGRESSO,
      comeco: { papoRetoVisto: false, modulo0Concluido: false },
      aulas: {},
      aluno: criarEstado(),
      sessoes: [],
      missoes: [],
      mudancas: 0,
      enviadas: 0,
      recusou: 0,
      recomecos: null,
    })
  })
})

describe('novoCodigo', () => {
  it('é um UUID versão 4, e nunca o mesmo', () => {
    const codigos = Array.from({ length: 200 }, novoCodigo)
    for (const codigo of codigos) {
      expect(codigo).toMatch(
        /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/,
      )
    }
    expect(new Set(codigos).size).toBe(200)
  })
})

describe('chaveDaGaveta', () => {
  it('quem está sem conta continua na chave de sempre, e cada conta tem a dela', () => {
    expect(chaveDaGaveta(null)).toBe('treinatecla.progresso')
    expect(chaveDaGaveta(7)).toBe('treinatecla.progresso.conta-7')
  })
})

describe('lerProgresso', () => {
  it('nada salvo: vazio', () => {
    expect(lerProgresso(null)).toEqual({ tipo: 'vazio' })
  })

  it('lê de volta exatamente o que foi salvo', () => {
    expect(lerProgresso(JSON.stringify(BASE))).toEqual({
      tipo: 'ok',
      progresso: BASE,
      convertido: false,
    })
  })

  it('aceita tudo o que o motor produz: o aluno fictício da simulação, 150 dias', () => {
    const { estado, registros } = simular(CTX)
    const sessoes = registros.flatMap((registro) =>
      registro.tipo === 'teste'
        ? [
            resumirSessao(registro.resultado, {
              fim: new Date(`${registro.dia}T20:00:00Z`),
              dia: registro.dia,
              metaMin: 5,
              nivelAjuda: registro.nivelAjuda as NivelAjuda,
              usouAjuda: registro.nivelAjuda <= 2,
              mudanca: 1,
            }),
          ]
        : [],
    )
    const progresso: ProgressoSalvo = {
      versao: VERSAO_PROGRESSO,
      comeco: { papoRetoVisto: true, modulo0Concluido: true },
      aulas: {},
      aluno: estado,
      sessoes,
      missoes: [],
      mudancas: 1,
      enviadas: 0,
      recusou: 0,
      recomecos: null,
    }
    // A simulação passa por tudo: linha central dominada, revisões e teclas consolidadas
    expect(estado.etapaAtual).toBe(CTX.etapas.length)
    expect(Object.values(estado.etapas).some((registro) => registro.revisao)).toBe(true)
    expect(Object.values(estado.unidades).some((u) => u.consolidadaEm)).toBe(true)
    expect(sessoes.some((s) => s.qualificou)).toBe(true)

    expect(lerProgresso(JSON.stringify(progresso))).toMatchObject({ tipo: 'ok', progresso })
  })

  it.each(['{ isso não é JSON', '', '[]', '42', 'null', '"progresso"'])(
    'texto que não é JSON, ou JSON que não é objeto (%j): ilegível',
    (texto) => {
      expect(lerProgresso(texto)).toEqual({ tipo: 'ilegivel' })
    },
  )

  /** A sessão como era antes da H27, quando todo treino era em linha corrida. */
  const { formato: _formato, ...sessaoDaV10 } = sessao()
  /** Antes da H23, quando não havia jogo. */
  const { jogo: _jogo, pontos: _pontos, ...sessaoDaV9 } = sessaoDaV10
  /** Antes da H36, sem a meta do dia. */
  const { metaMin: _meta, ...sessaoDaV8 } = sessaoDaV9
  /** Antes da H19, sem o que o envio para a conta precisa. */
  const { codigo: _codigo, mudanca: _mudanca, porUnidade: _porUnidade, ...sessaoDaV5 } = sessaoDaV8
  /** Antes da H16, sem dizer se sobrou tecla fraca. */
  const { teclaFraca: _fraca, ...sessaoDaV4 } = sessaoDaV5
  /** E antes da H13, sem a pergunta do dedo. */
  const { dedoCerto: _dedo, ...sessaoAntiga } = sessaoDaV4

  /** O BASE depois de vir de uma versão antiga: a conta ainda não tem nada dele. */
  const CONVERTIDO = {
    tipo: 'ok',
    convertido: true,
    progresso: {
      ...BASE,
      sessoes: [
        {
          ...sessao({ metaMin: null }),
          codigo: expect.stringMatching(/^[0-9a-f-]{36}$/),
          porUnidade: null,
        },
      ],
      mudancas: expect.any(Number),
      enviadas: 0,
      recomecos: null,
    },
  }

  it('versão 1 (H17): vira a atual sem perder nada, com nenhuma aula feita', () => {
    const { aulas: _aulas, ...semAulas } = BASE
    const texto = JSON.stringify({ ...semAulas, versao: 1, sessoes: [sessaoAntiga] })
    expect(lerProgresso(texto)).toEqual({
      ...CONVERTIDO,
      progresso: { ...CONVERTIDO.progresso, aulas: {} },
    })
  })

  it('versão 2 (H12a): vira a atual sem perder nada, com a pergunta do dedo sem resposta', () => {
    const texto = JSON.stringify({ ...BASE, versao: 2, sessoes: [sessaoAntiga, 'torta'] })
    expect(lerProgresso(texto)).toEqual(CONVERTIDO)
    const semLista = JSON.stringify({ ...BASE, versao: 2, sessoes: 'x' })
    expect(lerProgresso(semLista)).toEqual({ tipo: 'ilegivel' })
  })

  it('versão 3 (H13): vira a atual sem perder nada, com nenhuma falha na revisão', () => {
    const antiga = JSON.parse(estragar('aluno.etapas.asdf.revisao.falhas', undefined))
    const texto = JSON.stringify({ ...antiga, versao: 3, sessoes: [sessaoDaV4] })
    expect(lerProgresso(texto)).toEqual(CONVERTIDO)
    const semEtapas = JSON.stringify({ ...BASE, versao: 3, aluno: { etapaAtual: 0 } })
    expect(lerProgresso(semEtapas)).toEqual({ tipo: 'ilegivel' })
  })

  it('versão 4 (H15): vira a atual sem perder nada, e nenhuma sessão antiga pede recuperação', () => {
    const texto = JSON.stringify({ ...BASE, versao: 4, sessoes: [sessaoDaV4, 'torta'] })
    expect(lerProgresso(texto)).toEqual(CONVERTIDO)
    const semLista = JSON.stringify({ ...BASE, versao: 4, sessoes: 'x' })
    expect(lerProgresso(semLista)).toEqual({ tipo: 'ilegivel' })
  })

  it('versão 5 (H16): cada sessão ganha um código, e tudo ainda falta ir para a conta', () => {
    const sessoes = [sessaoDaV5, { ...sessaoDaV5, dia: '2026-12-20' }]
    const { mudancas: _m, enviadas: _e, recusou: _r, recomecos: _n, ...semEnvio } = BASE
    const leitura = lerProgresso(JSON.stringify({ ...semEnvio, versao: 5, sessoes }))
    expect(leitura).toMatchObject({
      tipo: 'ok',
      convertido: true,
      progresso: { ...semEnvio, sessoes: [{ mudanca: 1 }, { mudanca: 2 }] },
    })
    if (leitura.tipo !== 'ok') return
    const { progresso } = leitura
    expect(progresso).toMatchObject({ mudancas: 3, enviadas: 0, recusou: 0 })
    expect(new Set(progresso.sessoes.map((s) => s.codigo)).size).toBe(2)
    const semLista = JSON.stringify({ ...semEnvio, versao: 5, sessoes: 'x' })
    expect(lerProgresso(semLista)).toEqual({ tipo: 'ilegivel' })
  })

  it('versão 6 (H20): quem já conversou com a conta tá no recomeço zero; quem não, ainda não sabe', () => {
    const { recomecos: _n, ...daV6 } = { ...BASE, sessoes: [] }
    const ler = (enviadas: number) => lerProgresso(JSON.stringify({ ...daV6, versao: 6, enviadas }))
    expect(ler(1)).toEqual({
      tipo: 'ok',
      convertido: true,
      progresso: { ...BASE, sessoes: [], recomecos: 0 },
    })
    expect(ler(0)).toMatchObject({ tipo: 'ok', progresso: { recomecos: null } })
  })

  it('versão 7 (H34): vira a atual sem mudar nada', () => {
    const daV7 = { ...BASE, versao: 7, sessoes: [sessaoDaV8] }
    expect(lerProgresso(JSON.stringify(daV7))).toEqual({
      tipo: 'ok',
      convertido: true,
      progresso: { ...BASE, sessoes: [sessao({ metaMin: null })] },
    })
  })

  it('versão 8 (H21): vira a atual, e as sessões antigas ficam sem meta', () => {
    const texto = JSON.stringify({ ...BASE, versao: 8, sessoes: [sessaoDaV8, 'torta'] })
    expect(lerProgresso(texto)).toEqual({
      tipo: 'ok',
      convertido: true,
      progresso: { ...BASE, sessoes: [sessao({ metaMin: null })] },
    })
    const semLista = JSON.stringify({ ...BASE, versao: 8, sessoes: 'x' })
    expect(lerProgresso(semLista)).toEqual({ tipo: 'ilegivel' })
  })

  it('versão 9 (H36): vira a atual, e as sessões antigas não são de jogo nenhum', () => {
    const texto = JSON.stringify({ ...BASE, versao: 9, sessoes: [sessaoDaV9, 'torta'] })
    expect(lerProgresso(texto)).toEqual({ tipo: 'ok', convertido: true, progresso: BASE })
    const semLista = JSON.stringify({ ...BASE, versao: 9, sessoes: 'x' })
    expect(lerProgresso(semLista)).toEqual({ tipo: 'ilegivel' })
  })

  it('versão 10 (H23): vira a atual, e todo treino antigo era em linha corrida', () => {
    const teste = { ...sessaoDaV10, tipo: 'teste' }
    const texto = JSON.stringify({ ...BASE, versao: 10, sessoes: [sessaoDaV10, teste, 'torta'] })
    expect(lerProgresso(texto)).toEqual({
      tipo: 'ok',
      convertido: true,
      progresso: { ...BASE, sessoes: [sessao(), sessao({ tipo: 'teste' })] },
    })
    const semLista = JSON.stringify({ ...BASE, versao: 10, sessoes: 'x' })
    expect(lerProgresso(semLista)).toEqual({ tipo: 'ilegivel' })
  })

  it('versão 11 (H27): vira a atual, com nenhuma missão respondida', () => {
    const { missoes: _missoes, ...daV11 } = BASE
    expect(lerProgresso(JSON.stringify({ ...daV11, versao: 11 }))).toEqual({
      tipo: 'ok',
      convertido: true,
      progresso: BASE,
    })
  })

  const RESPONDIDA = {
    inicio: '2026-12-18',
    missao: 'vida-real',
    resposta: 'tres-a-seis',
    respondidaEm: '2026-12-24T21:00:00.000Z',
  } as const

  it.each(['nenhum', 'um-ou-dois', 'tres-a-seis', 'todos'] as const)(
    'lê a resposta da missão (%s), até de uma que esta versão ainda não tem',
    (resposta) => {
      const missoes = [
        { ...RESPONDIDA, resposta },
        { ...RESPONDIDA, missao: 'missao-do-futuro' },
      ]
      const progresso = { ...BASE, missoes }
      expect(lerProgresso(JSON.stringify(progresso))).toMatchObject({ tipo: 'ok', progresso })
    },
  )

  it.each([
    ['semana que não é dia', { inicio: 'domingo' }],
    ['missão que não é um nome', { missao: '<b>' }],
    ['resposta que não existe', { resposta: 'todos-os-dias' }],
    ['hora que não é hora', { respondidaEm: 'ontem' }],
  ])('missão com %s: só ela fica de fora', (_nome, mudancas) => {
    const texto = JSON.stringify({
      ...BASE,
      missoes: [{ ...RESPONDIDA, ...mudancas }, 'torta', RESPONDIDA],
    })
    expect(lerProgresso(texto)).toMatchObject({ progresso: { missoes: [RESPONDIDA] } })
  })

  it.each(['ritmo', 'formato-do-futuro', null])('lê o formato do treino: %s', (formato) => {
    const progresso = { ...BASE, sessoes: [sessao({ formato })] }
    expect(lerProgresso(JSON.stringify(progresso))).toMatchObject({ tipo: 'ok', progresso })
  })

  it('lê a partida de um jogo, até de um que esta versão ainda não tem', () => {
    const partida = (jogo: string) => sessao({ tipo: 'jogo', jogo, pontos: 0 })
    const progresso = { ...BASE, sessoes: [partida('caca-letras'), partida('jogo-do-futuro')] }
    expect(lerProgresso(JSON.stringify(progresso))).toMatchObject({ tipo: 'ok', progresso })
  })

  it.each([
    ['partida sem dizer o jogo', { tipo: 'jogo', pontos: 10 }],
    ['partida sem os pontos', { tipo: 'jogo', jogo: 'caca-letras' }],
    ['pontos negativos', { tipo: 'jogo', jogo: 'caca-letras', pontos: -10 }],
    ['nome de jogo estranho', { tipo: 'jogo', jogo: '<b>', pontos: 10 }],
    ['nome de jogo comprido demais', { tipo: 'jogo', jogo: 'a'.repeat(31), pontos: 10 }],
    ['treino com jogo', { jogo: 'caca-letras' }],
    ['treino com pontos', { pontos: 10 }],
    ['formato estranho', { formato: '<b>' }],
    ['formato comprido demais', { formato: 'a'.repeat(31) }],
    ['formato que não é texto', { formato: 3 as unknown as string }],
    ['teste com formato', { tipo: 'teste', formato: 'ritmo' }],
  ] as const)('%s: a sessão fica de fora', (_nome, mudancas) => {
    const texto = JSON.stringify({ ...BASE, sessoes: [sessao(mudancas), sessao()] })
    expect(lerProgresso(texto)).toMatchObject({ tipo: 'ok', progresso: { sessoes: [sessao()] } })
  })

  it.each(['revisao', 'recuperacao', 'foco', 'aula'] as const)('lê a sessão do tipo %s', (tipo) => {
    const progresso = { ...BASE, sessoes: [sessao({ tipo, teclaFraca: true })] }
    expect(lerProgresso(JSON.stringify(progresso))).toMatchObject({ tipo: 'ok', progresso })
  })

  it.each(['sim', 'as-vezes', 'nao-reparei'] as const)('lê a resposta do dedo: %s', (dedoCerto) => {
    const progresso = { ...BASE, sessoes: [sessao({ tipo: 'teste', dedoCerto })] }
    expect(lerProgresso(JSON.stringify(progresso))).toMatchObject({ tipo: 'ok', progresso })
  })

  it('versão mais nova que a deste app: avisa, e com o número dela', () => {
    const texto = JSON.stringify({ versao: VERSAO_PROGRESSO + 1, qualquer: 'coisa' })
    expect(lerProgresso(texto)).toEqual({ tipo: 'versao-nova', versao: VERSAO_PROGRESSO + 1 })
  })

  it.each([
    ['sem versão', 'versao', undefined],
    ['versão em texto', 'versao', '1'],
    ['versão 0', 'versao', 0],
    ['sem o começo', 'comeco', undefined],
    ['papo reto que não é sim ou não', 'comeco.papoRetoVisto', 'visto'],
    ['sem as aulas', 'aulas', undefined],
    ['partes da aula em texto', 'aulas.asdf.partesFeitas', '9'],
    ['aula concluída que não é sim ou não', 'aulas.asdf.concluida', 1],
    ['sem o estado do aluno', 'aluno', undefined],
    ['módulo negativo', 'aluno.etapaAtual', -1],
    ['módulo quebrado', 'aluno.etapaAtual', 1.5],
    ['unidades numa lista', 'aluno.unidades', []],
    ['precisão em texto', 'aluno.unidades.f.precisao', 'alta'],
    ['precisão acima de 100%', 'aluno.unidades.f.precisao', 1.2],
    ['precisão que virou null (era NaN)', 'aluno.unidades.f.precisao', null],
    ['mais acertos que tentativas', 'aluno.unidades.f.acertos', 81],
    ['tempo negativo', 'aluno.unidades.f.tempoMs', -5],
    ['dia de consolidação que não é dia', 'aluno.unidades.f.consolidadaEm', 'ontem'],
    ['unidade com três letras', 'aluno.unidades.fjk', BASE.aluno.unidades.f],
    ['status que não existe', 'aluno.etapas.asdf.status', 'feito'],
    ['teste aprovado num dia torto', 'aluno.etapas.asdf.sessoesQualificadas', ['2026-12-1']],
    ['revisão sem a próxima data', 'aluno.etapas.asdf.revisao', { nivel: 0, falhas: 0 }],
    ['revisão sem as falhas', 'aluno.etapas.asdf.revisao.falhas', undefined],
    ['revisão num degrau negativo', 'aluno.etapas.asdf.revisao.nivel', -1],
    ['sessões fora de uma lista', 'sessoes', {}],
    ['sem as missões', 'missoes', undefined],
    ['sem a conta das mudanças', 'mudancas', undefined],
    ['mais mudanças enviadas do que feitas', 'enviadas', 5],
    ['recusou que não é número', 'recusou', 'sim'],
    ['sem o recomeço', 'recomecos', undefined],
    ['recomeço negativo', 'recomecos', -1],
  ])('%s: ilegível', (_nome, caminho, valor) => {
    expect(lerProgresso(estragar(caminho, valor))).toEqual({ tipo: 'ilegivel' })
  })

  it.each([
    ['tipo que esta versão não conhece', 'tipo', 'do-futuro'],
    ['nível de ajuda 7', 'nivelAjuda', 7],
    ['precisão de 200%', 'precisao', 2],
    ['começo que não é data', 'iniciadaEm', 'ontem à noite'],
    ['dia torto', 'dia', '19/12/2026'],
    ['duração quebrada', 'duracaoMs', 1.5],
    ['meta zerada', 'metaMin', 0],
    ['meta em texto', 'metaMin', '5'],
    ['sem os erros', 'erros', undefined],
    ['resposta do dedo que não existe', 'dedoCerto', 'talvez'],
    ['tecla fraca que não é sim ou não', 'teclaFraca', 'K'],
    ['código que não é um UUID', 'codigo', 'abc'],
    ['mudança zero', 'mudanca', 0],
    ['tempo de tecla em texto', 'porUnidade', { f: [3, 0, 'rápido'] }],
    ['tecla de três letras', 'porUnidade', { fjk: [3, 0, 200] }],
  ])('sessão com %s: só ela fica de fora', (_nome, campo, valor) => {
    const estranha = { ...sessao(), [campo]: valor }
    const texto = JSON.stringify({
      ...BASE,
      sessoes: [sessao(), estranha, sessao({ dia: '2026-12-20' })],
    })
    const leitura = lerProgresso(texto)
    expect(leitura.tipo).toBe('ok')
    if (leitura.tipo !== 'ok') return
    expect(leitura.progresso.sessoes).toEqual([sessao(), sessao({ dia: '2026-12-20' })])
    expect(leitura.progresso.aluno).toEqual(BASE.aluno)
  })
})

describe('deChavesAntigas (antes da H17)', () => {
  it('junta as duas chaves soltas no formato novo', () => {
    expect(deChavesAntigas('visto', 'concluido')).toEqual({
      ...progressoVazio(),
      comeco: { papoRetoVisto: true, modulo0Concluido: true },
      mudancas: 1,
    })
  })

  it('uma não depende da outra', () => {
    expect(deChavesAntigas('visto', null)?.comeco).toEqual({
      papoRetoVisto: true,
      modulo0Concluido: false,
    })
    expect(deChavesAntigas(null, 'concluido')?.comeco).toEqual({
      papoRetoVisto: false,
      modulo0Concluido: true,
    })
  })

  it('nenhuma feita, ou com valor estranho: não tem o que trazer', () => {
    expect(deChavesAntigas(null, null)).toBeNull()
    expect(deChavesAntigas('sim', 'true')).toBeNull()
  })
})

describe('resumirSessao', () => {
  const resultado: ResultadoSessao = {
    caracteres: 150,
    acertos: 145,
    erros: 5,
    precisao: 145 / 150,
    ppm: 12.345678,
    taxaHesitacao: 0.123456,
    duracaoMs: 1500.4,
    porUnidade: { f: { tentativas: 30, erros: 1, tempoMedioMs: 410.26 } },
    etapaId: 'asdf',
    tipo: 'treino',
    qualificou: false,
    motivos: [],
    avancou: false,
    progresso: null,
    porTecla: [],
    transicoesLentas: [],
    paraRecuperar: ['f'],
  }

  it('guarda os campos da tabela sessao, arredondados como no banco, e nada tecla por tecla', () => {
    const fim = new Date('2026-12-19T22:00:00.000Z')
    const extras = {
      fim,
      dia: '2026-12-19',
      metaMin: 6,
      nivelAjuda: 2,
      usouAjuda: false,
      mudanca: 5,
    } as const
    expect(resumirSessao(resultado, extras)).toEqual({
      codigo: expect.stringMatching(/^[0-9a-f-]{36}$/),
      mudanca: 5,
      tipo: 'treino',
      etapaId: 'asdf',
      iniciadaEm: '2026-12-19T21:59:58.500Z', // o fim menos a duração
      dia: '2026-12-19',
      nivelAjuda: 2,
      usouAjuda: false,
      caracteres: 150,
      acertos: 145,
      erros: 5,
      ppm: 12.3,
      precisao: 0.9667,
      taxaHesitacao: 0.1235,
      duracaoMs: 1500,
      metaMin: 6,
      qualificou: false,
      teclaFraca: true, // só que sobrou, nunca qual
      dedoCerto: null, // a pergunta vem depois do teste
      jogo: null,
      pontos: null,
      formato: null,
      porUnidade: { f: [30, 1, 410.3] }, // só a soma da sessão: nunca a ordem do que foi digitado
    })
  })

  it('a partida leva o nome do jogo e os pontos', () => {
    const resumo = resumirSessao(
      { ...resultado, tipo: 'jogo' },
      {
        fim: new Date(),
        dia: '2026-12-19',
        metaMin: 5,
        nivelAjuda: 4,
        usouAjuda: false,
        mudanca: 1,
        jogo: { id: 'caca-letras', pontos: 0 },
      },
    )
    expect(resumo).toMatchObject({ tipo: 'jogo', jogo: 'caca-letras', pontos: 0 }) // zero é ponto
  })

  it('sem tecla para recuperar, não sobrou fraca', () => {
    const extras = {
      fim: new Date(),
      dia: '2026-12-19',
      metaMin: 5,
      nivelAjuda: 1,
      usouAjuda: false,
      mudanca: 1,
    } as const
    expect(resumirSessao({ ...resultado, paraRecuperar: [] }, extras).teclaFraca).toBe(false)
  })

  it('o resumo é aceito na leitura', () => {
    const resumo = resumirSessao(resultado, {
      fim: new Date(),
      dia: '2026-12-19',
      metaMin: 5,
      nivelAjuda: 1,
      usouAjuda: false,
      mudanca: 1,
    })
    const texto = JSON.stringify({ ...BASE, sessoes: [resumo] })
    expect(lerProgresso(texto)).toMatchObject({
      tipo: 'ok',
      progresso: { ...BASE, sessoes: [resumo] },
    })
  })
})
