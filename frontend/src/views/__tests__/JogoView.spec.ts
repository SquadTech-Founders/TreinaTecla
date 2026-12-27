// O Caça às letras pela tela de verdade: a escolha do modo e partidas do começo ao fim (critérios da H23
// e da H24).
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { enableAutoUnmount, flushPromises } from '@vue/test-utils'
import { usarApiDeMentira } from '@/__tests__/api'
import { esperarRota, montarNaRota } from '@/__tests__/montar'
import {
  AULA_FEITA,
  aulasFeitasAte,
  progressoSalvo,
  salvarProgresso,
  TESTE_REPROVADO,
} from '@/__tests__/progresso'
import { teclar } from '@/__tests__/teclado'
import { CONFIG_PADRAO } from '@/motor'
import { estadoTreinado, treinada } from '@/motor/__tests__/dados'
import { CHAVE_TECLADO } from '@/stores/teclado'
import JogoView from '../JogoView.vue'

enableAutoUnmount(afterEach)
beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date', 'performance', 'setInterval', 'clearInterval'] })
  vi.setSystemTime(new Date('2026-12-27T15:00:00'))
  localStorage.clear()
  localStorage.setItem(CHAVE_TECLADO, 'abnt2')
  usarApiDeMentira()
})
afterEach(() => {
  vi.useRealTimers()
  vi.unstubAllGlobals()
})

async function abrir(modo: string | null = 'relogio') {
  const endereco = `/jogos/caca-letras${modo ? `?modo=${modo}` : ''}`
  const { wrapper, router } = await montarNaRota(JogoView, endereco, {
    naPagina: true,
    props: { id: 'caca-letras' },
  })
  await flushPromises()
  const letra = () => wrapper.get('.letra').text().toLowerCase()
  const placar = () =>
    Object.fromEntries(
      wrapper.findAll('.placar div').map((d) => [d.get('dt').text(), d.get('dd').text()]),
    )
  /** Passa o tempo e aperta uma tecla. */
  async function apertar(tecla: string, ms = 500) {
    vi.advanceTimersByTime(ms)
    teclar(wrapper.get('textarea').element, tecla, { t: performance.now() })
    await wrapper.vm.$nextTick()
  }
  const acertar = async (quantas = 1) => {
    for (let i = 0; i < quantas; i++) await apertar(letra())
  }
  const errar = () => apertar(letra() === 'a' ? 's' : 'a')
  async function esgotarOTempo() {
    vi.advanceTimersByTime(CONFIG_PADRAO.JOGO_DURACAO_MS)
    await flushPromises()
  }
  const botao = (texto: string) => wrapper.findAll('button').find((b) => b.text().includes(texto))!
  return { wrapper, router, letra, placar, apertar, acertar, errar, esgotarOTempo, botao }
}

