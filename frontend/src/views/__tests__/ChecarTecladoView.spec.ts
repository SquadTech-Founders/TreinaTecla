import { afterEach, beforeEach, describe, expect, it } from 'vitest'

import { enableAutoUnmount } from '@vue/test-utils'
import { esperarRota, montarNaRota } from '@/__tests__/montar'
import { salvarProgresso } from '@/__tests__/progresso'
import { apertar } from '@/__tests__/teclado'
import { CHAVE_TECLADO } from '@/stores/teclado'
import ChecarTecladoView from '../ChecarTecladoView.vue'

enableAutoUnmount(afterEach)
beforeEach(() => {
  localStorage.clear()
})

async function montarChecagem(endereco = '/checar-teclado') {
  const { wrapper, router } = await montarNaRota(ChecarTecladoView, endereco, { naPagina: true })
  const caixa = wrapper.get('.caixa').element as HTMLElement
  /** Aperta uma tecla na caixa: o caractere e a posição física. */
  async function tecla(key: string, code: string) {
    const evento = apertar(caixa, key, { code })
    await wrapper.vm.$nextTick()
    await wrapper.vm.$nextTick() // o foco vai pro botão só depois de ele aparecer
    return evento
  }
  const situacao = () => wrapper.get('.situacao').text()
  const botao = () => wrapper.find('.pe button')
  return { wrapper, router, caixa, tecla, situacao, botao }
}

describe('ChecarTecladoView', () => {
  it('abre já esperando a tecla, com ela brilhando no desenho e sem botão de continuar', async () => {
    const { wrapper, caixa, situacao, botao } = await montarChecagem()
    expect(document.activeElement).toBe(caixa)
    expect(situacao()).toBe('Tô esperando você apertar a tecla…')
    expect(wrapper.get('.tecla.destaque').text()).toBe('Ç')
    expect(botao().exists()).toBe(false)
  })

  it('saiu Ç: confirma, e o Enter já continua pro passo 2, o papo reto', async () => {
    const { wrapper, router, tecla, situacao, botao } = await montarChecagem()
    await tecla('ç', 'Semicolon')
    expect(situacao()).toContain('Recebemos um Ç.')
    expect(wrapper.findAll('.itens .ok').map((item) => item.text())).toEqual([
      'Teclado físico encontrado',
      'Layout ABNT2',
    ])
    expect(document.activeElement).toBe(botao().element)
    expect(localStorage.getItem(CHAVE_TECLADO)).toBeNull() // só guarda ao continuar

    await botao().trigger('click')
    await esperarRota(router, '/papo-reto')
    expect(localStorage.getItem(CHAVE_TECLADO)).toBe('abnt2')
  })

  it('saiu ; : avisa, ensina a trocar e deixa continuar mesmo assim', async () => {
    const { wrapper, router, tecla, situacao, botao } = await montarChecagem()
    await tecla(';', 'Semicolon')
    expect(situacao()).toContain('Era pra sair Ç.')
    expect(wrapper.get('.ajuda').text()).toContain('Português (Brasil ABNT2)')
    expect(botao().text()).toBe('Continuar mesmo assim')

    await botao().trigger('click')
    await esperarRota(router, 'papo-reto')
    expect(localStorage.getItem(CHAVE_TECLADO)).toBe('outro')
  })

  it('trocou o layout e apertou de novo: confirma', async () => {
    const { wrapper, tecla, situacao } = await montarChecagem()
    await tecla(';', 'Semicolon')
    await tecla('ç', 'Semicolon')
    expect(situacao()).toContain('Teclado ABNT2 confirmado')
    expect(wrapper.find('.ajuda').exists()).toBe(false)
  })

  it('outra tecla: diz qual foi e explica de novo; depois do resultado, não muda nada', async () => {
    const { tecla, situacao, botao } = await montarChecagem()
    await tecla('k', 'KeyK')
    expect(situacao()).toContain('Essa aí foi K.')
    await tecla('Dead', 'Quote')
    expect(situacao()).toContain('Essa aí foi um acento.')
    expect(botao().exists()).toBe(false)

    await tecla('ç', 'Semicolon')
    await tecla('k', 'KeyK')
    expect(situacao()).toContain('Recebemos um Ç.')
  })

  it('esbarrou no ~ antes do Ç: confirma mesmo se o navegador juntar os dois', async () => {
    const { tecla, situacao } = await montarChecagem()
    await tecla('Dead', 'Quote')
    await tecla('~ç', 'Semicolon')
    expect(situacao()).toContain('Recebemos um Ç.')
  })

  it('segura a tecla que abriria a busca do Firefox, mas Tab e Shift seguem normais', async () => {
    const { tecla, situacao } = await montarChecagem()
    expect((await tecla('Tab', 'Tab')).defaultPrevented).toBe(false)
    expect((await tecla('Shift', 'ShiftLeft')).defaultPrevented).toBe(false)
    expect(situacao()).toBe('Tô esperando você apertar a tecla…')
    expect((await tecla('/', 'IntlRo')).defaultPrevented).toBe(true)
  })

  it('sem foco, para de escutar e pede um clique (RN20)', async () => {
    const { wrapper, caixa, situacao } = await montarChecagem()
    caixa.blur()
    await wrapper.vm.$nextTick()
    expect(situacao()).toBe('Clica aqui e aperta a tecla.')
    apertar(document.body, 'ç', { code: 'Semicolon' })
    await wrapper.vm.$nextTick()
    expect(wrapper.find('.situacao.abnt2').exists()).toBe(false)
  })

  it('veio do treino: o papo reto guarda o treino pra depois', async () => {
    const { router, tecla, botao } = await montarChecagem('/checar-teclado?depois=treino')
    await tecla('ç', 'Semicolon')
    await botao().trigger('click')
    await esperarRota(router, '/papo-reto?depois=treino')
  })

  it('"depois" que não é uma tela do app é ignorado', async () => {
    const { router, tecla, botao } = await montarChecagem('/checar-teclado?depois=//outro-site.com')
    await tecla('ç', 'Semicolon')
    await botao().trigger('click')
    await esperarRota(router, '/papo-reto')
  })
})

describe('ChecarTecladoView depois do onboarding (refazer a checagem)', () => {
  beforeEach(() => {
    salvarProgresso({ comeco: { papoRetoVisto: true } })
  })

  it('continua direto pra Jornada', async () => {
    const { router, tecla, botao } = await montarChecagem()
    await tecla('ç', 'Semicolon')
    await botao().trigger('click')
    await esperarRota(router, 'jornada')
  })

  it('veio do treino: volta pro treino', async () => {
    const { router, tecla, botao } = await montarChecagem('/checar-teclado?depois=treino')
    await tecla('ç', 'Semicolon')
    await botao().trigger('click')
    await esperarRota(router, 'treino')
  })
})
