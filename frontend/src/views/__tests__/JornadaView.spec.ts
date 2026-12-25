import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { flushPromises } from '@vue/test-utils'
import { usarApiDeMentira } from '@/__tests__/api'
import { acessoDe, ANA, semInternet } from '@/__tests__/apiDaConta'
import { montarNaRota } from '@/__tests__/montar'
import {
  AULA_FEITA,
  aulasFeitasAte,
  progressoSalvo,
  REPROVADO_COM_FRACA,
  salvarProgresso,
  TESTE_REPROVADO,
} from '@/__tests__/progresso'
import { criarEstado, type EstadoAluno } from '@/motor'
import { estadoTreinado, treinada } from '@/motor/__tests__/dados'
import { CHAVE_PROGRESSO, novoCodigo, VERSAO_PROGRESSO } from '@/progresso/formato'
import { CHAVE_CONTA, useContaStore } from '@/stores/conta'
import { useProgressoStore } from '@/stores/progresso'
import { CHAVE_TECLADO } from '@/stores/teclado'
import JornadaView from '../JornadaView.vue'

beforeEach(() => {
  localStorage.clear()
  usarApiDeMentira()
})
afterEach(() => {
  vi.useRealTimers()
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
})

describe('JornadaView', () => {
  it('quem seguiu sem ABNT2 vê o aviso, com o caminho pra refazer a checagem', async () => {
    localStorage.setItem(CHAVE_TECLADO, 'outro')
    const { wrapper } = await montarNaRota(JornadaView, '/jornada')
    expect(wrapper.text()).toContain('Seu teclado ainda não tá em ABNT2')
    expect(wrapper.get('a[href="/checar-teclado"]').text()).toBe('Refazer a checagem')
  })

  it('com ABNT2 confirmado, ou antes da checagem, não tem aviso', async () => {
    const antes = await montarNaRota(JornadaView, '/jornada')
    expect(antes.wrapper.text()).not.toContain('ABNT2')

    localStorage.setItem(CHAVE_TECLADO, 'abnt2')
    const depois = await montarNaRota(JornadaView, '/jornada')
    expect(depois.wrapper.text()).not.toContain('ABNT2')
  })
})

async function montarJornada(progresso?: Parameters<typeof salvarProgresso>[0]) {
  if (progresso) salvarProgresso(progresso)
  const { wrapper } = await montarNaRota(JornadaView, '/jornada')
  await flushPromises()
  const modulo0 = () => wrapper.get('.modulo0')
  /** O cartão do módulo, pelo número. */
  const modulo = (numero: number) => wrapper.findAll('.modulos > .modulo')[numero - 1]!
  /** Os botões e links do cartão: [texto, endereço, é o principal?]. */
  const acoes = (numero: number) =>
    modulo(numero)
      .findAll('a')
      .map((a) => [a.text(), a.attributes('href'), a.classes().includes('primario')])
  return { wrapper, modulo0, modulo, acoes }
}

