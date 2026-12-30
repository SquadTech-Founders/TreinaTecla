import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { acessoDe, ANA, recusa, semInternet, usarLoginDeMentira } from '@/__tests__/apiDaConta'
import { esperarRota, montarNaRota } from '@/__tests__/montar'
import { progressoSalvo, salvarProgresso, TESTE_REPROVADO } from '@/__tests__/progresso'
import { CHAVE_PROGRESSO } from '@/progresso/formato'
import { tocar } from '@/som/sintetizador'
import { useAcessibilidadeStore } from '@/stores/acessibilidade'
import { CHAVE_CONTA, useContaStore } from '@/stores/conta'
import { useMaosStore } from '@/stores/maos'
import { CHAVE_DONO, useProgressoStore } from '@/stores/progresso'
import { useSomStore } from '@/stores/som'
import { useTecladoStore } from '@/stores/teclado'
import { useTemaStore } from '@/stores/tema'
import { useTextoStore } from '@/stores/texto'
import { enableAutoUnmount, flushPromises } from '@vue/test-utils'
import ConfiguracoesView from '../ConfiguracoesView.vue'

vi.mock('@/som/sintetizador', () => ({ tocar: vi.fn<typeof tocar>() }))
enableAutoUnmount(afterEach)

beforeEach(() => {
  localStorage.clear()
  vi.mocked(tocar).mockClear()
})
afterEach(() => {
  useContaStore().$dispose()
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
})

type Respostas = Parameters<typeof usarLoginDeMentira>[0]

async function montar(respostas: Respostas = {}) {
  const pedidos = usarLoginDeMentira(respostas)
  const { wrapper, router } = await montarNaRota(ConfiguracoesView, '/configuracoes', {
    naPagina: true,
  })
  const botao = (texto: string) => {
    const achado = wrapper.findAll('button').find((b) => b.text() === texto)
    if (!achado) throw new Error(`Não achei o botão "${texto}"`)
    return achado
  }
  const grupo = (titulo: string) =>
    wrapper.findAll('.grupo').find((g) => g.get('.titulo').text() === titulo)!
  const marcado = (titulo: string) => grupo(titulo).get('[aria-pressed="true"]').text()
  const campo = (nome: string) => wrapper.get<HTMLInputElement>(`input[name="${nome}"]`)
  return { wrapper, router, pedidos, botao, grupo, marcado, campo }
}

async function montarLogado(respostas: Respostas = {}) {
  const tela = await montar({ login: () => acessoDe(ANA), ...respostas })
  await useContaStore().entrar({ email: ANA.email, senha: 'x', continuarConectado: true })
  await flushPromises()
  return tela
}

describe('ConfiguracoesView: aparência, som e teclado', () => {
  it('critério da H34: cada escolha vale na hora, e continua lá ao abrir de novo', async () => {
    const { grupo, marcado, campo, wrapper } = await montar()
    const escolher = (titulo: string, texto: string) =>
      grupo(titulo)
        .findAll('button')
        .find((b) => b.text() === texto)!
        .trigger('click')
    expect(marcado('Tema')).toBe('Escuro')
    expect(marcado('Tamanho do texto no treino')).toBe('Normal')
    expect(marcado('Mãos na ajuda completa')).toBe('do lado')
    expect(campo('tecla').element.checked).toBe(false)

    await escolher('Tema', 'Claro')
    await escolher('Tamanho do texto no treino', 'Maior')
    await escolher('Mãos na ajuda completa', 'embaixo')
    await campo('tecla').setValue(true)
    await campo('volume').setValue('25')
    expect(useTemaStore().tema).toBe('claro')
    expect(useTextoStore().escala).toBe(1.25)
    expect(useMaosStore().posicao).toBe('baixo')
    expect(useSomStore().escolha).toEqual({ tecla: true, erro: false, volume: 25 })
    wrapper.unmount()

    const deNovo = await montar() // o Pinia começa do zero: só sobrou o localStorage
    expect(deNovo.marcado('Tema')).toBe('Claro')
    expect(deNovo.marcado('Tamanho do texto no treino')).toBe('Maior')
    expect(deNovo.marcado('Mãos na ajuda completa')).toBe('embaixo')
    expect(deNovo.campo('tecla').element.checked).toBe(true)
    expect(deNovo.campo('volume').element.value).toBe('25')
  })

  it('ligou um som: toca uma amostra. Desligou: não', async () => {
    const { campo } = await montar()
    expect(campo('volume').element.disabled).toBe(true) // sem som ligado, não há o que regular
    await campo('erro').setValue(true)
    expect(vi.mocked(tocar).mock.calls).toEqual([['erro', 60]])
    expect(campo('volume').element.disabled).toBe(false)
    await campo('volume').trigger('change') // soltou a barra
    await campo('erro').setValue(false)
    expect(vi.mocked(tocar).mock.calls).toEqual([
      ['erro', 60],
      ['erro', 60],
    ])
  })

  it.each([
    [null, 'ainda não conferido', 'Fazer a checagem do teclado'],
    ['abnt2', 'ABNT2 confirmado', 'Refazer a checagem do teclado'],
    ['outro', 'não é ABNT2 o Ç não saiu', 'Refazer a checagem do teclado'],
  ] as const)('layout %s: %s', async (layout, frase, link) => {
    if (layout) localStorage.setItem('treinatecla.teclado', layout)
    const { wrapper } = await montar()
    expect(useTecladoStore().layout).toBe(layout)
    expect(wrapper.get('.layout').text().replace(/\s+/g, ' ')).toBe(`Layout: ${frase}`)
    expect(wrapper.get('.checagem').text()).toBe(link)
    expect(wrapper.get('.checagem').attributes('href')).toBe('/checar-teclado?depois=configuracoes')
  })
})

