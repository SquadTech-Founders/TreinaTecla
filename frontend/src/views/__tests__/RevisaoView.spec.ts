import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { enableAutoUnmount, flushPromises } from '@vue/test-utils'
import { usarApiDeMentira } from '@/__tests__/api'
import { esperarRota, montarNaRota } from '@/__tests__/montar'
import { treinada } from '@/motor/__tests__/dados'
import { comRevisao, progressoSalvo, salvarProgresso } from '@/__tests__/progresso'
import { teclar } from '@/__tests__/teclado'
import { CHAVE_PROGRESSO, novoCodigo, type SessaoSalva } from '@/progresso/formato'
import { CHAVE_TECLADO } from '@/stores/teclado'
import JornadaView from '../JornadaView.vue'
import RecuperacaoView from '../RecuperacaoView.vue'
import RevisaoView from '../RevisaoView.vue'
import TreinoView from '../TreinoView.vue'

const HOJE = '2026-12-28'

enableAutoUnmount(afterEach)
beforeEach(() => {
  localStorage.clear()
  localStorage.setItem(CHAVE_TECLADO, 'abnt2')
  usarApiDeMentira()
  vi.useFakeTimers({ toFake: ['Date'], now: new Date(2026, 11, 28, 10) })
})
afterEach(() => {
  vi.useRealTimers()
  vi.unstubAllGlobals()
})

async function abrir(tela: typeof RevisaoView, endereco: string) {
  const { wrapper, router } = await montarNaRota(tela, endereco, { naPagina: true })
  await flushPromises()
  const texto = () => wrapper.get('.texto').element.textContent ?? ''
  /** Digita o texto inteiro. Com errarNo, a cada tantas letras sai uma errada antes. */
  async function digitarTudo(errarNo = Infinity) {
    const campo = wrapper.get('textarea').element
    let t = 0
    ;[...texto()].forEach((letra, i) => {
      if (i % errarNo === errarNo - 1) teclar(campo, 'x', { t: (t += 300) })
      teclar(campo, letra, { t: (t += 300) })
    })
    await flushPromises()
  }
  /** Digita certo, mas devagar: não passa pela velocidade, e nenhuma tecla fica fraca. */
  async function digitarDevagar() {
    const campo = wrapper.get('textarea').element
    ;[...texto()].forEach((letra, i) => teclar(campo, letra, { t: i * 2000 }))
    await flushPromises()
  }
  /** Os botões da tela: [texto, endereço, é o principal?]. */
  const acoes = (seletor: string) =>
    wrapper
      .findAll(`${seletor} a, ${seletor} button`)
      .map((b) => [b.text(), b.attributes('href'), b.classes().includes('primario')])
  return { wrapper, router, texto, digitarTudo, digitarDevagar, acoes }
}
const revisar = () => abrir(RevisaoView, '/revisao?modulo=5')
const revisao = () => progressoSalvo()?.aluno.etapas.linha_central?.revisao
const carimbos = (wrapper: Awaited<ReturnType<typeof revisar>>['wrapper']) =>
  wrapper.findAll('.carimbos li').map((li) => li.text().replace(/\s+/g, ' '))

