import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { enableAutoUnmount, flushPromises } from '@vue/test-utils'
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
import { digitarRodada, textoDaRodada, trocarParaSimples } from '@/__tests__/treino'
import type { Vocabulario } from '@/api/vocabulario'
import { mascaraDasTeclas } from '@/curso/vocabulario'
import { diaDoAluno } from '@/motor'
import { CTX, estadoTreinado, ETAPAS, PALAVRAS_EXEMPLO, treinada } from '@/motor/__tests__/dados'
import { useProgressoStore } from '@/stores/progresso'
import { CHAVE_TECLADO } from '@/stores/teclado'
import TreinoView from '../TreinoView.vue'

enableAutoUnmount(afterEach)

/** Um vocabulário pequeno, só com palavras da linha central, no formato da API. */
const VOCABULARIO: Vocabulario = {
  versao: 'teste',
  total: PALAVRAS_EXEMPLO.length,
  palavras: PALAVRAS_EXEMPLO.map((texto) => ({ texto, mascara: mascaraDasTeclas(texto), zipf: 4 })),
}
/** As do vocabulário que só usam A, S, D e F: as únicas que o módulo 1 pode mostrar. */
const DO_MODULO_1 = PALAVRAS_EXEMPLO.filter((texto) => /^[asdf]+$/u.test(texto))

/** A API de mentira devolve o contrato de verdade (os 5 módulos) e o vocabulário acima. */
beforeEach(() => {
  localStorage.clear()
  localStorage.setItem(CHAVE_TECLADO, 'abnt2') // já passou pela checagem do teclado
  salvarProgresso({ aulas: AULA_FEITA }) // e pela aula do módulo 1
  vi.stubGlobal(
    'fetch',
    vi.fn<typeof fetch>(async (endereco) => {
      const corpo = String(endereco) === '/api/vocabulario' ? VOCABULARIO : ETAPAS
      return new Response(JSON.stringify(corpo))
    }),
  )
})
afterEach(() => {
  vi.unstubAllGlobals()
})

async function montarTreino(endereco = '/treino') {
  const { wrapper, router } = await montarNaRota(TreinoView, endereco, { naPagina: true })
  await flushPromises()
  const texto = () => textoDaRodada(wrapper)
  /** Digita o texto inteiro da rodada, uma tecla a cada 300 ms. */
  const digitarTudo = () => digitarRodada(wrapper)
  /** O número do nível de ajuda no selo da barra ('1' a '5'). */
  const nivel = () => /nível (\d)/.exec(wrapper.get('.barra').text())![1]!
  /** Fecha o resumo e começa a rodada seguinte, num formato que mostra o texto inteiro. */
  async function maisUma() {
    await wrapper.get('.resumo button').trigger('click')
    await trocarParaSimples(wrapper)
  }
  return { wrapper, router, texto, digitarTudo, nivel, maisUma }
}

