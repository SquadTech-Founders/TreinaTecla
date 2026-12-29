// Os 6 formatos de treino (H27), pela tela de verdade.
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { enableAutoUnmount, flushPromises } from '@vue/test-utils'
import { usarAudioDeMentira } from '@/__tests__/audio'
import { montarNaRota } from '@/__tests__/montar'
import {
  AULA_FEITA,
  aulasFeitasAte,
  comRevisao,
  progressoSalvo,
  REPROVADO_COM_FRACA,
  salvarProgresso,
  TESTE_REPROVADO,
} from '@/__tests__/progresso'
import { teclar } from '@/__tests__/teclado'
import {
  cartaoDoFormato,
  digitarRodada,
  textoDaRodada,
  trocarFormato,
  trocarParaSimples,
} from '@/__tests__/treino'
import { mascaraDasTeclas } from '@/curso/vocabulario'
import { estadoTreinado, ETAPAS, PALAVRAS_EXEMPLO, treinada } from '@/motor/__tests__/dados'
import type { SessaoSalva } from '@/progresso/formato'
import { CHAVE_TECLADO } from '@/stores/teclado'
import { CHAVE_TREINO } from '@/stores/treino'
import TreinoView from '../TreinoView.vue'

enableAutoUnmount(afterEach)

const VOCABULARIO = {
  versao: 'teste',
  total: PALAVRAS_EXEMPLO.length,
  palavras: PALAVRAS_EXEMPLO.map((texto) => ({ texto, mascara: mascaraDasTeclas(texto), zipf: 4 })),
}

beforeEach(() => {
  localStorage.clear()
  localStorage.setItem(CHAVE_TECLADO, 'abnt2')
  // No módulo 2, com tudo treinado: os 6 formatos abrem
  salvarProgresso({ aulas: aulasFeitasAte(2), aluno: estadoTreinado(1) })
  vi.stubGlobal(
    'fetch',
    vi.fn<typeof fetch>(
      async (endereco) =>
        new Response(
          JSON.stringify(String(endereco) === '/api/vocabulario' ? VOCABULARIO : ETAPAS),
        ),
    ),
  )
})
afterEach(() => {
  vi.useRealTimers()
  vi.unstubAllGlobals()
})

async function abrir(formato?: string) {
  const { wrapper } = await montarNaRota(TreinoView, '/treino', { naPagina: true })
  await flushPromises()
  if (formato) await trocarFormato(wrapper, formato)
  let t = 0
  /** Uma tecla de cada vez, na ordem. */
  async function apertar(letras: string) {
    for (const letra of letras) teclar(wrapper.get('textarea').element, letra, { t: (t += 300) })
    await wrapper.vm.$nextTick()
  }
  const selo = () => wrapper.get('.selo.destaque').text()
  const aviso = (nome: string) => cartaoDoFormato(wrapper, nome).get('.pe').text()
  const travados = () =>
    wrapper
      .findAll('.formatos li button')
      .filter((b) => b.attributes('disabled') !== undefined)
      .map((b) => b.get('strong').text())
  return { wrapper, apertar, selo, aviso, travados }
}

const treino = (formato: string): SessaoSalva => ({ ...TESTE_REPROVADO, tipo: 'treino', formato })
const botao = (wrapper: Awaited<ReturnType<typeof abrir>>['wrapper'], texto: string) =>
  wrapper.findAll('button').find((b) => b.text() === texto)!