describe('ConfiguracoesView: acessibilidade (H30)', () => {
  const OPCOES = ['menosAnimacao', 'contrasteAlto', 'roxoLegivel', 'sublinhar']

  it('começa como o app sempre foi, muda na hora, e continua lá ao abrir de novo', async () => {
    const { wrapper, campo } = await montar()
    const marcadas = (tela: typeof campo) => OPCOES.filter((nome) => tela(nome).element.checked)
    expect(marcadas(campo)).toEqual(['sublinhar'])

    await campo('contrasteAlto').setValue(true)
    await campo('sublinhar').setValue(false)
    expect(document.documentElement.dataset).toMatchObject({ contraste: 'alto', sublinhar: 'nao' })
    wrapper.unmount()

    const deNovo = await montar()
    expect(marcadas(deNovo.campo)).toEqual(['contrasteAlto'])
    expect(useAcessibilidadeStore().ligadas.contrasteAlto).toBe(true)
  })

  it('cada caixinha tem a dica ligada a ela', async () => {
    const { wrapper, campo } = await montar()
    for (const nome of OPCOES) {
      const dica = campo(nome).attributes('aria-describedby')!
      expect(wrapper.get(`[id="${dica}"]`).text()).not.toBe('')
    }
  })
})

describe('ConfiguracoesView: a conta', () => {
  it('sem conta: o convite para criar uma', async () => {
    const { wrapper } = await montar()
    expect(wrapper.get('.perfil').text()).toContain('Você tá como convidado')
    expect(wrapper.get('.perfil a').attributes('href')).toBe('/entrar?aba=criar')
  })

  it('o login venceu, ou o servidor não responde: diz qual dos dois é', async () => {
    localStorage.setItem(CHAVE_CONTA, 'sim')
    localStorage.setItem(CHAVE_DONO, '7')
    const fora = await montar({ refresh: semInternet })
    await useContaStore().continuar()
    await flushPromises()
    expect(fora.wrapper.get('.perfil').text()).toContain('Sem falar com o servidor agora')
    expect(fora.wrapper.find('.perfil a').exists()).toBe(false)
    fora.wrapper.unmount()

    const { wrapper } = await montar({ refresh: () => new Response(null, { status: 401 }) })
    await useContaStore().continuar()
    await flushPromises()
    expect(wrapper.get('.perfil').text()).toContain('Seu login venceu')
    expect(wrapper.get('.perfil a').attributes('href')).toBe('/entrar')
  })

  it('muda o nome, avisa, e devolve o foco ao botão', async () => {
    const { wrapper, pedidos, botao, campo } = await montarLogado({
      '/api/me': () => new Response(JSON.stringify({ ...ANA, nome: 'Clara' })),
    })
    expect(wrapper.get('.perfil .quem').text()).toBe('Anaana@teste.com')
    await botao('Mudar nome').trigger('click')
    expect(document.activeElement).toBe(campo('nome').element)
    expect(campo('nome').element.value).toBe('Ana')
    await campo('nome').setValue('Clara')
    await wrapper.get('form').trigger('submit')
    await flushPromises()
    expect(pedidos).toContainEqual({ endereco: '/api/me', corpo: { nome: 'Clara' } })
    expect(wrapper.get('.perfil .nome').text()).toBe('Clara')
    expect(wrapper.get('.circulo').text()).toBe('C')
    expect(wrapper.get('.perfil [role="status"]').text()).toBe('Pronto, nome mudado.')
    expect(wrapper.find('.perfil form').exists()).toBe(false)
    expect(document.activeElement).toBe(botao('Mudar nome').element)
  })

  it('nome recusado: o recado fica embaixo do campo. Sem internet: a frase geral', async () => {
    let responder = () => recusa(400, 'Confere.', { nome: 'Como a gente te chama?' })
    const { wrapper, botao, campo } = await montarLogado({ '/api/me': () => responder() })
    await botao('Mudar nome').trigger('click')
    await wrapper.get('form').trigger('submit')
    await flushPromises()
    expect(campo('nome').attributes('aria-invalid')).toBe('true')
    expect(wrapper.get('form').text()).toContain('Como a gente te chama?')
    responder = semInternet
    await wrapper.get('form').trigger('submit')
    await flushPromises()
    expect(wrapper.get('form [role="alert"]').text()).toContain('Não deu pra falar com o servidor')
  })

  it('muda a senha com a atual, e avisa que os outros computadores saíram', async () => {
    const { wrapper, pedidos, botao, campo } = await montarLogado({
      'senha/mudar': () => acessoDe(ANA),
    })
    await botao('Mudar senha').trigger('click')
    await campo('senhaAtual').setValue('a antiga')
    await campo('senha').setValue('a gata bebeu')
    await campo('repetida').setValue('a gata bebeu o leite')
    await wrapper.get('form').trigger('submit')
    expect(campo('repetida').attributes('aria-invalid')).toBe('true')
    expect(pedidos.map(({ endereco }) => endereco)).not.toContain('senha/mudar')

    await campo('repetida').setValue('a gata bebeu')
    await wrapper.get('form').trigger('submit')
    await flushPromises()
    expect(pedidos).toContainEqual({
      endereco: 'senha/mudar',
      corpo: { senhaAtual: 'a antiga', senha: 'a gata bebeu' },
    })
    expect(wrapper.get('.perfil [role="status"]').text()).toContain('senha mudada')
    expect(wrapper.find('input[type="password"]').exists()).toBe(false)
  })

  it('senha atual errada: o recado e o foco vão para o campo dela', async () => {
    const { wrapper, botao, campo } = await montarLogado({
      'senha/mudar': () => recusa(400, 'Confere.', { senhaAtual: 'Essa não é a sua senha atual.' }),
    })
    await botao('Mudar senha').trigger('click')
    await wrapper.get('form').trigger('submit')
    await flushPromises()
    expect(document.activeElement).toBe(campo('senhaAtual').element)
    expect(wrapper.get('form').text()).toContain('Essa não é a sua senha atual.')
    expect(wrapper.find('form [role="alert"]').exists()).toBe(false)
  })

  it('muitas tentativas: a frase da API aparece embaixo', async () => {
    const { wrapper, botao } = await montarLogado({
      'senha/mudar': () => recusa(429, 'Muitas tentativas seguidas.'),
    })
    await botao('Mudar senha').trigger('click')
    await wrapper.get('form').trigger('submit')
    await flushPromises()
    expect(wrapper.get('form [role="alert"]').text()).toBe('Muitas tentativas seguidas.')
  })
})

