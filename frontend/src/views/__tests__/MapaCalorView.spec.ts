import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { enableAutoUnmount, flushPromises } from '@vue/test-utils'
import { usarApiDeMentira } from '@/__tests__/api'
import { acessoDe, ANA } from '@/__tests__/apiDaConta'
import { montarNaRota } from '@/__tests__/montar'
import { aulasFeitasAte, salvarProgresso } from '@/__tests__/progresso'
import type { EstadoAluno } from '@/motor'
import { estadoTreinado, treinada } from '@/motor/__tests__/dados'
import { CHAVE_CONTA, useContaStore } from '@/stores/conta'
import MapaCalorView from '../MapaCalorView.vue'

enableAutoUnmount(afterEach)
beforeEach(() => {
  localStorage.clear()
  usarApiDeMentira()
})
afterEach(() => {
  vi.unstubAllGlobals()
})

async function abrir(endereco = '/mapa-de-calor') {
  const { wrapper } = await montarNaRota(MapaCalorView, endereco)
  await flushPromises()
  const botao = (nome: string) =>
    wrapper.findAll('.escolha button').find((b) => b.text().startsWith(nome))!
  const tecla = (rotulo: string) => wrapper.findAll('.tecla').find((t) => t.text() === rotulo)!
  /** O que o cartão diz, com os espaços arrumados. */
  const cartao = () => wrapper.get('.cartao').text().replace(/\s+/g, ' ')
  return { wrapper, botao, tecla, cartao }
}

/** No módulo 2, com uma tecla em cada estado. */
function umaEmCadaEstado(): EstadoAluno {
  const aluno = estadoTreinado(1)
  const consolidadaEm = '2026-12-01'
  aluno.unidades.a = treinada({ consolidadaEm })
  aluno.unidades.s = treinada({ consolidadaEm, precisao: 0.915 })
  aluno.unidades.k = treinada({ precisao: 0.8899, tentativas: 58, acertos: 52, tempoMs: 320 })
  aluno.unidades.ç = treinada({ precisao: 0.93 })
  return aluno
}

