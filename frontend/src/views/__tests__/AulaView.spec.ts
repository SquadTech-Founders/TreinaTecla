import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { enableAutoUnmount, flushPromises } from '@vue/test-utils'
import { usarApiDeMentira, vocabularioCom } from '@/__tests__/api'
import { montarNaRota } from '@/__tests__/montar'
import { AULA_FEITA, aulasFeitasAte, progressoSalvo, salvarProgresso } from '@/__tests__/progresso'
import { teclar } from '@/__tests__/teclado'
import { criarEstado } from '@/motor'
import { estadoTreinado } from '@/motor/__tests__/dados'
import { CHAVE_TECLADO } from '@/stores/teclado'
import AulaView from '../AulaView.vue'

enableAutoUnmount(afterEach)
beforeEach(() => {
  localStorage.clear()
  localStorage.setItem(CHAVE_TECLADO, 'abnt2')
  usarApiDeMentira()
})
afterEach(() => {
  vi.unstubAllGlobals()
})

async function montarAula(endereco = '/aula') {
  const { wrapper, router } = await montarNaRota(AulaView, endereco, { naPagina: true })
  await flushPromises()
  const passo = () => wrapper.get('[aria-current="step"]').text()
  const principal = () => wrapper.get('.aula .botoes .primario')
  const texto = () => wrapper.get('.texto').element.textContent ?? ''
  const feitas = () => wrapper.findAll('.duplas .feita').map((d) => d.text().slice(0, 3))
  async function seguir() {
    await principal().trigger('click')
    await flushPromises()
  }
  async function digitarTudo() {
    const campo = wrapper.get('textarea').element
    ;[...texto()].forEach((letra, i) => teclar(campo, letra, { t: i * 300 }))
    await flushPromises()
  }
  /** Faz a parte da tela, de ler ou de digitar, e segue para a próxima. */
  async function fazerParte() {
    if (wrapper.find('textarea').exists()) await digitarTudo()
    await seguir()
  }
  return { wrapper, router, fazerParte, passo, principal, texto, feitas, seguir, digitarTudo }
}

