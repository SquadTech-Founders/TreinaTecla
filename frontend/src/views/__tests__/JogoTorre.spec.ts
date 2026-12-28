// A Torre de precisão pela tela de verdade: a escolha do modo e partidas do começo ao fim (critério da
// H26). O que é igual em todos os jogos (pausa, recado, recorde) está no JogoView.spec.ts.
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { enableAutoUnmount, flushPromises } from '@vue/test-utils'
import { usarApiDeMentira, vocabularioCom } from '@/__tests__/api'
import { montarNaRota } from '@/__tests__/montar'
import {
  AULA_FEITA,
  aulasFeitasAte,
  progressoSalvo,
  salvarProgresso,
  TESTE_REPROVADO,
} from '@/__tests__/progresso'
import { teclar } from '@/__tests__/teclado'
import { estadoTreinado, PALAVRAS_EXEMPLO, PALAVRAS_MODULO_1 } from '@/motor/__tests__/dados'
import { CHAVE_TECLADO } from '@/stores/teclado'
import JogoView from '../JogoView.vue'

enableAutoUnmount(afterEach)
beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date', 'performance', 'setInterval', 'clearInterval'] })
  vi.setSystemTime(new Date('2026-12-27T15:00:00'))
  localStorage.clear()
  localStorage.setItem(CHAVE_TECLADO, 'abnt2')
  // O vocabulário inteiro, com palavras que ainda não dá para digitar
  usarApiDeMentira(vocabularioCom([...PALAVRAS_MODULO_1, ...PALAVRAS_EXEMPLO, 'casa', 'mundo']))
})
afterEach(() => {
  vi.useRealTimers()
  vi.unstubAllGlobals()
})

async function abrir(modo: string | null = 'classica') {
  const { wrapper } = await montarNaRota(
    JogoView,
    `/jogos/torre-precisao${modo ? `?modo=${modo}` : ''}`,
    { naPagina: true, props: { id: 'torre-precisao' } },
  )
  await flushPromises()
  const placar = () =>
    Object.fromEntries(
      wrapper.findAll('.placar div').map((d) => [d.get('dt').text(), d.get('dd').text()]),
    )
  /** O que está escrito na sequência, com os espaços. */
  const sequencia = () =>
    wrapper
      .findAll('.letra')
      .map((letra) => letra.element.textContent)
      .join('')
  /** Os andares de pé no desenho, sem o próximo. */
  const andares = () => wrapper.findAll('.andar:not(.proximo)').length
  async function apertar(tecla: string) {
    vi.advanceTimersByTime(300)
    teclar(wrapper.get('textarea').element, tecla, { t: performance.now() })
    await wrapper.vm.$nextTick()
  }
  /** Digita a sequência da vez, com o espaço do fim, e devolve ela. */
  async function subir() {
    const texto = sequencia()
    for (const letra of texto) await apertar(letra)
    await flushPromises()
    return texto
  }
  /** Erra a primeira letra (o J não está no Módulo 1) e termina a sequência. */
  async function falhar() {
    await apertar('j')
    return subir()
  }
  return { wrapper, placar, sequencia, andares, apertar, subir, falhar }
}

