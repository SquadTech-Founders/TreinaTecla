import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { enableAutoUnmount, flushPromises } from '@vue/test-utils'
import { usarApiDeMentira } from '@/__tests__/api'
import { acessoDe, ANA } from '@/__tests__/apiDaConta'
import { montarNaRota } from '@/__tests__/montar'
import { aulasFeitasAte, salvarProgresso, TESTE_REPROVADO } from '@/__tests__/progresso'
import type * as Grafico from '@/components/progresso/grafico'
import { CONFIG_PADRAO, diaDoAluno, somarDias } from '@/motor'
import { estadoTreinado } from '@/motor/__tests__/dados'
import type { SessaoSalva } from '@/progresso/formato'
import { CHAVE_CONTA, useContaStore } from '@/stores/conta'
import { useTemaStore } from '@/stores/tema'
import ProgressoView from '../ProgressoView.vue'

/** O que foi para o Chart.js. O jsdom não tem canvas, então o desenho de verdade é do navegador. */
const { desenhos } = vi.hoisted(() => ({
  desenhos: [] as { dados: Grafico.DadosDoGrafico; apagado: boolean }[],
}))
vi.mock('@/components/progresso/grafico', () => ({
  montarGrafico: (dados: Grafico.DadosDoGrafico) => dados,
  Chart: class {
    desenho: (typeof desenhos)[number]
    constructor(_canvas: HTMLCanvasElement, dados: Grafico.DadosDoGrafico) {
      this.desenho = { dados, apagado: false }
      desenhos.push(this.desenho)
    }
    destroy() {
      this.desenho.apagado = true
    }
  },
}))

enableAutoUnmount(afterEach)
beforeEach(() => {
  localStorage.clear()
  desenhos.length = 0
  usarApiDeMentira()
})
afterEach(() => {
  vi.unstubAllGlobals()
})

let quantas = 0
/** Uma sessão de 100 tentativas em alguns minutos, tantos dias atrás. */
function sessao(diasAtras: number, mudancas: Partial<SessaoSalva> = {}): SessaoSalva {
  quantas++
  const dia = somarDias(diaDoAluno({ config: CONFIG_PADRAO }), -diasAtras)
  return {
    ...TESTE_REPROVADO,
    codigo: `33333333-3333-4333-8333-${String(quantas).padStart(12, '0')}`,
    mudanca: quantas,
    tipo: 'treino',
    iniciadaEm: `${dia}T12:00:00.000Z`,
    dia,
    acertos: 95,
    erros: 5,
    caracteres: 250,
    duracaoMs: 5 * 60_000,
    ...mudancas,
  }
}

function comSessoes(sessoes: SessaoSalva[], etapaAtual = 1) {
  salvarProgresso({
    comeco: { papoRetoVisto: true, modulo0Concluido: true },
    aulas: aulasFeitasAte(etapaAtual + 1),
    aluno: estadoTreinado(etapaAtual),
    sessoes,
    mudancas: quantas + 1,
  })
}

async function abrir() {
  const { wrapper } = await montarNaRota(ProgressoView, '/progresso')
  await flushPromises()
  /** "Precisão média|95%|+5 pontos nesse período" */
  const cartoes = () =>
    wrapper.findAll('.numero').map((n) =>
      n
        .findAll('dt, dd')
        .map((e) => e.text())
        .join('|'),
    )
  /** O gráfico que está na tela agora: 0 = precisão, 1 = velocidade. */
  const grafico = (qual: 0 | 1) => desenhos.filter((d) => !d.apagado)[qual]!.dados
  const periodo = (texto: string) =>
    wrapper
      .findAll('.periodo button')
      .find((b) => b.text() === texto)!
      .trigger('click')
  return { wrapper, cartoes, grafico, periodo }
}

