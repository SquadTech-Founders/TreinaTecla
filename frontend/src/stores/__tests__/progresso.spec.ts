import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { createPinia, setActivePinia } from 'pinia'
import {
  comRevisao,
  progressoSalvo,
  REPROVADO_COM_FRACA,
  salvarProgresso,
  TESTE_REPROVADO,
} from '@/__tests__/progresso'
import { criarEstado, diaDoAluno, type EstadoAluno } from '@/motor'
import { CTX, digitar, estadoTreinado, treinada } from '@/motor/__tests__/dados'
import {
  chaveDaGaveta,
  CHAVE_COPIA,
  CHAVE_PROGRESSO,
  CHAVES_ANTIGAS,
  novoCodigo,
  progressoVazio,
  VERSAO_PROGRESSO,
  type ProgressoSalvo,
  type SessaoSalva,
} from '@/progresso/formato'
import { CHAVE_DONO, useProgressoStore } from '../progresso'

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
      ...TESTE_REPROVADO,
      tipo: 'treino',
      dia: '2026-12-19',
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
    expect(progressoSalvo()?.sessoes).toEqual([
      { ...TESTE_REPROVADO, dedoCerto: 'nao-reparei', mudanca: 3 },
    ])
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
    tipo: 'treino' | 'teste' | 'recuperacao' | 'foco',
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

  it('o treino de uma tecla só (H21) mexe na média, mas não conta no caminho nem na rodada', () => {
    const progresso = comSFraco()
    digitarNo(progresso, 'teste', SEM_S)
    const antes = progresso.aluno.unidades.f!.tentativas
    digitarNo(progresso, 'foco', SEM_S)
    expect(progresso.aluno.unidades.f!.tentativas).toBeGreaterThan(antes)
    expect(progressoSalvo()?.sessoes[1]).toMatchObject({ tipo: 'foco', etapaId: 'asdf' })
    expect(progresso.caminhoDeVolta(CTX, 0)).toEqual(['treino', 'recuperacao'])
    expect(progresso.treinosNoDia('asdf', diaDoAluno(CTX))).toBe(0)
  })

  it.each([{ tipo: 'foco' }, { tipo: 'jogo', jogo: 'caca-letras', pontos: 10 }] as const)(
    '$tipo não tira a recuperação do caminho, mesmo se terminou sem tecla fraca',
    (extra) => {
      const progresso = comSFraco([
        REPROVADO_COM_FRACA,
        { ...REPROVADO_COM_FRACA, teclaFraca: false, ...extra },
      ])
      expect(progresso.caminhoDeVolta(CTX, 0)).toEqual(['treino', 'recuperacao'])
    },
  )

  it.each(['memoria-dos-dedos', 'dedo-mestre'])(
    'o treino em %s (H27) é uma rodada do dia, mas não é passo do caminho',
    (formato) => {
      const progresso = comSFraco([REPROVADO_COM_FRACA])
      progresso.salvarSessao(CTX, digitar(SEM_S), {
        tipo: 'treino',
        nivelAjuda: 1,
        indice: 0,
        formato,
      })
      expect(progressoSalvo()?.sessoes[1]).toMatchObject({ tipo: 'treino', formato })
      expect(progresso.formatosFeitos).toEqual([formato]) // o teste não entra na lista
      expect(progresso.caminhoDeVolta(CTX, 0)).toEqual(['treino', 'recuperacao'])
      expect(progresso.treinosNoDia('asdf', diaDoAluno(CTX))).toBe(1)
    },
  )

  /** Uma partida de letras soltas, uma por segundo. */
  const jogar = (progresso: ReturnType<typeof useProgressoStore>, pontos: number) =>
    progresso.salvarSessao(CTX, digitar('fsafds', 1000), {
      tipo: 'jogo',
      nivelAjuda: 4,
      indice: 0,
      jogo: { id: 'caca-letras', pontos },
      letrasSoltas: true,
    })

  it('a partida (H23) mexe na precisão das teclas e não no ritmo, e não é passo do caminho', () => {
    const progresso = comSFraco([REPROVADO_COM_FRACA])
    const antes = progresso.aluno.unidades
    expect(jogar(progresso, 60)).toMatchObject({ tipo: 'treino', qualificou: false })
    expect(progresso.aluno.unidades.s!.precisao).toBeGreaterThan(antes.s!.precisao)
    expect(progresso.aluno.unidades.f!.tentativas).toBe(antes.f!.tentativas + 2)
    // Uma letra por segundo é o ritmo de quem procura: não pode deixar a tecla "lenta"
    expect(progresso.aluno.unidades.f!.tempoMs).toBe(antes.f!.tempoMs)
    expect(progresso.aluno.unidades.fs).toBeUndefined()

    expect(progressoSalvo()?.sessoes[1]).toMatchObject({
      tipo: 'jogo',
      jogo: 'caca-letras',
      pontos: 60,
      etapaId: 'asdf',
      duracaoMs: 5000, // conta na meta do dia
    })
    expect(progresso.caminhoDeVolta(CTX, 0)).toEqual(['treino', 'recuperacao'])
    expect(progresso.treinosNoDia('asdf', diaDoAluno(CTX))).toBe(0)
  })

  it('jogar no lugar da recuperação não libera o teste', () => {
    const progresso = comSFraco([REPROVADO_COM_FRACA, { ...REPROVADO_COM_FRACA, tipo: 'treino' }])
    jogar(progresso, 60)
    expect(progresso.caminhoDeVolta(CTX, 0)).toEqual(['recuperacao'])
  })

  it('rever a aula (H36) também não é passo do caminho, nem treino', () => {
    const progresso = comSFraco([REPROVADO_COM_FRACA])
    progresso.salvarPraticaDaAula(CTX, digitar(SEM_S), { etapaId: 'asdf', nivelAjuda: 1 })
    expect(progresso.sessoes[1]).toMatchObject({ tipo: 'aula', teclaFraca: false })
    expect(progresso.caminhoDeVolta(CTX, 0)).toEqual(['treino', 'recuperacao'])
    expect(progresso.treinosEsperando).toBe(1) // só o teste
  })

  it('o foco e o jogo também não liberam a revisão que não passou', () => {
    const { aluno, aulas } = comRevisao({ nivel: 1, proxima: '2026-12-20', falhas: 1 })
    const revisao: SessaoSalva = { ...TESTE_REPROVADO, tipo: 'revisao', etapaId: 'linha_central' }
    const precisa = (...tipos: SessaoSalva['tipo'][]) => {
      const partida = { jogo: 'caca-letras', pontos: 10 }
      const sessoes = tipos.map((tipo) => ({
        ...revisao,
        ...(tipo === 'jogo' ? partida : {}),
        tipo,
      }))
      salvarProgresso({ aluno, aulas, sessoes })
      return abrirDeNovo().precisaTreinarParaRevisar('linha_central')
    }
    expect(precisa('revisao', 'foco')).toBe(true)
    expect(precisa('revisao', 'jogo')).toBe(true)
    expect(precisa('revisao', 'foco', 'treino')).toBe(false)
  })
})

