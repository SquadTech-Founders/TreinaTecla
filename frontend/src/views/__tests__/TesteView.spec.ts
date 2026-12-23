import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { enableAutoUnmount, flushPromises } from '@vue/test-utils'
import { usarApiDeMentira } from '@/__tests__/api'
import { esperarRota, montarNaRota } from '@/__tests__/montar'
import { AULA_FEITA, progressoSalvo, salvarProgresso, TESTE_REPROVADO } from '@/__tests__/progresso'
import { teclar } from '@/__tests__/teclado'
import type { EstadoAluno } from '@/motor'
import { estadoTreinado, treinada } from '@/motor/__tests__/dados'
import { CHAVE_TECLADO } from '@/stores/teclado'
import TesteView from '../TesteView.vue'

enableAutoUnmount(afterEach)
beforeEach(() => {
  localStorage.clear()
  localStorage.setItem(CHAVE_TECLADO, 'abnt2')
  usarApiDeMentira()
})
afterEach(() => {
  vi.unstubAllGlobals()
})

async function montarTeste(aluno: EstadoAluno = estadoTreinado(0)) {
  salvarProgresso({ aulas: AULA_FEITA, aluno, sessoes: progressoSalvo()?.sessoes ?? [] })
  return abrirTeste()
}

async function abrirTeste() {
  const { wrapper, router } = await montarNaRota(TesteView, '/teste', { naPagina: true })
  await flushPromises()
  const texto = () => wrapper.get('.texto').element.textContent ?? ''
  /** Digita o teste inteiro. Com errarNo, a cada tantas letras sai uma errada antes. */
  async function digitarTudo(errarNo = Infinity) {
    const campo = wrapper.get('textarea').element
    let t = 0
    ;[...texto()].forEach((letra, i) => {
      if (i % errarNo === errarNo - 1) teclar(campo, 'j', { t: (t += 300) })
      teclar(campo, letra, { t: (t += 300) })
    })
    await flushPromises()
  }
  return { wrapper, router, texto, digitarTudo }
}

