import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { enableAutoUnmount, flushPromises } from '@vue/test-utils'
import type { Component } from 'vue'
import { usarApiDeMentira } from '@/__tests__/api'
import { esperarRota, montarNaRota } from '@/__tests__/montar'
import {
  AULA_FEITA,
  aulasFeitasAte,
  progressoSalvo,
  REPROVADO_COM_FRACA,
  salvarProgresso,
} from '@/__tests__/progresso'
import { teclar } from '@/__tests__/teclado'
import { diaDoAluno } from '@/motor'
import { CTX, estadoTreinado, treinada } from '@/motor/__tests__/dados'
import type { SessaoSalva } from '@/progresso/formato'
import { useProgressoStore } from '@/stores/progresso'
import { CHAVE_TECLADO } from '@/stores/teclado'
import RecuperacaoView from '../RecuperacaoView.vue'
import TesteView from '../TesteView.vue'
import TreinoView from '../TreinoView.vue'

enableAutoUnmount(afterEach)
beforeEach(() => {
  localStorage.clear()
  localStorage.setItem(CHAVE_TECLADO, 'abnt2')
  usarApiDeMentira()
})
afterEach(() => {
  vi.unstubAllGlobals()
})

async function abrir(tela: Component, endereco: string) {
  const { wrapper, router } = await montarNaRota(tela, endereco, { naPagina: true })
  await flushPromises()
  const texto = () => wrapper.get('.texto').element.textContent ?? ''
  let t = 0
  /** Digita as próximas letras (padrão: até o fim). Em cada letra de errar, sai um X antes. */
  async function digitar(quantas = Infinity, errar = '') {
    const campo = wrapper.get('textarea').element
    const feitas = wrapper.findAll('.letra.feita').length
    for (const letra of [...texto()].slice(feitas, feitas + quantas)) {
      if (errar.includes(letra)) teclar(campo, 'x', { t: (t += 300) })
      teclar(campo, letra, { t: (t += 300) })
    }
    await flushPromises()
  }
  /** Os botões do resumo: [texto, endereço, é o principal?]. */
  const acoes = () =>
    wrapper
      .findAll('.resumo .botoes > *')
      .map((b) => [b.text(), b.attributes('href'), b.classes().includes('primario')])
  return { wrapper, router, texto, digitar, acoes }
}
const recuperar = (endereco = '/recuperacao') => abrir(RecuperacaoView, endereco)

/** Reprovou no módulo 2 com estas médias, e a rodada de treino já foi. */
function reprovouNoModulo2(
  medias: Record<string, number>,
  sessoes: SessaoSalva['tipo'][] = ['teste', 'treino'],
) {
  const aluno = estadoTreinado(1)
  for (const [tecla, precisao] of Object.entries(medias)) {
    aluno.unidades[tecla] = treinada({ precisao })
  }
  salvarProgresso({
    aulas: aulasFeitasAte(2),
    aluno,
    sessoes: sessoes.map((tipo) => ({ ...REPROVADO_COM_FRACA, tipo, etapaId: 'jklc' })),
  })
}

it(
  'critério da H16: reprovou, treinou, a recuperação mira as teclas fracas, e o teste libera',
  { timeout: 20_000 },
  async () => {
    const aluno = estadoTreinado(1)
    aluno.unidades.k = treinada({ precisao: 0.6 })
    salvarProgresso({ aulas: aulasFeitasAte(2), aluno })

    const teste = await abrir(TesteView, '/teste')
    await teste.wrapper.get('.acoes button').trigger('click') // "Fazer o teste mesmo assim"
    await teste.digitar(Infinity, 'k')
    expect(teste.wrapper.get('.caminho').text()).toContain('Recuperação do K')
    teste.wrapper.unmount()

    // Erra o K no treino também: ele continua fraco
    const treino = await abrir(TreinoView, '/treino')
    await treino.digitar(Infinity, 'k')
    expect(treino.acoes()[0]).toEqual(['Fazer a recuperação', '/recuperacao', true])
    treino.wrapper.unmount()

    const recuperacao = await recuperar()
    expect(recuperacao.wrapper.get('h1').text()).toBe('Recuperação do K')
    const vezes = recuperacao.texto().split('k').length - 1
    expect(vezes).toBeGreaterThanOrEqual(20)
    await recuperacao.digitar()
    expect(recuperacao.wrapper.get('.resumo h2').text()).toContain('Recuperação feita!')
    expect(recuperacao.wrapper.find('a[href="/teste"]').exists()).toBe(true)
    expect(progressoSalvo()?.sessoes.map((s) => s.tipo)).toEqual(['teste', 'treino', 'recuperacao'])
    recuperacao.wrapper.unmount()

    // Liberado: não pede mais treino nem recuperação
    const deNovo = await abrir(TesteView, '/teste')
    expect(deNovo.wrapper.text()).not.toContain('Primeiro, uma rodada de treino')
    expect(deNovo.wrapper.text()).not.toContain('Agora, a recuperação')
  },
)

