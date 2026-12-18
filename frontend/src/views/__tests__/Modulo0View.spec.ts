import { afterEach, beforeEach, describe, expect, it } from 'vitest'

import { enableAutoUnmount, type VueWrapper } from '@vue/test-utils'
import { esperarRota, montarNaRota } from '@/__tests__/montar'
import { apertar } from '@/__tests__/teclado'
import { CONFIG_PADRAO } from '@/motor'
import { CHAVE_MODULO0 } from '@/stores/comeco'
import { CHAVE_TECLADO } from '@/stores/teclado'
import { LINHAS_ABNT2 } from '@/teclado/abnt2'
import Modulo0View from '../Modulo0View.vue'

enableAutoUnmount(afterEach)
beforeEach(() => {
  localStorage.clear()
  localStorage.setItem(CHAVE_TECLADO, 'abnt2') // o Módulo 0 vem depois da checagem
})

/** O event.code da tecla pelo que está escrito nela ('S' → 'KeyS'). */
const CODIGO_DO_ROTULO = new Map(LINHAS_ABNT2.flat().map((tecla) => [tecla.rotulo, tecla.codigo]))

async function montarModulo0() {
  const { wrapper, router } = await montarNaRota(Modulo0View, '/modulo-0', { naPagina: true })
  const titulo = () => wrapper.get('h1').text()
  const parte = () => wrapper.get('.parte').text()
  const botoes = () => wrapper.findAll('.navegacao button').map((botao) => botao.text())
  async function clicar(texto: string) {
    const botao = wrapper.findAll('.navegacao button').find((b) => b.text() === texto)
    await botao!.trigger('click')
    await wrapper.vm.$nextTick() // irPara espera um nextTick antes de mexer no foco
  }
  return { wrapper, router, titulo, parte, botoes, clicar }
}

/** Aperta a tecla que está acesa no desenho, até o fim do teste. */
async function fazerOTeste(wrapper: VueWrapper) {
  const caixa = wrapper.get('.caixa').element as HTMLElement
  for (let i = 0; i < 9 * CONFIG_PADRAO.VEZES_TECLA_CASA; i++) {
    const acesa = wrapper.get('.caixa .tecla.destaque').text()
    apertar(caixa, acesa === 'espaço' ? ' ' : acesa.toLowerCase(), {
      code: CODIGO_DO_ROTULO.get(acesa),
    })
    await wrapper.vm.$nextTick()
  }
  await wrapper.vm.$nextTick()
}

describe('Modulo0View', () => {
  it('tem o cabeçalho de aula: voltar pra Jornada, o nome do módulo e a parte', async () => {
    const { wrapper, parte } = await montarModulo0()
    expect(wrapper.get('a[href="/jornada"]').text()).toBe('Jornada')
    expect(wrapper.get('.modulo').text()).toBe('Módulo 0 · Posicionamento das mãos')
    expect(parte()).toBe('Parte 1 de 3 · sem nota')
  })

  it('parte 1: o F e o J, os únicos acesos no teclado, com o risquinho', async () => {
    const { wrapper, titulo, botoes } = await montarModulo0()
    expect(titulo()).toBe('Ache o F e o J')
    const acesas = wrapper.findAll('.colorida:not(.apagada)').map((tecla) => tecla.text())
    expect(acesas).toEqual(['F', 'J'])
    expect(wrapper.findAll('.risquinho').map((rotulo) => rotulo.text())).toEqual(['F', 'J'])
    expect(wrapper.findAll('.passos li')).toHaveLength(3)
    expect(botoes()).toEqual(['Próximo: cada dedo na sua casa'])
  })

  it('parte 2: a casa de cada dedo, igual ao mockup, com os dez dedos em casa', async () => {
    const { wrapper, titulo, parte, botoes, clicar } = await montarModulo0()
    await clicar('Próximo: cada dedo na sua casa')
    expect(titulo()).toBe('Cada dedo tem a sua casa')
    expect(parte()).toBe('Parte 2 de 3 · sem nota')
    expect(document.activeElement).toBe(wrapper.get('h1').element) // leitor de tela

    const casas = wrapper.findAll('.casas li')
    expect(casas.map((casa) => `${casa.get('span').text()} ${casa.get('kbd').text()}`)).toEqual([
      'mindinho A',
      'anelar S',
      'médio D',
      'indicador F',
      'indicador J',
      'médio K',
      'anelar L',
      'mindinho Ç',
    ])
    expect(casas[7]!.attributes('aria-label')).toBe('Ç: dedo mindinho da mão direita')
    // Oito dedos nas teclas da casa e os dois polegares no espaço, nenhum aceso
    expect(wrapper.findAll('.teclado .dedo')).toHaveLength(10)
    expect(wrapper.findAll('.teclado .dedo.aceso')).toHaveLength(0)
    expect(botoes()).toEqual(['Anterior', 'Próximo: testa a casa'])
  })

  it('parte 3: só dá pra concluir depois de passar pelas teclas que acendem', async () => {
    const { wrapper, router, titulo, botoes, clicar } = await montarModulo0()
    await clicar('Próximo: cada dedo na sua casa')
    await clicar('Próximo: testa a casa')
    expect(titulo()).toBe('Testa a casa')
    expect(document.activeElement).toBe(wrapper.get('.caixa').element) // já escutando
    expect(botoes()).toEqual(['Anterior'])
    expect(wrapper.get('.falta').text()).toBe('Aperta as teclas que acenderem pra concluir.')

    await fazerOTeste(wrapper)
    expect(wrapper.get('.pronto h2').text()).toBe('A casa é sua!')
    expect(botoes()).toEqual(['Anterior', 'Concluir o Módulo 0'])
    expect(document.activeElement?.textContent?.trim()).toBe('Concluir o Módulo 0')
    expect(localStorage.getItem(CHAVE_MODULO0)).toBeNull() // só ao concluir

    await clicar('Concluir o Módulo 0')
    await esperarRota(router, 'jornada')
    expect(localStorage.getItem(CHAVE_MODULO0)).toBe('concluido')
  })

  it('o teste feito continua feito ao voltar uma parte e ir de novo', async () => {
    const { wrapper, botoes, clicar } = await montarModulo0()
    await clicar('Próximo: cada dedo na sua casa')
    await clicar('Próximo: testa a casa')
    await fazerOTeste(wrapper)
    await clicar('Anterior')
    await clicar('Próximo: testa a casa')
    expect(botoes()).toEqual(['Anterior', 'Concluir o Módulo 0'])
  })

  it('o checklist da postura fica do lado nas três partes', async () => {
    const { wrapper, clicar } = await montarModulo0()
    const itens = () => wrapper.findAll('.postura .item').map((item) => item.get('strong').text())
    const esperado = [
      'Costas apoiadas.',
      'Pulsos soltinhos',
      'Olho na tela',
      'Depois de cada tecla, volta pra casa.',
    ]
    expect(itens()).toEqual(esperado)
    await clicar('Próximo: cada dedo na sua casa')
    expect(itens()).toEqual(esperado)
    await clicar('Próximo: testa a casa')
    expect(itens()).toEqual(esperado)
  })
})