describe('store do progresso: uma gaveta por dono (H19)', () => {
  const ANA = 7
  const BIA = 8

  it('entrou: passa a usar a da conta, e o progresso sem conta fica guardado', () => {
    const progresso = useProgressoStore()
    treinar(progresso)
    progresso.trocarDono(ANA)
    expect(progresso.dono).toBe(ANA)
    expect(progresso.sessoes).toHaveLength(0)
    treinar(progresso)
    treinar(progresso)
    expect(progressoSalvo()?.sessoes).toHaveLength(1)
    expect(progressoSalvo(ANA)?.sessoes).toHaveLength(2)
  })

  it('saiu: some da tela, e volta de onde parou quando entrar de novo', () => {
    const progresso = useProgressoStore()
    progresso.trocarDono(ANA)
    treinar(progresso)
    const daAna = progresso.aluno

    progresso.trocarDono(null)
    expect(progresso.sessoes).toHaveLength(0)
    expect(progresso.aluno).toEqual(criarEstado())

    progresso.trocarDono(ANA)
    expect(progresso.aluno).toEqual(daAna)
    expect(progresso.sessoes).toHaveLength(1)
  })

  it('duas contas no mesmo computador não se misturam', () => {
    const progresso = useProgressoStore()
    progresso.trocarDono(ANA)
    treinar(progresso)
    progresso.trocarDono(BIA)
    expect(progresso.sessoes).toHaveLength(0)
    progresso.concluirModulo0()
    expect(progressoSalvo(ANA)).toMatchObject({ comeco: { modulo0Concluido: false } })
    expect(progressoSalvo(BIA)?.sessoes).toHaveLength(0)
  })

  it('fechou e abriu o navegador: continua na gaveta da conta, mesmo se o login venceu', () => {
    useProgressoStore().trocarDono(ANA)
    treinar()
    const progresso = abrirDeNovo()
    expect(progresso.dono).toBe(ANA)
    expect(progresso.sessoes).toHaveLength(1)
  })

  it('entrou ou saiu em outra aba: esta troca de gaveta junto', () => {
    salvarProgresso({ sessoes: [TESTE_REPROVADO] }, ANA)
    const abaB = useProgressoStore()
    localStorage.setItem(CHAVE_DONO, String(ANA))
    avisarOutraAba(CHAVE_DONO)
    expect(abaB.dono).toBe(ANA)
    expect(abaB.sessoes).toHaveLength(1)

    localStorage.removeItem(CHAVE_DONO)
    avisarOutraAba(CHAVE_DONO)
    expect(abaB.dono).toBeNull()
    expect(abaB.sessoes).toHaveLength(0)
  })

  it.each(['abc', '0', '-3', '1.5', ''])(
    'dono estranho (%j): a gaveta de quem está sem conta',
    (id) => {
      localStorage.setItem(CHAVE_DONO, id)
      expect(useProgressoStore().dono).toBeNull()
    },
  )

  it('já leu o papo reto neste navegador: não precisa ler de novo só porque entrou', () => {
    const progresso = useProgressoStore()
    progresso.marcarPapoReto()
    progresso.trocarDono(ANA)
    expect(progresso.papoRetoVisto).toBe(true)
    expect(progresso.paraLevar).toBeNull() // e isso não vira pergunta
  })

  it('as palavras do último treino são de quem treinou', () => {
    const progresso = useProgressoStore()
    progresso.lembrarPalavras('asdf', ['asa'])
    progresso.trocarDono(ANA)
    expect(progresso.palavrasDoUltimoTreino('asdf')).toEqual([])
  })

  it('navegador que não deixa gravar: as gavetas valem na memória', () => {
    bloquear('getItem')
    bloquear('setItem')
    const progresso = useProgressoStore()
    treinar(progresso)
    progresso.trocarDono(ANA)
    expect(progresso.sessoes).toHaveLength(0)
    expect(progresso.paraLevar?.sessoes).toHaveLength(1)
    progresso.levarParaConta(CTX)
    expect(progresso.sessoes).toHaveLength(1)
    expect(progresso.paraLevar).toBeNull()
    progresso.trocarDono(null)
    expect(progresso.sessoes).toHaveLength(0)
  })
})