describe('TreinoView', () => {
  it('monta uma rodada de 30 itens do módulo 1, só com as teclas dele', async () => {
    const { wrapper, texto } = await montarTreino()
    expect(wrapper.get('h1').text()).toBe('Módulo 1 · ASDF (mão esquerda) — Treino')
    expect(wrapper.get('header a').attributes('href')).toBe('/jornada')
    expect(texto().split(' ')).toHaveLength(30)
    expect(texto()).toMatch(/^[asdf ]+$/)
  })

  it('usa as palavras reais do vocabulário que o módulo 1 libera (H10)', async () => {
    const { wrapper } = await montarTreino()
    expect(fetch).toHaveBeenCalledWith('/api/vocabulario')

    const palavras = wrapper.findAll('.item:not(.motor)').map((item) => item.text())
    expect(palavras.length).toBeGreaterThan(0)
    expect(DO_MODULO_1).toEqual(expect.arrayContaining(palavras))
    // O F só aparece em "fada" e "fadas": tecla com menos de 3 palavras ganha exercício motor
    expect(wrapper.findAll('.item.motor').length).toBeGreaterThan(0)
  })

  it('sem palavra liberada nenhuma, a rodada inteira é exercício motor (RN12)', async () => {
    vi.mocked(fetch).mockImplementation(async (endereco) => {
      const vazio: Vocabulario = { versao: 'vazio', total: 0, palavras: [] }
      return new Response(JSON.stringify(String(endereco) === '/api/vocabulario' ? vazio : ETAPAS))
    })
    const { wrapper } = await montarTreino()
    expect(wrapper.findAll('.item.motor')).toHaveLength(30)
  })

  it('avisa que está gravando, e pausa e continua pelo cabeçalho', async () => {
    const { wrapper } = await montarTreino()
    const botao = () => wrapper.findAll('header button')[0]!
    expect(wrapper.get('.gravacao').text()).toBe('Gravando teclas só nesta área')
    expect(botao().text()).toBe('Pausar')

    await botao().trigger('click')
    expect(wrapper.get('.gravacao').text()).toBe('Nada sendo gravado agora')
    expect(botao().text()).toBe('Começar') // ainda não digitou nada

    await botao().trigger('click')
    expect(wrapper.get('.gravacao').text()).toBe('Gravando teclas só nesta área')
  })

  it('mostra os números ao vivo, com o PPM só depois de 10 caracteres', async () => {
    const { wrapper, texto } = await montarTreino()
    expect(wrapper.get('.ao-vivo').text()).toBe('— PPM · —% · 0:00')

    const campo = wrapper.get('textarea').element
    ;[...texto()].slice(0, 11).forEach((letra, i) => teclar(campo, letra, { t: i * 300 }))
    await wrapper.vm.$nextTick()
    // 11 caracteres em 3 s = 2,2 palavras em 1/20 de minuto = 44 PPM
    expect(wrapper.get('.ao-vivo').text()).toBe('44 PPM · 100% · 0:03')
  })

  it('terminou: mostra o resumo, e "Mais uma rodada" monta outro texto', async () => {
    const { wrapper, texto, digitarTudo } = await montarTreino()
    const primeiro = texto()
    await digitarTudo()

    expect(wrapper.find('.area').exists()).toBe(false)
    expect(wrapper.get('.resumo').text()).toContain('Fechou a rodada!')
    expect(wrapper.findAll('.resumo dd')[0]?.text()).toBe('100%')
    expect(wrapper.findAll('.tecla-por-tecla li')).toHaveLength(5)
    expect(wrapper.get('.tecla-por-tecla').text()).toContain('sem erro nesta rodada')
    expect(wrapper.find('.pergunta-dedo').exists()).toBe(false) // só no teste

    await wrapper.get('.resumo button').trigger('click')
    expect(wrapper.get('.barra').text()).toContain('Rodada 2')
    expect(texto()).not.toBe(primeiro)
    expect(wrapper.get('.gravacao').text()).toBe('Gravando teclas só nesta área')
  })

  it('abre na ajuda completa, só com as teclas do módulo 1 acesas no desenho', async () => {
    const { wrapper } = await montarTreino()
    expect(wrapper.get('.barra').text()).toContain('Ajuda: completa (nível 1)')
    expect(wrapper.get('.dica').text()).toMatch(/^Próxima:/)
    const acesas = wrapper.findAll('.colorida:not(.apagada)').map((tecla) => tecla.text())
    expect(acesas).toEqual(['A', 'S', 'D', 'F', 'espaço'])
  })

  it('trocar as mãos de lugar no meio da rodada não pausa', async () => {
    const { wrapper } = await montarTreino()
    expect(wrapper.find('.entre-maos .mao').exists()).toBe(true)

    const emCima = wrapper.findAll('.escolha button')[1]!
    const clique = new MouseEvent('mousedown', { bubbles: true, cancelable: true })
    emCima.element.dispatchEvent(clique)
    expect(clique.defaultPrevented).toBe(true) // é isso que segura o foco na área
    await emCima.trigger('click')

    expect(wrapper.findAll('.teclado .dedo')).toHaveLength(10)
    expect(wrapper.get('.gravacao').text()).toBe('Gravando teclas só nesta área')
  })

  it('a ajuda diminui sozinha, e só entre uma rodada e outra', async () => {
    const { wrapper, texto, nivel, maisUma } = await montarTreino()
    const niveis: string[] = []
    for (let rodada = 1; rodada <= 6; rodada++) {
      const noComeco = nivel()
      niveis.push(noComeco)
      const campo = wrapper.get('textarea').element
      const letras = [...texto()]
      const ultima = letras.pop()!
      letras.forEach((letra, i) => teclar(campo, letra, { t: i * 300 }))
      await wrapper.vm.$nextTick()
      expect(nivel()).toBe(noComeco) // falta uma tecla: ainda é a mesma ajuda

      teclar(campo, ultima, { t: letras.length * 300 })
      await wrapper.vm.$nextTick()
      expect(wrapper.get('.barra').text()).not.toContain('Ajuda') // no resumo, o selo sai
      await maisUma()
    }
    // Começa na completa, só diminui (o número só sobe) e chega no "sob demanda". Ir do 1
    // direto para o 3 numa rodada pode acontecer: depende das palavras sorteadas
    expect(niveis[0]).toBe('1')
    expect(niveis[niveis.length - 1]).toBe('3')
    expect(niveis).toEqual([...niveis].sort())
    expect(wrapper.find('.escolha').exists()).toBe(false) // sem mãos, não há o que escolher
  })

  it('vocabulário fora do ar: mostra o mesmo aviso da API', async () => {
    vi.mocked(fetch).mockImplementation(async (endereco) =>
      String(endereco) === '/api/vocabulario'
        ? new Response('', { status: 500 })
        : new Response(JSON.stringify(ETAPAS)),
    )
    const { wrapper } = await montarTreino()
    expect(wrapper.get('[role="alert"]').text()).toContain('Opa, a API não respondeu')
  })

  it('API fora do ar: mostra o aviso e "Tentar de novo" monta o treino', async () => {
    vi.mocked(fetch).mockRejectedValueOnce(new TypeError('Failed to fetch'))
    const { wrapper } = await montarTreino()
    expect(wrapper.get('[role="alert"]').text()).toContain('Opa, a API não respondeu')

    await wrapper.get('[role="alert"] button').trigger('click')
    await flushPromises()
    expect(wrapper.find('.area').exists()).toBe(true)
  })
})