describe('ProgressoView', () => {
  it('critério da H22: os números e os gráficos saem das sessões do aluno', async () => {
    comSessoes([
      sessao(4, { acertos: 90, erros: 10, etapaId: 'asdf' }),
      sessao(1, { acertos: 95, erros: 5, caracteres: 300, etapaId: 'jklc' }),
      sessao(1, { acertos: 99, erros: 1, caracteres: 400, etapaId: 'jklc' }),
    ])
    const { wrapper, cartoes, grafico } = await abrir()
    expect(cartoes()).toEqual([
      'Precisão média|94,6%|+7 pontos nesse período',
      'Velocidade média|13 PPM|+4 PPM nesse período',
      'Tempo treinado|15 min|em 2 dias',
      'Embalo|1 dia|é o seu maior até hoje · meta hoje: 7 min',
    ])
    expect(grafico(0)).toMatchObject({
      valores: [90, 97],
      textos: ['90%', '97%'],
      meta: 96,
      marcos: [
        { posicao: 0, texto: 'M1' },
        { posicao: 1, texto: 'M2' },
      ],
      eixo: { minimo: 85, maximo: 100 },
    })
    expect(grafico(1)).toMatchObject({ valores: [10, 14], meta: null, eixo: { maximo: 20 } })
    expect(wrapper.get('canvas').attributes('aria-label')).toContain('de 90% em')
    expect(wrapper.findAll('.subiu')).toHaveLength(2)
  })

  it('o período muda os cartões e os gráficos, mas não o embalo nem os dias', async () => {
    comSessoes([
      sessao(60, { etapaId: 'asdf' }),
      sessao(20, { acertos: 80, erros: 20 }),
      sessao(6, { etapaId: 'jklc' }),
      sessao(0),
    ])
    const { wrapper, cartoes, grafico, periodo } = await abrir()
    expect(wrapper.get('.periodo [aria-pressed="true"]').text()).toBe('30 dias')
    expect(grafico(0).valores).toEqual([80, 95, 95])
    expect(grafico(0).eixo.minimo).toBe(80)
    expect(grafico(0).marcos).toEqual([{ posicao: 1, texto: 'M2' }]) // o M1 é de antes
    const embalo = cartoes()[3]

    await periodo('7 dias')
    expect(cartoes()[2]).toBe('Tempo treinado|10 min|em 2 dias')
    expect(grafico(0).valores).toEqual([95, 95])
    expect(grafico(0).marcos).toEqual([{ posicao: 0, texto: 'M2' }])

    await periodo('Tudo')
    expect(cartoes()[0]).toContain('desde o começo')
    expect(cartoes()[2]).toBe('Tempo treinado|20 min|em 4 dias')
    expect(grafico(1).valores).toHaveLength(4)
    expect(cartoes()[3]).toBe(embalo)
    expect(wrapper.findAll('.dias .bateu')).toHaveLength(3) // 60 dias atrás não cabe em 4 semanas
    expect(desenhos.filter((d) => !d.apagado)).toHaveLength(2)
  })

  it('a aula e o treino de uma tecla contam no tempo, e não na precisão', async () => {
    comSessoes([
      sessao(2),
      sessao(1, { tipo: 'foco', acertos: 50, erros: 50 }),
      sessao(0, { tipo: 'aula', acertos: 10, erros: 90 }),
    ])
    const { cartoes, grafico } = await abrir()
    expect(cartoes()[0]).toBe('Precisão média|95%|Treina em mais um dia pra comparar')
    expect(cartoes()[2]).toBe('Tempo treinado|15 min|em 3 dias')
    expect(grafico(0).valores).toEqual([95])
  })

  it('caiu: mostra, sem verde', async () => {
    comSessoes([sessao(1, { acertos: 99, erros: 1 }), sessao(0)])
    const { wrapper, cartoes } = await abrir()
    expect(cartoes()[0]).toContain('-4 pontos nesse período')
    expect(wrapper.find('.subiu').exists()).toBe(false)
  })

  it('o recorde do embalo continua depois que ele desce', async () => {
    comSessoes([sessao(9), sessao(8), sessao(7), sessao(1)])
    const { wrapper, cartoes, periodo } = await abrir()
    await periodo('7 dias') // o embalo e o quadro continuam olhando para tudo
    expect(cartoes()[3]).toBe('Embalo|1 dia|seu maior foi 3 dias · meta hoje: 7 min')
    expect(wrapper.findAll('.dias .bateu')).toHaveLength(4)
  })

  it('dias treinados: meta batida, treino sem bater e hoje', async () => {
    comSessoes([sessao(27), sessao(28), sessao(3, { duracaoMs: 60_000 })])
    const { wrapper } = await abrir()
    const quadradinhos = wrapper.findAll('.dias span')
    expect(quadradinhos).toHaveLength(28)
    expect(quadradinhos[0]!.classes()).toEqual(['bateu'])
    expect(quadradinhos[24]!.classes()).toEqual(['treinou'])
    expect(quadradinhos[24]!.attributes('title')).toContain('treinou, sem bater a meta')
    expect(quadradinhos[27]!.classes()).toEqual(['nada', 'hoje'])
    expect(wrapper.get('.dias').attributes('aria-label')).toBe(
      'Nas últimas 4 semanas: 2 dias com treino, 1 dia com a meta batida.',
    )
  })

  it('no módulo 5, que cobra velocidade, a meta aparece nos dois gráficos', async () => {
    comSessoes([sessao(0, { caracteres: 5 * 5 * 31 })], 4)
    const { wrapper, grafico } = await abrir()
    expect(grafico(0).meta).toBe(97)
    expect(grafico(1)).toMatchObject({ meta: 15, eixo: { minimo: 0, maximo: 35 } })
    expect(wrapper.text()).toContain('meta dos testes: 15 PPM')
    expect(wrapper.findAll('ol .concluido')).toHaveLength(5)
    expect(wrapper.get('ol .atual').text()).toBe('M5: em andamento')
  })

  it('os números de cada gráfico também estão numa tabela, do dia mais novo ao mais antigo', async () => {
    comSessoes([sessao(4, { acertos: 90, erros: 10 }), sessao(1, { acertos: 97, erros: 3 })])
    const { wrapper, grafico } = await abrir()
    const tabelas = wrapper.findAll('figure details')
    expect(tabelas).toHaveLength(2)
    expect(tabelas[0]!.attributes('open')).toBeUndefined() // começa fechada
    expect(tabelas[0]!.get('summary').text()).toBe('Ver os números em tabela')
    const [antes, depois] = grafico(0).rotulos
    const linhas = tabelas[0]!
      .findAll('tbody tr')
      .map((l) => l.findAll('th, td').map((c) => c.text()))
    expect(linhas).toEqual([
      [depois, '97%'],
      [antes, '90%'],
    ])
    expect(tabelas[1]!.get('caption').text()).toBe(wrapper.findAll('figure h2')[1]!.text())
  })

  it('trocar o tema desenha de novo, com as cores novas', async () => {
    comSessoes([sessao(0)])
    await abrir()
    expect(desenhos).toHaveLength(2)
    useTemaStore().alternar()
    await flushPromises()
    expect(desenhos.map((d) => d.apagado)).toEqual([true, true, false, false])
  })

  it('sair da tela apaga os gráficos', async () => {
    comSessoes([sessao(0)])
    const { wrapper } = await abrir()
    wrapper.unmount()
    expect(desenhos.every((d) => d.apagado)).toBe(true)
  })

  it('sem nenhuma sessão: diz onde o progresso começa', async () => {
    const { wrapper } = await abrir()
    expect(wrapper.text()).toContain('Seu progresso começa na primeira aula')
    expect(wrapper.get('.vazio a').attributes('href')).toBe('/jornada')
    expect(wrapper.find('.periodo').exists()).toBe(false)
  })

  it('só fez a aula: o tempo aparece, e os gráficos esperam o primeiro treino', async () => {
    comSessoes([sessao(0, { tipo: 'aula' })], 0)
    const { wrapper, cartoes } = await abrir()
    expect(cartoes()[0]).toBe('Precisão média|—|Aparece aqui depois do primeiro treino.')
    expect(cartoes()[2]).toBe('Tempo treinado|5 min|em 1 dia')
    expect(wrapper.find('canvas').exists()).toBe(false)
  })

  it('parou de treinar: avisa que não teve treino no período, e "Tudo" traz de volta', async () => {
    comSessoes([sessao(50)])
    const { wrapper, cartoes, periodo } = await abrir()
    expect(cartoes()[0]).toBe('Precisão média|—|Nenhum treino nesse período.')
    expect(wrapper.find('canvas').exists()).toBe(false)
    await periodo('Tudo')
    expect(wrapper.findAll('canvas')).toHaveLength(2)
    expect(desenhos).toHaveLength(2)
  })

  it('computador novo: espera o progresso chegar da conta (DEC-276)', async () => {
    const doCurso = vi.mocked(fetch).getMockImplementation()!
    vi.mocked(fetch).mockImplementation(async (url, opcoes) => {
      if (String(url) === '/api/auth/refresh') return acessoDe(ANA)
      if (String(url) === '/api/progresso') return new Promise(() => {})
      return doCurso(url, opcoes)
    })
    localStorage.setItem(CHAVE_CONTA, 'sim')
    const { wrapper } = await abrir()
    await useContaStore().continuar()
    await flushPromises()
    expect(wrapper.text()).toContain('Buscando seu progresso na conta...')
    expect(wrapper.text()).not.toContain('Seu progresso começa na primeira aula')
  })

  it('API fora do ar: avisa, e o botão busca de novo', async () => {
    vi.stubGlobal('fetch', vi.fn<typeof fetch>().mockRejectedValue(new Error('fora')))
    comSessoes([sessao(0)])
    const { wrapper } = await abrir()
    expect(wrapper.find('.numeros').exists()).toBe(false)
    usarApiDeMentira()
    await wrapper.get('.progresso button').trigger('click')
    await flushPromises()
    expect(wrapper.find('.numeros').exists()).toBe(true)
  })
})