describe('Jornada: revisão vencida no topo (critério da H15)', () => {
  it('no dia, é a primeira coisa da Jornada, com o único botão roxo', async () => {
    salvarProgresso(comRevisao({ nivel: 2, proxima: HOJE, falhas: 0 }))
    const { wrapper } = await abrir(JornadaView, '/jornada')
    expect(wrapper.get('.jornada > .titulo + .colunas > .antes > *').classes()).toContain('revisao')
    expect(wrapper.get('.revisao h2').text()).toBe('Hora de revisar a linha central')
    expect(carimbos(wrapper).slice(0, 4)).toEqual([
      '1 dia: feito',
      '3 dias: feito',
      '7 dias: hoje',
      '14 dias: falta',
    ])
    const roxos = wrapper.findAll('.primario').map((b) => [b.text(), b.attributes('href')])
    expect(roxos).toEqual([['Fazer a revisão', '/revisao?modulo=5']])
  })

  it('atrasada: continua valendo, e diz de quando era', async () => {
    salvarProgresso(comRevisao({ nivel: 2, proxima: '2026-12-20', falhas: 0 }))
    const { wrapper } = await abrir(JornadaView, '/jornada')
    expect(wrapper.get('.revisao').text()).toContain('Ela era pro dia 20/12')
  })

  it('fora do dia, só a escada e a data; o dia do aluno vira às 4h (RN16)', async () => {
    salvarProgresso(comRevisao({ nivel: 1, proxima: '2026-12-29', falhas: 0 }))
    const { wrapper } = await abrir(JornadaView, '/jornada')
    expect(wrapper.get('.revisao h2').text()).toBe('A linha central: amanhã, a partir das 4h')
    expect(wrapper.find('.revisao a').exists()).toBe(false)
    expect(wrapper.get('.fim a').classes()).toContain('primario')

    vi.setSystemTime(new Date(2026, 11, 29, 3, 59))
    window.dispatchEvent(new Event('focus'))
    await flushPromises()
    expect(wrapper.find('.revisao a').exists()).toBe(false)
    vi.setSystemTime(new Date(2026, 11, 29, 4))
    window.dispatchEvent(new Event('focus'))
    await flushPromises()
    expect(wrapper.find('.revisao a').exists()).toBe(true)
  })

  it('depois do último degrau, manutenção a cada 90 dias', async () => {
    salvarProgresso(comRevisao({ nivel: 6, proxima: '2027-03-20', falhas: 0 }))
    const { wrapper } = await abrir(JornadaView, '/jornada')
    expect(wrapper.get('.revisao').text()).toContain('uma revisão a cada 90 dias')
    expect(wrapper.findAll('.carimbos .feito')).toHaveLength(6)
  })

  it('um módulo novo aberto não rouba o botão roxo da revisão', async () => {
    const { aulas, aluno } = comRevisao({ nivel: 2, proxima: HOJE, falhas: 0 })
    salvarProgresso({ aulas, aluno: { ...aluno, etapaAtual: 3 } })
    const { wrapper } = await abrir(JornadaView, '/jornada')
    expect(wrapper.findAll('.primario').map((b) => b.text())).toEqual(['Fazer a revisão'])
  })
})