describe('store do progresso: sem espaço para gravar, com conta (H19)', () => {
  const ANA = 7

  it('sair não esconde nem apaga o que foi feito sem conta', () => {
    salvarProgresso({ sessoes: [TESTE_REPROVADO] })
    const progresso = useProgressoStore()
    progresso.trocarDono(ANA)
    bloquear('setItem')
    treinar(progresso)
    expect(progresso.situacao).toBe('bloqueado')

    progresso.trocarDono(null)
    expect(progresso.sessoes).toHaveLength(1)
    vi.restoreAllMocks() // liberou espaço
    treinar(progresso)
    expect(progressoSalvo()?.sessoes).toHaveLength(2)

    progresso.trocarDono(ANA) // o que não coube da Ana ainda está na memória desta aba
    expect(progresso.sessoes).toHaveLength(1)
  })

  it('voltou a caber: vale o que está salvo, e não a cópia velha da memória', () => {
    const progresso = useProgressoStore()
    progresso.trocarDono(ANA)
    bloquear('setItem')
    treinar(progresso)
    vi.restoreAllMocks()
    treinar(progresso)
    expect(progresso.situacao).toBe('ok')

    progresso.trocarDono(null)
    progresso.trocarDono(ANA)
    expect(progresso.sessoes).toHaveLength(2)
  })
})