describe('o revezamento (critério da H27)', () => {
  it('em 12 rodadas seguidas, o formato nunca se repete em duas, e fica salvo na sessão', async () => {
    salvarProgresso({ aulas: AULA_FEITA })
    const { wrapper, selo } = await abrir()
    const selos: string[] = []
    for (let i = 0; i < 12; i++) {
      selos.push(selo())
      if (selo().includes('memória')) await trocarParaSimples(wrapper) // ela faz esperar
      await digitarRodada(wrapper)
      await wrapper.get('.resumo button').trigger('click')
    }
    expect(selos[0]).toBe('Formato: linha corrida')
    const salvos = progressoSalvo()!.sessoes.map((sessao) => sessao.formato)
    expect(salvos).toHaveLength(12)
    expect(salvos.filter((formato, i) => formato === salvos[i - 1])).toEqual([])
  })

  it('vale também depois de fechar o navegador, e em outro módulo', async () => {
    const sessoes = [{ ...treino('ritmo'), etapaId: 'asdf' }]
    salvarProgresso({ aulas: aulasFeitasAte(2), aluno: estadoTreinado(1), sessoes })
    for (let i = 0; i < 15; i++) {
      const { wrapper, selo } = await abrir()
      expect(selo()).not.toBe('Formato: ritmo')
      wrapper.unmount()
    }
  })
})

describe('trocar e escolher', () => {
  it('troca antes da primeira tecla; depois, o botão continua ali, mas não troca', async () => {
    const { wrapper, apertar, selo } = await abrir()
    await wrapper.get('button.trocar').trigger('click')
    expect(wrapper.find('.area').exists()).toBe(false)
    expect(wrapper.get('.gravacao').text()).toBe('Nada sendo gravado agora')
    expect(wrapper.findAll('header button')).toHaveLength(1) // só o do tema: não há o que pausar

    await cartaoDoFormato(wrapper, 'Palavra em foco').trigger('click')
    expect(selo()).toBe('Formato: palavra em foco')
    expect(wrapper.get('.gravacao').text()).toBe('Gravando teclas só nesta área')

    await apertar(textoDaRodada(wrapper)[0]!)
    expect(wrapper.get('button.trocar').attributes('disabled')).toBeDefined()
  })

  it('o que acabou de sair fica travado, com o motivo', async () => {
    salvarProgresso({
      aulas: aulasFeitasAte(2),
      aluno: estadoTreinado(1),
      sessoes: [treino('linha-corrida'), treino('ritmo')],
    })
    const { wrapper, travados, aviso } = await abrir()
    await wrapper.get('button.trocar').trigger('click')
    expect(travados()).toEqual(['Ritmo'])
    expect(aviso('Ritmo')).toBe('Você acabou de fazer esse. Ele volta na próxima rodada.')
    expect(aviso('Linha corrida')).toBe('Treina: fluidez')
  })

  it('no começo do módulo 1, os difíceis e o Dedo mestre dizem quando abrem', async () => {
    salvarProgresso({ aulas: AULA_FEITA })
    const { wrapper, travados, aviso } = await abrir()
    await wrapper.get('button.trocar').trigger('click')
    expect(travados()).toEqual(['Memória dos dedos', 'Teclado invisível', 'Dedo mestre'])
    expect(aviso('Teclado invisível')).toBe('Abre quando a sua precisão no módulo chegar em 85%.')
    expect(aviso('Dedo mestre')).toContain('Módulo 2')
  })

  it('reprovou: a rodada que libera o teste não aceita Memória nem Dedo mestre', async () => {
    const aluno = estadoTreinado(1)
    aluno.unidades.k = treinada({ precisao: 0.94 })
    const reprovou = { ...REPROVADO_COM_FRACA, etapaId: 'jklc' }
    salvarProgresso({ aulas: aulasFeitasAte(2), aluno, sessoes: [reprovou] })
    const { wrapper, travados, aviso } = await abrir()
    await wrapper.get('button.trocar').trigger('click')
    expect(travados()).toEqual(['Memória dos dedos', 'Dedo mestre'])
    expect(aviso('Dedo mestre')).toContain('todas as teclas')
  })

  it('não passou na revisão: a rodada que libera ela também não aceita os dois', async () => {
    const revisao = { ...TESTE_REPROVADO, tipo: 'revisao', etapaId: 'linha_central' } as const
    salvarProgresso({
      ...comRevisao({ nivel: 1, proxima: '2026-12-20', falhas: 1 }),
      sessoes: [revisao],
    })
    const { wrapper, travados } = await abrir()
    await wrapper.get('button.trocar').trigger('click')
    expect(travados()).toEqual(['Memória dos dedos', 'Dedo mestre'])
  })

  it('marcou "em toda rodada": a próxima já abre nos cartões, e isso fica salvo', async () => {
    const { wrapper } = await abrir()
    await wrapper.get('button.trocar').trigger('click')
    await wrapper.get('input[name="escolher"]').setValue(true)
    await cartaoDoFormato(wrapper, 'Linha corrida').trigger('click')
    await digitarRodada(wrapper)
    await wrapper.get('.resumo button').trigger('click')
    expect(wrapper.find('.formatos').exists()).toBe(true)
    wrapper.unmount()

    const depois = await abrir()
    expect(depois.wrapper.find('.formatos').exists()).toBe(true)
    await botao(depois.wrapper, 'Deixa o app escolher').trigger('click')
    expect(depois.wrapper.find('.area').exists()).toBe(true)
    expect(depois.selo()).not.toBe('Formato: linha corrida') // acabou de fazer
  })
})