describe('RecuperacaoView', () => {
  it('três partes no topo; o teclado sai na hora das palavras', async () => {
    reprovouNoModulo2({ k: 0.9, ç: 0.92 })
    const { wrapper, digitar, texto } = await recuperar()
    expect(wrapper.get('h1').text()).toBe('Recuperação do K e do Ç')
    const partes = () =>
      wrapper
        .findAll('.partes li')
        .map((li) => [li.text().replace(/\s+/g, ' '), li.classes().includes('atual')])
    expect(partes()).toEqual([
      ['1 · Vizinhas', true],
      ['2 · Duas mãos', false],
      ['3 · Palavras', false],
    ])
    expect(wrapper.get('.barra').text()).toContain('completa (nível 1)')
    expect(wrapper.findAll('.teclado .destaque, .teclado .proxima').length).toBeGreaterThan(0)

    // A segunda parte começa na primeira letra da mão esquerda (só há JKLÇ na primeira)
    const itens = texto().split(' ')
    const segunda = itens.findIndex((item) => /[asdf]/.test(item))
    const antes = itens.slice(0, segunda).join(' ').length + 1
    await digitar(antes - 1)
    expect(partes()[0]).toEqual(['1 · Vizinhas', true])
    await digitar(1)
    expect(partes().slice(0, 2)).toEqual([
      ['1 · Vizinhas feita', false],
      ['2 · Duas mãos', true],
    ])
    expect(wrapper.find('.teclado').exists()).toBe(true)

    // As dez últimas são as palavras
    await digitar(itens.slice(segunda, -10).join(' ').length + 1)
    expect(partes()[2]).toEqual(['3 · Palavras', true])
    expect(wrapper.find('.teclado').exists()).toBe(false)
    expect(wrapper.get('.barra').text()).toContain('sob demanda (nível 3)')
    expect(wrapper.get('.ajuda button').text()).toBe('Mostrar o teclado')
    expect(wrapper.find('.area.gravando').exists()).toBe(true) // o teclado sumir não pausa
  })

  it('acertou tudo: as teclas chegam na meta, e o teste vira o botão roxo', async () => {
    reprovouNoModulo2({ k: 0.9, ç: 0.92 })
    const { wrapper, digitar, acoes } = await recuperar()
    expect(wrapper.text()).toContain('No fim dela, o teste libera de novo.')
    await digitar()
    expect(wrapper.get('.resumo .pronto').text()).toContain('Bora pro teste?')
    expect(acoes()).toEqual([
      ['Mais uma rodada', undefined, false],
      ['Ir pro teste', '/teste', true],
      ['Voltar pra Jornada', '/jornada', false],
    ])
    expect(document.activeElement?.tagName).toBe('H2')
  })

  it('ainda não chegou na meta: o teste liberou, mas mais uma rodada é o principal', async () => {
    reprovouNoModulo2({ k: 0.2 })
    const { wrapper, router, digitar, acoes } = await recuperar()
    await digitar(Infinity, 'k')
    expect(wrapper.get('.resumo .pronto').text()).toContain('O teste liberou de novo.')
    expect(acoes().map(([texto, , roxo]) => [texto, roxo])).toEqual([
      ['Mais uma rodada', true],
      ['Ir pro teste', false],
      ['Voltar pra Jornada', false],
    ])
    await wrapper.get('.resumo button').trigger('click')
    await esperarRota(router, 'treino')
  })

  it('fechou no meio: não conta, e continua faltando', async () => {
    reprovouNoModulo2({ k: 0.9 })
    const { wrapper, digitar } = await recuperar()
    await digitar(20)
    wrapper.unmount()
    expect(progressoSalvo()?.sessoes).toHaveLength(2)
    expect(useProgressoStore().caminhoDeVolta(CTX, 1)).toEqual(['recuperacao'])
  })

  it('fica no histórico com o nível de ajuda, e o teste evita as palavras dela (RN08)', async () => {
    reprovouNoModulo2({ l: 0.9 })
    const { texto, digitar } = await recuperar()
    const ultimas = texto().split(' ').slice(-10)
    await digitar()
    expect(progressoSalvo()?.sessoes[2]).toMatchObject({
      tipo: 'recuperacao',
      etapaId: 'jklc',
      nivelAjuda: 1,
      qualificou: false,
    })
    expect(useProgressoStore().palavrasDoUltimoTreino('jklc')).toEqual(ultimas)
  })

  it('o teste de hoje já tinha contado: libera, e diz quando volta a contar', async () => {
    const aluno = estadoTreinado(2)
    aluno.unidades.k = treinada({ precisao: 0.9 })
    aluno.etapas.integracao = {
      status: 'em_treino',
      sessoesQualificadas: [diaDoAluno(CTX)],
      dominadaEm: null,
      revisao: null,
    }
    const sessao = { ...REPROVADO_COM_FRACA, etapaId: 'integracao' }
    const sessoes = [sessao, { ...sessao, tipo: 'treino' as const }]
    salvarProgresso({ aulas: aulasFeitasAte(3), aluno, sessoes })
    const { wrapper, digitar, acoes } = await recuperar()
    await digitar()
    expect(wrapper.get('.resumo .espera').text()).toContain('O teste de hoje já contou.')
    expect(acoes()[0]).toEqual(['Mais uma rodada', undefined, true])
  })

  it('pausa e continua pelo cabeçalho', async () => {
    reprovouNoModulo2({ k: 0.9 })
    const { wrapper } = await recuperar()
    const botao = () =>
      wrapper.findAll('.cabecalho button').find((b) => /Pausar|Cont|Come/.test(b.text()))!
    expect(botao().text()).toBe('Pausar')
    await botao().trigger('click')
    expect(wrapper.find('.area.gravando').exists()).toBe(false)
  })

  it('antes da rodada de treino, manda para ela', async () => {
    reprovouNoModulo2({ k: 0.9 }, ['teste'])
    const { router } = await recuperar()
    await esperarRota(router, '/treino')
  })

  it('sem tecla fraca não há o que recuperar: vai para o treino, no módulo pedido', async () => {
    reprovouNoModulo2({})
    const { router } = await recuperar('/recuperacao?modulo=1')
    await esperarRota(router, '/treino?modulo=1')
  })

  it('sem a aula feita, não mostra tecla nenhuma sem orientação (P05)', async () => {
    salvarProgresso({ aulas: AULA_FEITA, aluno: estadoTreinado(1, [...'asdf ']) })
    const { wrapper, router } = await recuperar()
    await esperarRota(router, 'treino') // e o treino manda para a aula
    expect(wrapper.find('.area').exists()).toBe(false)
  })

  it('sem ter reprovado também dá para fazer, e a tela não promete teste', async () => {
    const aluno = estadoTreinado(0)
    aluno.unidades.s = treinada({ precisao: 0.9 })
    salvarProgresso({ aulas: AULA_FEITA, aluno })
    const { wrapper } = await recuperar()
    expect(wrapper.findAll('.partes li')).toHaveLength(2) // no módulo 1 só há uma mão
    expect(wrapper.text()).toContain('Feita sob medida pra você')
    expect(wrapper.text()).not.toContain('libera de novo')
  })
})