describe('store do progresso: levar para a conta o que foi feito sem ela (DEC-265)', () => {
  const ANA = 7

  it('sem conta, não há o que perguntar', () => {
    treinar()
    expect(abrirDeNovo().paraLevar).toBeNull()
  })

  it.each([
    ['um treino', { sessoes: [TESTE_REPROVADO] }],
    ['uma parte da aula', { aulas: { asdf: { partesFeitas: 1, concluida: false } } }],
    ['o Módulo 0', { comeco: { modulo0Concluido: true } }],
  ])('entrou, e tem %s sem conta: pergunta', (_nome, feito) => {
    salvarProgresso(feito)
    const progresso = useProgressoStore()
    progresso.trocarDono(ANA)
    expect(progresso.paraLevar).toMatchObject(feito)
  })

  it('"são meus": vão para a gaveta da conta, falta mandar, e a sem conta fica vazia', () => {
    salvarProgresso({ sessoes: [TESTE_REPROVADO], aluno: estadoTreinado(1) })
    salvarProgresso({ sessoes: [], mudancas: 2, enviadas: 2 }, ANA)
    const progresso = useProgressoStore()
    progresso.trocarDono(ANA)
    expect(progresso.faltaEnviar).toBe(false)

    progresso.levarParaConta(CTX)
    expect(progresso.aluno.etapaAtual).toBe(1)
    expect(progresso.sessoes).toHaveLength(1)
    expect(progresso.treinosEsperando).toBe(1)
    expect(progresso.paraLevar).toBeNull()
    expect(progressoSalvo()).toBeNull()
    expect(progressoSalvo(ANA)?.sessoes).toHaveLength(1)
  })

  it('um teste aprovado sem conta mais um da conta completam o módulo', () => {
    const aprovado = { ...TESTE_REPROVADO, qualificou: true }
    const aluno = {
      ...estadoTreinado(0),
      etapas: {
        asdf: {
          status: 'em_treino' as const,
          sessoesQualificadas: ['2026-12-22'],
          dominadaEm: null,
          revisao: null,
        },
      },
    }
    salvarProgresso({ sessoes: [aprovado], aluno })
    salvarProgresso({ sessoes: [{ ...aprovado, codigo: novoCodigo() }], aluno }, ANA)
    const progresso = useProgressoStore()
    progresso.trocarDono(ANA)
    expect(progresso.aluno.etapaAtual).toBe(0)
    progresso.levarParaConta(CTX)
    expect(progresso.aluno.etapaAtual).toBe(1)
    expect(progresso.aluno.etapas.asdf?.status).toBe('dominada')
  })

  it('"não são meus": não pergunta mais, até alguém treinar sem conta de novo', () => {
    salvarProgresso({ sessoes: [TESTE_REPROVADO] })
    const progresso = useProgressoStore()
    progresso.trocarDono(ANA)
    progresso.recusarSemConta()
    expect(progresso.paraLevar).toBeNull()
    expect(progresso.sessoes).toHaveLength(0)

    progresso.trocarDono(null)
    expect(progresso.sessoes).toHaveLength(1) // continuam com quem está sem conta
    progresso.trocarDono(ANA)
    expect(progresso.paraLevar).toBeNull()

    progresso.trocarDono(null)
    treinar(progresso)
    progresso.trocarDono(ANA)
    expect(progresso.paraLevar?.sessoes).toHaveLength(2)
  })

  it('não coube na gaveta da conta: a sem conta não é apagada', () => {
    salvarProgresso({ sessoes: [TESTE_REPROVADO] })
    const progresso = useProgressoStore()
    progresso.trocarDono(ANA)
    bloquear('setItem')
    progresso.levarParaConta(CTX)
    vi.restoreAllMocks()
    expect(progresso.sessoes).toHaveLength(1)
    expect(progressoSalvo()?.sessoes).toHaveLength(1)
    expect(progresso.paraLevar).toBeNull() // já respondeu: não pergunta de novo nesta aba
  })

  it('a outra aba já respondeu: esta não leva duas vezes', () => {
    salvarProgresso({ sessoes: [TESTE_REPROVADO] })
    const abaA = useProgressoStore(createPinia())
    const abaB = useProgressoStore(createPinia())
    abaA.trocarDono(ANA)
    abaB.trocarDono(ANA)
    abaA.levarParaConta(CTX)
    abaB.levarParaConta(CTX)
    abaB.recusarSemConta()
    expect(progressoSalvo(ANA)?.sessoes).toHaveLength(1)
  })

  it('progresso de uma versão antiga: os códigos sorteados na conversão não mudam mais', () => {
    const { codigo: _c, mudanca: _m, porUnidade: _p, ...sessaoAntiga } = TESTE_REPROVADO
    const { mudancas: _x, enviadas: _e, recusou: _r, ...semEnvio } = progressoVazio()
    localStorage.setItem(
      CHAVE_PROGRESSO,
      JSON.stringify({ ...semEnvio, versao: 5, sessoes: [sessaoAntiga] }),
    )
    const progresso = useProgressoStore()
    const codigo = progressoSalvo()?.sessoes[0]?.codigo
    expect(progresso.sessoes[0]?.codigo).toBe(codigo)
    progresso.trocarDono(ANA)
    progresso.levarParaConta(CTX)
    expect(progresso.sessoes[0]?.codigo).toBe(codigo)
  })
})