describe('ConfiguracoesView: apagar o progresso', () => {
  const ABRIR = 'Apagar todo o meu progresso'
  const apagarDeVez = (tela: Awaited<ReturnType<typeof montar>>) =>
    tela.wrapper.get<HTMLButtonElement>('.apagar button[type="submit"]')

  it('só libera depois de escrever a palavra inteira, e aí apaga', async () => {
    salvarProgresso({ sessoes: [TESTE_REPROVADO], comeco: { modulo0Concluido: true } })
    const tela = await montar()
    const { wrapper, router, botao, campo } = tela
    expect(wrapper.get('.apagar').text()).toContain('deste navegador')
    await botao(ABRIR).trigger('click')
    expect(document.activeElement).toBe(campo('confirma').element)
    for (const quase of ['', 'APAGA', 'apagar tudo']) {
      await campo('confirma').setValue(quase)
      expect(apagarDeVez(tela).element.disabled).toBe(true)
      await wrapper.get('.apagar form').trigger('submit')
    }
    await flushPromises()
    expect(progressoSalvo()?.sessoes).toHaveLength(1)

    await campo('confirma').setValue(' apagar ') // minúscula e espaço nas pontas também valem
    await wrapper.get('.apagar form').trigger('submit')
    await flushPromises()
    expect(useProgressoStore().vazio).toBe(true)
    expect(progressoSalvo()?.sessoes).toEqual([])
    expect(wrapper.get('.apagar [role="status"]').text()).toContain('Pronto, tudo apagado')
    expect(document.activeElement).toBe(wrapper.get('.pronto').element)
    await wrapper.get('.apagar a').trigger('click')
    await esperarRota(router, 'jornada')
  })

  it.each(['cancelar', 'Esc'])(
    'desistiu (%s): nada muda, e a palavra não fica escrita',
    async (como) => {
      salvarProgresso({ sessoes: [TESTE_REPROVADO] })
      const { wrapper, botao, campo } = await montar()
      await botao(ABRIR).trigger('click')
      await campo('confirma').setValue('APAGAR')
      if (como === 'Esc') await campo('confirma').trigger('keydown', { key: 'Escape' })
      else await botao('Cancelar').trigger('click')
      await flushPromises()
      expect(useProgressoStore().sessoes).toHaveLength(1)
      expect(document.activeElement).toBe(botao(ABRIR).element)
      await botao(ABRIR).trigger('click')
      expect(campo('confirma').element.value).toBe('')
      expect(wrapper.find('.apagar .pronto').exists()).toBe(false)
    },
  )

  async function tentarComConta(respostas: Respostas = {}) {
    salvarProgresso({ sessoes: [TESTE_REPROVADO], enviadas: 2 }, ANA.id)
    const tela = await montarLogado(respostas)
    expect(tela.wrapper.get('.apagar').text()).toContain('em todos os computadores')
    await tela.botao(ABRIR).trigger('click')
    await tela.campo('confirma').setValue('APAGAR')
    await tela.wrapper.get('.apagar form').trigger('submit')
    await flushPromises()
    return tela
  }

  it('com conta e sem internet: diz que não deu, e nada é apagado', async () => {
    // O /api/progresso não está combinado: para o app, é o servidor fora do ar
    const { wrapper, campo } = await tentarComConta()
    expect(wrapper.get('.apagar [role="alert"]').text()).toContain(
      'Não deu pra falar com o servidor',
    )
    expect(useProgressoStore().sessoes).toHaveLength(1)
    expect(campo('confirma').element.value).toBe('APAGAR') // dá para tentar de novo
  })

  it('com o login vencido: pede para entrar de novo', async () => {
    const tela = await tentarComConta()
    vi.mocked(fetch).mockResolvedValue(new Response(null, { status: 401 }))
    await tela.wrapper.get('.apagar form').trigger('submit')
    await flushPromises()
    expect(tela.wrapper.get('.apagar [role="alert"]').text()).toContain('Seu login venceu')
    expect(useProgressoStore().sessoes).toHaveLength(1)
  })

  it('com conta: apaga lá primeiro, e depois aqui', async () => {
    const tela = await tentarComConta()
    vi.mocked(fetch).mockImplementation(async (url, opcoes) => {
      if (String(url) !== '/api/progresso' || opcoes?.method !== 'DELETE') semInternet()
      expect(useProgressoStore().sessoes).toHaveLength(1) // ainda não apagou aqui
      return new Response('{"recomecos":1}')
    })
    await tela.wrapper.get('.apagar form').trigger('submit')
    await flushPromises()
    expect(tela.wrapper.get('.apagar').text()).toContain('Pronto, tudo apagado')
    expect(progressoSalvo(ANA.id)).toMatchObject({ sessoes: [], recomecos: 1 })
  })
})

