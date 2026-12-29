import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { enableAutoUnmount, flushPromises } from '@vue/test-utils'
import { usarApiDeMentira } from '@/__tests__/api'
import { acessoDe, ANA } from '@/__tests__/apiDaConta'
import { montarNaRota } from '@/__tests__/montar'
import { aulasFeitasAte, comRevisao, progressoSalvo, salvarProgresso } from '@/__tests__/progresso'
import { estadoTreinado } from '@/motor/__tests__/dados'
import { CHAVE_CONTA, useContaStore } from '@/stores/conta'
import MissoesView from '../MissoesView.vue'

enableAutoUnmount(afterEach)
beforeEach(() => {
  localStorage.clear()
  usarApiDeMentira()
})
afterEach(() => {
  vi.useRealTimers()
  vi.unstubAllGlobals()
})

// Dominou a linha central no dia 03/12, uma quinta: as semanas vão de quinta a quarta
const DOMINOU = comRevisao({ nivel: 6, falhas: 0, proxima: '2027-03-01' })

/** Abre a tela às tantas horas de um dia de dezembro, por cima do que já estiver salvo. */
async function abrir(dia: string, hora = '15:00') {
  vi.useFakeTimers({ now: new Date(`2026-12-${dia}T${hora}:00`), toFake: ['Date'] })
  const { wrapper } = await montarNaRota(MissoesView, '/missoes')
  await flushPromises()
  const cartao = (qual: string) => {
    const achado = wrapper.find(`.missao.${qual}`)
    return achado.exists() ? achado.text().replace(/\s+/g, ' ') : null
  }
  const responder = async (qual: string, texto: string) => {
    const botoes = wrapper.get(`.missao.${qual}`).findAll('button')
    await botoes.find((b) => b.text().startsWith(texto))!.trigger('click')
  }
  const anteriores = () => wrapper.get('.anteriores').text().replace(/\s+/g, ' ')
  return { wrapper, cartao, responder, anteriores }
}

describe('MissoesView: trancada', () => {
  it('antes de dominar a linha central: diz como libera e mostra um exemplo que não clica', async () => {
    salvarProgresso({ aulas: aulasFeitasAte(5), aluno: estadoTreinado(4) })
    const { wrapper, cartao, anteriores } = await abrir('05')
    expect(wrapper.get('.trancado').text()).toContain('quando você dominar a linha central')
    expect(cartao('exemplo')).toContain('Missão da semana · exemplo')
    expect(cartao('exemplo')).toContain('Linha central na vida real')
    expect(wrapper.get('fieldset').attributes('disabled')).toBeDefined()
    expect(wrapper.findAll('fieldset button')).toHaveLength(4)
    expect(cartao('atual')).toBeNull()
    expect(anteriores()).toContain('A primeira chega depois do Módulo 5.')
  })
})