describe('store do progresso: o que falta mandar para a conta', () => {
  const ANA = 7

  it('cada mudança conta, e o envio leva até a última', () => {
    salvarProgresso({ mudancas: 0 }, ANA) // já conversou com a conta
    const progresso = useProgressoStore()
    progresso.trocarDono(ANA)
    expect(progresso.montarEnvio()).toBeNull()
    treinar(progresso)
    progresso.salvarParteDaAula('asdf', 1, false)
    expect(progresso.treinosEsperando).toBe(1)
    expect(progresso.montarEnvio()).toMatchObject({
      ate: 2,
      corpo: { sessoes: [{ tipo: 'treino' }] },
    })
  })

  it('a conta recebeu: nada falta, e o tecla por tecla da sessão sai do navegador', () => {
    const progresso = useProgressoStore()
    progresso.trocarDono(ANA)
    treinar(progresso)
    expect(progresso.sessoes[0]?.porUnidade?.a?.[0]).toBe(3)
    expect(progresso.marcarEnviado(ANA, 1)).toBe(true)
    expect(progresso.faltaEnviar).toBe(false)
    expect(progresso.treinosEsperando).toBe(0)
    expect(progressoSalvo(ANA)?.sessoes[0]?.porUnidade).toBeNull()
  })

  it('terminou outra sessão enquanto o pedido viajava: ela continua faltando', () => {
    salvarProgresso({ mudancas: 0 }, ANA)
    const progresso = useProgressoStore()
    progresso.trocarDono(ANA)
    treinar(progresso)
    const envio = progresso.montarEnvio()!
    treinar(progresso)
    progresso.marcarEnviado(ANA, envio.ate)
    expect(progresso.treinosEsperando).toBe(1)
    expect(progresso.montarEnvio()?.corpo.sessoes[0]?.codigo).toBe(progresso.sessoes[1]?.codigo)
  })

  it('a resposta do dedo chega depois da sessão: ela vai outra vez, com o mesmo código', () => {
    salvarProgresso({ sessoes: [TESTE_REPROVADO], mudancas: 1, enviadas: 1 }, ANA)
    const progresso = useProgressoStore()
    progresso.trocarDono(ANA)
    progresso.responderDedo(TESTE_REPROVADO.iniciadaEm, 'sim')
    expect(progresso.montarEnvio()?.corpo.sessoes).toMatchObject([
      { codigo: TESTE_REPROVADO.codigo, dedoCerto: 'sim' },
    ])
  })

  it('a pessoa saiu, ou alguém limpou tudo, enquanto o pedido viajava: não anota nada', () => {
    const progresso = useProgressoStore()
    progresso.trocarDono(ANA)
    treinar(progresso)
    progresso.trocarDono(null)
    expect(progresso.marcarEnviado(ANA, 1)).toBe(false)
    expect(progressoSalvo(ANA)?.enviadas).toBe(0)

    progresso.trocarDono(ANA)
    localStorage.removeItem(chaveDaGaveta(ANA))
    expect(progresso.marcarEnviado(ANA, 1)).toBe(false)
  })

  it('outra pessoa entrou enquanto o pedido viajava: o que falta dela continua faltando', () => {
    const BIA = 8
    const progresso = useProgressoStore()
    progresso.trocarDono(ANA)
    treinar(progresso)
    progresso.trocarDono(BIA)
    treinar(progresso)
    expect(progresso.marcarEnviado(ANA, 1)).toBe(false)
    expect(progresso.treinosEsperando).toBe(1)
  })
})