describe('RevisaoView', () => {
  it('abre direto, sem teclado na tela, com as metas da revisão', async () => {
    salvarProgresso(comRevisao({ nivel: 2, proxima: HOJE, falhas: 0 }))
    const { wrapper, texto } = await revisar()
    expect(wrapper.get('h1').text()).toBe('Revisão · linha central')
    expect(wrapper.get('.barra').text()).toContain('Degrau: 7 dias')
    expect(wrapper.find('.teclado').exists()).toBe(false)
    expect(wrapper.findAll('.regras dd').map((dd) => dd.text())).toEqual(['95%', '13 PPM'])
    expect(texto().length).toBeGreaterThanOrEqual(120)
    for (const tecla of 'asdfghjklç') expect(texto()).toContain(tecla) // a cota da H35
  })

  it('passou: sobe um degrau, marca a próxima e fica salvo', async () => {
    salvarProgresso(comRevisao({ nivel: 2, proxima: HOJE, falhas: 0 }))
    const { wrapper, digitarTudo, acoes } = await revisar()
    await digitarTudo()
    expect(wrapper.get('.resultado h2').text()).toContain('Subiu um degrau.')
    expect(wrapper.get('.topo').text()).toContain('A próxima é dia 11/01.')
    expect(wrapper.findAll('.carimbos .feito')).toHaveLength(3)
    expect(document.activeElement?.tagName).toBe('H2')
    expect(acoes('.passo')).toEqual([['Voltar pra Jornada', '/jornada', true]])
    expect(revisao()).toEqual({ nivel: 3, proxima: '2027-01-11', falhas: 0 })
    expect(progressoSalvo()?.sessoes).toMatchObject([
      { tipo: 'revisao', etapaId: 'linha_central', dia: HOJE, nivelAjuda: 3, qualificou: true },
    ])
  })

  it('último degrau: escada completa; depois, manutenção em dia', async () => {
    salvarProgresso(comRevisao({ nivel: 5, proxima: HOJE, falhas: 0 }))
    const completou = await revisar()
    await completou.digitarTudo()
    expect(completou.wrapper.get('.resultado h2').text()).toContain('Escada completa!')

    salvarProgresso(comRevisao({ nivel: 6, proxima: HOJE, falhas: 0 }))
    const manutencao = await revisar()
    expect(manutencao.wrapper.get('.barra').text()).toContain('Degrau: manutenção')
    await manutencao.digitarTudo()
    expect(manutencao.wrapper.get('.resultado h2').text()).toContain('Manutenção em dia!')
  })

  it(
    'não passou: desce um, treina, tenta de novo e recupera o degrau',
    { timeout: 20_000 },
    async () => {
      salvarProgresso(comRevisao({ nivel: 2, proxima: HOJE, falhas: 0 }))
      const primeira = await revisar()
      await primeira.digitarDevagar()
      expect(primeira.wrapper.get('.resultado h2').text()).toContain('Quase!')
      expect(primeira.wrapper.get('.topo').text()).toContain('Desceu um degrau só')
      expect(primeira.wrapper.get('.faltou').text()).toContain('a meta é 13 PPM')
      expect(primeira.wrapper.findAll('.carimbos .feito')).toHaveLength(1)
      expect(primeira.acoes('.caminho')[0]).toEqual([
        'Começar pelo treino',
        '/treino?modulo=5',
        true,
      ])
      primeira.wrapper.unmount()

      // Sem treinar, a revisão espera
      const cedo = await revisar()
      expect(cedo.wrapper.get('.caixa-aviso').text()).toContain('Primeiro, uma rodada de treino')
      expect(cedo.wrapper.find('.area').exists()).toBe(false)
      cedo.wrapper.unmount()
      const antes = await abrir(JornadaView, '/jornada')
      expect(antes.acoes('.revisao')).toEqual([
        ['Fazer uma rodada de treino', '/treino?modulo=5', true],
      ])
      antes.wrapper.unmount()

      const treino = await abrir(TreinoView, '/treino?modulo=5')
      await treino.digitarTudo()
      expect(treino.acoes('.resumo')).toEqual([
        ['Mais uma rodada', undefined, false],
        ['Fazer a revisão', '/revisao?modulo=5', true],
        ['Voltar pra Jornada', '/jornada', false],
      ])
      treino.wrapper.unmount()
      const depois = await abrir(JornadaView, '/jornada')
      expect(depois.wrapper.get('.revisao').text()).toContain('Treino feito!')
      expect(depois.acoes('.revisao')[0]?.[0]).toBe('Fazer a revisão')
      depois.wrapper.unmount()

      const segunda = await revisar()
      await segunda.digitarTudo()
      expect(segunda.wrapper.get('.resultado h2').text()).toContain('Agora sim!')
      expect(revisao()).toEqual({ nivel: 2, proxima: '2027-01-04', falhas: 0 })
    },
  )

  it('não passou e sobrou tecla fraca: a rodada vira a recuperação (H16)', async () => {
    const base = comRevisao({ nivel: 2, proxima: HOJE, falhas: 0 })
    base.aluno.unidades.g = treinada({ precisao: 0.3 })
    base.aluno.unidades.h = treinada({ precisao: 0.4 })
    salvarProgresso(base)
    const primeira = await revisar()
    await primeira.digitarDevagar()
    const passos = primeira.wrapper.findAll('.caminho li').map((li) => li.text())
    expect(passos).toEqual([
      expect.stringMatching(/^Recuperação do [GH] e do [GH]: uns 3 minutos/),
      'Revisão de novo: libera assim que a recuperação terminar. Pode ser hoje mesmo.',
    ])
    const recuperar = ['Fazer a recuperação', '/recuperacao?modulo=5', true]
    expect(primeira.acoes('.caminho')[0]).toEqual(recuperar)
    primeira.wrapper.unmount()

    const cedo = await revisar()
    expect(cedo.wrapper.get('.caixa-aviso').text()).toContain('Primeiro, a recuperação do')
    expect(cedo.acoes('.caixa-aviso')).toEqual([recuperar])
    cedo.wrapper.unmount()
    const jornada = await abrir(JornadaView, '/jornada')
    expect(jornada.wrapper.get('.revisao').text()).toContain('A última não passou. Faz a recup')
    expect(jornada.acoes('.revisao')).toEqual([recuperar])
    jornada.wrapper.unmount()

    // Com o curso concluído o treino é só texto (nível 5); aqui o teclado volta
    const recuperacao = await abrir(RecuperacaoView, '/recuperacao?modulo=5')
    expect(recuperacao.wrapper.find('.teclado').exists()).toBe(true)
    expect(recuperacao.wrapper.text()).toContain('No fim dela, a revisão libera de novo.')
    await recuperacao.digitarTudo()
    expect(recuperacao.acoes('.resumo')).toEqual([
      ['Mais uma rodada', undefined, false],
      ['Fazer a revisão', '/revisao?modulo=5', true],
      ['Voltar pra Jornada', '/jornada', false],
    ])
    recuperacao.wrapper.unmount()
    expect((await revisar()).wrapper.find('.area').exists()).toBe(true)
  })

  it('no primeiro degrau, a tela não fala em descer', async () => {
    salvarProgresso(comRevisao({ nivel: 0, proxima: HOJE, falhas: 0 }))
    const { wrapper, digitarTudo } = await revisar()
    await digitarTudo(10)
    expect(wrapper.get('.topo').text()).toContain('não tem de onde cair')
  })

  it('pediu ajuda: vira prática, a escada não mexe, e dá pra fazer valendo em seguida', async () => {
    salvarProgresso(comRevisao({ nivel: 2, proxima: HOJE, falhas: 0 }))
    const { wrapper, digitarTudo, acoes } = await revisar()
    await wrapper.get('.ajuda button').trigger('click')
    expect(wrapper.get('.nota').text()).toContain('esta virou prática')
    await digitarTudo(10)
    expect(wrapper.get('.resultado h2').text()).toBe('Valeu como prática')
    expect(wrapper.find('.faltou').exists()).toBe(false)
    expect(revisao()).toEqual({ nivel: 2, proxima: HOJE, falhas: 0 })
    expect(progressoSalvo()?.sessoes[0]).toMatchObject({ usouAjuda: true, qualificou: false })
    expect(acoes('.passo')[0]).toEqual(['Fazer a revisão valendo', undefined, true])

    await wrapper.get('.passo button').trigger('click')
    await flushPromises()
    expect(wrapper.find('.teclado').exists()).toBe(false) // a ajuda não fica ligada
    await digitarTudo()
    expect(revisao()).toMatchObject({ nivel: 3 })
  })

  it('prática com ajuda depois do treino não pede outro treino', async () => {
    const base = comRevisao({ nivel: 2, proxima: HOJE, falhas: 1 })
    const sessao = (tipo: SessaoSalva['tipo'], usouAjuda = false): SessaoSalva => ({
      codigo: novoCodigo(),
      mudanca: 1,
      porUnidade: null,
      tipo,
      etapaId: 'linha_central',
      iniciadaEm: '2026-12-28T12:00:00.000Z',
      dia: HOJE,
      nivelAjuda: 3,
      usouAjuda,
      caracteres: 150,
      acertos: 150,
      erros: 0,
      ppm: 20,
      precisao: 1,
      taxaHesitacao: 0,
      duracaoMs: 90_000,
      metaMin: 5,
      qualificou: false,
      teclaFraca: false,
      dedoCerto: null,
      jogo: null,
      pontos: null,
      formato: null,
    })
    salvarProgresso({ ...base, sessoes: [sessao('revisao'), sessao('treino')] })
    expect((await revisar()).wrapper.find('.area').exists()).toBe(true)
    salvarProgresso({
      ...base,
      sessoes: [sessao('revisao'), sessao('treino'), sessao('revisao', true)],
    })
    expect((await revisar()).wrapper.find('.area').exists()).toBe(true)
    salvarProgresso({ ...base, sessoes: [sessao('revisao'), sessao('revisao', true)] })
    expect((await revisar()).wrapper.find('.area').exists()).toBe(false)
  })

  it('sem revisão vencida, volta pra Jornada', async () => {
    salvarProgresso(comRevisao({ nivel: 2, proxima: '2026-12-29', falhas: 0 }))
    const { router } = await revisar()
    await esperarRota(router, 'jornada')
  })

  it('outra aba já fez a revisão: esta entra como prática', async () => {
    salvarProgresso(comRevisao({ nivel: 2, proxima: HOJE, falhas: 0 }))
    const { wrapper, digitarTudo } = await revisar()
    salvarProgresso(comRevisao({ nivel: 3, proxima: '2027-01-11', falhas: 0 }))
    await digitarTudo()
    expect(wrapper.get('.resultado h2').text()).toBe('Essa revisão já tava feita')
    expect(revisao()).toEqual({ nivel: 3, proxima: '2027-01-11', falhas: 0 })
  })

  it('outra aba apagou o progresso: não registra nada e volta pra Jornada', async () => {
    salvarProgresso(comRevisao({ nivel: 2, proxima: HOJE, falhas: 0 }))
    const { router, digitarTudo } = await revisar()
    localStorage.removeItem(CHAVE_PROGRESSO)
    await digitarTudo()
    await esperarRota(router, 'jornada')
    expect(progressoSalvo()).toBeNull()
  })
})
