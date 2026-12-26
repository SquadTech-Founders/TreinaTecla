// A meta do dia e o embalo (H36) pelas telas de verdade: o cartão da Jornada, a festa no fim da
// sessão que bateu a meta, e o que cada uma guarda.
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { enableAutoUnmount, flushPromises } from '@vue/test-utils'
import type { Component } from 'vue'
import { usarApiDeMentira } from '@/__tests__/api'
import { montarNaRota } from '@/__tests__/montar'
import {
  AULA_FEITA,
  comRevisao,
  progressoSalvo,
  REPROVADO_COM_FRACA,
  salvarProgresso,
  TESTE_REPROVADO,
} from '@/__tests__/progresso'
import { teclar } from '@/__tests__/teclado'
import { estadoTreinado } from '@/motor/__tests__/dados'
import type { SessaoSalva } from '@/progresso/formato'
import { CHAVE_TECLADO } from '@/stores/teclado'
import AulaView from '../AulaView.vue'
import FocoView from '../FocoView.vue'
import JornadaView from '../JornadaView.vue'
import RecuperacaoView from '../RecuperacaoView.vue'
import RevisaoView from '../RevisaoView.vue'
import TesteView from '../TesteView.vue'
import TreinoView from '../TreinoView.vue'

const HOJE = '2026-12-26'

enableAutoUnmount(afterEach)
beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'] })
  vi.setSystemTime(new Date(`${HOJE}T15:00:00`))
  localStorage.clear()
  localStorage.setItem(CHAVE_TECLADO, 'abnt2')
  usarApiDeMentira()
})
afterEach(() => {
  vi.useRealTimers()
  vi.unstubAllGlobals()
})

/** Um treino do módulo 1 com tantos minutos. */
function treino(dia: string, minutos: number, mudancas: Partial<SessaoSalva> = {}): SessaoSalva {
  return {
    ...TESTE_REPROVADO,
    codigo: crypto.randomUUID(),
    tipo: 'treino',
    dia,
    iniciadaEm: new Date(`${dia}T12:00:00`).toISOString(),
    duracaoMs: minutos * 60_000,
    ...mudancas,
  }
}

const ultimaSalva = () => progressoSalvo()?.sessoes.slice(-1)[0]

async function abrir(tela: Component, endereco: string) {
  const { wrapper } = await montarNaRota(tela, endereco, { naPagina: true })
  await flushPromises()
  async function digitarTudo(intervalo = 300) {
    const campo = wrapper.get('textarea').element
    const texto = wrapper.get('.texto').element.textContent ?? ''
    ;[...texto].forEach((letra, i) => teclar(campo, letra, { t: i * intervalo }))
    await flushPromises()
  }
  return { wrapper, digitarTudo }
}

describe('Meta de hoje, na Jornada', () => {
  const cartao = async () => (await abrir(JornadaView, '/jornada')).wrapper.get('.meta')

  it('quem nunca treinou: 0 de 5 min, sem precisão', async () => {
    const meta = await cartao()
    expect(meta.get('.recado').text()).toBe('0 de 5 min. Faltam 5 minutos pra pegar embalo.')
    expect(meta.get('[role="progressbar"]').attributes()).toMatchObject({
      'aria-valuenow': '0',
      'aria-valuemax': '5',
      'aria-valuetext': '0 de 5 minutos',
    })
    expect(meta.find('.precisao').exists()).toBe(false)
  })

  it('no meio do caminho: a barra, o que falta e a precisão de hoje, sem a aula', async () => {
    salvarProgresso({
      aulas: AULA_FEITA,
      sessoes: [
        treino('2026-12-25', 5, { acertos: 1, erros: 99 }),
        treino(HOJE, 1, { tipo: 'aula', acertos: 0, erros: 100 }),
        treino(HOJE, 3, { acertos: 95, erros: 5 }),
      ],
    })
    const meta = await cartao()
    expect(meta.get('.recado').text()).toBe(
      '4 de 5 min. Falta 1 minutinho pro embalo subir pra 2 dias.',
    )
    expect(meta.get('.barra div').attributes('style')).toContain('width: 80%')
    expect(meta.get('.precisao').text()).toBe('Precisão hoje: 95%')
  })

  it('passou da meta: a barra para no fim, e a conta continua', async () => {
    salvarProgresso({ sessoes: [treino(HOJE, 9)] })
    const meta = await cartao()
    expect(meta.classes()).toContain('bateu')
    expect(meta.get('.recado').text()).toBe(
      '9 de 5 min. Meta batida! Embalo: 1 dia. Pode continuar à vontade.',
    )
    expect(meta.get('.barra div').attributes('style')).toContain('width: 100%')
    expect(meta.get('[role="progressbar"]').attributes('aria-valuenow')).toBe('5')
  })

  it('treino às 3h30 ainda é do dia anterior (RN16)', async () => {
    vi.setSystemTime(new Date(`${HOJE}T03:30:00`))
    salvarProgresso({ sessoes: [treino('2026-12-25', 5)] })
    expect((await cartao()).text()).toContain('Meta batida!')
    vi.setSystemTime(new Date(`${HOJE}T04:30:00`))
    expect((await cartao()).text()).toContain('0 de 5 min.')
  })

  it('a meta e as teclas que dão trabalho ficam do lado, e a meta vem antes dos módulos', async () => {
    const { wrapper } = await abrir(JornadaView, '/jornada')
    const partes = wrapper.findAll('.colunas > *').map((parte) => parte.classes()[0])
    expect(partes).toEqual(['antes', 'lado', 'curso'])
    expect(wrapper.find('.lado > .meta').exists()).toBe(true)
  })
})

