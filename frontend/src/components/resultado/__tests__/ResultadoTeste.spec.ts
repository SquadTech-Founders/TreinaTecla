import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { mount, RouterLinkStub } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import type { Etapa } from '@/api/etapas'
import { registrarSessao, type EstadoAluno, type ResultadoSessao } from '@/motor'
import { CTX, digitar, estadoTreinado, treinada } from '@/motor/__tests__/dados'
import ResultadoTeste from '../ResultadoTeste.vue'

const HOJE = '2026-12-23'
const TEXTO = 'asdf fdsa sad fada '.repeat(9)
const [MODULO1, MODULO2] = [CTX.etapas[0]!, CTX.etapas[1]!]

beforeEach(() => {
  localStorage.clear()
  setActivePinia(createPinia())
})

/** O resultado de verdade, saído do motor, de um teste do módulo 1. */
function testar(estado: EstadoAluno, errarNo = Infinity) {
  const eventos = digitar(TEXTO).flatMap((evento, i) =>
    i % errarNo === errarNo - 1 ? [{ ...evento, digitado: 'j', t: evento.t - 50 }, evento] : evento,
  )
  return registrarSessao(CTX, estado, eventos, HOJE)
}

function montar(
  resultado: ResultadoSessao,
  extras: { usouAjuda?: boolean; aberto?: boolean; modulo?: Etapa } = {},
) {
  return mount(ResultadoTeste, {
    props: {
      resultado,
      ctx: CTX,
      etapa: extras.modulo ?? MODULO1,
      usouAjuda: extras.usouAjuda ?? false,
      proximo: { etapa: MODULO2, aberto: extras.aberto ?? false },
      dedo: null,
    },
    global: { stubs: { RouterLink: RouterLinkStub } },
  })
}
type Tela = ReturnType<typeof montar>
const links = (wrapper: Tela) =>
  wrapper.findAllComponents(RouterLinkStub).map((link) => [link.text(), link.props('to')])
const principais = (wrapper: Tela) => wrapper.findAll('.primario').map((botao) => botao.text())

