import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import {
  acessoDe,
  ANA,
  linkPedido,
  recusa,
  semInternet,
  usarLoginDeMentira,
} from '@/__tests__/apiDaConta'
import { esperarRota, montarNaRota } from '@/__tests__/montar'
import { salvarProgresso, TESTE_REPROVADO } from '@/__tests__/progresso'
import { CHAVE_CONTA, useContaStore } from '@/stores/conta'
import { CHAVE_DONO } from '@/stores/progresso'
import { flushPromises } from '@vue/test-utils'
import EntrarView from '../EntrarView.vue'

beforeEach(() => {
  localStorage.clear()
})
afterEach(() => {
  vi.unstubAllGlobals()
  document.body.innerHTML = ''
})

async function montar(
  respostas: Parameters<typeof usarLoginDeMentira>[0] = {},
  endereco = '/entrar',
) {
  const pedidos = usarLoginDeMentira(respostas)
  const { wrapper, router } = await montarNaRota(EntrarView, endereco, { naPagina: true })
  const aba = (texto: string) =>
    wrapper.findAll('[role="tab"]').find((botao) => botao.text() === texto)!
  const campo = (nome: string) => wrapper.get<HTMLInputElement>(`[name="${nome}"]`)
  const enviar = async () => {
    await wrapper.get('form').trigger('submit')
    await flushPromises()
  }
  return { wrapper, router, pedidos, aba, campo, enviar }
}

describe('EntrarView: aba Entrar', () => {
  it('abre na aba Entrar, só com e-mail, senha e a caixinha', async () => {
    const { wrapper, aba } = await montar()
    expect(wrapper.get('h1').text()).toBe('Conta é opcional. Mas é bem útil.')
    expect(aba('Entrar').attributes('aria-selected')).toBe('true')
    expect(wrapper.findAll('input').map((input) => input.attributes('name'))).toEqual([
      'email',
      'senha',
      'continuarConectado',
    ])
    expect(wrapper.get('button[type="submit"]').text()).toBe('Entrar')
  })

  it('entra e vai para a Jornada', async () => {
    const { router, pedidos, campo, enviar } = await montar({ login: () => acessoDe(ANA) })
    await campo('email').setValue('ana@teste.com')
    await campo('senha').setValue('o gato comeu')
    await campo('continuarConectado').setValue(true)
    await enviar()
    expect(pedidos).toEqual([
      {
        endereco: 'login',
        corpo: { email: 'ana@teste.com', senha: 'o gato comeu', continuarConectado: true },
      },
    ])
    await esperarRota(router, 'jornada')
  })

  it('"Continuar conectado" começa desmarcado: em computador compartilhado, o seguro é o padrão', async () => {
    const { campo } = await montar()
    expect(campo('continuarConectado').element.checked).toBe(false)
  })

  it.each([
    ['senha errada', () => recusa(401, 'E-mail ou senha não batem.'), 'E-mail ou senha não batem.'],
    ['tentativas demais', () => recusa(429, 'Espera 15 minutos.'), 'Espera 15 minutos.'],
    ['sem internet', semInternet, 'Não deu pra falar com o servidor'],
  ])('%s: mostra o recado, mantém o que foi digitado e fica na tela', async (_, login, recado) => {
    const { wrapper, router, campo, enviar } = await montar({ login })
    await campo('email').setValue('ana@teste.com')
    await enviar()
    expect(wrapper.get('[role="alert"]').text()).toContain(recado)
    expect(campo('email').element.value).toBe('ana@teste.com')
    expect(wrapper.get('button[type="submit"]').text()).toBe('Entrar')
    expect(router.currentRoute.value.name).toBe('entrar')
  })

  it('clicar duas vezes manda um pedido só', async () => {
    let responder: (resposta: Response) => void = () => {}
    const { wrapper, router, pedidos } = await montar({
      login: () => new Promise<Response>((resolve) => (responder = resolve)),
    })
    await wrapper.get('form').trigger('submit')
    await wrapper.get('form').trigger('submit')
    expect(wrapper.get('button[type="submit"]').text()).toBe('Entrando...')
    expect(pedidos).toHaveLength(1)
    responder(acessoDe(ANA))
    await esperarRota(router, 'jornada')
  })
})