describe('MissoesView: aberta', () => {
  beforeEach(() => salvarProgresso(DOMINOU))

  it('critério da H28: depois da consolidação, aparece uma missão por semana', async () => {
    const titulos: string[] = []
    for (const dia of ['03', '09', '10', '16', '17']) {
      const { wrapper } = await abrir(dia)
      expect(wrapper.find('.trancado').exists()).toBe(false)
      expect(wrapper.findAll('.missao.atual')).toHaveLength(1)
      titulos.push(wrapper.get('.missao.atual h2').text())
      wrapper.unmount()
    }
    expect(titulos).toEqual([
      'Linha central na vida real',
      'Linha central na vida real',
      'Volta pra casa',
      'Volta pra casa',
      'Polegar no espaço',
    ])
  })

  it('no meio da semana, diz quando a pergunta abre', async () => {
    const { wrapper, cartao, anteriores } = await abrir('05')
    expect(cartao('atual')).toContain('termina quarta')
    expect(cartao('atual')).toContain('No último dia (quarta, 09/12), volta aqui')
    expect(wrapper.find('.missao button').exists()).toBe(false)
    expect(anteriores()).toContain('Cada missão entra quando você contar como foi.')
  })

  it('no último dia, responde e pode trocar. O dia vira às 4h (RN16)', async () => {
    const { wrapper, cartao, responder } = await abrir('10', '03:30')
    expect(cartao('atual')).toContain('termina hoje')
    expect(cartao('atual')).toContain('Ninguém tá vigiando.')
    await responder('atual', '1 ou 2')
    expect(cartao('atual')).toContain('Valeu! A próxima missão chega amanhã.')
    await responder('atual', 'Nenhum')
    expect(cartao('atual')).toContain('A mesma missão volta amanhã')
    expect(wrapper.findAll('[aria-pressed="true"]').map((b) => b.text())).toEqual(['Nenhum'])
    expect(progressoSalvo()?.missoes).toMatchObject([
      { inicio: '2026-12-03', missao: 'vida-real', resposta: 'nenhum' },
    ])
  })

  it('"nenhum" traz a mesma missão na semana seguinte, e ela fica no histórico', async () => {
    const antes = await abrir('09')
    await antes.responder('atual', 'Nenhum')
    antes.wrapper.unmount()
    const { cartao, anteriores } = await abrir('10')
    expect(cartao('passada')).toBeNull()
    expect(cartao('atual')).toContain('Linha central na vida real')
    expect(anteriores()).toContain(
      'Linha central na vida real03/12 a 09/12Dias que deu certo: Nenhum',
    )
  })

  it('esqueceu de responder: conta na semana seguinte, e o recado fica na tela', async () => {
    const { cartao, responder, anteriores } = await abrir('11')
    expect(cartao('passada')).toContain('Semana passada · conta como foiterminou quarta')
    expect(cartao('atual')).toContain('Volta pra casa')

    await responder('passada', 'Nenhum')
    expect(cartao('passada')).toContain('A mesma missão volta agora')
    expect(cartao('atual')).toContain('Linha central na vida real')
    await responder('passada', 'Todos')
    expect(cartao('passada')).toContain('Bora pra próxima.')
    expect(cartao('atual')).toContain('Volta pra casa')
    expect(anteriores()).toContain('Nada aqui ainda')

    const depois = await abrir('11')
    expect(depois.cartao('passada')).toBeNull()
    expect(depois.anteriores()).toContain('Todos, sou brabo')
  })

  it('as duas perguntas abertas: responder uma não some com a outra', async () => {
    const { cartao, responder } = await abrir('16')
    await responder('passada', '3 a 6')
    await responder('atual', 'Todos')
    expect(cartao('passada')).toContain('Bora pra próxima.')
    expect(cartao('atual')).toContain('chega amanhã')
    expect(progressoSalvo()?.missoes.map((m) => [m.inicio, m.missao, m.resposta])).toEqual([
      ['2026-12-03', 'vida-real', 'tres-a-seis'],
      ['2026-12-10', 'volta-pra-casa', 'todos'],
    ])
  })

  it('sumiu por semanas: só a passada dá pra contar, e o histórico não cobra as outras', async () => {
    const primeira = await abrir('09')
    await primeira.responder('atual', 'Todos')
    primeira.wrapper.unmount()
    const { wrapper, cartao } = await abrir('31')
    expect(cartao('passada')).toContain('Mindinho trabalha')
    expect(cartao('atual')).toContain('G e H na esticadinha')
    expect(wrapper.findAll('.anteriores li')).toHaveLength(1)
  })

  it('o histórico vem do mais novo pro mais antigo', async () => {
    for (const dia of ['09', '16']) {
      const tela = await abrir(dia)
      await tela.responder('atual', 'Todos')
      tela.wrapper.unmount()
    }
    const { wrapper } = await abrir('17')
    expect(wrapper.findAll('.anteriores li strong').map((s) => s.text())).toEqual([
      'Volta pra casa',
      'Linha central na vida real',
    ])
  })
})

describe('MissoesView: quando não dá pra mostrar', () => {
  it('API fora do ar: avisa, e tenta de novo', async () => {
    salvarProgresso(DOMINOU)
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => new Response(null, { status: 502 })),
    )
    const { wrapper, cartao } = await abrir('05')
    expect(wrapper.find('.trancado').exists()).toBe(false)
    usarApiDeMentira()
    await wrapper.get('.caixa-aviso button').trigger('click')
    await flushPromises()
    expect(cartao('atual')).toContain('Linha central na vida real')
  })

  it('computador novo, com conta: espera o progresso, e não diz que tá trancado', async () => {
    localStorage.setItem(CHAVE_CONTA, 'sim')
    vi.stubGlobal(
      'fetch',
      vi.fn(async (url: string) =>
        url.startsWith('/api/auth') ? acessoDe(ANA) : new Promise<Response>(() => {}),
      ),
    )
    const { wrapper } = await montarNaRota(MissoesView, '/missoes')
    await useContaStore().continuar()
    await flushPromises()
    expect(wrapper.text()).toContain('Buscando seu progresso na conta...')
    expect(wrapper.find('.trancado').exists()).toBe(false)
  })
})