describe('TreinoView com o progresso salvo (H17)', () => {
  it('critério da H17: fechar e abrir o navegador mantém o progresso', async () => {
    const antes = await montarTreino()
    let rodadas = 0
    while (antes.nivel() === '1' && rodadas < 6) {
      await antes.digitarTudo()
      await antes.maisUma()
      rodadas++
    }
    const nivelAntes = antes.nivel()
    expect(nivelAntes).not.toBe('1') // a ajuda já diminuiu
    expect(antes.wrapper.get('.barra').text()).toContain(`Rodada ${rodadas + 1}`)
    antes.wrapper.unmount()

    // Abriu o navegador de novo: o Pinia começa do zero, o localStorage continua
    const depois = await montarTreino()
    await trocarParaSimples(depois.wrapper) // o app pode sortear um formato com ajuda própria
    expect(depois.nivel()).toBe(nivelAntes)
    expect(depois.wrapper.get('.barra').text()).toContain(`Rodada ${rodadas + 1}`)
    expect(progressoSalvo()?.sessoes).toHaveLength(rodadas)
    expect(progressoSalvo()?.sessoes.every((sessao) => sessao.tipo === 'treino')).toBe(true)
  })

  it('a rodada fechada no meio não conta', async () => {
    const antes = await montarTreino()
    const campo = antes.wrapper.get('textarea').element
    ;[...antes.texto()].slice(0, 40).forEach((letra, i) => teclar(campo, letra, { t: i * 300 }))
    await antes.wrapper.vm.$nextTick()
    antes.wrapper.unmount()

    const depois = await montarTreino()
    expect(depois.wrapper.get('.barra').text()).toContain('Rodada 1')
    expect(depois.nivel()).toBe('1')
    expect(progressoSalvo()?.sessoes).toEqual([])
  })

  it('o resumo guarda o nível de ajuda em que a rodada foi feita', async () => {
    const { digitarTudo } = await montarTreino()
    await digitarTudo()
    expect(progressoSalvo()?.sessoes[0]).toMatchObject({
      tipo: 'treino',
      etapaId: 'asdf',
      nivelAjuda: 1,
      precisao: 1,
      erros: 0,
    })
  })
})