describe('JornadaView: o próximo passo (H12a)', () => {
  const COMECO = { modulo0Concluido: true }

  it('começando: o Módulo 0 é o destaque, mas não tranca o Módulo 1', async () => {
    const { modulo0, modulo, acoes } = await montarJornada()
    expect(modulo0().text()).toContain('Comece por aqui: onde cada dedo mora. Sem nota.')
    expect(modulo0().get('a[href="/modulo-0"]').classes()).toContain('primario')
    expect(modulo(1).text()).toContain('Você tá aqui · 0 de 2 testes aprovados')
    expect(acoes(1)).toEqual([['Começar a aula', '/aula', false]])
  })

  it('Módulo 0 concluído: a aula do Módulo 1 vira o botão principal', async () => {
    const { modulo0, acoes } = await montarJornada({ comeco: COMECO })
    expect(modulo0().text()).toContain('Concluído. F e J já são de casa.')
    expect(modulo0().get('a').text()).toBe('Rever')
    expect(acoes(1)).toEqual([['Começar a aula', '/aula', true]])
  })

  it('pulou o Módulo 0 e fez a aula: o destaque passa para o Módulo 1', async () => {
    const { modulo0, acoes } = await montarJornada({ aulas: AULA_FEITA })
    expect(modulo0().get('a').classes()).toContain('secundario')
    expect(acoes(1)[0]).toEqual(['Começar o treino', '/treino', true])
  })

  it('aula pela metade: "Continuar a aula"', async () => {
    const { acoes } = await montarJornada({
      comeco: COMECO,
      aulas: { asdf: { partesFeitas: 4, concluida: false } },
    })
    expect(acoes(1)).toEqual([['Continuar a aula', '/aula', true]])
  })

  it('aula feita e já treinou: treino, teste e rever a aula', async () => {
    const { acoes } = await montarJornada({
      comeco: COMECO,
      aulas: AULA_FEITA,
      sessoes: [{ ...TESTE_REPROVADO, tipo: 'treino' }],
    })
    expect(acoes(1)).toEqual([
      ['Continuar treino', '/treino', true],
      ['Fazer o teste', '/teste', false],
      ['Rever a aula', '/aula', false],
    ])
  })

  it('depois de reprovar, o teste sai até a próxima rodada', async () => {
    const { modulo, acoes } = await montarJornada({
      aulas: AULA_FEITA,
      sessoes: [TESTE_REPROVADO],
    })
    expect(acoes(1).map(([texto]) => texto)).toEqual(['Continuar treino', 'Rever a aula'])
    expect(modulo(1).text()).toContain('O teste libera de novo depois de uma rodada de treino.')
  })

  it('reprovou com tecla fraca: primeiro o treino, depois a recuperação vira o botão roxo (H16)', async () => {
    const aluno = estadoTreinado(0)
    aluno.unidades.s = treinada({ precisao: 0.8 })
    const antes = await montarJornada({ aulas: AULA_FEITA, aluno, sessoes: [REPROVADO_COM_FRACA] })
    expect(antes.acoes(1).map(([texto]) => texto)).toEqual(['Continuar treino', 'Rever a aula'])
    expect(antes.modulo(1).text()).toContain(
      'depois de uma rodada de treino e da recuperação do S.',
    )

    const { modulo, acoes } = await montarJornada({
      aulas: AULA_FEITA,
      aluno,
      sessoes: [REPROVADO_COM_FRACA, { ...REPROVADO_COM_FRACA, tipo: 'treino' }],
    })
    expect(acoes(1)).toEqual([
      ['Fazer a recuperação', '/recuperacao', true],
      ['Continuar treino', '/treino', false],
      ['Rever a aula', '/aula', false],
    ])
    expect(modulo(1).text()).toContain('Falta a recuperação do S, e o teste libera de novo.')
  })

  it('mostra a precisão e o estado de cada tecla, e as duas mais fracas', async () => {
    const aluno: EstadoAluno = estadoTreinado(0, [...'asd '])
    aluno.unidades.s = treinada({ precisao: 0.88 })
    aluno.unidades.d = treinada({ precisao: 0.93 })
    aluno.unidades.a = treinada({ precisao: 0.94 })
    const { wrapper, modulo } = await montarJornada({ aulas: AULA_FEITA, aluno })
    const teclas = modulo(1)
      .findAll('.tecla')
      .map((t) => t.text().replace(/\s+/g, ' '))
    expect(teclas).toEqual([
      'A 94% (quase lá)',
      'S 88% (ainda aprendendo)',
      'D 93% (quase lá)',
      'F — (ainda não treinou)',
      'espaço 99% (boa)',
    ])
    const trabalho = wrapper.findAll('.trabalho li').map((li) => li.text().replace(/\s+/g, ' '))
    expect(trabalho).toEqual(['S 88% · ainda aprendendo', 'D 93% · quase lá'])
    expect(wrapper.get('.titulo').text()).toContain('Hoje o foco é: S.')
  })

  it('sem treino ainda, não inventa tecla fraca', async () => {
    const { wrapper } = await montarJornada({ aluno: criarEstado() })
    expect(wrapper.find('.trabalho').exists()).toBe(false)
    expect(wrapper.get('.titulo').text()).not.toContain('foco')
  })

  it('os módulos trancados dizem o que falta e o que vem por aí', async () => {
    const { modulo, acoes } = await montarJornada()
    expect([2, 3, 4, 5].map((n) => modulo(n).get('p').text())).toEqual([
      'Libera quando você dominar o ASDF',
      'As duas mãos trabalhando juntas',
      'Os indicadores vão dar uma esticadinha',
      'O chefão: 3 testes em 3 dias diferentes, sem ajuda',
    ])
    expect([2, 3, 4, 5].flatMap(acoes)).toEqual([])
  })

  it('Módulo 1 dominado: dá pra treinar de novo e rever a aula, e o 2 vira o destaque', async () => {
    const aluno = estadoTreinado(1, [...'asdf '])
    aluno.etapas.asdf = {
      status: 'dominada',
      sessoesQualificadas: ['2026-12-22', '2026-12-22'],
      dominadaEm: '2026-12-22',
      revisao: null,
    }
    const { modulo, acoes } = await montarJornada({ comeco: COMECO, aulas: AULA_FEITA, aluno })
    expect(modulo(1).text()).toContain('Dominado · 2 de 2 testes aprovados')
    expect(acoes(1)).toEqual([
      ['Treinar de novo', '/treino?modulo=1', false],
      ['Rever a aula', '/aula?modulo=1', false],
    ])
    expect(modulo(2).text()).toContain('Você tá aqui · 0 de 2 testes aprovados')
    expect(acoes(2)).toEqual([['Começar a aula', '/aula', true]])
  })

  it('todo módulo dominado continua com treino e aula, não só o último', async () => {
    const { acoes } = await montarJornada({ aulas: aulasFeitasAte(3), aluno: estadoTreinado(3) })
    expect([1, 2, 3].map((n) => acoes(n).map(([, endereco]) => endereco))).toEqual([
      ['/treino?modulo=1', '/aula?modulo=1'],
      ['/treino?modulo=2', '/aula?modulo=2'],
      ['/treino?modulo=3', '/aula?modulo=3'],
    ])
  })

  it('módulo que pede dias diferentes: carimba os dias, e nunca mostra "3 de 2" (H14)', async () => {
    const aluno = estadoTreinado(2)
    aluno.etapas.integracao = {
      status: 'em_treino',
      sessoesQualificadas: ['2026-12-22', '2026-12-22', '2026-12-22'],
      dominadaEm: null,
      revisao: null,
    }
    vi.useFakeTimers({ toFake: ['Date'], now: new Date(2026, 11, 22, 15) })
    const { modulo, acoes } = await montarJornada({ aulas: aulasFeitasAte(3), aluno })
    const carimbos = () =>
      modulo(3)
        .findAll('.carimbos li')
        .map((li) => li.text().replace(/\s+/g, ' '))
    expect(modulo(3).text()).toContain('2 de 2 testes aprovados')
    expect(carimbos()).toEqual(['Dia 1: 22/12, feito', 'Dia 2: amanhã'])
    expect(modulo(3).get('.espera').text()).toBe(
      'O teste de hoje já contou. O próximo que conta é amanhã, a partir das 4h.',
    )
    expect(modulo(3).find('.trilho').exists()).toBe(false)
    expect(acoes(3).map(([texto]) => texto)).toContain('Fazer o teste') // nada é bloqueado

    // Deixou a Jornada aberta e voltou para a aba no dia seguinte
    vi.setSystemTime(new Date(2026, 11, 23, 9))
    document.dispatchEvent(new Event('visibilitychange'))
    await flushPromises()
    expect(carimbos()).toEqual(['Dia 1: 22/12, feito', 'Dia 2: hoje'])
    expect(modulo(3).find('.espera').exists()).toBe(false)
  })

  it('linha central dominada: comemora e o botão roxo é continuar treinando', async () => {
    const { wrapper, acoes } = await montarJornada({
      aulas: aulasFeitasAte(5),
      aluno: estadoTreinado(5),
    })
    expect(wrapper.get('.fim').text()).toContain('Linha central dominada!')
    const roxos = wrapper.findAll('.primario').map((b) => [b.text(), b.attributes('href')])
    expect(roxos).toEqual([['Continuar treinando', '/treino']])
    expect(acoes(5)[0]).toEqual(['Treinar de novo', '/treino?modulo=5', false])
  })

  it('antes de fechar o Módulo 5, nada de festa', async () => {
    const { wrapper } = await montarJornada({ aulas: aulasFeitasAte(5), aluno: estadoTreinado(4) })
    expect(wrapper.find('.fim').exists()).toBe(false)
  })

  it('sem ABNT2: o recado muda quando o Ç já entrou no curso', async () => {
    localStorage.setItem(CHAVE_TECLADO, 'outro')
    const antes = await montarJornada({ comeco: COMECO })
    expect(antes.wrapper.text()).toContain('o Ç entra no Módulo 2')
    const depois = await montarJornada({ aulas: AULA_FEITA, aluno: estadoTreinado(1) })
    expect(depois.wrapper.text()).toContain('O Ç já entrou no curso.')
  })

  it('API fora do ar: o Módulo 0 continua, e "Tentar de novo" traz os módulos', async () => {
    vi.mocked(fetch).mockRejectedValueOnce(new TypeError('Failed to fetch'))
    const { wrapper, modulo0 } = await montarJornada()
    expect(modulo0().text()).toContain('Módulo 0')
    await wrapper.get('[role="alert"] button').trigger('click')
    await flushPromises()
    expect(wrapper.findAll('.modulos > .modulo')).toHaveLength(5)
  })
})

