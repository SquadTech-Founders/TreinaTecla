import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { createPinia, setActivePinia } from 'pinia'
import {
  progressoSalvo,
  REPROVADO_COM_FRACA,
  salvarProgresso,
  TESTE_REPROVADO,
} from '@/__tests__/progresso'
import { criarEstado } from '@/motor'
import { CTX, digitar, estadoTreinado, treinada } from '@/motor/__tests__/dados'
import {
  CHAVE_COPIA,
  CHAVE_PROGRESSO,
  CHAVES_ANTIGAS,
  progressoVazio,
  VERSAO_PROGRESSO,
  type SessaoSalva,
} from '@/progresso/formato'
import { useProgressoStore } from '../progresso'

beforeEach(() => {
  localStorage.clear()
  setActivePinia(createPinia())
})
afterEach(() => {
  vi.restoreAllMocks()
  vi.useRealTimers()
})

/** Fechou e abriu o navegador: o Pinia começa do zero, o localStorage continua. */
function abrirDeNovo() {
  setActivePinia(createPinia())
  return useProgressoStore()
}

/** Uma rodada de treino do módulo 1, digitada sem errar. */
function treinar(progresso = useProgressoStore(), texto = 'asdf fdsa sad') {
  return progresso.salvarSessao(CTX, digitar(texto), { tipo: 'treino', nivelAjuda: 1 })
}

/** O navegador não deixa mexer no localStorage (configuração de privacidade, por exemplo). */
function bloquear(metodo: 'getItem' | 'setItem') {
  return vi.spyOn(Storage.prototype, metodo).mockImplementation(() => {
    throw new DOMException('localStorage bloqueado', 'SecurityError')
  })
}

/** O aviso que o navegador manda para as OUTRAS abas quando uma delas grava. */
function avisarOutraAba(key: string | null = CHAVE_PROGRESSO) {
  window.dispatchEvent(new StorageEvent('storage', { key }))
}

describe('store do progresso: abrir e salvar', () => {
  it('na primeira visita, nada foi feito, e nada é gravado só por abrir', () => {
    const progresso = useProgressoStore()
    expect(progresso.papoRetoVisto).toBe(false)
    expect(progresso.modulo0Concluido).toBe(false)
    expect(progresso.aluno).toEqual(criarEstado())
    expect(progresso.sessoes).toEqual([])
    expect(progresso.situacao).toBe('ok')
    expect(localStorage.length).toBe(0)
  })

  it('guarda o papo reto e o Módulo 0, e eles voltam na próxima visita', () => {
    useProgressoStore().marcarPapoReto()
    useProgressoStore().concluirModulo0()
    expect(progressoSalvo()?.comeco).toEqual({ papoRetoVisto: true, modulo0Concluido: true })

    const progresso = abrirDeNovo()
    expect(progresso.papoRetoVisto).toBe(true)
    expect(progresso.modulo0Concluido).toBe(true)
  })

  it('um não depende do outro', () => {
    useProgressoStore().concluirModulo0()
    expect(abrirDeNovo().papoRetoVisto).toBe(false)
  })

  it('critério da H17: fechar e abrir o navegador mantém o progresso do motor', () => {
    const resultado = treinar()
    expect(resultado.tipo).toBe('treino')
    expect(resultado.qualificou).toBe(false) // treino nunca aprova (DEC-010)
    const antes = useProgressoStore().aluno
    expect(antes.unidades.a?.tentativas).toBe(3)

    const progresso = abrirDeNovo()
    expect(progresso.aluno).toEqual(antes)
    expect(progresso.sessoes).toHaveLength(1)
    expect(progresso.sessoes[0]).toMatchObject({
      tipo: 'treino',
      etapaId: 'asdf',
      nivelAjuda: 1,
      usouAjuda: false,
      caracteres: 13,
      acertos: 13,
      erros: 0,
      precisao: 1,
      qualificou: false,
    })
  })

  it('cada sessão entra por cima da anterior, e o histórico cresce', () => {
    treinar()
    treinar()
    const salvo = progressoSalvo()
    expect(salvo?.sessoes).toHaveLength(2)
    expect(salvo?.aluno.unidades.a?.tentativas).toBe(6)
  })
})