describe('TreinoView no caminho aula, treino e teste (H12a)', () => {
  const NA_META = Object.fromEntries([...'asdf '].map((tecla) => [tecla, treinada()]))
  const linkDoTeste = 'a[href="/teste"]'

  it('sem a aula feita, vai para ela (P05)', async () => {
    salvarProgresso({ aulas: { asdf: { partesFeitas: 3, concluida: false } } })
    const { wrapper, router } = await montarTreino()
    await esperarRota(router, 'aula')
    expect(wrapper.find('.area').exists()).toBe(false)
  })

  it('o teste fica liberado durante a rodada e no resumo dela', async () => {
    const { wrapper, digitarTudo } = await montarTreino()
    expect(wrapper.get(linkDoTeste).text()).toBe('Tô pronto, ir pro teste')
    await digitarTudo()
    expect(wrapper.get(linkDoTeste).text()).toBe('Ir pro teste')
    expect(wrapper.get(linkDoTeste).classes()).toContain('contorno') // o principal é treinar mais
  })

  it('com todas as teclas na meta, o teste vira o botão principal', async () => {
    salvarProgresso({
      aulas: AULA_FEITA,
      aluno: { etapaAtual: 0, unidades: NA_META, etapas: {} },
    })
    const { wrapper, digitarTudo } = await montarTreino()
    await digitarTudo()
    expect(wrapper.get('.pronto').text()).toContain('Bora pro teste?')
    expect(wrapper.get(linkDoTeste).classes()).toContain('primario')
  })

  it('depois de reprovar, o teste só libera no fim da rodada (DEC-119)', async () => {
    salvarProgresso({ aulas: AULA_FEITA, sessoes: [TESTE_REPROVADO] })
    const { wrapper, digitarTudo } = await montarTreino()
    expect(wrapper.find(linkDoTeste).exists()).toBe(false)
    expect(wrapper.text()).toContain('O teste libera de novo no fim desta rodada.')
    await digitarTudo()
    expect(wrapper.find(linkDoTeste).exists()).toBe(true)
  })

  it('reprovou com tecla fraca: depois da rodada, o próximo passo é a recuperação (H16)', async () => {
    const aluno = estadoTreinado(0)
    aluno.unidades.s = treinada({ precisao: 0.1 }) // uma rodada não resolve
    salvarProgresso({ aulas: AULA_FEITA, aluno, sessoes: [REPROVADO_COM_FRACA] })
    const { wrapper, digitarTudo, maisUma } = await montarTreino()
    expect(wrapper.get('.rodape').text()).toContain(
      'Depois desta rodada vem a recuperação do S, e o teste libera de novo.',
    )
    expect(wrapper.find('a[href="/recuperacao"]').exists()).toBe(false)
    await digitarTudo()
    expect(wrapper.find(linkDoTeste).exists()).toBe(false)
    expect(wrapper.get('.resumo .pronto').text()).toContain('Agora vem a recuperação do S')
    const roxos = wrapper.findAll('.resumo .primario').map((b) => b.attributes('href'))
    expect(roxos).toEqual(['/recuperacao'])

    // Quem emenda outra rodada continua vendo o que falta
    await maisUma()
    expect(wrapper.get('.rodape').text()).toContain('Pro teste liberar, falta a recuperação do S.')
    expect(wrapper.get('.rodape a').attributes('href')).toBe('/recuperacao')
  })

  it('a rodada já resolveu a tecla fraca: o teste libera direto (H16)', async () => {
    const aluno = estadoTreinado(0)
    aluno.unidades.s = treinada({ precisao: 0.94 })
    salvarProgresso({ aulas: AULA_FEITA, aluno, sessoes: [REPROVADO_COM_FRACA] })
    const { wrapper, digitarTudo } = await montarTreino()
    await digitarTudo()
    expect(wrapper.find('a[href="/recuperacao"]').exists()).toBe(false)
    expect(wrapper.get(linkDoTeste).classes()).toContain('primario')
  })

  it('o teste de hoje já contou: treinar vira o principal, e o teste continua ali (H14)', async () => {
    const aluno = estadoTreinado(2)
    aluno.etapas.integracao = {
      status: 'em_treino',
      sessoesQualificadas: [diaDoAluno(CTX)],
      dominadaEm: null,
      revisao: null,
    }
    salvarProgresso({ aulas: aulasFeitasAte(3), aluno })
    const { wrapper, digitarTudo } = await montarTreino()
    await digitarTudo()
    expect(wrapper.get('.resumo .espera').text()).toMatch(
      /^O teste de hoje já contou. O próximo que conta é (hoje|amanhã), a partir das 4h.$/,
    )
    expect(wrapper.find('.pronto').exists()).toBe(false)
    expect(wrapper.get('.resumo .primario').text()).toBe('Mais uma rodada')
    expect(wrapper.get(linkDoTeste).classes()).toContain('contorno')
  })

  it('/treino?modulo=1 com o 1 já dominado: treina só as teclas dele, sem teste', async () => {
    salvarProgresso({
      aulas: aulasFeitasAte(2),
      aluno: {
        etapaAtual: 1,
        unidades: NA_META,
        etapas: {
          asdf: {
            status: 'dominada',
            sessoesQualificadas: ['2026-12-22', '2026-12-22'],
            dominadaEm: '2026-12-22',
            revisao: null,
          },
        },
      },
    })
    const { wrapper, texto, nivel, digitarTudo } = await montarTreino('/treino?modulo=1')
    expect(wrapper.get('h1').text()).toContain('Módulo 1')
    expect(texto()).toMatch(/^[asdf ]+$/)
    expect(nivel()).toBe('4')
    expect(wrapper.find(linkDoTeste).exists()).toBe(false)
    await digitarTudo()
    expect(progressoSalvo()?.sessoes[0]).toMatchObject({ tipo: 'treino', etapaId: 'asdf' })
    expect(progressoSalvo()?.aluno.etapaAtual).toBe(1)
  })

  it('sem pedir módulo, treina o da vez, com as teclas dos anteriores juntas', async () => {
    salvarProgresso({ aulas: aulasFeitasAte(2), aluno: estadoTreinado(1) })
    const { wrapper, texto } = await montarTreino()
    expect(wrapper.get('h1').text()).toContain('Módulo 2')
    expect(texto()).toMatch(/^[asdfjklç ]+$/)
    expect(texto()).toMatch(/[asdf]/)
    expect(texto()).toMatch(/[jklç]/)
  })

  it('módulo pedido sem a aula feita: vai para a aula dele, não para a da vez', async () => {
    salvarProgresso({ aluno: estadoTreinado(1) })
    const { router } = await montarTreino('/treino?modulo=1')
    await esperarRota(router, '/aula?modulo=1')
  })

  it('pedir um módulo trancado não abre ele', async () => {
    const { wrapper } = await montarTreino('/treino?modulo=4')
    expect(wrapper.get('h1').text()).toContain('Módulo 1')
  })

  it('curso concluído: treina a linha central inteira, só com o texto', async () => {
    salvarProgresso({ aulas: aulasFeitasAte(5), aluno: estadoTreinado(5) })
    const { wrapper, nivel } = await montarTreino()
    expect(wrapper.get('h1').text()).toContain('Módulo 5')
    expect(nivel()).toBe('5')
    expect(wrapper.find(linkDoTeste).exists()).toBe(false)
  })

  it('guarda as palavras da rodada, para o teste variar (RN08)', async () => {
    const { wrapper, digitarTudo } = await montarTreino()
    const palavras = wrapper.findAll('.item:not(.motor)').map((item) => item.text())
    expect(useProgressoStore().palavrasDoUltimoTreino('asdf')).toEqual([])
    await digitarTudo()
    expect(useProgressoStore().palavrasDoUltimoTreino('asdf')).toEqual(palavras)
    expect(useProgressoStore().palavrasDoUltimoTreino('jklc')).toEqual([])
  })
})