describe('EntrarView: aba Criar conta', () => {
  it('pede só o e-mail e confirma os 13 anos, com o caminho para quem é mais novo', async () => {
    const { wrapper, aba, campo } = await montar()
    await aba('Criar conta').trigger('click')
    expect(wrapper.findAll('input').map((input) => input.attributes('name'))).toEqual([
      'email',
      'temIdadeMinima',
    ])
    expect(campo('temIdadeMinima').element.checked).toBe(false)
    expect(wrapper.text()).toContain('A gente manda um link pra confirmar que ele é seu.')
    expect(wrapper.text()).toContain('Tenho 13 anos ou mais')
    expect(wrapper.text()).toContain('Tem menos? Dá pra fazer o curso inteiro sem conta.')
    expect(wrapper.get('button[type="submit"]').text()).toBe('Criar conta')
  })

  it('/entrar?aba=criar já abre nela: é para lá que um link vencido manda', async () => {
    const { aba } = await montar({}, '/entrar?aba=criar')
    expect(aba('Criar conta').attributes('aria-selected')).toBe('true')
  })

  it('erro nos campos: cada recado embaixo do seu, e o foco vai para o primeiro', async () => {
    const { wrapper, pedidos, aba, campo, enviar } = await montar({
      cadastro: () =>
        recusa(400, 'Confere os campos marcados.', {
          email: 'Faltou o e-mail.',
          temIdadeMinima: 'Precisa ter 13 anos ou mais.',
        }),
    })
    await aba('Criar conta').trigger('click')
    await enviar()
    expect(pedidos[0]!.corpo).toEqual({ email: '', temIdadeMinima: false })
    const recadoDe = (nome: string) =>
      wrapper.get(`[id="${campo(nome).attributes('aria-describedby')}"]`).text()
    expect(recadoDe('email')).toBe('Faltou o e-mail.')
    expect(recadoDe('temIdadeMinima')).toBe('Precisa ter 13 anos ou mais.')
    expect(document.activeElement).toBe(campo('email').element)
    expect(wrapper.find('[role="alert"]').exists()).toBe(false)
    expect(wrapper.text()).not.toContain('Confere seu e-mail')
  })

  it('clicar duas vezes manda um pedido só', async () => {
    const { wrapper, pedidos, aba } = await montar({
      cadastro: () => new Promise<Response>(() => {}),
    })
    await aba('Criar conta').trigger('click')
    await wrapper.get('form').trigger('submit')
    await wrapper.get('form').trigger('submit')
    expect(wrapper.get('button[type="submit"]').text()).toBe('Mandando o link...')
    expect(pedidos).toHaveLength(1)
  })

  it('trocar de aba mantém o que foi digitado e limpa os erros', async () => {
    const { wrapper, aba, campo, enviar } = await montar({
      login: () => recusa(401, 'E-mail ou senha não batem.'),
    })
    await campo('email').setValue('ana@teste.com')
    await enviar()
    await aba('Criar conta').trigger('click')
    expect(campo('email').element.value).toBe('ana@teste.com')
    expect(wrapper.find('[role="alert"]').exists()).toBe(false)
  })

  it('as setas do teclado trocam de aba e levam o foco junto', async () => {
    const { aba } = await montar()
    await aba('Entrar').trigger('keydown', { key: 'ArrowRight' })
    await flushPromises()
    expect(aba('Criar conta').attributes('aria-selected')).toBe('true')
    expect(document.activeElement).toBe(aba('Criar conta').element)
    expect(aba('Entrar').attributes('tabindex')).toBe('-1')
  })
})