describe('store do progresso: o dia e as rodadas de hoje', () => {
  /** Muda só o relógio (Date): o resto do tempo continua de verdade. */
  function agora(data: Date) {
    vi.useFakeTimers({ toFake: ['Date'] })
    vi.setSystemTime(data)
  }

  it('a sessão das 3h30 conta para o dia anterior: o dia vira às 4h (RN16)', () => {
    agora(new Date(2026, 11, 20, 3, 30))
    treinar()
    agora(new Date(2026, 11, 20, 4, 30))
    treinar()

    const progresso = useProgressoStore()
    expect(progresso.sessoes.map((sessao) => sessao.dia)).toEqual(['2026-12-19', '2026-12-20'])
    expect(progresso.treinosNoDia('asdf', '2026-12-19')).toBe(1)
    expect(progresso.treinosNoDia('asdf', '2026-12-20')).toBe(1)
  })

  it('o começo é o fim menos a duração da rodada', () => {
    agora(new Date('2026-12-19T22:00:00.000Z'))
    treinar(useProgressoStore(), 'asdf') // 4 teclas, 200 ms entre uma e outra: 600 ms
    expect(useProgressoStore().sessoes[0]?.iniciadaEm).toBe('2026-12-19T21:59:59.400Z')
  })

  it('treinosNoDia conta só os treinos daquele módulo, naquele dia', () => {
    const sessao = (mudancas: Partial<SessaoSalva>): SessaoSalva => ({
      tipo: 'treino',
      etapaId: 'asdf',
      iniciadaEm: '2026-12-19T21:57:00.000Z',
      dia: '2026-12-19',
      nivelAjuda: 1,
      usouAjuda: false,
      caracteres: 150,
      acertos: 150,
      erros: 0,
      ppm: 10,
      precisao: 1,
      taxaHesitacao: 0,
      duracaoMs: 180_000,
      qualificou: false,
      teclaFraca: false,
      dedoCerto: null,
      ...mudancas,
    })
    salvarProgresso({
      sessoes: [
        sessao({}),
        sessao({}),
        sessao({ tipo: 'teste' }),
        sessao({ tipo: 'recuperacao' }),
        sessao({ etapaId: 'jklc' }),
        sessao({ dia: '2026-12-18' }),
      ],
    })
    const progresso = useProgressoStore()
    expect(progresso.treinosNoDia('asdf', '2026-12-19')).toBe(2)
    expect(progresso.treinosNoDia('jklc', '2026-12-19')).toBe(1)
    expect(progresso.treinosNoDia('asdf', '2026-12-20')).toBe(0)
  })
})

describe('store do progresso: "você usou o dedo certo?"', () => {
  const respostas = () => progressoSalvo()?.sessoes.map((sessao) => sessao.dedoCerto)
  const TREINO = { ...TESTE_REPROVADO, tipo: 'treino' as const }
  const OUTRO_TESTE = { ...TESTE_REPROVADO, iniciadaEm: '2026-12-22T22:00:00.000Z' }

  it('guarda a resposta só naquele teste, e dá para trocar', () => {
    salvarProgresso({ sessoes: [TREINO, TESTE_REPROVADO, OUTRO_TESTE] })
    const progresso = useProgressoStore()
    progresso.responderDedo(TESTE_REPROVADO.iniciadaEm, 'as-vezes')
    expect(respostas()).toEqual([null, 'as-vezes', null])
    progresso.responderDedo(TESTE_REPROVADO.iniciadaEm, 'sim')
    expect(respostas()).toEqual([null, 'sim', null])
  })

  it('só registra: a nota e as médias das teclas não mudam', () => {
    salvarProgresso({ aluno: estadoTreinado(0), sessoes: [TESTE_REPROVADO] })
    useProgressoStore().responderDedo(TESTE_REPROVADO.iniciadaEm, 'nao-reparei')
    expect(progressoSalvo()?.aluno).toEqual(estadoTreinado(0))
    expect(progressoSalvo()?.sessoes).toEqual([{ ...TESTE_REPROVADO, dedoCerto: 'nao-reparei' }])
  })

  it('outra aba salvou uma rodada enquanto a pergunta tava na tela: ela não some', () => {
    salvarProgresso({ sessoes: [TESTE_REPROVADO] })
    const progresso = useProgressoStore()
    salvarProgresso({ sessoes: [TESTE_REPROVADO, TREINO] })
    progresso.responderDedo(TESTE_REPROVADO.iniciadaEm, 'sim')
    expect(respostas()).toEqual(['sim', null])
  })
})