describe('JogoView com o Caça às letras', () => {
  it('critério da H23: joga só com tecla ensinada, e a partida alimenta as métricas', async () => {
    const aluno = estadoTreinado(1)
    aluno.unidades.k = treinada({ precisao: 0.8 })
    salvarProgresso({ aulas: aulasFeitasAte(2), aluno })
    const { wrapper, letra, placar, acertar, errar, esgotarOTempo } = await abrir()
    expect(wrapper.get('h1').text()).toBe('Caça às letras · Contra o relógio')

    const vistas = new Set<string>()
    for (let i = 0; i < 100; i++) {
      vistas.add(letra())
      await acertar()
    }
    expect([...vistas].sort()).toEqual([...'asdfjklç'].sort())
    await errar()
    expect(placar()).toMatchObject({ Pontos: '980', 'Sequência certinha': '0', Erros: '1' })
    await acertar()
    await esgotarOTempo()

    const resumo = wrapper.get('.resumo').text().replace(/\s+/g, ' ')
    expect(resumo).toContain('Acabou o tempo!')
    expect(resumo).toContain('Pontos980')
    expect(resumo).toContain('Seu recorde980')
    expect(resumo).toContain('Certas de primeira100 de 101 (99%)')
    expect(resumo).toContain('Melhor sequência100')
    expect(resumo).toContain('Tecla por tecla')
    expect(document.activeElement?.tagName).toBe('H2')

    const salvo = progressoSalvo()!
    expect(salvo.sessoes).toMatchObject([
      {
        tipo: 'jogo',
        jogo: 'caca-letras',
        pontos: 980,
        etapaId: 'jklc',
        nivelAjuda: 4,
        acertos: 100,
        erros: 1,
        qualificou: false,
      },
    ])
    expect(salvo.aluno.unidades.k!.precisao).toBeGreaterThan(0.8)
    expect(salvo.aluno.unidades.k!.tempoMs).toBe(200) // o ritmo não muda
    expect(salvo.aluno.etapas).toEqual({})
  })

  it('o relógio só começa na primeira tecla, e a pausa para ele e esconde a letra', async () => {
    salvarProgresso({ aulas: AULA_FEITA })
    const { wrapper, placar, acertar, botao } = await abrir()
    vi.advanceTimersByTime(30_000)
    await wrapper.vm.$nextTick()
    expect(placar().Tempo).toBe('2:00')
    await acertar()
    vi.advanceTimersByTime(500)
    await wrapper.vm.$nextTick()
    expect(placar().Tempo).toBe('2:00') // ainda sobra um pedaço do segundo
    vi.advanceTimersByTime(9500)
    await wrapper.vm.$nextTick()
    expect(placar().Tempo).toBe('1:50')

    await botao('Pausar').trigger('click')
    expect(wrapper.get('.pausa').text()).toContain('Pausado')
    expect(wrapper.get('.desenho').classes()).toContain('escondido')
    expect(wrapper.text()).toContain('Nada sendo gravado agora')
    vi.advanceTimersByTime(60_000)
    await wrapper.vm.$nextTick()
    expect(placar().Tempo).toBe('1:50')

    await botao('Continuar').trigger('click')
    expect(wrapper.get('.desenho').classes()).not.toContain('escondido')
    vi.advanceTimersByTime(1000)
    await wrapper.vm.$nextTick()
    expect(placar().Tempo).toBe('1:49')
  })

  it('errou: a letra espera, o recado diz qual saiu, e depois do segundo erro vem o dedo', async () => {
    salvarProgresso({ aulas: AULA_FEITA })
    const { wrapper, letra, errar, acertar } = await abrir()
    await acertar(2)
    const pedida = letra()
    await errar()
    expect(letra()).toBe(pedida)
    expect(wrapper.get('.letra').classes()).toContain('errada')
    expect(wrapper.get('.recado').text()).toContain(`mas aqui é ${pedida.toUpperCase()}`)
    expect(wrapper.find('.dica').exists()).toBe(false)
    await errar()
    expect(wrapper.get('.dica').text()).toContain('mão esquerda')
    await acertar()
    expect(wrapper.find('.errada').exists()).toBe(true) // no placar, a cor dos erros
    expect(wrapper.get('.letra').classes()).not.toContain('errada')
  })

  it('as últimas teclas: o tempo de cada certa e o que saiu no erro', async () => {
    salvarProgresso({ aulas: AULA_FEITA })
    const { wrapper, letra, apertar, acertar } = await abrir()
    const ultimas = () => wrapper.findAll('.caca li').map((li) => li.text())
    const [primeira, saiu] = [letra().toUpperCase(), 'J']
    await acertar()
    expect(ultimas()).toEqual([primeira]) // a primeira não tem de onde contar
    const segunda = letra().toUpperCase()
    await apertar('j')
    await apertar(segunda.toLowerCase(), 1200)
    expect(ultimas()).toEqual([primeira, `${segunda} → ${saiu}`, `${segunda} 1,2s`])
    await acertar(4)
    expect(ultimas()).toHaveLength(5)
  })

  it('depois de uma pausa, mesmo curta, o tempo não aparece na letra', async () => {
    salvarProgresso({ aulas: AULA_FEITA })
    const { wrapper, letra, acertar, botao } = await abrir()
    await acertar(2)
    await botao('Pausar').trigger('click')
    vi.advanceTimersByTime(1000)
    await botao('Continuar').trigger('click')
    const daVolta = letra().toUpperCase()
    await acertar()
    expect(wrapper.findAll('.caca li')[2]!.text()).toBe(daVolta)
  })

  it('não bateu: o recorde continua o antigo, e um erro nunca vira 100%', async () => {
    const antiga = { ...TESTE_REPROVADO, tipo: 'jogo', jogo: 'caca-letras', pontos: 9000 } as const
    salvarProgresso({ aulas: AULA_FEITA, sessoes: [antiga] })
    const { wrapper, letra, apertar, errar, acertar, esgotarOTempo } = await abrir()
    for (let i = 0; i < 250; i++) await apertar(letra(), 100)
    await errar()
    await acertar()
    await esgotarOTempo()
    expect(wrapper.get('h2').text()).toContain('Acabou o tempo!')
    expect(wrapper.get('dl').text()).toContain('Seu recorde9.000')
    expect(wrapper.get('dl').text()).toContain('250 de 251 (99,6%)')
  })

  it('módulo novo sem a aula feita: joga e salva com as teclas do anterior (P05)', async () => {
    salvarProgresso({ aulas: AULA_FEITA, aluno: estadoTreinado(1, [...'asdf ']) })
    const { letra, acertar, esgotarOTempo } = await abrir()
    for (let i = 0; i < 40; i++) {
      expect('asdf').toContain(letra())
      await acertar()
    }
    await esgotarOTempo()
    expect(progressoSalvo()?.sessoes[0]?.etapaId).toBe('asdf')
  })

  it('bateu o recorde: comemora, e jogar de novo começa do zero', async () => {
    const antiga = { ...TESTE_REPROVADO, tipo: 'jogo', jogo: 'caca-letras', pontos: 20 } as const
    salvarProgresso({ aulas: AULA_FEITA, sessoes: [antiga] })
    const { wrapper, placar, acertar, esgotarOTempo, botao } = await abrir()
    await acertar(3)
    await esgotarOTempo()
    expect(wrapper.get('h2').text()).toContain('Novo recorde!')

    await botao('Jogar de novo').trigger('click')
    expect(placar()).toEqual({
      Pontos: '0',
      'Sequência certinha': '0',
      Erros: '0',
      Tempo: '2:00',
    })
    await botao('Pausar').trigger('click') // já está valendo, sem precisar clicar
    expect(botao('Começar').exists()).toBe(true) // e não "Continuar": ainda não teve tecla
    await botao('Começar').trigger('click')
    await acertar(3)
    await esgotarOTempo()
    expect(wrapper.get('h2').text()).toContain('Acabou o tempo!') // empatar não é bater
    expect(wrapper.get('dl').text()).toContain('Seu recorde30')
    expect(progressoSalvo()?.sessoes).toHaveLength(3)
    expect(wrapper.get('.resumo a').attributes('href')).toBe('/jogos/caca-letras')
  })

  it('o tempo jogando conta na meta do dia', async () => {
    const treino = {
      ...TESTE_REPROVADO,
      tipo: 'treino',
      dia: '2026-12-27',
      duracaoMs: 4.5 * 60_000,
    } as const
    salvarProgresso({ aulas: AULA_FEITA, sessoes: [treino] })
    const { wrapper, acertar, esgotarOTempo } = await abrir()
    await acertar(70) // 35 s digitando: passa dos 5 min do dia
    await esgotarOTempo()
    expect(wrapper.get('.festa').text()).toContain('Meta de hoje batida')
  })

  it('acabou: tecla atrasada não entra, e a partida é salva uma vez só', async () => {
    salvarProgresso({ aulas: AULA_FEITA })
    const { wrapper, acertar, esgotarOTempo } = await abrir()
    await acertar(2)
    const campo = wrapper.get('textarea').element
    await esgotarOTempo()
    teclar(campo, 'a', { t: performance.now() })
    vi.advanceTimersByTime(5000)
    expect(progressoSalvo()?.sessoes).toMatchObject([{ caracteres: 2 }])
  })

  it('fechou no meio: a partida não conta', async () => {
    salvarProgresso({ aulas: AULA_FEITA })
    const { wrapper, acertar } = await abrir()
    await acertar(5)
    wrapper.unmount()
    expect(progressoSalvo()?.sessoes).toEqual([])
  })

  it('Sair da partida volta pra escolha do modo, sem salvar, e de lá pros jogos', async () => {
    salvarProgresso({ aulas: AULA_FEITA })
    const { wrapper, router, acertar } = await abrir()
    await acertar(3)
    expect(wrapper.get('header a').attributes('href')).toBe('/jogos/caca-letras')
    await wrapper.get('header a').trigger('click')
    await flushPromises()
    expect(router.currentRoute.value.fullPath).toBe('/jogos/caca-letras')
    expect(wrapper.find('textarea').exists()).toBe(false)
    expect(wrapper.get('h1').text()).toBe('Caça às letras')
    expect(document.activeElement?.textContent).toBe('Como você quer jogar?')
    expect(wrapper.get('header a').attributes('href')).toBe('/jogos')
    expect(progressoSalvo()?.sessoes).toEqual([])
  })

  it('sem nenhuma aula: vai pra tela Jogos, que explica (RN01)', async () => {
    const { router, wrapper } = await abrir()
    await esperarRota(router, '/jogos')
    expect(wrapper.find('textarea').exists()).toBe(false)
  })
})