describe('palavra em foco', () => {
  it('uma palavra por vez, com as próximas; o espaço leva para a seguinte', async () => {
    const { wrapper, apertar } = await abrir('Palavra em foco')
    const itens = textoDaRodada(wrapper).split(' ')
    const palavra = () => wrapper.get('.palavra').element.textContent
    expect(palavra()).toBe(`${itens[0]} `)
    expect(wrapper.get('.foco .fraca').text()).toBe('1 de 30')
    expect(wrapper.findAll('.proximas span').map((s) => s.text())).toEqual(itens.slice(1, 5))

    await apertar(itens[0]!)
    expect(wrapper.get('.palavra .atual').classes()).toContain('espaco')
    await apertar(' ')
    expect(palavra()).toBe(`${itens[1]} `)
    expect(wrapper.get('.foco .fraca').text()).toBe('2 de 30')
  })

  it('exercício motor tem o pontilhado, na palavra e nas próximas (RN12)', async () => {
    const { wrapper, apertar } = await abrir('Palavra em foco')
    const vistos = new Set<string>()
    for (const item of textoDaRodada(wrapper).split(' ')) {
      const motor = !PALAVRAS_EXEMPLO.includes(item)
      expect(wrapper.get('.palavra').classes('motor')).toBe(motor)
      for (const proxima of wrapper.findAll('.proximas span')) {
        expect(proxima.classes('exercicio')).toBe(!PALAVRAS_EXEMPLO.includes(proxima.text()))
      }
      vistos.add(String(motor))
      await apertar(`${item} `)
    }
    expect(vistos.size).toBe(2) // a rodada tinha dos dois
    expect(wrapper.find('.resumo').exists()).toBe(true)
  })

  it('errou: a letra fica vermelha, e depois de corrigida continua marcada', async () => {
    const { wrapper, apertar } = await abrir('Palavra em foco')
    const primeira = textoDaRodada(wrapper)[0]!
    await apertar('x')
    expect(wrapper.get('.palavra .atual').classes()).toContain('errada')
    await apertar(primeira)
    expect(wrapper.findAll('.palavra .teve-erro')).toHaveLength(1)
  })
})