describe('store do progresso: sair da conta (H20)', () => {
  const ANA = 7
  const gaveta = () => localStorage.getItem(chaveDaGaveta(ANA))

  /** A Ana logada, com um treino, e a conta já com tudo (ou não). */
  function anaTreinou({ guardou }: { guardou: boolean }) {
    const progresso = useProgressoStore()
    progresso.trocarDono(ANA)
    treinar(progresso)
    if (guardou) progresso.marcarEnviado(ANA, 1)
    return progresso
  }

  it('tudo guardado na conta: não sobra cópia neste navegador', () => {
    const progresso = anaTreinou({ guardou: true })
    progresso.sairDaConta()
    expect(progresso.dono).toBeNull()
    expect(progresso.sessoes).toHaveLength(0)
    expect({ ...localStorage }).toEqual({})
  })

  it('falta mandar alguma coisa: a cópia é a única, e fica', () => {
    const progresso = anaTreinou({ guardou: false })
    progresso.sairDaConta()
    expect(progresso.sessoes).toHaveLength(0)
    expect(progressoSalvo(ANA)?.sessoes).toHaveLength(1)
  })

  it('outra aba terminou um treino que ainda não subiu: a cópia também fica', () => {
    const progresso = anaTreinou({ guardou: true })
    treinar(useProgressoStore(createPinia())) // a outra aba; o navegador ainda não avisou esta
    progresso.sairDaConta()
    expect(progressoSalvo(ANA)?.sessoes).toHaveLength(2)
  })

  it('o progresso de quem está sem conta não é tocado', () => {
    treinar()
    const progresso = anaTreinou({ guardou: true })
    progresso.sairDaConta()
    expect(progresso.sessoes).toHaveLength(1)
    expect(progressoSalvo()?.sessoes).toHaveLength(1)
  })

  it('o "não são meus" fica, sem nada do progresso: a pergunta não volta a cada entrada', () => {
    treinar()
    const progresso = anaTreinou({ guardou: true })
    progresso.recusarSemConta()
    progresso.sairDaConta()
    expect(progressoSalvo(ANA)).toEqual({ ...progressoVazio(), recusou: 1 })

    progresso.trocarDono(ANA)
    expect(progresso.vazio).toBe(true)
    expect(progresso.paraLevar).toBeNull()
  })

  it('sem conta, nunca apaga nada', () => {
    salvarProgresso({ sessoes: [TESTE_REPROVADO], mudancas: 1, enviadas: 1 })
    useProgressoStore().sairDaConta()
    expect(progressoSalvo()?.sessoes).toHaveLength(1)
  })

  it('gravado por uma versão mais nova do app, em outra aba: não apaga o que não sabe ler', () => {
    const progresso = anaTreinou({ guardou: true })
    const novo = JSON.stringify({ versao: VERSAO_PROGRESSO + 1 })
    localStorage.setItem(chaveDaGaveta(ANA), novo)
    progresso.sairDaConta()
    expect(gaveta()).toBe(novo)
  })

  it('navegador sem espaço: o que a conta já tem sai da memória também', () => {
    const progresso = useProgressoStore()
    progresso.trocarDono(ANA)
    bloquear('setItem')
    treinar(progresso)
    progresso.marcarEnviado(ANA, 1)
    progresso.sairDaConta()
    progresso.trocarDono(ANA)
    expect(progresso.sessoes).toHaveLength(0)
    expect(gaveta()).toBeNull()
  })

  it('navegador que não deixa nem apagar: sai do mesmo jeito', () => {
    const progresso = anaTreinou({ guardou: true })
    vi.spyOn(Storage.prototype, 'removeItem').mockImplementation(() => {
      throw new DOMException('localStorage bloqueado', 'SecurityError')
    })
    progresso.sairDaConta()
    expect(progresso.dono).toBeNull()
    expect(progresso.sessoes).toHaveLength(0)
  })
})

describe('store do progresso: esquecer a conta (H29)', () => {
  const ANA = 7

  it('apaga também o que está só na memória e a cópia do que estava estragado', () => {
    localStorage.setItem(CHAVE_COPIA, 'lixo')
    const progresso = useProgressoStore()
    progresso.trocarDono(ANA)
    bloquear('setItem')
    treinar(progresso)
    progresso.esquecerConta(ANA)
    expect(progresso.dono).toBeNull()
    expect(localStorage.getItem(CHAVE_COPIA)).toBeNull()
    progresso.trocarDono(ANA)
    expect(progresso.sessoes).toHaveLength(0)
  })

  it('outra aba gravou num formato mais novo: a gaveta sai do mesmo jeito', () => {
    const chave = 'treinatecla.progresso.conta-7'
    const progresso = useProgressoStore()
    progresso.trocarDono(ANA)
    localStorage.setItem(chave, JSON.stringify({ versao: 999 }))
    progresso.marcarPapoReto()
    expect(progresso.situacao).toBe('versao-nova')
    progresso.esquecerConta(ANA)
    expect(localStorage.getItem(chave)).toBeNull()
    expect(localStorage.getItem(CHAVE_DONO)).toBeNull()
    expect(progresso.dono).toBeNull()
    expect(progresso.situacao).toBe('ok')
  })
})