describe('TesteView', () => {
  it('teclas na meta: abre direto no teste, com as regras na tela e sem botão de pausar', async () => {
    const { wrapper, texto } = await montarTeste()
    expect(wrapper.get('h1').text()).toBe('Teste do Módulo 1 · ASDF')
    expect(wrapper.get('.barra').text()).toContain('Agora vale nota')
    expect(wrapper.get('.contador').text()).toBe(`0 de ${texto().length} caracteres`)
    expect(texto().length).toBeGreaterThanOrEqual(150)
    expect(texto()).toMatch(/^[asdf ]+$/)
    expect(wrapper.findAll('.regras dd').map((dd) => dd.text())).toEqual([
      '96%',
      '95% ou mais',
      'sem cobrança',
    ])
    expect(wrapper.get('header').text()).toContain('Desistir')
    expect(wrapper.get('header').text()).not.toContain('Pausar')
  })

  it('dois testes aprovados dominam o módulo (RN15)', async () => {
    const { wrapper, digitarTudo } = await montarTeste()
    await digitarTudo()
    expect(wrapper.get('.resultado').text()).toContain('Teste aprovado.')
    expect(wrapper.get('.resultado').text()).toContain(
      '1 de 2 testes aprovados. Falta 1 pra dominar o módulo.',
    )
    expect(document.activeElement?.tagName).toBe('H2')
    expect(wrapper.get('h1').text()).toBe('Resultado · Teste do Módulo 1')

    await wrapper.get('.resultado .primario').trigger('click')
    await flushPromises()
    expect(wrapper.get('.barra').text()).toContain('nível 4') // já tem teste aprovado
    await digitarTudo()
    expect(wrapper.get('.resultado h2').text()).toContain('Módulo 1 · ASDF dominado!')
    expect(wrapper.get('.passo').text()).toContain('Módulo 2 · JKLÇ')
    expect(wrapper.get('.passo').text()).toContain('fica pronta na próxima versão')
    expect(wrapper.get('.resultado .primario').attributes('href')).toBe('/jornada')
    expect(progressoSalvo()?.aluno.etapas.asdf?.status).toBe('dominada')
    expect(progressoSalvo()?.sessoes.map((s) => [s.tipo, s.qualificou])).toEqual([
      ['teste', true],
      ['teste', true],
    ])
  })

  it('reprovou: diz o que faltou em português e manda para o treino', async () => {
    const { wrapper, digitarTudo } = await montarTeste()
    await digitarTudo(10)
    expect(wrapper.get('.resultado h2').text()).toContain('Quase!')
    expect(wrapper.get('.faltou').text()).toContain('a meta é 96%')
    expect(wrapper.get('.resultado .primario').attributes('href')).toBe('/treino')
    expect(progressoSalvo()?.sessoes[0]).toMatchObject({ tipo: 'teste', qualificou: false })
  })

  it('"você usou o dedo certo?": marcou, salvou e deu a dica; o teste seguinte pergunta de novo', async () => {
    const { wrapper, digitarTudo } = await montarTeste()
    await digitarTudo()
    const pergunta = () => wrapper.get('.pergunta-dedo')
    const marcadas = () =>
      wrapper
        .findAll<HTMLInputElement>('.pergunta-dedo input')
        .map((radio) => radio.element.checked)
    expect(marcadas()).toEqual([false, false, false])
    expect(pergunta().get('[role=status]').text()).toContain('O navegador não vê seus dedos')
    expect(progressoSalvo()?.sessoes[0]?.dedoCerto).toBeNull() // responder é opcional

    await pergunta().findAll('input')[1]!.setValue()
    expect(marcadas()).toEqual([false, true, false])
    expect(pergunta().get('[role=status]').text()).toContain('Normal no começo.')
    expect(progressoSalvo()?.sessoes[0]).toMatchObject({ dedoCerto: 'as-vezes', qualificou: true })

    await wrapper.get('.resultado button.primario').trigger('click')
    await digitarTudo()
    expect(marcadas()).toEqual([false, false, false])
    expect(progressoSalvo()?.sessoes.map((s) => s.dedoCerto)).toEqual(['as-vezes', null])
  })

  it('depois de reprovar, pede uma rodada de treino antes (DEC-119)', async () => {
    salvarProgresso({
      aulas: AULA_FEITA,
      aluno: estadoTreinado(0),
      sessoes: [TESTE_REPROVADO],
    })
    const { wrapper } = await abrirTeste()
    expect(wrapper.find('.area').exists()).toBe(false)
    expect(wrapper.get('.caixa-aviso').text()).toContain('Primeiro, uma rodada de treino')
    expect(wrapper.findAll('.acoes > *')).toHaveLength(1)
    wrapper.unmount()

    salvarProgresso({
      aulas: AULA_FEITA,
      aluno: estadoTreinado(0),
      sessoes: [TESTE_REPROVADO, { ...TESTE_REPROVADO, tipo: 'treino' }],
    })
    expect((await abrirTeste()).wrapper.find('.area').exists()).toBe(true)
  })

  it('tecla abaixo da meta: avisa qual é e deixa ir mesmo assim', async () => {
    const aluno = estadoTreinado(0, [...'asd '])
    aluno.unidades.s = treinada({ precisao: 0.88 })
    const { wrapper } = await montarTeste(aluno)
    expect(wrapper.find('.area').exists()).toBe(false)
    expect(wrapper.get('.caixa-aviso').text()).toContain(
      'Ainda não chegaram lá: S (88%), F (ainda não treinou). O teste cobra 95% em cada tecla',
    )
    await wrapper.get('.acoes button').trigger('click')
    expect(wrapper.find('.area').exists()).toBe(true)
  })

  it('pedir ajuda marca o teste, mas no módulo 1 ele vale', async () => {
    const { wrapper, digitarTudo } = await montarTeste()
    const pedir = wrapper.findAll('.area button').find((b) => b.text() === 'Preciso de ajuda')
    await pedir!.trigger('click')
    await digitarTudo()
    expect(progressoSalvo()?.sessoes[0]).toMatchObject({
      nivelAjuda: 3,
      usouAjuda: true,
      qualificou: true,
    })
    expect(wrapper.get('.resultado').text()).toContain('Feito com ajuda na tela.')
  })

  it('teclado na tela (nível 1) já conta como ajuda; no nível 3, sem pedir, não', async () => {
    const novato = await montarTeste(estadoTreinado(0, []))
    await novato.wrapper.get('.acoes button').trigger('click')
    await novato.digitarTudo()
    expect(progressoSalvo()?.sessoes[0]).toMatchObject({ nivelAjuda: 1, usouAjuda: true })
    novato.wrapper.unmount()

    localStorage.removeItem('treinatecla.progresso')
    const { digitarTudo } = await montarTeste()
    await digitarTudo()
    expect(progressoSalvo()?.sessoes[0]).toMatchObject({ nivelAjuda: 3, usouAjuda: false })
  })

  it('perdeu o foco: espera, e volta de onde parou sem mexer na nota', async () => {
    const { wrapper, texto } = await montarTeste()
    const campo = wrapper.get('textarea').element
    const letras = [...texto()]
    letras.slice(0, 40).forEach((letra, i) => teclar(campo, letra, { t: i * 300 }))
    campo.blur()
    await wrapper.vm.$nextTick()
    expect(wrapper.get('.area').text()).toContain('Pausado')
    expect(wrapper.get('.contador').text()).toContain('40 de')

    await wrapper.get('.area').trigger('click')
    const volta = 40 * 300 + 60_000 // um minuto depois
    letras.slice(40).forEach((letra, i) => teclar(campo, letra, { t: volta + i * 300 }))
    await flushPromises()
    expect(wrapper.get('.resultado h2').text()).toContain('Teste aprovado.')
    expect(progressoSalvo()?.sessoes[0]?.taxaHesitacao).toBe(0)
  })

  it('sem a aula feita, vai para a aula', async () => {
    salvarProgresso()
    const { router } = await abrirTeste()
    await esperarRota(router, 'aula')
  })

  it('módulo da vez ainda sem aula: não há teste, vai para a Jornada', async () => {
    const { router } = await montarTeste(estadoTreinado(1))
    await esperarRota(router, 'jornada')
  })
})