describe('MapaCalorView', () => {
  it('critério da H21: as cores seguem os 5 estados, e clicar leva pro treino da tecla', async () => {
    salvarProgresso({ aulas: aulasFeitasAte(2), aluno: umaEmCadaEstado() })
    const { wrapper, botao, tecla, cartao } = await abrir()
    const cores = { A: 'sucesso', S: 'laranja', D: 'info', K: 'erro', Ç: 'aviso' }
    for (const [rotulo, cor] of Object.entries(cores)) {
      expect(tecla(rotulo).attributes('style')).toContain(`var(--${cor})`)
      expect(botao(rotulo).attributes('style')).toContain(`var(--${cor})`)
    }
    expect(wrapper.findAll('.legenda li')).toHaveLength(5)

    await tecla('Ç').trigger('click')
    expect(cartao()).toContain('Em desenvolvimento')
    expect(cartao()).toContain('dedo mindinho da mão direita')
    const link = wrapper.get('.cartao a')
    expect(link.text()).toBe('Treinar só o Ç')
    expect(link.attributes('href')).toBe('/foco?tecla=%C3%A7')
  })

  it('abre na tecla mais fraca, com os números dela', async () => {
    salvarProgresso({ aulas: aulasFeitasAte(2), aluno: umaEmCadaEstado() })
    const { wrapper, botao, cartao } = await abrir()
    expect(cartao()).toContain('Precisão média88,9%')
    expect(cartao()).toContain('Tempo médio320 ms')
    expect(cartao()).toContain('Tentativas58 de 75')
    expect(cartao()).toContain('Ritmo1,6x mais lenta')
    expect(botao('K').attributes('aria-pressed')).toBe('true')
    expect(wrapper.findAll('[aria-pressed="true"]')).toHaveLength(1)
    expect(wrapper.get('.tecla.destaque').text()).toBe('K')
  })

  it('tecla rara que ficou pra trás: o cartão também leva pro jogo (DEC-204)', async () => {
    salvarProgresso({ aulas: aulasFeitasAte(2), aluno: umaEmCadaEstado() })
    const { wrapper, botao } = await abrir()
    const links = () =>
      wrapper.findAll('.cartao a').map((a) => [a.text(), a.attributes('href')] as const)
    expect(links()).toEqual([
      ['Treinar só o K', '/foco?tecla=k'],
      ['Caçar o K num jogo', '/jogos/caca-letras?modo=dificeis'],
    ])
    await botao('S').trigger('click') // fraca também, mas tem palavra de sobra
    expect(links()).toHaveLength(1)
  })

  it('os botões fazem o mesmo que o desenho, e dizem o estado pro leitor de tela', async () => {
    salvarProgresso({ aulas: aulasFeitasAte(2), aluno: umaEmCadaEstado() })
    const { botao, cartao } = await abrir()
    expect(botao('A').text()).toContain('Consolidada')
    await botao('A').trigger('click')
    expect(cartao()).toContain('A: Consolidada')
    expect(cartao()).toContain('Tentativas500')
  })

  it('volta na tecla do endereço; uma que não existe abre na mais fraca', async () => {
    salvarProgresso({ aulas: aulasFeitasAte(2), aluno: umaEmCadaEstado() })
    expect((await abrir('/mapa-de-calor?tecla=l')).cartao()).toContain('Treinar só o L')
    expect((await abrir('/mapa-de-calor?tecla=g')).cartao()).toContain('Treinar só o K')
  })

  it('o espaço mostra os números, mas não tem treino só dele', async () => {
    salvarProgresso({ aulas: aulasFeitasAte(2), aluno: umaEmCadaEstado() })
    const { wrapper, botao, cartao } = await abrir()
    await botao('espaço').trigger('click')
    expect(cartao()).toContain('qualquer um dos polegares')
    expect(cartao()).toContain('já aparece em todo treino')
    expect(wrapper.find('.cartao a').exists()).toBe(false)
  })

  it('tecla do módulo cuja aula ainda não foi feita fica de fora (P05)', async () => {
    salvarProgresso({ aulas: aulasFeitasAte(1), aluno: estadoTreinado(1, [...'asdf ']) })
    const { wrapper, tecla } = await abrir()
    expect(wrapper.findAll('.escolha button')).toHaveLength(5)
    expect(tecla('J').classes()).toContain('apagada')
  })

  it('sem nenhuma aula: diz onde o mapa começa', async () => {
    const { wrapper } = await abrir()
    expect(wrapper.text()).toContain('Seu mapa começa na primeira aula')
    expect(wrapper.get('.vazio a').attributes('href')).toBe('/jornada')
    expect(wrapper.find('.teclado').exists()).toBe(false)
  })

  it('aula feita, mas nenhum treino ainda: tudo em aquisição, sem número inventado', async () => {
    salvarProgresso({ aulas: aulasFeitasAte(1) })
    const { wrapper, cartao } = await abrir()
    expect(wrapper.findAll('.escolha [data-estado="aquisicao"]')).toHaveLength(5)
    expect(cartao()).toContain('Precisão média—')
    expect(cartao()).toContain('Tentativas0 de 75')
    expect(wrapper.get('.lentas').text()).toContain('depois de uns treinos')
  })

  it('as transições mais lentas, com o tempo', async () => {
    const aluno = umaEmCadaEstado()
    aluno.unidades.lk = treinada({ tempoMs: 509.6 })
    aluno.unidades.kj = treinada({ tempoMs: 470 })
    salvarProgresso({ aulas: aulasFeitasAte(2), aluno })
    const { wrapper } = await abrir()
    const lentas = wrapper.findAll('.lentas li').map((li) => li.text().replace(/\s+/g, ' '))
    expect(lentas).toEqual(['lk · 510 ms', 'kj · 470 ms'])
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
    expect(wrapper.text()).not.toContain('Seu mapa começa na primeira aula')
  })

  it('API fora do ar: avisa, e o botão busca de novo', async () => {
    vi.stubGlobal('fetch', vi.fn<typeof fetch>().mockRejectedValue(new Error('fora')))
    salvarProgresso({ aulas: aulasFeitasAte(1) })
    const { wrapper } = await abrir()
    expect(wrapper.find('.mapa .teclado').exists()).toBe(false)
    usarApiDeMentira()
    await wrapper.get('.mapa button').trigger('click')
    await flushPromises()
    expect(wrapper.find('.teclado').exists()).toBe(true)
  })
})