describe('memória dos dedos', () => {
  async function abrirMemoria() {
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] })
    const tela = await abrir('Memória dos dedos')
    const { wrapper } = tela
    const passar = async (ms: number) => {
      vi.advanceTimersByTime(ms)
      await wrapper.vm.$nextTick()
    }
    const sequencia = () => wrapper.get('.sequencia').text()
    const caixinhas = () => wrapper.findAll('.caixinhas .letra').map((c) => c.text())
    return { ...tela, passar, sequencia, caixinhas }
  }

  it('aparece por 3 segundos, sem deixar digitar, e some', async () => {
    const { wrapper, apertar, passar, sequencia, caixinhas } = await abrirMemoria()
    const texto = textoDaRodada(wrapper)
    expect(sequencia()).toBe(texto.slice(0, 5))
    expect(wrapper.get('.olha h2').text()).toBe('1 · Olha bem (3 segundos)')
    await apertar(texto[0]!)
    expect(caixinhas()).toEqual(['', '', '', '', ''])
    expect(wrapper.find('.caixinhas .atual').exists()).toBe(false) // ainda não é a vez de digitar
    expect(wrapper.find('.legenda').exists()).toBe(false) // aqui não há pontilhado para explicar

    await passar(2999)
    expect(sequencia()).toBe(texto.slice(0, 5))
    await passar(1)
    expect(sequencia()).toBe('?????')
    await apertar(texto.slice(0, 2))
    expect(caixinhas()).toEqual([texto[0], texto[1], '', '', ''])
    expect(wrapper.get('.caixinhas').attributes('aria-label')).toBe('2 de 5 letras digitadas')

    await apertar(texto.slice(2, 5))
    expect(sequencia()).toBe(texto.slice(5, 10)) // já é a próxima
    expect(wrapper.get('.digita').text()).toContain('Sequência 2 de 12')
  })

  it('o primeiro erro não conta a letra; o segundo mostra na caixinha', async () => {
    const { wrapper, apertar, passar, caixinhas } = await abrirMemoria()
    const certa = textoDaRodada(wrapper)[0]!
    await passar(3000)
    await apertar('x')
    expect(caixinhas()[0]).toBe('')
    expect(wrapper.get('.recado').text()).toBe('Saiu X. Não é essa: tenta lembrar.')
    expect(wrapper.text()).not.toContain(`aqui é ${certa.toUpperCase()}`)

    await apertar('x')
    expect(caixinhas()[0]).toBe(certa)
    expect(wrapper.get('.recado').text()).toContain(`aqui é ${certa.toUpperCase()}`)
    await apertar(certa)
    expect(caixinhas()[1]).toBe('')
  })

  it('pausou enquanto olhava: na volta, os 3 segundos começam de novo', async () => {
    const { wrapper, passar, sequencia } = await abrirMemoria()
    const texto = textoDaRodada(wrapper).slice(0, 5)
    await passar(2000)
    await botao(wrapper, 'Pausar').trigger('click')
    await passar(10_000)
    expect(sequencia()).toBe(texto)
    await botao(wrapper, 'Começar').trigger('click')
    await passar(2999)
    expect(sequencia()).toBe(texto)
    await passar(1)
    expect(sequencia()).toBe('?????')
  })

  it('o teclado fica, sem acender a próxima, mesmo para quem já treina sem ele', async () => {
    const { wrapper } = await abrirMemoria()
    expect(wrapper.get('.barra').text()).toContain('Ajuda: parcial (nível 2)')
    expect(wrapper.find('.teclado').exists()).toBe(true)
    expect(wrapper.find('.teclado .destaque').exists()).toBe(false)
  })

  it('no fim: sem velocidade, e o tempo das teclas não muda, só a precisão', async () => {
    const { wrapper, apertar, passar } = await abrirMemoria()
    const texto = textoDaRodada(wrapper)
    for (let i = 0; i < texto.length; i += 5) {
      await passar(3000)
      await apertar(texto.slice(i, i + 5))
    }
    expect(wrapper.findAll('.resumo dt').map((d) => d.text())).toEqual(['Precisão', 'Tempo'])
    const { aluno, sessoes } = progressoSalvo()!
    expect(sessoes[0]).toMatchObject({ formato: 'memoria-dos-dedos', nivelAjuda: 2, erros: 0 })
    const letra = texto[0]!
    expect(aluno.unidades[letra]!.tempoMs).toBe(200)
    expect(aluno.unidades[letra]!.tentativas).toBeGreaterThan(500)
    expect(Object.keys(aluno.unidades).filter((u) => u.length === 2)).toEqual([])
  })

  it('os números ao vivo não têm PPM', async () => {
    const { wrapper } = await abrirMemoria()
    expect(wrapper.get('.ao-vivo').text()).toBe('—% · 0:00')
  })
})

