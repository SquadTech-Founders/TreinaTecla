import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { enableAutoUnmount, flushPromises } from '@vue/test-utils'
import { usarApiDeMentira } from '@/__tests__/api'
import { esperarRota, montarNaRota } from '@/__tests__/montar'
import {
  AULA_FEITA,
  aulasFeitasAte,
  progressoSalvo,
  REPROVADO_COM_FRACA,
  salvarProgresso,
  TESTE_REPROVADO,
} from '@/__tests__/progresso'
import { teclar } from '@/__tests__/teclado'
import { diaDoAluno, type EstadoAluno } from '@/motor'
import { CTX, estadoTreinado, PALAVRAS_EXEMPLO, treinada } from '@/motor/__tests__/dados'
import { useProgressoStore } from '@/stores/progresso'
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
    expect(wrapper.get('.nota').text()).toContain('No Módulo 5 ele deixa de valer.')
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
    expect(wrapper.get('.resultado .primario').text()).toBe('Bora pro Módulo 2')
    expect(wrapper.get('.resultado .primario').attributes('href')).toBe('/aula')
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

  it('reprovou com tecla fraca: o teste espera o treino e a recuperação (H16)', async () => {
    const aluno = estadoTreinado(0)
    aluno.unidades.s = treinada({ precisao: 0.8 })
    const sessoes = [REPROVADO_COM_FRACA]
    salvarProgresso({ aulas: AULA_FEITA, aluno, sessoes })
    const antes = await abrirTeste()
    expect(antes.wrapper.get('.caixa-aviso').text()).toContain(
      'Faz uma rodada pra aquecer e a recuperação do S, e o teste libera de novo.',
    )
    expect(antes.wrapper.get('.acoes a').attributes('href')).toBe('/treino')
    antes.wrapper.unmount()

    sessoes.push({ ...REPROVADO_COM_FRACA, tipo: 'treino' })
    salvarProgresso({ aulas: AULA_FEITA, aluno, sessoes })
    const { wrapper } = await abrirTeste()
    expect(wrapper.find('.area').exists()).toBe(false)
    expect(wrapper.get('.caixa-aviso h2').text()).toBe('Agora, a recuperação do S')
    const botoes = wrapper.findAll('.acoes > *').map((b) => [b.text(), b.attributes('href')])
    expect(botoes).toEqual([['Fazer a recuperação', '/recuperacao']])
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

  it('evita as palavras do último treino do módulo (RN08)', async () => {
    salvarProgresso({ aulas: aulasFeitasAte(4), aluno: estadoTreinado(3) })
    const { wrapper } = await montarNaRota(TesteView, '/teste', { naPagina: true })
    const doTreino = PALAVRAS_EXEMPLO.filter((_, i) => i % 2 === 0)
    useProgressoStore().lembrarPalavras('gh', doTreino)
    await flushPromises() // os módulos chegaram: o teste é montado agora
    const palavras = wrapper.findAll('.item:not(.motor)').map((item) => item.text())
    expect(palavras.length).toBeGreaterThan(0)
    expect(palavras.filter((palavra) => doTreino.includes(palavra))).toEqual([])
  })

  it('curso concluído: não há teste, vai para a Jornada', async () => {
    const { router } = await montarTeste(estadoTreinado(5))
    await esperarRota(router, 'jornada')
  })
})

describe('TesteView no Módulo 5, em que ajuda não vale (RN17)', () => {
  async function montarChefao(aluno: EstadoAluno, aprovados: string[] = []) {
    aluno.etapas.linha_central = {
      status: 'em_treino',
      sessoesQualificadas: aprovados,
      dominadaEm: null,
      revisao: null,
    }
    salvarProgresso({ aulas: aulasFeitasAte(5), aluno })
    return abrirTeste()
  }

  it('o teclado nunca aparece sozinho, nem para quem caiu de precisão', async () => {
    const aluno = estadoTreinado(4)
    for (const metrica of Object.values(aluno.unidades)) metrica.precisao = 0.7
    const { wrapper } = await montarChefao(aluno)
    await wrapper.get('.acoes button').trigger('click') // "fazer o teste mesmo assim"
    expect(wrapper.get('.barra').text()).toContain('nível 3')
    expect(wrapper.find('.teclado').exists()).toBe(false)
    expect(wrapper.get('.nota').text()).toContain('Se pedir ajuda, ele não vale.')
  })

  it('pediu ajuda: avisa na hora que não vale, e o teste não aprova', async () => {
    const { wrapper, digitarTudo } = await montarChefao(estadoTreinado(4))
    const pedir = wrapper.findAll('.area button').find((b) => b.text() === 'Preciso de ajuda')
    await pedir!.trigger('click')
    expect(wrapper.get('.nota').text()).toContain('este teste não vai valer')
    await digitarTudo()
    expect(wrapper.get('.faltou').text()).toContain('Teste feito com ajuda')
    expect(progressoSalvo()?.sessoes[0]).toMatchObject({ usouAjuda: true, qualificou: false })
  })

  it('passar no primeiro teste ainda não é a festa', async () => {
    const { wrapper, digitarTudo } = await montarChefao(estadoTreinado(4))
    await digitarTudo()
    expect(wrapper.get('.resultado h2').text()).toContain('Teste aprovado.')
    expect(wrapper.find('.confete').exists()).toBe(false)
    expect(wrapper.findAll('.resultado .primario')).toHaveLength(1)
  })

  it('o teste de hoje já contou: explica por que não adianta, e deixa fazer (H14)', async () => {
    const { wrapper, digitarTudo } = await montarChefao(estadoTreinado(4), [diaDoAluno(CTX)])
    expect(wrapper.find('.area').exists()).toBe(false)
    const aviso = wrapper.get('.caixa-aviso').text()
    expect(aviso).toContain('O teste de hoje já contou')
    expect(aviso).toContain('testes em 3 dias diferentes')
    expect(aviso).toContain('uma noite de sono no meio')
    expect(wrapper.get('.acoes .primario').attributes('href')).toBe('/treino')

    await wrapper.get('.acoes button').trigger('click') // "fazer o teste mesmo assim"
    await digitarTudo()
    expect(wrapper.get('.resultado h2').text()).toContain('Teste aprovado.')
    expect(wrapper.get('.topo').text()).toContain('1 de 3 dias')
    expect(progressoSalvo()?.aluno.etapaAtual).toBe(4)
    expect(progressoSalvo()?.aluno.etapas.linha_central?.sessoesQualificadas).toHaveLength(2)

    // "Fazer outro teste mesmo assim": já explicado, começa direto
    await wrapper.get('.passo button').trigger('click')
    expect(wrapper.find('.area').exists()).toBe(true)
  })

  it('no dia seguinte, o teste abre direto', async () => {
    const { wrapper } = await montarChefao(estadoTreinado(4), ['2026-12-01'])
    expect(wrapper.find('.area').exists()).toBe(true)
  })

  it('o último teste, no terceiro dia, fecha a linha central', async () => {
    const { wrapper, digitarTudo } = await montarChefao(estadoTreinado(4), [
      '2026-12-01',
      '2026-12-02',
    ])
    await digitarTudo()
    expect(wrapper.get('.resultado h2').text()).toContain('Linha central dominada!')
    expect(wrapper.get('.resultado .primario').attributes('href')).toBe('/treino')
    expect(progressoSalvo()?.aluno.etapaAtual).toBe(5)
  })
})