describe('EntrarView: confere seu e-mail', () => {
  /** Pede o link com o e-mail da Ana e chega no "Confere seu e-mail". */
  async function esperar(respostas: Parameters<typeof usarLoginDeMentira>[0] = {}) {
    const tela = await montar({ cadastro: () => linkPedido(1440), ...respostas })
    await tela.aba('Criar conta').trigger('click')
    await tela.campo('email').setValue(' ana@teste.com ')
    await tela.campo('temIdadeMinima').setValue(true)
    await tela.enviar()
    const botao = (texto: string) =>
      tela.wrapper.findAll('.confere button').find((item) => item.text() === texto)!
    const recado = () => tela.wrapper.get('.confere [role="status"]').text().replace(/\s+/g, ' ')
    return { ...tela, botao, recado }
  }

  it('pediu o link: diz para onde foi e por quanto tempo vale, e não entra em conta nenhuma', async () => {
    const { wrapper, router, pedidos, recado } = await esperar()
    expect(pedidos).toEqual([
      { endereco: 'cadastro', corpo: { email: 'ana@teste.com', temIdadeMinima: true } },
    ])
    expect(recado()).toBe(
      'Mandamos um link pra ana@teste.com. Clica nele pra terminar a conta. ' +
        'Ele vale por 24 horas. Olha o spam também.',
    )
    expect(wrapper.get('[role="tablist"]').isVisible()).toBe(false)
    expect(document.activeElement).toBe(wrapper.get('.confere h2').element)
    expect(router.currentRoute.value.name).toBe('entrar')
    expect(useContaStore().usuario).toBeNull()
    expect(localStorage.getItem(CHAVE_CONTA)).toBeNull()
  })

  it('mandar de novo: pede outro para o mesmo e-mail e avisa que só o mais novo funciona', async () => {
    const { pedidos, botao, recado } = await esperar()
    await botao('Mandar de novo').trigger('click')
    await flushPromises()
    expect(pedidos).toHaveLength(2)
    expect(pedidos[1]).toEqual(pedidos[0])
    expect(recado()).toContain('Mandamos outro link pra ana@teste.com. Só o mais novo funciona')
  })

  it('mandar de novo com dois cliques manda um pedido só, e o recado some até a resposta', async () => {
    let vez = 0
    const { pedidos, botao, recado } = await esperar({
      cadastro: () => (++vez === 1 ? linkPedido(1440) : new Promise<Response>(() => {})),
    })
    await botao('Mandar de novo').trigger('click')
    await botao('Mandando...').trigger('click')
    expect(recado()).toBe('')
    expect(pedidos).toHaveLength(2)
  })

  it.each([
    ['tentativas demais', () => recusa(429, 'Espera 15 minutos.'), 'Espera 15 minutos.'],
    ['sem internet', semInternet, 'Não deu pra falar com o servidor'],
  ])(
    'mandar de novo com %s: mostra o erro, e o link de antes continua valendo',
    async (_, falha, texto) => {
      let vez = 0
      const { wrapper, botao, recado } = await esperar({
        cadastro: () => (++vez === 1 ? linkPedido(1440) : falha()),
      })
      await botao('Mandar de novo').trigger('click')
      await flushPromises()
      expect(wrapper.get('.confere [role="alert"]').text()).toContain(texto)
      expect(recado()).toContain('Mandamos um link pra ana@teste.com')
      expect(botao('Mandar de novo')).toBeDefined()
    },
  )

  it('mandar de novo deu certo depois de um erro: o erro some', async () => {
    let vez = 0
    const { wrapper, botao, recado } = await esperar({
      cadastro: () => (++vez === 2 ? semInternet() : linkPedido(1440)),
    })
    for (let i = 0; i < 2; i++) {
      await botao('Mandar de novo').trigger('click')
      await flushPromises()
    }
    expect(wrapper.find('.confere [role="alert"]').exists()).toBe(false)
    expect(recado()).toContain('Mandamos outro link')
  })

  it('errei o e-mail: volta para o formulário, com o e-mail lá e o foco nele', async () => {
    const { wrapper, aba, campo, botao } = await esperar()
    await botao('Errei o e-mail').trigger('click')
    await flushPromises()
    expect(wrapper.find('.confere').exists()).toBe(false)
    expect(aba('Criar conta').attributes('aria-selected')).toBe('true')
    expect(campo('email').element.value).toBe('ana@teste.com')
    expect(campo('temIdadeMinima').element.checked).toBe(true)
    expect(document.activeElement).toBe(campo('email').element)
  })

  it('terminou pelo celular: vai para a aba Entrar, com o e-mail lá e o foco na senha', async () => {
    const { aba, campo, botao } = await esperar()
    await botao('entrar').trigger('click')
    await flushPromises()
    expect(aba('Entrar').attributes('aria-selected')).toBe('true')
    expect(campo('email').element.value).toBe('ana@teste.com')
    expect(document.activeElement).toBe(campo('senha').element)
  })

  it('terminou a conta em outra aba deste navegador: esta vai junto para a Jornada', async () => {
    const { router } = await esperar({ refresh: () => acessoDe(ANA) })
    localStorage.setItem(CHAVE_CONTA, 'sim')
    window.dispatchEvent(new StorageEvent('storage', { key: CHAVE_CONTA }))
    await esperarRota(router, 'jornada')
  })
})