describe('store do progresso: quem usou o app antes da H17', () => {
  it('traz o papo reto e o Módulo 0 das chaves antigas, grava no formato novo e apaga as antigas', () => {
    localStorage.setItem(CHAVES_ANTIGAS.papoReto, 'visto')
    localStorage.setItem(CHAVES_ANTIGAS.modulo0, 'concluido')

    const progresso = useProgressoStore()
    expect(progresso.papoRetoVisto).toBe(true)
    expect(progresso.modulo0Concluido).toBe(true)
    expect(progressoSalvo()?.comeco).toEqual({ papoRetoVisto: true, modulo0Concluido: true })
    expect(localStorage.getItem(CHAVES_ANTIGAS.papoReto)).toBeNull()
    expect(localStorage.getItem(CHAVES_ANTIGAS.modulo0)).toBeNull()
  })

  it('valor estranho na chave antiga é ignorado', () => {
    localStorage.setItem(CHAVES_ANTIGAS.papoReto, 'sim')
    localStorage.setItem(CHAVES_ANTIGAS.modulo0, 'true')
    const progresso = useProgressoStore()
    expect(progresso.papoRetoVisto).toBe(false)
    expect(progresso.modulo0Concluido).toBe(false)
    expect(localStorage.getItem(CHAVE_PROGRESSO)).toBeNull()
  })

  it('com o formato novo salvo, as chaves antigas não mandam mais', () => {
    salvarProgresso()
    localStorage.setItem(CHAVES_ANTIGAS.papoReto, 'visto')
    expect(useProgressoStore().papoRetoVisto).toBe(false)
  })
})

describe('store do progresso: quando dá problema', () => {
  it('progresso estragado: guarda uma cópia, começa do zero e avisa só desta vez', () => {
    localStorage.setItem(CHAVE_PROGRESSO, '{ isso não é JSON')
    const progresso = useProgressoStore()
    expect(progresso.recomecou).toBe(true)
    expect(progresso.situacao).toBe('ok')
    expect(progresso.aluno).toEqual(criarEstado())
    expect(localStorage.getItem(CHAVE_COPIA)).toBe('{ isso não é JSON')
    expect(progressoSalvo()).toEqual(progressoVazio()) // já gravou o novo

    expect(abrirDeNovo().recomecou).toBe(false)
  })

  it('versão mais nova (outra aba, app atualizado): usa só a memória e não grava por cima', () => {
    const novo = JSON.stringify({ versao: VERSAO_PROGRESSO + 1, aluno: 'formato do futuro' })
    localStorage.setItem(CHAVE_PROGRESSO, novo)

    const progresso = useProgressoStore()
    expect(progresso.situacao).toBe('versao-nova')
    progresso.marcarPapoReto()
    const resultado = treinar(progresso)

    expect(progresso.papoRetoVisto).toBe(true) // a tela continua funcionando
    expect(resultado.caracteres).toBe(13)
    expect(progresso.sessoes).toHaveLength(1)
    expect(localStorage.getItem(CHAVE_PROGRESSO)).toBe(novo) // intacto
  })

  it('navegador que bloqueia o localStorage: não quebra, e vale até fechar a aba', () => {
    bloquear('getItem')
    bloquear('setItem')
    const progresso = useProgressoStore()
    expect(progresso.situacao).toBe('bloqueado')

    progresso.marcarPapoReto()
    progresso.concluirModulo0()
    treinar(progresso)
    expect(progresso.papoRetoVisto).toBe(true)
    expect(progresso.modulo0Concluido).toBe(true)
    expect(progresso.sessoes).toHaveLength(1)
    expect(progresso.situacao).toBe('bloqueado')
  })

  it('sem espaço para gravar: a memória não se perde, e grava tudo quando voltar a dar', () => {
    const semEspaco = vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new DOMException('cheio', 'QuotaExceededError')
    })
    const progresso = useProgressoStore()
    progresso.marcarPapoReto()
    treinar(progresso)
    expect(progresso.situacao).toBe('bloqueado')
    expect(progresso.papoRetoVisto).toBe(true)

    semEspaco.mockRestore()
    progresso.concluirModulo0() // a memória manda: o vazio do localStorage não apaga nada
    expect(progresso.situacao).toBe('ok')
    const salvo = progressoSalvo()
    expect(salvo?.comeco).toEqual({ papoRetoVisto: true, modulo0Concluido: true })
    expect(salvo?.sessoes).toHaveLength(1)
  })
})