describe('JogoView com a Torre de precisão', () => {
  it('critério da H26: a perfeita sobe com bônus, o erro derruba, e a partida alimenta as métricas', async () => {
    salvarProgresso({ aulas: AULA_FEITA })
    const { wrapper, placar, sequencia, andares, apertar, subir, falhar } = await abrir()
    expect(wrapper.get('h1').text()).toBe('Torre de precisão · Clássica')
    expect(wrapper.text()).toContain('A torre cai um andar.')
    expect(placar()).toEqual({
      Pontos: '0',
      Andares: '0',
      'Perfeitas seguidas': '0',
      Faltam: '12',
    })
    const primeira = await subir()
    expect(primeira).toMatch(/^[asdf]+( [asdf]+)* $/)
    expect(placar()).toEqual({
      Pontos: String(primeira.length * 10 + 20),
      Andares: '1',
      'Perfeitas seguidas': '1',
      Faltam: '11',
    })
    await subir()
    await subir()
    expect(andares()).toBe(3)
    expect(wrapper.get('.sequencia').text()).toContain('pra subir o andar 4:')

    await apertar('j')
    expect(placar()).toMatchObject({ Andares: '2', 'Perfeitas seguidas': '0', Faltam: '9' })
    expect(wrapper.get('.sequencia').text()).toContain('Essa não sobe mais')
    expect(wrapper.get('.proximo').classes()).toContain('errou')
    expect(wrapper.findAll('.letra.errada')).toHaveLength(1)
    expect(wrapper.get('.recado').text()).toContain('mas aqui é')
    const resto = sequencia()
    await apertar(resto[0]!)
    expect(wrapper.findAll('.letra.teve-erro')).toHaveLength(1) // corrigida, continua marcada
    for (const letra of resto.slice(1)) await apertar(letra)
    expect(wrapper.findAll('.letra.teve-erro')).toHaveLength(0)
    expect(placar()).toMatchObject({ Andares: '2', Faltam: '8' })
    expect(wrapper.get('.proximo').classes()).not.toContain('errou')

    for (let i = 0; i < 7; i++) await subir()
    await falhar()
    expect(wrapper.get('h2').text()).toContain('Torre pronta!')
    const resumo = wrapper.get('.resumo dl').text()
    expect(resumo).toContain('Andares de pé8')
    expect(resumo).toContain('Torre mais alta9')
    expect(resumo).not.toContain('Melhor sequência')
    const salvo = progressoSalvo()!
    expect(salvo.sessoes).toMatchObject([
      { tipo: 'jogo', jogo: 'torre-precisao', erros: 2, qualificou: false },
    ])
    // Sequência de verdade: o ritmo da tecla também entra na média (letrasSoltas: false)
    expect(salvo.aluno.unidades.a!.tempoMs).toBeGreaterThan(0)
    expect(salvo.aluno.etapas).toEqual({})
  })

  it('a sequência: o que já saiu, o cursor, a barra e o espaço no fim', async () => {
    salvarProgresso({ aulas: AULA_FEITA })
    const { wrapper, sequencia, apertar } = await abrir()
    const texto = sequencia()
    const barra = () => (wrapper.get('.barra div').element as HTMLElement).style.width
    expect(barra()).toBe('0%')
    expect(wrapper.get('.confirma').classes()).toContain('apagado')
    await apertar(texto[0]!)
    expect(wrapper.findAll('.feita')).toHaveLength(1)
    expect(wrapper.get('.atual').element.textContent).toBe(texto[1])
    for (const letra of texto.slice(1, -1)) await apertar(letra)
    expect(parseFloat(barra())).toBeCloseTo((100 * (texto.length - 1)) / texto.length, 1)
    expect(wrapper.get('.confirma').classes()).not.toContain('apagado')
  })

  it('exercício motor aparece sublinhado e com a legenda; sem exercício, sem legenda', async () => {
    salvarProgresso({ aulas: AULA_FEITA })
    const comExercicio = await abrir()
    let achou = false
    for (let i = 0; i < 11; i++) {
      const tem = comExercicio.wrapper.find('.bloco.motor').exists()
      achou ||= tem
      expect(comExercicio.wrapper.get('.legenda').classes('apagado')).toBe(!tem)
      await comExercicio.subir()
    }
    expect(achou).toBe(true)
    const soPalavras = await abrir('so-palavras')
    expect(soPalavras.wrapper.get('.legenda').classes('apagado')).toBe(true)
  })

  it('Arranha-céu: torre alta mostra só o topo, os corações se apagam, e a 3ª queda acaba', async () => {
    salvarProgresso({ aulas: AULA_FEITA })
    const { wrapper, andares, apertar, subir, falhar } = await abrir('arranha-ceu')
    for (let i = 0; i < 10; i++) await subir()
    expect(andares()).toBe(8)
    expect(wrapper.get('.proximo').text()).toBe('andar 11?')
    // Subiu mais um: o de baixo sai de cena, e os outros descem, sem redesenhar a torre inteira
    const desenho = () => wrapper.findAll('.andar:not(.proximo)').map((andar) => andar.element)
    const antes = desenho()
    await subir()
    expect(desenho().slice(0, 7)).toEqual(antes.slice(1))
    await falhar()
    await falhar()
    expect(wrapper.get('.vidas').attributes('aria-label')).toBe('1 de 3')
    await apertar('j')
    await flushPromises()
    expect(wrapper.get('h2').text()).toContain('A torre não aguentou!')
    expect(progressoSalvo()?.sessoes).toMatchObject([{ jogo: 'torre-precisao-arranha-ceu' }])
  })

  it('De cabeça: o que falta vira pontinho, menos o espaço, e volta no erro', async () => {
    salvarProgresso({ aulas: AULA_FEITA })
    const { sequencia, apertar } = await abrir('de-cabeca')
    const texto = sequencia()
    await apertar(texto[0]!)
    expect(sequencia()).toBe(texto[0] + texto.slice(1).replace(/[^ ]/g, '\u00B7'))
    await apertar('j')
    expect(sequencia()).toBe(texto)
  })

  it('Torre torta: o desenho inclina, e a tela diz quanto', async () => {
    salvarProgresso({ aulas: AULA_FEITA })
    const { wrapper, apertar } = await abrir('torta')
    expect(wrapper.get('.graus').text()).toBe('inclinação: 0 de 16 graus')
    await apertar('j')
    expect(wrapper.get('.graus').text()).toBe('inclinação: 4 de 16 graus')
    expect(wrapper.get('.predio').attributes('style')).toContain('4deg')
  })

  it('a escolha: no Módulo 1, só o Duas mãos espera; no Módulo 2, abre tudo', async () => {
    const antiga = {
      ...TESTE_REPROVADO,
      tipo: 'jogo',
      jogo: 'torre-precisao',
      pontos: 860,
    } as const
    salvarProgresso({ aulas: AULA_FEITA, sessoes: [antiga] })
    const { wrapper } = await abrir(null)
    expect(wrapper.findAll('a.modo')).toHaveLength(11)
    expect(wrapper.get('a.modo').text()).toContain('Seu recorde: 860 pontos')
    expect(wrapper.get('div.modo').text()).toContain('Abre depois da aula do Módulo 2')

    localStorage.clear()
    localStorage.setItem(CHAVE_TECLADO, 'abnt2')
    salvarProgresso({ aulas: aulasFeitasAte(2), aluno: estadoTreinado(1) })
    expect((await abrir(null)).wrapper.findAll('a.modo')).toHaveLength(12)
  })
})