describe('ResultadoTeste', () => {
  it('critério da H13: quem não passou lê em português o que faltou e o que deu certo', () => {
    const estado = estadoTreinado(0)
    estado.unidades.s = treinada({ precisao: 0.7 })
    const wrapper = montar(testar(estado, 10).resultado)
    const itens = wrapper.findAll('.faltou li').map((li) => li.text())
    expect(itens).toHaveLength(3)
    expect(itens[0]).toMatch(/^Precisão 9\d(,\d)?% · a meta é 96%$/)
    expect(itens[1]).toMatch(/^Teclas? ainda instáve(l|is): .*S.* · cada tecla precisa de 95%/)
    expect(itens[2]).toBe('Travadas (0%) e tamanho (171 caracteres) passaram de boa')
  })

  it('não passou com tecla fraca: treino, recuperação e teste novo (DEC-034)', () => {
    const estado = estadoTreinado(0)
    estado.unidades.a = treinada({ precisao: 0.8 }) // também abaixo, mas menos
    estado.unidades.s = treinada({ precisao: 0.1 })
    const wrapper = montar(testar(estado).resultado)
    expect(wrapper.get('.topo').text()).toContain('Eita, o S tá te dando trabalho')
    expect(wrapper.findAll('.caminho li').map((li) => li.text())).toEqual([
      'Uma rodada de treino normal, pra aquecer. Se ela já resolver, o teste libera direto.',
      'Recuperação do S e do A: uns 3 minutos, só com o que tá te travando, e fecha com palavras reais.',
      'Teste novo: libera assim que a recuperação terminar.',
    ])
    expect(wrapper.get('.topo').text()).toContain('É só uma recuperação rapidinha')
    expect(wrapper.get('.caminho .chamada').text()).toBe('Feito sob medida pra você')
    expect(principais(wrapper)).toEqual(['Começar pelo treino'])
    expect(links(wrapper)).toEqual([
      ['Começar pelo treino', { name: 'treino' }],
      ['Fazer depois', { name: 'jornada' }],
    ])
  })

  it('não passou com todas as teclas na meta: não acusa tecla nenhuma', () => {
    const { resultado } = registrarSessao(CTX, estadoTreinado(0), digitar('asdf'), HOJE)
    const wrapper = montar(resultado)
    expect(wrapper.get('.topo').text()).toContain('Relaxa: você não precisa refazer o módulo.')
    expect(wrapper.text()).not.toContain('Eita')
    // Sem tecla fraca não há o que recuperar: só a rodada de treino (H16)
    expect(wrapper.text()).not.toContain('ecuperação')
    expect(wrapper.findAll('.caminho li').map((li) => li.text())).toEqual([
      'Uma rodada de treino: pra firmar a mão.',
      'Teste novo: libera assim que a rodada terminar.',
    ])
  })

  it('só o espaço fraco: a rodada de treino já cuida dele', () => {
    const estado = estadoTreinado(0)
    estado.unidades[' '] = treinada({ precisao: 0.2 })
    const wrapper = montar(testar(estado).resultado)
    expect(wrapper.findAll('.caminho li').map((li) => li.text())).toEqual([
      'Uma rodada de treino: ela já puxa mais o espaço.',
      'Teste novo: libera assim que a rodada terminar.',
    ])
  })

  it('os quatro números, cada um com a meta', () => {
    const wrapper = montar(testar(estadoTreinado(0)).resultado)
    expect(wrapper.findAll('.numeros .meta').map((dd) => dd.text())).toEqual([
      'meta 96% · passou',
      'sem meta neste módulo',
      'máx. 8% · passou',
      'mín. 150 · passou',
    ])
    const curto = registrarSessao(CTX, estadoTreinado(0), digitar('asdf'), HOJE).resultado
    expect(montar(curto).get('.numeros').text()).toContain('mín. 150 · faltou')
  })

  it('primeiro teste aprovado: o próximo passo é outro teste', async () => {
    const wrapper = montar(testar(estadoTreinado(0)).resultado)
    expect(wrapper.get('h2').text()).toContain('Mandou bem! Teste aprovado.')
    expect(wrapper.get('.topo').text()).toContain('1 de 2 testes aprovados. Falta 1')
    expect(wrapper.get('.passo').text()).toContain('Mais um teste do Módulo 1 · ASDF')
    expect(wrapper.find('.faltou').exists()).toBe(false)
    await wrapper.get('.primario').trigger('click')
    expect(wrapper.emitted('outroTeste')).toHaveLength(1)
  })

  it('dominou, e o próximo ainda não tem aula: leva para a Jornada', () => {
    const { resultado } = testar(testar(estadoTreinado(0)).estado)
    const wrapper = montar(resultado)
    expect(wrapper.get('h2').text()).toContain('Módulo 1 · ASDF dominado!')
    expect(wrapper.get('.topo').text()).toContain('Fechou os 2 testes que o módulo pede.')
    expect(wrapper.get('.passo').text()).toContain('Módulo 2 · JKLÇ')
    expect(wrapper.get('.passo').text()).toContain('fica pronta na próxima versão')
    expect(principais(wrapper)).toEqual(['Voltar pra Jornada'])
  })

  it('dominou, e o próximo já tem aula: o botão roxo leva para ela', () => {
    const { resultado } = testar(testar(estadoTreinado(0)).estado)
    const wrapper = montar(resultado, { aberto: true })
    expect(wrapper.text()).not.toContain('próxima versão')
    expect(principais(wrapper)).toEqual(['Bora pro Módulo 2'])
    expect(links(wrapper)[0]).toEqual(['Bora pro Módulo 2', { name: 'aula' }])
  })

  it('dominou o último módulo: a festa da linha central, com um botão roxo só', () => {
    const { resultado } = testar(testar(estadoTreinado(0)).estado)
    const progresso = {
      testes: 3,
      testesNecessarios: 3,
      dias: 3,
      diasNecessarios: 3,
      diasAprovados: ['2026-12-21', '2026-12-22', HOJE],
      esperaOutroDia: false,
    }
    const wrapper = mount(ResultadoTeste, {
      props: {
        resultado: { ...resultado, progresso },
        ctx: CTX,
        etapa: CTX.etapas[4]!,
        usouAjuda: false,
        dedo: null,
      },
      global: { stubs: { RouterLink: RouterLinkStub } },
    })
    expect(wrapper.get('h2').text()).toContain('Linha central dominada!')
    expect(wrapper.get('.topo').text()).toContain('3 testes aprovados, em 3 dias diferentes e sem')
    expect(wrapper.find('.confete').exists()).toBe(true)
    expect(wrapper.get('.passo').text()).toMatch(
      /A primeira é (hoje|amanhã), a partir das 4h, e leva uns 2 minutos\./,
    )
    expect(wrapper.findAll('.carimbos .feito')).toHaveLength(3)
    expect(principais(wrapper)).toEqual(['Continuar treinando'])
    expect(links(wrapper)).toEqual([
      ['Continuar treinando', { name: 'treino' }],
      ['Voltar pra Jornada', { name: 'jornada' }],
    ])
    expect(montar(resultado).find('.confete').exists()).toBe(false)
  })

  it('fechado em outra aba: virou treino, sem metas e sem a pergunta do dedo', () => {
    const { resultado } = registrarSessao(CTX, estadoTreinado(1), digitar(TEXTO), HOJE, {
      tipo: 'treino',
      indice: 0,
    })
    const wrapper = montar(resultado, { usouAjuda: true })
    expect(wrapper.get('h2').text()).toBe('Esse módulo já tava dominado')
    expect(wrapper.find('.meta').exists()).toBe(false)
    expect(wrapper.find('.pergunta-dedo').exists()).toBe(false)
    expect(wrapper.text()).not.toContain('Feito com ajuda')
    expect(principais(wrapper)).toEqual(['Voltar pra Jornada'])
  })

  it('com ajuda: avisa só quem passou', () => {
    const passou = montar(testar(estadoTreinado(0)).resultado, { usouAjuda: true })
    expect(passou.text()).toContain('Feito com ajuda na tela.')
    const quase = montar(testar(estadoTreinado(0), 5).resultado, { usouAjuda: true })
    expect(quase.text()).not.toContain('Feito com ajuda na tela.')
  })
})