describe('store do progresso: duas abas abertas', () => {
  it('uma rodada nunca apaga a da outra aba', () => {
    const abaA = useProgressoStore(createPinia())
    const abaB = useProgressoStore(createPinia()) // abriu antes de a aba A treinar
    treinar(abaA)
    treinar(abaB)

    const salvo = progressoSalvo()
    expect(salvo?.sessoes).toHaveLength(2)
    expect(salvo?.aluno.unidades.a?.tentativas).toBe(6)
    expect(abaB.aluno).toEqual(salvo?.aluno)
  })

  it('quando a outra aba grava, esta fica sabendo na hora', () => {
    const abaA = useProgressoStore(createPinia())
    const abaB = useProgressoStore(createPinia())
    abaA.concluirModulo0()
    expect(abaB.modulo0Concluido).toBe(false) // o navegador ainda não avisou

    avisarOutraAba()
    expect(abaB.modulo0Concluido).toBe(true)
  })

  it('a outra aba limpou os dados do site: esta recomeça também', () => {
    const abaB = useProgressoStore()
    abaB.marcarPapoReto()
    localStorage.clear()
    avisarOutraAba(null)
    expect(abaB.papoRetoVisto).toBe(false)
  })

  it('a outra aba gravou uma versão mais nova: esta para de gravar', () => {
    const abaB = useProgressoStore()
    const novo = JSON.stringify({ versao: VERSAO_PROGRESSO + 1 })
    localStorage.setItem(CHAVE_PROGRESSO, novo)
    avisarOutraAba()
    expect(abaB.situacao).toBe('versao-nova')

    abaB.marcarPapoReto()
    expect(localStorage.getItem(CHAVE_PROGRESSO)).toBe(novo)
  })

  it('aviso de outra chave não muda nada', () => {
    const abaB = useProgressoStore()
    salvarProgresso({ comeco: { papoRetoVisto: true } })
    avisarOutraAba('treinatecla.tema')
    expect(abaB.papoRetoVisto).toBe(false)
  })

  it('store desligada não escuta mais as outras abas', () => {
    const abaB = useProgressoStore()
    abaB.$dispose()
    salvarProgresso({ comeco: { papoRetoVisto: true } })
    avisarOutraAba()
    expect(abaB.papoRetoVisto).toBe(false)
  })
})

describe('store do progresso: aula e teste (H12a)', () => {
  it('guarda até onde a aula foi, e rever não apaga nada', () => {
    useProgressoStore().salvarParteDaAula('asdf', 4, false)
    expect(abrirDeNovo().aulas).toEqual({ asdf: { partesFeitas: 4, concluida: false } })

    useProgressoStore().salvarParteDaAula('asdf', 9, true)
    useProgressoStore().salvarParteDaAula('asdf', 1, false) // está revendo o começo
    expect(abrirDeNovo().aulas).toEqual({ asdf: { partesFeitas: 9, concluida: true } })
  })

  it('passou: o próximo teste já fica liberado', () => {
    salvarProgresso({ aluno: estadoTreinado(0) })
    const progresso = useProgressoStore()
    const resultado = progresso.salvarSessao(CTX, digitar('asdf '.repeat(40)), {
      tipo: 'teste',
      nivelAjuda: 3,
    })
    expect(resultado.qualificou).toBe(true)
    expect(progresso.caminhoDeVolta(CTX, 0)).toEqual([])
  })

  it('outra aba fechou o módulo no meio do teste: ele não vale para o módulo seguinte', () => {
    const progresso = useProgressoStore()
    salvarProgresso({ aluno: estadoTreinado(1) })
    const resultado = progresso.salvarSessao(CTX, digitar('asdf '.repeat(40)), {
      tipo: 'teste',
      nivelAjuda: 4,
      indice: 0,
    })
    expect(resultado).toMatchObject({ tipo: 'treino', etapaId: 'asdf', qualificou: false })
    expect(progresso.aluno.etapaAtual).toBe(1)
    expect(progresso.aluno.etapas.jklc?.sessoesQualificadas ?? []).toEqual([])
  })
})