describe('JornadaView: onde o progresso mora (H17)', () => {
  it('no dia a dia, só a faixa discreta', async () => {
    const { wrapper } = await montarNaRota(JornadaView, '/jornada')
    expect(wrapper.get('.faixa').text()).toBe(
      'Sem conta: seu progresso fica salvo só neste navegador. Cria uma conta pra não perder.',
    )
    expect(wrapper.get('.faixa a').attributes('href')).toBe('/entrar?aba=criar')
    expect(wrapper.find('.caixa-aviso').exists()).toBe(false)
  })

  it('navegador que não deixa salvar: a faixa vira o aviso amarelo', async () => {
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new DOMException('localStorage bloqueado', 'SecurityError')
    })
    const { wrapper } = await montarNaRota(JornadaView, '/jornada')
    const aviso = wrapper.get('.caixa-aviso')
    expect(aviso.text()).toContain('Seu navegador não tá deixando salvar')
    expect(aviso.text()).toContain('o progresso some quando fechar a aba')
    expect(wrapper.find('.faixa').exists()).toBe(false)
  })

  it('progresso de uma versão mais nova: pede pra recarregar', async () => {
    localStorage.setItem(CHAVE_PROGRESSO, JSON.stringify({ versao: VERSAO_PROGRESSO + 1 }))
    const { wrapper } = await montarNaRota(JornadaView, '/jornada')
    const aviso = wrapper.get('.caixa-aviso')
    expect(aviso.text()).toContain('Tem uma versão mais nova do TreinaTecla aberta')
    // O clique chama o location.reload, que o navegador de mentira dos testes não tem
    expect(aviso.get('button').text()).toBe('Recarregar a página')
  })

  it('progresso estragado: conta que começou do zero', async () => {
    localStorage.setItem(CHAVE_PROGRESSO, '{ isso não é JSON')
    const { wrapper } = await montarNaRota(JornadaView, '/jornada')
    expect(wrapper.get('.caixa-aviso').text()).toContain('Não deu pra ler o progresso salvo')
  })
})