describe('store do progresso: receber o que a conta tem (H20)', () => {
  const ANA = 7
  const daConta = (sessoes: SessaoSalva[], aluno = criarEstado()): ProgressoSalvo => ({
    ...progressoVazio(),
    recomecos: 0,
    mudancas: 1,
    enviadas: 1,
    sessoes,
    aluno,
  })

  it('junta, grava e diz quantos treinos chegaram', () => {
    const progresso = useProgressoStore()
    progresso.trocarDono(ANA)
    expect(progresso.vazio).toBe(true)
    expect(progresso.receber(CTX, ANA, daConta([TESTE_REPROVADO], estadoTreinado(2)))).toBe(1)
    expect(progresso.vazio).toBe(false)
    expect(progresso.aluno.etapaAtual).toBe(2)
    expect(progresso.faltaEnviar).toBe(false)
    expect(progressoSalvo(ANA)?.sessoes).toHaveLength(1)
    expect(progresso.receber(CTX, ANA, daConta([TESTE_REPROVADO]))).toBe(0) // já tinha
    const aula: SessaoSalva = { ...TESTE_REPROVADO, codigo: novoCodigo(), tipo: 'aula' }
    expect(progresso.receber(CTX, ANA, daConta([aula]))).toBe(0) // chega, mas não é treino
    expect(progresso.sessoes).toHaveLength(2)
  })

  it('a gaveta trocou enquanto o pedido viajava: não junta', () => {
    const progresso = useProgressoStore()
    expect(progresso.receber(CTX, ANA, daConta([TESTE_REPROVADO]))).toBeNull()
    progresso.trocarDono(8)
    expect(progresso.receber(CTX, ANA, daConta([TESTE_REPROVADO]))).toBeNull()
    expect(progresso.sessoes).toHaveLength(0)
  })

  it('entra por cima do que a outra aba acabou de gravar', () => {
    const progresso = useProgressoStore()
    progresso.trocarDono(ANA)
    treinar(useProgressoStore(createPinia()))
    progresso.receber(CTX, ANA, daConta([TESTE_REPROVADO]))
    expect(progressoSalvo(ANA)?.sessoes).toHaveLength(2)
    expect(progresso.treinosEsperando).toBe(1)
  })

  it('o teste que chegou completa o módulo: ele fecha aqui, e a conta precisa saber', () => {
    const aprovado = { ...TESTE_REPROVADO, qualificou: true }
    const comUm: EstadoAluno = {
      ...estadoTreinado(0),
      etapas: {
        asdf: {
          status: 'em_treino',
          sessoesQualificadas: ['2026-12-22'],
          dominadaEm: null,
          revisao: null,
        },
      },
    }
    salvarProgresso({ sessoes: [aprovado], aluno: comUm, mudancas: 1, enviadas: 1 }, ANA)
    const progresso = useProgressoStore()
    progresso.trocarDono(ANA)
    progresso.receber(CTX, ANA, daConta([{ ...aprovado, codigo: novoCodigo() }], comUm))
    expect(progresso.aluno.etapaAtual).toBe(1)
    expect(progresso.faltaEnviar).toBe(true)
    expect(progresso.montarEnvio()?.corpo).toMatchObject({
      modulos: [{ etapaId: 'asdf', dominadaEm: progresso.aluno.etapas.asdf?.dominadaEm }, {}],
      sessoes: [],
    })
  })
})