describe('teclado invisível', () => {
  it('sem teclado, sem mãos e sem botão de ajuda, em qualquer nível', async () => {
    const aluno = estadoTreinado(1)
    for (const tecla of 'asdf') aluno.unidades[tecla] = treinada({ precisao: 0.8 })
    salvarProgresso({ aulas: aulasFeitasAte(2), aluno }) // média de 90%: nível 2
    const { wrapper } = await abrir('Teclado invisível')
    expect(wrapper.get('.barra').text()).toContain('Ajuda desligada nesta rodada')
    expect(wrapper.find('.teclado').exists()).toBe(false)
    expect(wrapper.find('.mao').exists()).toBe(false)
    expect(wrapper.find('.dica').exists()).toBe(false)
    expect(wrapper.get('.folga').text()).toContain('O teclado tá de folga')
    expect(botao(wrapper, 'Mostrar o teclado')).toBeUndefined()
    await digitarRodada(wrapper)
    expect(progressoSalvo()?.sessoes[0]).toMatchObject({
      formato: 'teclado-invisivel',
      nivelAjuda: 5,
    })
  })
})

describe('ritmo', () => {
  async function abrirRitmo() {
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout', 'performance'] })
    const tela = await abrir('Ritmo')
    const { wrapper } = tela
    const passar = async (ms: number) => {
      vi.advanceTimersByTime(ms)
      await wrapper.vm.$nextTick()
    }
    const acesa = () => wrapper.findAll('.bolinhas span').findIndex((b) => b.classes('acesa'))
    const andamento = () => wrapper.get('.metronomo output strong').text()
    return { ...tela, passar, acesa, andamento }
  }

  it('começa no ritmo do aluno, e as bolinhas acendem uma por batida', async () => {
    const { passar, acesa, andamento } = await abrirRitmo()
    expect(andamento()).toBe('300') // 200 ms por tecla
    expect(acesa()).toBe(-1)
    const vistas: number[] = []
    for (let i = 0; i < 5; i++) {
      await passar(200)
      vistas.push(acesa())
    }
    expect(vistas).toEqual([0, 1, 2, 3, 0])
  })

  it('muda o andamento de 5 em 5 sem pausar, e para no máximo', async () => {
    const { wrapper, andamento } = await abrirRitmo()
    const [menos, mais] = wrapper.findAll('.andamento button')
    expect(mais!.attributes('disabled')).toBeDefined()
    const clique = new MouseEvent('mousedown', { bubbles: true, cancelable: true })
    menos!.element.dispatchEvent(clique)
    expect(clique.defaultPrevented).toBe(true)
    await menos!.trigger('click')
    await menos!.trigger('click')
    await mais!.trigger('click')
    expect(andamento()).toBe('295')
    expect(wrapper.get('.gravacao').text()).toBe('Gravando teclas só nesta área')
  })

  it('pausou ou desligou: o metrônomo para', async () => {
    const { wrapper, passar, acesa } = await abrirRitmo()
    await passar(200)
    await botao(wrapper, 'Pausar').trigger('click')
    await passar(1000)
    expect(acesa()).toBe(-1)
    await botao(wrapper, 'Começar').trigger('click')
    await wrapper.get('input[name="metronomo"]').setValue(false)
    await passar(1000)
    expect(acesa()).toBe(-1)
  })

  it('o som começa desligado; ligado, toca em cada batida', async () => {
    const { tocados } = usarAudioDeMentira()
    const { wrapper, passar } = await abrirRitmo()
    await passar(400)
    expect(tocados).toEqual([])
    await wrapper.get('input[name="som-da-batida"]').setValue(true)
    await passar(400)
    expect(tocados.map(({ onda }) => onda)).toEqual(['sine', 'sine'])
    expect(JSON.parse(localStorage.getItem(CHAVE_TREINO)!)).toMatchObject({ somDaBatida: true })
  })

  it('mostra as travadas ao vivo e no resumo', async () => {
    const { wrapper } = await abrirRitmo()
    const campo = wrapper.get('textarea').element
    const letras = [...textoDaRodada(wrapper)]
    // Trava uma vez, na sexta tecla
    letras.forEach((letra, i) => {
      if (i < 11) teclar(campo, letra, { t: i * 300 + (i >= 5 ? 900 : 0) })
    })
    await wrapper.vm.$nextTick()
    expect(wrapper.get('.travadas strong').text()).toBe('10%')
    letras.slice(11).forEach((letra, i) => teclar(campo, letra, { t: 4200 + i * 300 }))
    await wrapper.vm.$nextTick()
    expect(wrapper.findAll('.resumo dt').map((d) => d.text())).toEqual([
      'Precisão',
      'Velocidade',
      'Travadas',
      'Tempo',
    ])
  })
})

