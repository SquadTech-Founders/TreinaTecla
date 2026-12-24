import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { flushPromises } from '@vue/test-utils'
import { usarApiDeMentira } from '@/__tests__/api'
import { montarNaRota } from '@/__tests__/montar'
import {
  AULA_FEITA,
  aulasFeitasAte,
  REPROVADO_COM_FRACA,
  salvarProgresso,
  TESTE_REPROVADO,
} from '@/__tests__/progresso'
import { criarEstado, type EstadoAluno } from '@/motor'
import { estadoTreinado, treinada } from '@/motor/__tests__/dados'
import { CHAVE_PROGRESSO, VERSAO_PROGRESSO } from '@/progresso/formato'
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
    expect(wrapper.get('.salvo').text()).toContain(
      'Seu progresso fica salvo neste navegador. Limpar os dados do navegador (ou usar janela anônima) apaga ele.',
    )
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
    expect(wrapper.find('.salvo').exists()).toBe(false)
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
