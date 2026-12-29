import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { flushPromises } from '@vue/test-utils'
import { usarApiDeMentira } from '@/__tests__/api'
import { acessoDe, ANA, semInternet } from '@/__tests__/apiDaConta'
import { ContaDeMentira } from '@/__tests__/contaDeMentira'
import { montarNaRota } from '@/__tests__/montar'
import {
  AULA_FEITA,
  aulasFeitasAte,
  comRevisao,
  progressoSalvo,
  REPROVADO_COM_FRACA,
  salvarProgresso,
  TESTE_REPROVADO,
} from '@/__tests__/progresso'
import { criarEstado, type EstadoAluno } from '@/motor'
import { estadoTreinado, treinada } from '@/motor/__tests__/dados'
import {
  CHAVE_PROGRESSO,
  novoCodigo,
  VERSAO_PROGRESSO,
  type ProgressoSalvo,
} from '@/progresso/formato'
import { CHAVE_CONTA, useContaStore } from '@/stores/conta'
import { useEnvioStore } from '@/stores/envio'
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

  it('só fez a aula, e a prática dela ficou guardada: o treino ainda vai começar', async () => {
    const { acoes } = await montarJornada({
      aulas: AULA_FEITA,
      sessoes: [{ ...TESTE_REPROVADO, tipo: 'aula' }],
    })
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
    const mapa = wrapper.get('.trabalho a')
    expect([mapa.text(), mapa.attributes('href')]).toEqual([
      'Ver o mapa de calor',
      '/mapa-de-calor',
    ])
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
  type Resposta = () => Response | Promise<Response>
  let noServidor: ContaDeMentira
  /** O servidor responde? null = sim. Troque no meio do teste. */
  let progressoResponde: Resposta | null
  beforeEach(() => {
    noServidor = new ContaDeMentira()
    progressoResponde = null
  })

  /** A Jornada de quem acabou de entrar. O progresso sem conta e o da conta já tão salvos. */
  async function entrarNaJornada({ refresh = () => acessoDe(ANA) }: { refresh?: Resposta } = {}) {
    const doCurso = vi.mocked(fetch).getMockImplementation()!
    vi.mocked(fetch).mockImplementation(async (url, opcoes) => {
      if (String(url) === '/api/auth/refresh') return refresh()
      if (String(url) !== '/api/progresso') return doCurso(url, opcoes)
      if (progressoResponde) return progressoResponde()
      if (!opcoes?.method) return new Response(JSON.stringify(noServidor.tudo()))
      noServidor.juntar(JSON.parse(String(opcoes.body)))
      return new Response(null, { status: 204 })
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

  it('a prática da aula (H36) não entra na conta dos treinos dessa pergunta', async () => {
    const aula = { ...treino('2026-12-25'), tipo: 'aula' as const }
    salvarProgresso({ ...SEM_CONTA, sessoes: [...SEM_CONTA.sessoes, aula] })
    const { cartao } = await entrarNaJornada()
    expect(cartao().text()).toContain('2 treinos, o último em 24/12')
  })

  it('só aula: a pergunta fala de aulas', async () => {
    const aula = { ...treino('2026-12-25'), tipo: 'aula' as const }
    salvarProgresso({ aulas: AULA_FEITA, sessoes: [aula] })
    const { cartao } = await entrarNaJornada()
    expect(cartao().get('h2').text()).toBe('Essas aulas são suas?')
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
      const aulas = aulasFeitasAte(1)
      const comMudanca = sessoes.map((s, i) => ({ ...s, mudanca: i + 1 }))
      salvarProgresso({ aulas, sessoes: comMudanca }, ANA.id)
      progressoResponde = semInternet
      const { faixa } = await entrarNaJornada()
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

  describe('em outro computador (H20)', () => {
    /** O que a Ana já fez em outro computador: dominou o módulo 1 e tá no 2. */
    function treinouEmOutro(quantos = 2) {
      const unidades = Object.entries(estadoTreinado(1).unidades)
      noServidor.juntar({
        recomecos: 0,
        comeco: { papoRetoVisto: true, modulo0Concluido: true },
        modulos: [
          {
            etapaId: 'asdf',
            aulaPartes: 9,
            aulaConcluida: true,
            dominadaEm: '2026-12-22',
            revisao: null,
          },
          {
            etapaId: 'jklc',
            aulaPartes: 9,
            aulaConcluida: true,
            dominadaEm: null,
            revisao: null,
          },
        ],
        unidades: unidades.map(([unidade, metrica]) => ({ unidade, ...metrica })),
        sessoes: Array.from({ length: quantos }, () => ({
          ...treino('2026-12-24'),
          porUnidade: [],
        })),
        missoes: [],
      })
    }
    const esperar = 'Buscando seu progresso na conta...'

    it('critério da H20: abre no módulo em que parou, e a faixa conta o que chegou', async () => {
      treinouEmOutro()
      const { wrapper, faixa } = await entrarNaJornada()
      expect(useProgressoStore().aluno.etapaAtual).toBe(1)
      expect(wrapper.findAll('.modulos > .modulo')[1]!.text()).toContain('Você tá aqui')
      expect(wrapper.get('.modulo0').text()).toContain('Concluído')
      expect(faixa()).toBe('Chegaram 2 treinos da sua conta.')
      expect(wrapper.get('.faixa').classes()).toContain('em-dia')
    })

    it('saiu da Jornada e voltou: a faixa volta à frase de sempre', async () => {
      treinouEmOutro(1)
      const { wrapper, faixa } = await entrarNaJornada()
      expect(faixa()).toBe('Chegou 1 treino da sua conta.')
      wrapper.unmount()
      expect(useEnvioStore().chegaram).toBe(0)
      expect((await entrarNaJornada()).faixa()).toBe('Tudo guardado na sua conta.')
    })

    it('enquanto não chega, não mostra o Módulo 1 a quem já passou dele', async () => {
      treinouEmOutro()
      let responder: (resposta: Response) => void = () => {}
      progressoResponde = () => new Promise((resolve) => (responder = resolve))
      const { wrapper } = await entrarNaJornada()
      expect(wrapper.get('[role="status"]').text()).toBe(esperar)
      expect(wrapper.find('.modulos').exists()).toBe(false)
      expect(wrapper.find('.modulo0').exists()).toBe(false)
      expect(wrapper.find('.faixa').exists()).toBe(false)

      responder(new Response(JSON.stringify(noServidor.tudo())))
      await flushPromises()
      expect(wrapper.text()).not.toContain(esperar)
      expect(wrapper.findAll('.modulos > .modulo')).toHaveLength(5)
    })

    it('tem treino sem conta neste computador: primeiro espera a conta, depois pergunta', async () => {
      salvarProgresso(SEM_CONTA)
      treinouEmOutro()
      progressoResponde = () => new Promise(() => {})
      const esperando = await entrarNaJornada()
      expect(esperando.wrapper.text()).toContain(esperar)
      expect(esperando.cartao().exists()).toBe(false)
      esperando.wrapper.unmount()

      progressoResponde = null
      const { cartao, faixa, clicar } = await entrarNaJornada()
      expect(cartao().exists()).toBe(true)
      await clicar('Levar pra minha conta')
      expect(useProgressoStore().sessoes).toHaveLength(4)
      expect(faixa()).toBe('Chegaram 2 treinos da sua conta.')
    })

    it('o servidor não respondeu: explica, e tentar de novo traz tudo', async () => {
      treinouEmOutro()
      progressoResponde = semInternet
      const { wrapper } = await entrarNaJornada()
      const aviso = wrapper.get('[role="alert"]')
      expect(aviso.text()).toContain('Ainda não deu pra buscar seu progresso')
      expect(wrapper.find('.modulos').exists()).toBe(false)

      progressoResponde = null
      const [tentar] = aviso.findAll('button')
      expect(tentar!.text()).toBe('Tentar de novo')
      await tentar!.trigger('click')
      expect(wrapper.text()).toContain(esperar)
      expect(document.activeElement).toBe(wrapper.get('h1').element)
      await flushPromises()
      expect(useProgressoStore().aluno.etapaAtual).toBe(1)
      expect(wrapper.find('[role="alert"]').exists()).toBe(false)
    })

    it('tentou, e ainda não deu: o aviso volta', async () => {
      progressoResponde = semInternet
      const { wrapper } = await entrarNaJornada()
      await wrapper.get('[role="alert"] button').trigger('click')
      await flushPromises()
      expect(wrapper.get('[role="alert"]').text()).toContain('Ainda não deu pra buscar')
    })

    it('"Treinar assim mesmo": os módulos abrem, e a faixa diz que o servidor não respondeu', async () => {
      progressoResponde = semInternet
      const { wrapper, faixa } = await entrarNaJornada()
      const treinar = wrapper.findAll('[role="alert"] button')[1]!
      expect(treinar.text()).toBe('Treinar assim mesmo')
      await treinar.trigger('click')
      expect(wrapper.findAll('.modulos > .modulo')).toHaveLength(5)
      expect(faixa()).toContain('Sem falar com o servidor agora.')
      expect(document.activeElement).toBe(wrapper.get('h1').element)
    })

    it('a API inteira tava fora: quando ela volta, os módulos também aparecem', async () => {
      treinouEmOutro()
      const doCurso = vi.mocked(fetch).getMockImplementation()!
      vi.mocked(fetch).mockImplementation(async (url, opcoes) =>
        progressoResponde ? progressoResponde() : doCurso(url, opcoes),
      )
      progressoResponde = semInternet
      const { wrapper } = await entrarNaJornada()
      expect(wrapper.findAll('[role="alert"]')).toHaveLength(1) // um aviso só, e não dois
      progressoResponde = null
      await wrapper.get('[role="alert"] button').trigger('click')
      await flushPromises()
      expect(wrapper.findAll('.modulos > .modulo')).toHaveLength(5)
    })
  })
})

describe('JornadaView: o convite pro jogo (H23)', () => {
  it('sem nenhuma aula, não aparece', async () => {
    const { wrapper } = await montarJornada()
    expect(wrapper.find('.tedio').exists()).toBe(false)
  })

  it('diz em qual letra o jogo ajuda; o espaço não cai nele', async () => {
    const aluno = estadoTreinado(0)
    aluno.unidades[' '] = treinada({ precisao: 0.8 })
    aluno.unidades.s = treinada({ precisao: 0.9 })
    const { wrapper } = await montarJornada({ aulas: AULA_FEITA, aluno })
    expect(wrapper.get('.tedio p').text()).toBe(
      'Joga uma partida. Conta na meta do dia e ajuda no S.',
    )
    expect(wrapper.get('.tedio a').attributes('href')).toBe('/jogos/caca-letras')
    expect(wrapper.get('.tedio a').classes()).toContain('contorno') // o roxo é do próximo passo
  })

  it('sem letra fraca, só convida', async () => {
    const { wrapper } = await montarJornada({ aulas: AULA_FEITA, aluno: estadoTreinado(0) })
    expect(wrapper.get('.tedio p').text()).toBe('Joga uma partida. Conta na meta do dia.')
  })
})

describe('JornadaView: a missão da semana (H28)', () => {
  // comRevisao domina a linha central no dia 03/12, uma quinta: a primeira missão vai até 09/12
  const DOMINOU = comRevisao({ nivel: 6, falhas: 0, proxima: '2027-03-01' })
  const aviso = async (dia: string, missoes: ProgressoSalvo['missoes'] = []) => {
    vi.useFakeTimers({ now: new Date(`2026-12-${dia}T15:00:00`), toFake: ['Date'] })
    const { wrapper } = await montarJornada({ ...DOMINOU, missoes })
    const missao = wrapper.get('.missao')
    return [missao.text().replace(/\s+/g, ' '), missao.get('a').attributes('href')]
  }

  const CONTOU = {
    inicio: '2026-12-03',
    missao: 'vida-real',
    resposta: 'todos',
    respondidaEm: '2026-12-09T15:00:00.000Z',
  } as const

  it('aparece embaixo da meta, com o nome e até quando vai', async () => {
    expect(await aviso('05')).toEqual([
      'Missão da semanaLinha central na vida real · termina quartaVer a missão',
      '/missoes',
    ])
  })

  it('no último dia, lembra de contar como foi. Contou, volta ao normal', async () => {
    const [texto] = await aviso('09')
    expect(texto).toContain('termina hojeJá dá pra contar como foi.Contar como foi')
    localStorage.clear()
    expect((await aviso('09', [CONTOU]))[0]).toContain('termina hojeVer a missão')
  })

  it('não contou a da semana passada: lembra dela, e já mostra a nova', async () => {
    const [texto] = await aviso('10')
    expect(texto).toContain('Volta pra casa · termina quarta')
    expect(texto).toContain('Conta como foi a da semana passada.Contar como foi')
    localStorage.clear()
    expect((await aviso('10', [CONTOU]))[0]).toContain('termina quartaVer a missão')
  })

  it('sem a linha central dominada, não aparece', async () => {
    const { wrapper } = await montarJornada({ aulas: aulasFeitasAte(5), aluno: estadoTreinado(4) })
    expect(wrapper.find('.meta').exists()).toBe(true)
    expect(wrapper.find('.missao').exists()).toBe(false)
  })
})