describe('JornadaView: com conta (H19)', () => {
  type Resposta = () => Response
  const guardou = () => new Response(null, { status: 204 })

  /** A Jornada de quem acabou de entrar. O progresso sem conta e o da conta já tão salvos. */
  async function entrarNaJornada({
    refresh = () => acessoDe(ANA),
    progresso = guardou,
  }: { refresh?: Resposta; progresso?: Resposta } = {}) {
    const doCurso = vi.mocked(fetch).getMockImplementation()!
    vi.mocked(fetch).mockImplementation(async (url, opcoes) => {
      if (String(url) === '/api/auth/refresh') return refresh()
      if (String(url) === '/api/progresso') return progresso()
      return doCurso(url, opcoes)
    })
    localStorage.setItem(CHAVE_CONTA, 'sim')
    const { wrapper } = await montarNaRota(JornadaView, '/jornada', { naPagina: true })
    await useContaStore().continuar()
    await flushPromises()
    const cartao = () => wrapper.find('.levar')
    const faixa = () => wrapper.get('.faixa').text()
    const clicar = async (texto: string) => {
      await wrapper
        .findAll('.levar button')
        .find((botao) => botao.text() === texto)!
        .trigger('click')
      await flushPromises()
    }
    return { wrapper, cartao, faixa, clicar }
  }
  afterEach(() => {
    document.body.innerHTML = ''
  })

  const treino = (dia: string) => ({
    ...TESTE_REPROVADO,
    codigo: novoCodigo(),
    tipo: 'treino' as const,
    dia,
  })
  const SEM_CONTA = {
    aulas: aulasFeitasAte(2),
    aluno: estadoTreinado(1),
    sessoes: [treino('2026-12-22'), treino('2026-12-24')],
  }

  it('entrou, e tem treino sem conta aqui: pergunta de quem é, antes de tudo', async () => {
    salvarProgresso(SEM_CONTA)
    const { wrapper, cartao } = await entrarNaJornada()
    expect(cartao().get('h2').text()).toBe('Esses treinos são seus?')
    expect(cartao().text()).toContain(
      'Achamos progresso feito sem conta: Módulo 2 · JKLÇ, 2 treinos, o último em 24/12. Quer levar pra sua conta?',
    )
    expect(wrapper.get('.modulos').text()).toContain('Você tá aqui · 0 de 2 testes aprovados')
    expect(progressoSalvo(ANA.id)?.sessoes ?? []).toHaveLength(0) // nada foi levado sozinho
    // Até responder, nada disputa com a pergunta, nem a faixa diz que tá tudo guardado
    expect(wrapper.findAll('.primario').map((b) => b.text())).toEqual(['Levar pra minha conta'])
    expect(wrapper.find('.faixa').exists()).toBe(false)
  })

  it('"Levar pra minha conta": o curso continua de onde parou, e sobe', async () => {
    salvarProgresso(SEM_CONTA)
    const { wrapper, cartao, faixa, clicar } = await entrarNaJornada()
    await clicar('Levar pra minha conta')
    expect(cartao().exists()).toBe(false)
    expect(useProgressoStore().aluno.etapaAtual).toBe(1)
    expect(faixa()).toBe('Tudo guardado na sua conta.')
    // O botão clicado sumiu: quem usa o teclado continua do começo da tela
    expect(document.activeElement).toBe(wrapper.get('h1').element)
  })

  it('"Não são meus": a conta segue do jeito que tava, e a pergunta não volta', async () => {
    salvarProgresso(SEM_CONTA)
    const { wrapper, cartao, clicar } = await entrarNaJornada()
    await clicar('Não são meus')
    expect(cartao().exists()).toBe(false)
    expect(wrapper.findAll('.primario').map((b) => b.text())).toEqual(['Fazer o Módulo 0'])
    expect(useProgressoStore().aluno.etapaAtual).toBe(0)
    expect(progressoSalvo()?.sessoes).toHaveLength(2) // continuam com quem está sem conta
    wrapper.unmount()
    expect((await entrarNaJornada()).cartao().exists()).toBe(false)
  })

  it('um treino só, só aulas, ou o curso inteiro: a frase acompanha', async () => {
    salvarProgresso({ sessoes: [treino('2026-12-22')] })
    expect((await entrarNaJornada()).cartao().text()).toContain(
      'Módulo 1 · ASDF, 1 treino, feito em 22/12.',
    )
    salvarProgresso({ aulas: { asdf: { partesFeitas: 3, concluida: false } } })
    const soAulas = (await entrarNaJornada()).cartao()
    expect(soAulas.get('h2').text()).toBe('Essas aulas são suas?')
    expect(soAulas.text()).toContain('aulas já feitas, mas nenhum treino ainda.')
    expect(soAulas.findAll('button')[1]!.text()).toBe('Não são minhas')
    salvarProgresso({ aluno: estadoTreinado(5), sessoes: [treino('2026-12-22')] })
    expect((await entrarNaJornada()).cartao().text()).toContain('a linha central inteira, 1 treino')
  })

  it('sem servidor: diz quantos treinos esperam', async () => {
    const seis = Array.from({ length: 6 }, () => treino('2026-12-24'))
    for (const [sessoes, frase] of [
      [seis, '6 treinos esperam aqui e sobem sozinhos.'],
      [[treino('2026-12-24')], '1 treino espera aqui e sobe sozinho.'],
      [[], 'o que você fizer fica aqui e sobe sozinho.'],
    ] as const) {
      salvarProgresso({ sessoes: sessoes.map((s, i) => ({ ...s, mudanca: i + 1 })) }, ANA.id)
      const { faixa } = await entrarNaJornada({ progresso: semInternet })
      expect(faixa()).toBe(`Sem falar com o servidor agora. Pode treinar: ${frase}`)
    }
  })

  it('o login venceu: o progresso continua na tela, com o caminho para entrar de novo', async () => {
    salvarProgresso({ sessoes: [treino('2026-12-24')] }, ANA.id)
    localStorage.setItem('treinatecla.progresso-dono', String(ANA.id))
    const { wrapper, faixa } = await entrarNaJornada({
      refresh: () => new Response(null, { status: 401 }),
    })
    expect(faixa()).toBe(
      'Seu login venceu. Pode treinar, e entra de novo pra guardar 1 treino na conta.',
    )
    expect(wrapper.get('.faixa a').attributes('href')).toBe('/entrar')
  })

  it('o login venceu sem nada esperando: a frase não inventa treino', async () => {
    salvarProgresso({ mudancas: 2, enviadas: 2 }, ANA.id)
    localStorage.setItem('treinatecla.progresso-dono', String(ANA.id))
    const { faixa } = await entrarNaJornada({ refresh: () => new Response(null, { status: 401 }) })
    expect(faixa()).toContain('entra de novo pra guardar tudo na conta.')
  })
})