describe('ResultadoTeste no módulo que pede dias diferentes (H14)', () => {
  const MODULO3 = CTX.etapas[2]!
  const carimbos = (wrapper: Tela) =>
    wrapper.findAll('.carimbos li').map((li) => li.text().replace(/\s+/g, ' '))
  const botoes = (wrapper: Tela) => wrapper.findAll('.passo .botoes > *').map((b) => b.text())

  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['Date'], now: new Date(2026, 11, 23, 22) })
  })
  afterEach(() => {
    vi.useRealTimers()
  })

  it('passou hoje: carimba o dia, diz quando volta a contar e por quê', async () => {
    const wrapper = montar(testar(estadoTreinado(2)).resultado, { modulo: MODULO3 })
    expect(wrapper.get('.topo').text()).toContain('O dia de hoje já contou: 1 de 2 dias.')
    expect(carimbos(wrapper)).toEqual(['Dia 1: 23/12, feito', 'Dia 2: amanhã'])
    expect(wrapper.get('.passo').text()).toContain('Próximo teste: amanhã, a partir das 4h')
    expect(wrapper.get('.passo').text()).toContain('uma noite de sono no meio')
  })

  it('o botão roxo é treinar, e outro teste continua a um clique: nada é bloqueado', async () => {
    const wrapper = montar(testar(estadoTreinado(2)).resultado, { modulo: MODULO3 })
    expect(principais(wrapper)).toEqual(['Treinar mais um pouco'])
    expect(links(wrapper)[0]).toEqual(['Treinar mais um pouco', { name: 'treino' }])
    expect(botoes(wrapper)).toEqual([
      'Treinar mais um pouco',
      'Fazer outro teste mesmo assim',
      'Voltar pra Jornada',
    ])
    await wrapper.get('.passo button').trigger('click')
    expect(wrapper.emitted('outroTeste')).toHaveLength(1)
  })

  it('passou de novo no mesmo dia: continua 1 de 2 dias', () => {
    const { resultado } = testar(testar(estadoTreinado(2)).estado)
    const wrapper = montar(resultado, { modulo: MODULO3 })
    expect(wrapper.get('.topo').text()).toContain('1 de 2 dias')
    expect(wrapper.findAll('.carimbos .feito')).toHaveLength(1)
  })

  it('reprovou no teste extra: o que já passou hoje continua valendo', () => {
    const { resultado } = testar(testar(estadoTreinado(2)).estado, 5)
    const wrapper = montar(resultado, { modulo: MODULO3 })
    expect(wrapper.get('.topo').text()).toContain('o teste que você já passou hoje continua')
    expect(wrapper.get('.caminho').text()).toContain('o próximo que conta é amanhã')
    expect(wrapper.find('.carimbos').exists()).toBe(false)
  })

  it('fechou o módulo com um teste extra no caminho: fala dos testes que ele pede', () => {
    const extra = testar(testar(estadoTreinado(2)).estado).estado
    const { resultado } = registrarSessao(CTX, extra, digitar(TEXTO), '2026-12-24')
    const wrapper = montar(resultado, { modulo: MODULO3 })
    expect(wrapper.get('.topo').text()).toContain('Fechou os 2 testes que o módulo pede.')
    expect(wrapper.findAll('.carimbos .feito')).toHaveLength(2)
  })

  it('módulo de um dia só não tem carimbo', () => {
    expect(
      montar(testar(estadoTreinado(0)).resultado)
        .find('.carimbos')
        .exists(),
    ).toBe(false)
  })
})