describe('AulaView', () => {
  it('do começo ao fim: duplas, tudo junto, palavras reais, e o treino no fim', async () => {
    const { wrapper, passo, principal, texto, feitas, seguir, digitarTudo } = await montarAula()
    expect(wrapper.get('h1').text()).toBe('Módulo 1 · ASDF (mão esquerda) — Aula')
    expect(passo()).toBe('1 · Apresentação')
    expect(wrapper.get('.quem').text()).toMatch(/^F\s*Dedo indicador\s*mão esquerda$/)
    expect(wrapper.findAll('.tecla.destaque').map((t) => t.text())).toEqual(['F'])

    await seguir()
    expect(wrapper.get('.quem').text()).toContain('Dedo médio')
    await seguir()
    expect(wrapper.get('.quem').text()).toMatch(/Polegar\s*de qualquer mão/)
    expect(principal().text()).toBe('Bora praticar: F e D')

    // Dupla 1
    await seguir()
    expect(passo()).toBe('2 · Aquisição')
    expect(texto()).toMatch(/^[fd ]+$/)
    expect(wrapper.find('.mao').exists()).toBe(true) // ajuda completa
    expect(feitas()).toEqual([])
    await digitarTudo()
    expect(feitas()).toEqual(['F D'])
    expect(document.activeElement?.tagName).toBe('H2') // espaço no embalo não pula a parte

    // Dupla 2
    await seguir()
    await seguir()
    await seguir()
    expect(texto()).toMatch(/^[sa ]+$/)
    await digitarTudo()
    expect(feitas()).toEqual(['F D', 'S A'])

    await seguir()
    expect(passo()).toBe('3 · Combinação')
    for (const letra of 'asdf') expect(texto()).toContain(letra)
    await digitarTudo()

    await seguir()
    expect(passo()).toBe('4 · Palavras reais')
    expect(wrapper.find('.motor').exists()).toBe(false)
    expect(texto()).toMatch(/^[asdf ]+$/)
    await digitarTudo()

    expect(wrapper.get('.feito h2').text()).toContain('Aula feita!')
    expect(principal().attributes('href')).toBe('/treino')
    expect(progressoSalvo()?.aulas).toEqual(AULA_FEITA)
  })

  it('é sem nota: não entra nas médias, e só o tempo dela é guardado, para a meta do dia', async () => {
    salvarProgresso({ aulas: { asdf: { partesFeitas: 3, concluida: false } } })
    const { wrapper, digitarTudo, texto } = await montarAula()
    const duracaoMs = (texto().length - 1) * 300
    await digitarTudo()
    expect(progressoSalvo()?.sessoes).toEqual([
      expect.objectContaining({
        tipo: 'aula',
        etapaId: 'asdf',
        duracaoMs,
        metaMin: 5,
        nivelAjuda: 1,
        qualificou: false,
        teclaFraca: false,
        porUnidade: {},
      }),
    ])
    expect(wrapper.find('.festa').exists()).toBe(false) // ainda falta para a meta
    expect(progressoSalvo()?.aluno).toEqual(criarEstado())
  })

  it('fechou o navegador no meio: volta na parte em que parou, com o "feito" da dupla', async () => {
    const antes = await montarAula()
    for (let i = 0; i < 3; i++) await antes.seguir()
    await antes.digitarTudo()
    antes.wrapper.unmount()

    const depois = await montarAula()
    expect(depois.wrapper.get('.quem').text()).toContain('anelar') // a tecla S
    expect(depois.feitas()).toEqual(['F D'])
  })

  it('rever a aula pronta começa do zero, e ela continua concluída', async () => {
    salvarProgresso({ aulas: AULA_FEITA })
    const { wrapper, seguir } = await montarAula()
    expect(wrapper.get('.quem').text()).toContain('indicador')
    await seguir()
    expect(progressoSalvo()?.aulas).toEqual(AULA_FEITA)
  })

  it('"Voltar uma parte" e "Repetir"', async () => {
    const { wrapper, texto, seguir, digitarTudo } = await montarAula()
    expect(wrapper.find('.aula .botoes .secundario').exists()).toBe(false)
    await seguir()
    await wrapper.get('.aula .botoes .secundario').trigger('click')
    expect(wrapper.get('.quem').text()).toContain('indicador')

    for (let i = 0; i < 3; i++) await seguir()
    await digitarTudo()
    await wrapper.get('.feito .secundario').trigger('click')
    expect(texto()).toMatch(/^[fd ]+$/)
  })

  it('sem palavra liberada nenhuma, a última parte vira exercício motor (RN13)', async () => {
    usarApiDeMentira(vocabularioCom([]))
    salvarProgresso({ aulas: { asdf: { partesFeitas: 8, concluida: false } } })
    const { wrapper, texto } = await montarAula()
    expect(texto()).toMatch(/^[asdf ]+$/)
    expect(wrapper.find('.motor').exists()).toBe(true)
  })

  it('API fora do ar: mostra o aviso', async () => {
    vi.mocked(fetch).mockRejectedValue(new TypeError('Failed to fetch'))
    const { wrapper } = await montarAula()
    expect(wrapper.get('[role="alert"]').text()).toContain('Opa, a API não respondeu')
  })
})