describe('dedo mestre', () => {
  it('abre no par da tecla mais fraca, com as outras teclas apagadas', async () => {
    const aluno = estadoTreinado(1)
    aluno.unidades.l = treinada({ precisao: 0.86 })
    for (const tecla of 'asdf') aluno.unidades[tecla] = treinada({ precisao: 0.88 })
    salvarProgresso({ aulas: aulasFeitasAte(2), aluno })
    const { wrapper } = await abrir('Dedo mestre')
    expect(wrapper.get('.alvos [aria-pressed="true"]').text()).toBe('Anelares')
    expect(wrapper.get('.area').text()).toContain('Os dois anelares: S na esquerda, L na direita.')
    expect(textoDaRodada(wrapper)).toMatch(/^[sl ]+$/)
  })

  it('trocar de dedo monta outro texto e continua gravando; depois de começar, trava', async () => {
    const { wrapper, apertar } = await abrir('Dedo mestre')
    const clique = new MouseEvent('mousedown', { bubbles: true, cancelable: true })
    botao(wrapper, 'Mindinhos').element.dispatchEvent(clique)
    expect(clique.defaultPrevented).toBe(true) // é isso que segura o foco na área
    await botao(wrapper, 'Mindinhos').trigger('click')
    expect(textoDaRodada(wrapper)).toMatch(/^[aç ]+$/)
    expect(wrapper.get('.gravacao').text()).toBe('Gravando teclas só nesta área')
    await apertar(textoDaRodada(wrapper)[0]!)
    expect(botao(wrapper, 'Mão direita').attributes('disabled')).toBeDefined()
    expect(botao(wrapper, 'Mindinhos').attributes('disabled')).toBeUndefined()
    await digitarRestante(wrapper)
    expect(progressoSalvo()?.sessoes[0]).toMatchObject({ formato: 'dedo-mestre' })
  })

  async function digitarRestante(wrapper: Awaited<ReturnType<typeof abrir>>['wrapper']) {
    const campo = wrapper.get('textarea').element
    ;[...textoDaRodada(wrapper)]
      .slice(1)
      .forEach((letra, i) => teclar(campo, letra, { t: 600 + i * 300 }))
    await wrapper.vm.$nextTick()
  }

  it('o teclado na tela só acende as teclas do dedo', async () => {
    const aluno = estadoTreinado(1)
    for (const tecla of 'asdfjklç') aluno.unidades[tecla] = treinada({ precisao: 0.8 })
    salvarProgresso({ aulas: aulasFeitasAte(2), aluno })
    const { wrapper } = await abrir('Dedo mestre')
    await botao(wrapper, 'Médios').trigger('click')
    const acesas = wrapper.findAll('.colorida:not(.apagada)').map((tecla) => tecla.text())
    expect(acesas).toEqual(['D', 'K', 'espaço'])
  })
})
