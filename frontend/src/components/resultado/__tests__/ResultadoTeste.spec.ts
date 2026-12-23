import { describe, expect, it } from 'vitest'

import { mount, RouterLinkStub } from '@vue/test-utils'
import { registrarSessao, type EstadoAluno, type ResultadoSessao } from '@/motor'
import { CTX, digitar, estadoTreinado, treinada } from '@/motor/__tests__/dados'
import ResultadoTeste from '../ResultadoTeste.vue'

const HOJE = '2026-12-23'
const TEXTO = 'asdf fdsa sad fada '.repeat(9)
const [MODULO1, MODULO2] = [CTX.etapas[0]!, CTX.etapas[1]!]

/** O resultado de verdade, saído do motor, de um teste do módulo 1. */
function testar(estado: EstadoAluno, errarNo = Infinity) {
  const eventos = digitar(TEXTO).flatMap((evento, i) =>
    i % errarNo === errarNo - 1 ? [{ ...evento, digitado: 'j', t: evento.t - 50 }, evento] : evento,
  )
  return registrarSessao(CTX, estado, eventos, HOJE)
}

function montar(
  resultado: ResultadoSessao,
  extras: { usouAjuda?: boolean; aberto?: boolean } = {},
) {
  return mount(ResultadoTeste, {
    props: {
      resultado,
      config: CTX.config,
      etapa: MODULO1,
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

  it('não passou: a tecla mais fraca aparece no recado e no caminho de volta (DEC-119)', () => {
    const estado = estadoTreinado(0)
    estado.unidades.a = treinada({ precisao: 0.8 }) // também abaixo, mas menos
    estado.unidades.s = treinada({ precisao: 0.1 })
    const wrapper = montar(testar(estado).resultado)
    expect(wrapper.get('.topo').text()).toContain('Eita, o S tá te dando trabalho')
    expect(wrapper.findAll('.caminho li').map((li) => li.text())).toEqual([
      'Uma rodada de treino: ela já puxa mais o S.',
      'Teste novo: libera assim que a rodada terminar.',
    ])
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
    expect(wrapper.get('.caminho').text()).toContain('pra firmar a mão')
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

  it('testes de sobra, mas em poucos dias: explica que precisa de dias diferentes', () => {
    const { resultado } = testar(estadoTreinado(0))
    const progresso = { testes: 2, testesNecessarios: 2, dias: 1, diasNecessarios: 2 }
    expect(
      montar({ ...resultado, progresso })
        .get('.topo')
        .text(),
    ).toContain('precisam ser em 2 dias diferentes (até agora: 1)')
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
    const progresso = { testes: 3, testesNecessarios: 3, dias: 3, diasNecessarios: 3 }
    const wrapper = mount(ResultadoTeste, {
      props: {
        resultado: { ...resultado, progresso },
        config: CTX.config,
        etapa: CTX.etapas[4]!,
        usouAjuda: false,
        dedo: null,
      },
      global: { stubs: { RouterLink: RouterLinkStub } },
    })
    expect(wrapper.get('h2').text()).toContain('Linha central dominada!')
    expect(wrapper.get('.topo').text()).toContain('3 testes aprovados, em 3 dias diferentes e sem')
    expect(wrapper.find('.confete').exists()).toBe(true)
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