describe('ConfiguracoesView: excluir a conta (H29)', () => {
  const ABRIR = 'Excluir minha conta'
  const excluida = () => new Response(null, { status: 204 })

  async function abrirFormulario(respostas: Respostas = {}) {
    salvarProgresso({ sessoes: [TESTE_REPROVADO], enviadas: 2 }, ANA.id)
    const tela = await montarLogado(respostas)
    await tela.botao(ABRIR).trigger('click')
    const enviar = async () => {
      await tela.wrapper.get('.excluir form').trigger('submit')
      await flushPromises()
    }
    const pediu = () => tela.pedidos.filter(({ endereco }) => endereco === '/api/me/excluir')
    return { ...tela, enviar, pediu }
  }

  it('sem conta, não aparece. Os dois textos estão à mão', async () => {
    const { wrapper } = await montar()
    expect(wrapper.text()).not.toContain(ABRIR)
    expect(wrapper.findAll('.textos a').map((link) => link.attributes('href'))).toEqual([
      '/privacidade',
      '/termos',
    ])
  })

  it('critério da H29: com a palavra e a senha, a conta some daqui também, e a tela vira a de convidado', async () => {
    const { wrapper, router, campo, enviar, pediu } = await abrirFormulario({
      '/api/me/excluir': excluida,
    })
    expect(document.activeElement).toBe(campo('confirmaExcluir').element)
    expect(campo('senhaExcluir').attributes('autocomplete')).toBe('current-password')
    await campo('senhaExcluir').setValue('o gato comeu')
    for (const quase of ['', 'EXCLUI', 'APAGAR']) {
      await campo('confirmaExcluir').setValue(quase)
      expect(
        wrapper.get<HTMLButtonElement>('.excluir button[type="submit"]').element.disabled,
      ).toBe(true)
      await enviar()
    }
    expect(pediu()).toEqual([])

    await campo('confirmaExcluir').setValue(' excluir ')
    await enviar()
    expect(pediu()).toEqual([{ endereco: '/api/me/excluir', corpo: { senha: 'o gato comeu' } }])
    expect(wrapper.get('.excluir [role="status"]').text()).toContain('Pronto, conta excluída')
    expect(document.activeElement).toBe(wrapper.get('.excluir .pronto').element)
    expect(wrapper.get('.perfil').text()).toContain('Você tá como convidado')
    expect(progressoSalvo(ANA.id)).toBeNull()
    await wrapper.get('.excluir a').trigger('click')
    await esperarRota(router, 'inicio')
  })

  it('senha errada: o recado e o foco vão para o campo dela, e a palavra continua escrita', async () => {
    const { wrapper, campo, enviar } = await abrirFormulario({
      '/api/me/excluir': () => recusa(400, 'Confere.', { senha: 'Essa não é a sua senha.' }),
    })
    await campo('confirmaExcluir').setValue('EXCLUIR')
    await campo('senhaExcluir').setValue('chute')
    await enviar()
    expect(wrapper.get('.excluir form').text()).toContain('Essa não é a sua senha.')
    expect(wrapper.find('.excluir [role="alert"]').exists()).toBe(false)
    expect(document.activeElement).toBe(campo('senhaExcluir').element)
    expect(campo('confirmaExcluir').element.value).toBe('EXCLUIR')
    expect(useContaStore().usuario).toEqual(ANA)
  })

  it.each([
    ['sem internet', semInternet, 'Não deu pra falar com o servidor'],
    ['muitas tentativas', () => recusa(429, 'Muitas tentativas seguidas.'), 'Muitas tentativas'],
  ])('%s: a frase aparece embaixo, e nada é apagado', async (_, resposta, frase) => {
    const { wrapper, campo, enviar } = await abrirFormulario({ '/api/me/excluir': resposta })
    await campo('confirmaExcluir').setValue('EXCLUIR')
    await enviar()
    expect(wrapper.get('.excluir [role="alert"]').text()).toContain(frase)
    expect(progressoSalvo(ANA.id)?.sessoes).toHaveLength(1)
  })

  it('clicar duas vezes manda um pedido só', async () => {
    const { wrapper, campo, enviar, pediu } = await abrirFormulario({
      '/api/me/excluir': () => new Promise<Response>(() => {}),
    })
    await campo('confirmaExcluir').setValue('EXCLUIR')
    await enviar()
    await enviar()
    expect(wrapper.get('.excluir button[type="submit"]').text()).toBe('Excluindo...')
    expect(pediu()).toHaveLength(1)
  })

  it('desistiu com Esc: fecha, e nem a palavra nem a senha ficam escritas', async () => {
    const { wrapper, botao, campo } = await abrirFormulario()
    await campo('confirmaExcluir').setValue('EXCLUIR')
    await campo('senhaExcluir').setValue('o gato comeu')
    await campo('senhaExcluir').trigger('keydown', { key: 'Escape' })
    await flushPromises()
    expect(wrapper.find('.excluir form').exists()).toBe(false)
    expect(document.activeElement).toBe(botao(ABRIR).element)
    await botao(ABRIR).trigger('click')
    expect(campo('confirmaExcluir').element.value + campo('senhaExcluir').element.value).toBe('')
  })
})