describe('os modos', () => {
  const cartoes = (wrapper: Awaited<ReturnType<typeof abrir>>['wrapper']) =>
    Object.fromEntries(
      wrapper.findAll('.modo').map((modo) => [modo.get('h3').text(), modo] as const),
    )

  it('sem modo no endereço: mostra os 8, e clicar num deles abre a partida', async () => {
    salvarProgresso({ aulas: aulasFeitasAte(2), aluno: estadoTreinado(1) })
    const { wrapper, router, placar, acertar } = await abrir(null)
    expect(Object.keys(cartoes(wrapper))).toEqual([
      'Contra o relógio',
      'Relâmpago',
      'Sobrevivência',
      'Sem errar',
      'Tranquilo',
      'Só as difíceis',
      'Pisca',
      'Duas mãos',
    ])
    await cartoes(wrapper)['Relâmpago']!.trigger('click')
    await flushPromises()
    expect(router.currentRoute.value.fullPath).toBe('/jogos/caca-letras?modo=relampago')
    expect(wrapper.get('h1').text()).toBe('Caça às letras · Relâmpago')
    expect(placar().Tempo).toBe('0:30')
    await acertar() // já está valendo, sem precisar clicar
    expect(placar().Pontos).toBe('10')
  })

  it('cada modo tem o seu recorde', async () => {
    const partida = (jogo: string, pontos: number) =>
      ({ ...TESTE_REPROVADO, tipo: 'jogo', jogo, pontos }) as const
    salvarProgresso({
      aulas: AULA_FEITA,
      sessoes: [partida('caca-letras', 1240), partida('caca-letras-tranquilo', 1)],
    })
    const { wrapper } = await abrir(null)
    expect(cartoes(wrapper)['Contra o relógio']!.text()).toContain('Seu recorde: 1.240 pontos')
    expect(cartoes(wrapper)['Tranquilo']!.text()).toContain('Seu recorde: 1 ponto')
    expect(cartoes(wrapper)['Pisca']!.text()).not.toContain('recorde')
  })

  it('só com a mão esquerda: o Duas mãos diz quando abre, e o endereço dele não fura a trava', async () => {
    salvarProgresso({ aulas: AULA_FEITA })
    const { wrapper } = await abrir('duas-maos')
    expect(wrapper.find('textarea').exists()).toBe(false)
    expect(wrapper.get('h1').text()).toBe('Caça às letras')
    expect(wrapper.findAll('a.modo')).toHaveLength(7)
    expect(wrapper.get('div.modo').text()).toContain('Duas mãos')
    expect(wrapper.get('div.modo').text()).toContain('Abre depois da aula do Módulo 2')
  })

  it('modo que não existe: mostra a escolha', async () => {
    salvarProgresso({ aulas: AULA_FEITA })
    const { wrapper } = await abrir('inventado')
    expect(wrapper.findAll('.modo')).toHaveLength(8)
  })

  it('Sem errar: errou, acabou, com o placar contando as letras; salva no modo certo', async () => {
    salvarProgresso({ aulas: AULA_FEITA })
    const { wrapper, placar, acertar, errar } = await abrir('sem-errar')
    expect(wrapper.find('.anel').exists()).toBe(false)
    expect(wrapper.text()).not.toContain('O tempo começa')
    await acertar(5)
    expect(placar()).toEqual({
      Pontos: '50',
      'Sequência certinha': '5',
      Erros: '0',
      Faltam: '195',
    })
    await errar()
    await flushPromises()
    expect(wrapper.get('h2').text()).toContain('Errou, acabou!')
    expect(progressoSalvo()?.sessoes).toMatchObject([
      { tipo: 'jogo', jogo: 'caca-letras-sem-errar', pontos: 50, acertos: 5, erros: 1 },
    ])
  })

  it('errou logo na primeira tecla: a partida também fecha e fica salva', async () => {
    salvarProgresso({ aulas: AULA_FEITA })
    const { wrapper, errar } = await abrir('sem-errar')
    await errar()
    await flushPromises()
    expect(wrapper.get('dl').text()).toContain('0 de 1 (0%)')
    expect(progressoSalvo()?.sessoes).toMatchObject([{ pontos: 0, acertos: 0, erros: 1 }])
  })

  it('Tranquilo: fecha nas 40 letras, e o recorde de outro modo não entra na conta', async () => {
    const antiga = { ...TESTE_REPROVADO, tipo: 'jogo', jogo: 'caca-letras', pontos: 9000 } as const
    salvarProgresso({ aulas: AULA_FEITA, sessoes: [antiga] })
    const { wrapper, acertar } = await abrir('tranquilo')
    await acertar(40)
    await flushPromises()
    expect(wrapper.get('h2').text()).toContain('Você fez todas!')
    expect(progressoSalvo()?.sessoes).toMatchObject([{}, { pontos: 400, caracteres: 40 }])
    expect(wrapper.get('dl').text()).toContain('Seu recorde400')
  })

  it('Sobrevivência: o tempo sobe na certa e desce no erro, e o anel mostra ele', async () => {
    salvarProgresso({ aulas: AULA_FEITA })
    const { wrapper, placar, acertar, errar } = await abrir('sobrevivencia')
    expect(placar().Tempo).toBe('0:20')
    expect(wrapper.find('.anel').exists()).toBe(true)
    expect(wrapper.text()).toContain('O tempo começa na primeira tecla')
    await acertar()
    expect(placar().Tempo).toBe('0:22')
    await errar()
    expect(placar().Tempo).toBe('0:18')
    vi.advanceTimersByTime(20_000)
    await flushPromises()
    expect(wrapper.get('h2').text()).toContain('Acabou o tempo!')
  })

  it('o anel: esvazia, e a letra atrasada não dá ponto', async () => {
    salvarProgresso({ aulas: AULA_FEITA })
    const { wrapper, letra, placar, apertar, acertar } = await abrir()
    const vazio = () => Number(wrapper.get('.resta').attributes('stroke-dashoffset'))
    expect(wrapper.text()).toContain('O anel é o tempo da letra')
    expect(vazio()).toBe(0)
    await acertar()
    vi.advanceTimersByTime(1000)
    await wrapper.vm.$nextTick()
    expect(vazio()).toBeGreaterThan(200)
    await apertar(letra(), 3000)
    expect(vazio()).toBe(0)
    expect(placar()).toMatchObject({ Pontos: '10', 'Sequência certinha': '2' })
  })

  it('a tecla vale pelo instante dela, e não pela última atualização do relógio', async () => {
    salvarProgresso({ aulas: AULA_FEITA })
    const { letra, placar, apertar, acertar } = await abrir()
    await acertar()
    await apertar(letra(), 2950) // o anel era de 2.910
    expect(placar().Pontos).toBe('10')
  })

  it('Pisca: a letra some, e aparece de novo para quem errou', async () => {
    salvarProgresso({ aulas: AULA_FEITA })
    const { wrapper, letra, acertar, apertar } = await abrir('pisca')
    await acertar()
    const pedida = letra()
    vi.advanceTimersByTime(700)
    await wrapper.vm.$nextTick()
    expect(letra()).toBe('?')
    await apertar(pedida === 'a' ? 's' : 'a', 100)
    expect(letra()).toBe(pedida)
  })
})