describe('store do progresso: apagar e começar do zero (H34)', () => {
  const ANA = 7

  it('sem conta: some da tela e do navegador, e a cópia estragada de antes também', () => {
    localStorage.setItem(CHAVE_COPIA, 'o que não deu para ler')
    salvarProgresso({
      comeco: { papoRetoVisto: true, modulo0Concluido: true },
      sessoes: [TESTE_REPROVADO],
      aluno: estadoTreinado(2),
    })
    const progresso = useProgressoStore()
    progresso.lembrarPalavras('asdf', ['asa'])
    expect(progresso.recomecar(null, null)).toBe(true)
    expect(progresso.vazio).toBe(true)
    expect(progresso.papoRetoVisto).toBe(false)
    expect(progresso.palavrasDoUltimoTreino('asdf')).toEqual([])
    expect(localStorage.getItem(CHAVE_COPIA)).toBeNull()
    const { mudancas, ...salvo } = progressoSalvo()!
    expect({ ...salvo, mudancas: 0 }).toEqual(progressoVazio())
    // A conta de quem disse "não são meus" compara este número: ele não pode se repetir
    expect(mudancas).toBeGreaterThan(2)
  })

  it('com conta: nada fica para mandar, e o progresso feito sem conta não é tocado', () => {
    salvarProgresso({ sessoes: [REPROVADO_COM_FRACA], mudancas: 9 })
    salvarProgresso({ sessoes: [TESTE_REPROVADO], recusou: 9 }, ANA)
    const progresso = useProgressoStore()
    progresso.trocarDono(ANA)
    expect(progresso.recomecar(ANA, 3)).toBe(true)
    expect(progresso.vazio).toBe(true)
    expect(progresso.recomecos).toBe(3)
    expect(progresso.faltaEnviar).toBe(false)
    expect(progresso.paraLevar).toBeNull() // "não são meus" continua valendo
    expect(progressoSalvo()?.sessoes).toHaveLength(1)
  })

  it('tinha recomeçado por causa de um progresso estragado: o aviso some junto', () => {
    localStorage.setItem(CHAVE_PROGRESSO, 'estragado')
    const progresso = useProgressoStore()
    expect(progresso.recomecou).toBe(true)
    progresso.recomecar(null, null)
    expect(progresso.recomecou).toBe(false)
  })

  it('a outra aba recomeça junto', () => {
    salvarProgresso({ sessoes: [TESTE_REPROVADO] })
    const progresso = useProgressoStore()
    setActivePinia(createPinia())
    useProgressoStore().recomecar(null, null)
    avisarOutraAba()
    expect(progresso.vazio).toBe(true)
  })

  it('outra pessoa entrou no meio, ou o app tá desatualizado: não apaga nada', () => {
    salvarProgresso({ sessoes: [TESTE_REPROVADO] }, ANA)
    const progresso = useProgressoStore()
    progresso.trocarDono(ANA)
    expect(progresso.recomecar(8, 1)).toBe(false)
    expect(progresso.sessoes).toHaveLength(1)

    const nova = JSON.stringify({ versao: VERSAO_PROGRESSO + 1 })
    localStorage.setItem(chaveDaGaveta(ANA), nova)
    expect(progresso.recomecar(ANA, 1)).toBe(false)
    expect(localStorage.getItem(chaveDaGaveta(ANA))).toBe(nova)
  })

  it('navegador sem espaço para gravar: o antigo sai do mesmo jeito', () => {
    salvarProgresso({ sessoes: [TESTE_REPROVADO] })
    const progresso = useProgressoStore()
    bloquear('setItem')
    expect(progresso.recomecar(null, null)).toBe(true)
    expect(progresso.vazio).toBe(true)
    expect(localStorage.getItem(CHAVE_PROGRESSO)).toBeNull()
  })
})

describe('store do progresso: a missão da semana (H28)', () => {
  it('guarda a resposta, que volta na próxima visita e falta mandar para a conta', () => {
    const progresso = useProgressoStore()
    vi.useFakeTimers({ now: new Date('2026-12-27T12:00:00Z') })
    progresso.responderMissao('2026-12-27', 'volta-pra-casa', 'todos')
    progresso.responderMissao('2026-12-20', 'vida-real', 'nenhum')
    expect(abrirDeNovo().missoes).toEqual([
      {
        inicio: '2026-12-20',
        missao: 'vida-real',
        resposta: 'nenhum',
        respondidaEm: '2026-12-27T12:00:00.000Z',
      },
      expect.objectContaining({ inicio: '2026-12-27' }),
    ])
    expect(useProgressoStore().faltaEnviar).toBe(true)
  })

  it('trocou a resposta: fica só a última', () => {
    const progresso = useProgressoStore()
    progresso.responderMissao('2026-12-20', 'vida-real', 'nenhum')
    progresso.responderMissao('2026-12-20', 'vida-real', 'todos')
    expect(progresso.missoes.map((m) => m.resposta)).toEqual(['todos'])
  })

  it('não mexe nas médias, nos módulos nem nas sessões', () => {
    salvarProgresso({ ...comRevisao({ nivel: 1, falhas: 0, proxima: '2026-12-30' }) })
    const progresso = useProgressoStore()
    const antes = JSON.stringify([progresso.aluno, progresso.sessoes])
    progresso.responderMissao('2026-12-20', 'vida-real', 'todos')
    expect(JSON.stringify([progresso.aluno, progresso.sessoes])).toBe(antes)
  })
})