describe('AulaView nos módulos 2 a 5 (H12b)', () => {
  /** Quem dominou os módulos antes deste, com a aula dele ainda por fazer. */
  function chegouNoModulo(modulo: number) {
    salvarProgresso({ aulas: aulasFeitasAte(modulo - 1), aluno: estadoTreinado(modulo - 1) })
  }

  it('módulo 2: as teclas do ASDF continuam acesas e entram nas palavras', async () => {
    chegouNoModulo(2)
    const { wrapper, texto, feitas, fazerParte, digitarTudo } = await montarAula()
    expect(wrapper.get('h1').text()).toBe('Módulo 2 · JKLÇ (mão direita) — Aula')
    expect(wrapper.findAll('.tecla.destaque').map((t) => t.text())).toEqual(['J'])
    const acesas = wrapper.findAll('.colorida:not(.apagada)').map((t) => t.text())
    expect(acesas.sort()).toEqual(['A', 'D', 'F', 'J', 'S', 'espaço'])

    for (let i = 0; i < 6; i++) await fazerParte()
    expect(feitas()).toEqual(['J K', 'L Ç'])
    expect(texto()).toMatch(/^[jklç ]+$/)
    await fazerParte()

    // Palavras reais: só as que têm tecla nova, com as do módulo 1 junto
    expect(wrapper.find('.motor').exists()).toBe(false)
    for (const palavra of texto().split(' ')) expect(palavra).toMatch(/[jklç]/)
    expect(texto()).toMatch(/[asdf]/)
    await digitarTudo()
    expect(wrapper.get('.feito h2').text()).toContain('Aula feita!')
    expect(progressoSalvo()?.aulas.jklc).toEqual({ partesFeitas: 8, concluida: true })
  })

  it('módulo 3: abre contando do espelho, e as palavras usam as duas mãos', async () => {
    chegouNoModulo(3)
    const { wrapper, passo, principal, texto, fazerParte } = await montarAula()
    expect(wrapper.get('.abertura').text()).toContain('Nenhuma tecla nova')
    expect(passo()).toBe('1 · Apresentação')
    expect(principal().text()).toBe('Bora praticar: F e J')
    await fazerParte()
    expect(progressoSalvo()?.aulas.integracao?.partesFeitas).toBe(1) // ler também conta
    expect(wrapper.get('.intro h2').text()).toContain('Espelho: F e J')
    expect(texto()).toMatch(/^[fj ]+$/)
    for (let i = 0; i < 5; i++) await fazerParte()
    expect(passo()).toBe('4 · Palavras reais')
    for (const palavra of texto().split(' ')) {
      expect(palavra).toMatch(/[asdfg]/)
      expect(palavra).toMatch(/[hjklç]/)
    }
  })

  it('módulo 4: a combinação junta G e H com as vizinhas da casa', async () => {
    chegouNoModulo(4)
    const { wrapper, texto, fazerParte } = await montarAula()
    for (let i = 0; i < 3; i++) await fazerParte()
    expect(texto()).toMatch(/^[fghj ]+$/)
    expect(wrapper.get('.intro').text()).toContain('F e G na esquerda, H e J na direita')
    await fazerParte()
    for (const palavra of texto().split(' ')) expect(palavra).toMatch(/[gh]/)
  })

  it('módulo 5: regras do chefão, um grupo por par de dedos e nada de teclado na tela', async () => {
    chegouNoModulo(5)
    const { wrapper, principal, texto, feitas, fazerParte, digitarTudo } = await montarAula()
    expect(wrapper.get('.abertura').text()).toContain('3 testes aprovados, em 3 dias diferentes')
    expect(principal().text()).toBe('Bora praticar: F, G, H e J')
    await fazerParte()
    expect(wrapper.get('.intro h2').text()).toContain('Indicadores: F, G, H e J')
    for (let i = 0; i < 4; i++) {
      expect(wrapper.find('.teclado').exists()).toBe(false)
      await fazerParte()
    }
    expect(feitas()).toHaveLength(4)
    for (const letra of 'asdfghjklç') expect(texto()).toContain(letra)
    await fazerParte()
    await digitarTudo()
    expect(principal().attributes('href')).toBe('/treino')
    expect(progressoSalvo()?.aulas.linha_central?.concluida).toBe(true)
  })

  it('/aula?modulo=1: revê a aula de um módulo dominado, e o fim leva para o treino dele', async () => {
    salvarProgresso({ aulas: aulasFeitasAte(1), aluno: estadoTreinado(1) })
    const { wrapper, principal, fazerParte, digitarTudo } = await montarAula('/aula?modulo=1')
    expect(wrapper.get('h1').text()).toContain('Módulo 1')
    for (let i = 0; i < 8; i++) await fazerParte()
    await digitarTudo()
    expect(principal().attributes('href')).toBe('/treino?modulo=1')
    expect(progressoSalvo()?.aluno.etapaAtual).toBe(1)
  })

  describe('sem ABNT2', () => {
    beforeEach(() => localStorage.setItem(CHAVE_TECLADO, 'outro'))

    it('avisa antes da aula do Ç, com a checagem em destaque, e deixa seguir', async () => {
      chegouNoModulo(2)
      const { wrapper } = await montarAula()
      const aviso = wrapper.get('.caixa-aviso')
      expect(aviso.text()).toContain('Essa aula ensina o Ç')
      expect(aviso.get('.primario').attributes('href')).toBe('/checar-teclado?depois=aula')
      expect(wrapper.find('.quem').exists()).toBe(false)

      await aviso.get('button').trigger('click')
      expect(wrapper.find('.caixa-aviso').exists()).toBe(false)
      expect(wrapper.get('.quem').text()).toContain('indicador')
    })

    it('nas aulas sem Ç novo, e ao rever a do módulo 2, não atrapalha', async () => {
      const primeira = await montarAula()
      expect(primeira.wrapper.find('.caixa-aviso').exists()).toBe(false)
      primeira.wrapper.unmount()
      salvarProgresso({ aulas: aulasFeitasAte(2), aluno: estadoTreinado(2) })
      const revendo = await montarAula('/aula?modulo=2')
      expect(revendo.wrapper.find('.caixa-aviso').exists()).toBe(false)
    })
  })
})