describe('ConfiguracoesView: tirar a conta deste navegador (H29)', () => {
  const ABRIR = 'Tirar a conta deste navegador'

  async function comLoginVencido(enviadas: number) {
    salvarProgresso({ sessoes: [TESTE_REPROVADO], enviadas }, ANA.id)
    localStorage.setItem(CHAVE_CONTA, 'sim')
    localStorage.setItem(CHAVE_DONO, '7')
    const tela = await montar({ refresh: () => new Response(null, { status: 401 }) })
    await useContaStore().continuar()
    await flushPromises()
    return tela
  }

  it('só aparece com o login vencido: sem conta, logado ou sem servidor, não', async () => {
    expect((await montar()).wrapper.text()).not.toContain(ABRIR)
    expect((await montarLogado()).wrapper.text()).not.toContain(ABRIR)
    localStorage.setItem(CHAVE_CONTA, 'sim')
    localStorage.setItem(CHAVE_DONO, '7')
    const { wrapper } = await montar({ refresh: semInternet })
    await useContaStore().continuar()
    await flushPromises()
    expect(wrapper.text()).not.toContain(ABRIR)
  })

  it('enquanto confere o login, ainda não: ele pode estar valendo', async () => {
    localStorage.setItem(CHAVE_CONTA, 'sim')
    localStorage.setItem(CHAVE_DONO, '7')
    const { wrapper } = await montar({ refresh: () => new Promise<Response>(() => {}) })
    void useContaStore().continuar()
    await flushPromises()
    expect(useContaStore().conferindo).toBe(true)
    expect(wrapper.text()).not.toContain(ABRIR)
  })

  it('excluiu a conta em outro computador: a cópia daqui sai, e a pessoa volta a ser convidada', async () => {
    const { wrapper, botao } = await comLoginVencido(2)
    expect(wrapper.get('.tirar').text()).not.toContain('se perder')
    await botao(ABRIR).trigger('click')
    expect(progressoSalvo(ANA.id)).not.toBeNull() // o primeiro clique só pergunta
    expect(document.activeElement).toBe(botao('Tirar mesmo').element)
    await botao('Tirar mesmo').trigger('click')
    await flushPromises()
    expect(progressoSalvo(ANA.id)).toBeNull()
    expect(Object.keys(localStorage).filter((chave) => chave.startsWith(CHAVE_PROGRESSO))).toEqual(
      [],
    )
    expect(wrapper.get('.perfil').text()).toContain('Você tá como convidado')
    expect(document.activeElement).toBe(wrapper.get('.tirar .pronto').element)
  })

  it('com treino que não subiu, avisa que ele se perde. Cancelar não mexe em nada', async () => {
    const { wrapper, botao } = await comLoginVencido(0)
    expect(wrapper.get('.tirar').text()).toContain(
      '1 treino ainda não subiu pra conta e vai se perder.',
    )
    await botao(ABRIR).trigger('click')
    await botao('Cancelar').trigger('click')
    await flushPromises()
    expect(document.activeElement).toBe(botao(ABRIR).element)
    expect(progressoSalvo(ANA.id)?.sessoes).toHaveLength(1)
  })
})