describe('store do progresso: o caminho de volta pro teste (H16)', () => {
  /** Quem já treinou o módulo 1, com a média do S em 90%: fraca, mas quase lá. */
  function comSFraco(sessoes: SessaoSalva[] = []) {
    const aluno = estadoTreinado(0)
    aluno.unidades.s = treinada({ precisao: 0.9 })
    salvarProgresso({ aluno, sessoes })
    return abrirDeNovo()
  }
  const digitarNo = (
    progresso: ReturnType<typeof useProgressoStore>,
    tipo: 'treino' | 'teste' | 'recuperacao',
    texto: string,
  ) => progresso.salvarSessao(CTX, digitar(texto), { tipo, nivelAjuda: 1, indice: 0 })
  /** Um treino sem S: a média dele não sai do lugar. */
  const SEM_S = 'fada fad '
  /** Um treino que leva o S de 90% para mais de 95%. */
  const COM_S = 'asa '.repeat(30)
  /** Uma rodada em que o S sai errado cinco vezes, e a média dele cai da meta. */
  function errarOS(progresso: ReturnType<typeof useProgressoStore>) {
    const eventos = digitar('sasasasas').flatMap((e) =>
      e.esperado === 's' ? [{ ...e, digitado: 'x', t: e.t - 50 }, e] : [e],
    )
    progresso.salvarSessao(CTX, eventos, { tipo: 'treino', nivelAjuda: 1, indice: 0 })
  }

  it('sem teste ainda, ou só com treino, não falta nada', () => {
    const progresso = comSFraco()
    expect(progresso.caminhoDeVolta(CTX, 0)).toEqual([])
    digitarNo(progresso, 'treino', SEM_S)
    expect(progresso.caminhoDeVolta(CTX, 0)).toEqual([])
  })

  it('reprovou com tecla fraca: treino, recuperação e aí o teste (DEC-034)', () => {
    const progresso = comSFraco()
    expect(digitarNo(progresso, 'teste', SEM_S).qualificou).toBe(false)
    expect(progresso.caminhoDeVolta(CTX, 0)).toEqual(['treino', 'recuperacao'])
    expect(progresso.caminhoDeVolta(CTX, 1)).toEqual([]) // é só do módulo do teste

    digitarNo(progresso, 'treino', SEM_S)
    expect(abrirDeNovo().caminhoDeVolta(CTX, 0)).toEqual(['recuperacao']) // e fica salvo
    // Outra rodada normal não troca a recuperação
    digitarNo(useProgressoStore(), 'treino', SEM_S)
    expect(useProgressoStore().caminhoDeVolta(CTX, 0)).toEqual(['recuperacao'])

    // A recuperação libera, mesmo que a tecla ainda não tenha chegado na meta
    digitarNo(useProgressoStore(), 'recuperacao', 'asa')
    expect(useProgressoStore().aluno.unidades.s!.precisao).toBeLessThan(0.95)
    expect(useProgressoStore().caminhoDeVolta(CTX, 0)).toEqual([])
  })

  it('a rodada já resolveu: o teste libera direto, e não tranca de novo se a tecla cair', () => {
    const progresso = comSFraco()
    digitarNo(progresso, 'teste', SEM_S)
    digitarNo(progresso, 'treino', COM_S)
    expect(progresso.caminhoDeVolta(CTX, 0)).toEqual([])

    errarOS(progresso)
    expect(progresso.sessoes[2]?.teclaFraca).toBe(true)
    expect(progresso.caminhoDeVolta(CTX, 0)).toEqual([])
  })

  it('reprovou sem tecla fraca: só a rodada, mesmo se uma tecla cair nela', () => {
    salvarProgresso({ aluno: estadoTreinado(0), sessoes: [TESTE_REPROVADO] })
    const progresso = abrirDeNovo()
    expect(progresso.caminhoDeVolta(CTX, 0)).toEqual(['treino'])
    errarOS(progresso)
    expect(progresso.sessoes[1]?.teclaFraca).toBe(true)
    expect(progresso.caminhoDeVolta(CTX, 0)).toEqual([])
  })

  it('a tecla ficou boa treinando outro módulo: não há mais o que recuperar', () => {
    const treino: SessaoSalva = { ...REPROVADO_COM_FRACA, tipo: 'treino' }
    salvarProgresso({ aluno: estadoTreinado(0), sessoes: [REPROVADO_COM_FRACA, treino] })
    expect(abrirDeNovo().caminhoDeVolta(CTX, 0)).toEqual([])
  })

  it('vale o último teste: reprovou de novo depois da recuperação, o caminho recomeça', () => {
    const progresso = comSFraco([
      REPROVADO_COM_FRACA,
      { ...REPROVADO_COM_FRACA, tipo: 'treino' },
      { ...REPROVADO_COM_FRACA, tipo: 'recuperacao' },
      REPROVADO_COM_FRACA,
    ])
    expect(progresso.caminhoDeVolta(CTX, 0)).toEqual(['treino', 'recuperacao'])
  })

  it('a recuperação mexe nas médias, nunca aprova e fica no histórico com o nome dela', () => {
    const progresso = comSFraco()
    const resultado = digitarNo(progresso, 'recuperacao', 'asdf '.repeat(40))
    expect(resultado).toMatchObject({ tipo: 'treino', qualificou: false, avancou: false })
    expect(progresso.aluno.unidades.s!.precisao).toBeGreaterThan(0.95)
    expect(progresso.aluno.etapas.asdf?.sessoesQualificadas ?? []).toEqual([])
    expect(progressoSalvo()?.sessoes[0]).toMatchObject({ tipo: 'recuperacao', etapaId: 'asdf' })
  })
})