describe('Meta de hoje batida: a festa', () => {
  /** Faltam segundos para a meta: a sessão seguinte completa. */
  const QUASE = [treino('2026-12-25', 5), treino(HOJE, 4.9)]
  const festa = (wrapper: Awaited<ReturnType<typeof abrir>>['wrapper']) => wrapper.find('.festa')

  it('no fim da rodada que bateu a meta, com o embalo novo, e só nela', async () => {
    salvarProgresso({ aulas: AULA_FEITA, sessoes: QUASE })
    const { wrapper, digitarTudo } = await abrir(TreinoView, '/treino')
    await digitarTudo()
    expect(festa(wrapper).text()).toContain('Meta de hoje batida!')
    expect(festa(wrapper).text()).toContain('Seu embalo agora é de 2 dias.')

    await wrapper.get('.resumo button').trigger('click') // mais uma rodada
    await flushPromises()
    await digitarTudo()
    expect(wrapper.find('.resumo').exists()).toBe(true)
    expect(festa(wrapper).exists()).toBe(false)
  })

  it('ainda falta: a rodada termina sem festa', async () => {
    salvarProgresso({ aulas: AULA_FEITA, sessoes: [treino(HOJE, 1)] })
    const { wrapper, digitarTudo } = await abrir(TreinoView, '/treino')
    await digitarTudo()
    expect(wrapper.find('.resumo').exists()).toBe(true)
    expect(festa(wrapper).exists()).toBe(false)
  })

  it('no teste, mesmo sem passar nele', async () => {
    salvarProgresso({ aulas: AULA_FEITA, sessoes: QUASE })
    const { wrapper, digitarTudo } = await abrir(TesteView, '/teste')
    // Tecla fora da meta: a tela avisa que tá cedo, e o botão deixa fazer
    const assimMesmo = wrapper.findAll('button').find((b) => b.text().includes('mesmo assim'))
    await assimMesmo!.trigger('click')
    await flushPromises()
    await digitarTudo()
    expect(wrapper.get('.resultado').classes()).toContain('quase')
    expect(festa(wrapper).exists()).toBe(true)
  })

  it('na revisão', async () => {
    const base = comRevisao({ nivel: 2, proxima: HOJE, falhas: 0 })
    salvarProgresso({ ...base, sessoes: QUASE })
    const { wrapper, digitarTudo } = await abrir(RevisaoView, '/revisao?modulo=5')
    await digitarTudo()
    expect(ultimaSalva()).toMatchObject({ tipo: 'revisao', metaMin: 5 })
    expect(festa(wrapper).exists()).toBe(true)
  })

  it('na recuperação', async () => {
    const aluno = estadoTreinado(0)
    aluno.unidades.s!.precisao = 0.8
    const reprovou = { ...REPROVADO_COM_FRACA, dia: '2026-12-24' }
    salvarProgresso({ aulas: AULA_FEITA, aluno, sessoes: [reprovou, ...QUASE] })
    const { wrapper, digitarTudo } = await abrir(RecuperacaoView, '/recuperacao')
    await digitarTudo()
    expect(ultimaSalva()?.tipo).toBe('recuperacao')
    expect(festa(wrapper).exists()).toBe(true)
  })

  it('no treino de uma tecla só, que é um extra, mas é treino', async () => {
    salvarProgresso({ aulas: AULA_FEITA, sessoes: QUASE })
    const { wrapper, digitarTudo } = await abrir(FocoView, '/foco?tecla=f')
    await digitarTudo()
    expect(festa(wrapper).exists()).toBe(true)
  })

  it('na prática da aula (DEC-302)', async () => {
    salvarProgresso({ aulas: { asdf: { partesFeitas: 3, concluida: false } }, sessoes: QUASE })
    const { wrapper, digitarTudo } = await abrir(AulaView, '/aula')
    await digitarTudo()
    expect(wrapper.find('.feito').exists()).toBe(true)
    expect(festa(wrapper).exists()).toBe(true)
  })
})

describe('A meta que cada sessão guarda', () => {
  it('é a do começo do dia: dominar teclas nesta rodada só muda a de amanhã', async () => {
    const aluno = estadoTreinado(0, ['a', 's', 'd'])
    aluno.unidades.f = { ...aluno.unidades.a!, precisao: 0.9499 }
    salvarProgresso({ aulas: AULA_FEITA, aluno })
    const { digitarTudo } = await abrir(TreinoView, '/treino')
    await digitarTudo(200)
    expect(progressoSalvo()?.aluno.unidades.f!.precisao).toBeGreaterThan(0.95)
    expect(progressoSalvo()?.sessoes[0]?.metaMin).toBe(5)

    const recado = async () =>
      (await abrir(JornadaView, '/jornada')).wrapper.get('.meta .minutos').text()
    expect(await recado()).toBe('5 min')
    vi.setSystemTime(new Date('2026-12-27T15:00:00'))
    expect(await recado()).toBe('6 min')
  })
})