describe('EntrarView: o que a tela promete', () => {
  it('dá para continuar em outro computador, e não promete nada sobre treinos que não existem', async () => {
    const { wrapper } = await montar()
    expect(wrapper.get('.porque li').text()).toBe(
      'Começa num computador e continua em outro, de onde parou.',
    )
    expect(wrapper.text()).not.toContain('Por enquanto')
    expect(wrapper.text()).not.toContain('Achamos')
  })

  it('a prática da aula (H36) não é treino: não entra nessa conta', async () => {
    salvarProgresso({ sessoes: [{ ...TESTE_REPROVADO, tipo: 'aula' }] })
    expect((await montar()).wrapper.text()).not.toContain('Achamos')
  })

  it('tem treino sem conta neste navegador: conta o que vai acontecer com ele', async () => {
    const frase = async () => (await montar()).wrapper.find('.treinos-aqui').text()
    salvarProgresso({ sessoes: [TESTE_REPROVADO] })
    expect(await frase()).toBe(
      'Achamos 1 treino neste navegador. Depois de entrar, você diz se é seu, e ele vai pra sua conta.',
    )
    salvarProgresso({ sessoes: [TESTE_REPROVADO, TESTE_REPROVADO] })
    expect(await frase()).toBe(
      'Achamos 2 treinos neste navegador. Depois de entrar, você diz se são seus, e eles vão pra sua conta.',
    )
  })

  it('o login venceu: os treinos na tela já são de uma conta, e não de quem está sem ela', async () => {
    salvarProgresso({ sessoes: [TESTE_REPROVADO] }, ANA.id)
    localStorage.setItem(CHAVE_DONO, String(ANA.id))
    expect((await montar()).wrapper.text()).not.toContain('Achamos')
  })

  it('sempre dá para seguir sem conta', async () => {
    const { wrapper } = await montar()
    expect(wrapper.get('.sem-conta a').attributes('href')).toBe('/jornada')
  })

  it('nas duas abas, dá para recuperar a senha', async () => {
    const { wrapper, aba } = await montar()
    expect(wrapper.get('.esqueceu a').attributes('href')).toBe('/esqueci-senha')
    await aba('Criar conta').trigger('click')
    expect(wrapper.get('.esqueceu a').text()).toBe('Recuperar senha')
  })

  it('quem já está logado vai direto para a Jornada', async () => {
    localStorage.setItem(CHAVE_CONTA, 'sim')
    const { router } = await montar({ refresh: () => acessoDe(ANA) })
    await useContaStore().continuar()
    await esperarRota(router, 'jornada')
  })
})
