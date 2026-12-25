import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { acessoDe, ANA, recusa, semInternet, usarLoginDeMentira } from '@/__tests__/apiDaConta'
import { esperarRota, montarNaRota } from '@/__tests__/montar'
import { CHAVE_CONTA, useContaStore } from '@/stores/conta'
import { flushPromises } from '@vue/test-utils'
import EntrarView from '../EntrarView.vue'

beforeEach(() => {
  localStorage.clear()
})
afterEach(() => {
  vi.unstubAllGlobals()
  document.body.innerHTML = ''
})

async function montar(respostas: Parameters<typeof usarLoginDeMentira>[0] = {}) {
  const pedidos = usarLoginDeMentira(respostas)
  const { wrapper, router } = await montarNaRota(EntrarView, '/entrar', { naPagina: true })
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
  it('pede nome e confirma os 13 anos, com o caminho para quem é mais novo', async () => {
    const { wrapper, aba, campo } = await montar()
    await aba('Criar conta').trigger('click')
    expect(wrapper.findAll('input').map((input) => input.attributes('name'))).toEqual([
      'nome',
      'email',
      'senha',
      'temIdadeMinima',
      'continuarConectado',
    ])
    expect(campo('temIdadeMinima').element.checked).toBe(false)
    expect(wrapper.text()).toContain('Tenho 13 anos ou mais')
    expect(wrapper.text()).toContain('Tem menos? Dá pra fazer o curso inteiro sem conta.')
    expect(wrapper.get('button[type="submit"]').text()).toBe('Criar conta')
  })

  it('cria a conta e vai para a Jornada', async () => {
    const { router, pedidos, aba, campo, enviar } = await montar({
      cadastro: () => acessoDe(ANA, 201),
    })
    await aba('Criar conta').trigger('click')
    await campo('nome').setValue('Ana')
    await campo('email').setValue('ana@teste.com')
    await campo('senha').setValue('o gato comeu')
    await campo('temIdadeMinima').setValue(true)
    await enviar()
    expect(pedidos).toEqual([
      {
        endereco: 'cadastro',
        corpo: {
          nome: 'Ana',
          email: 'ana@teste.com',
          senha: 'o gato comeu',
          temIdadeMinima: true,
          continuarConectado: false,
        },
      },
    ])
    await esperarRota(router, 'jornada')
  })

  it('erro nos campos: cada recado embaixo do seu, e o foco vai para o primeiro', async () => {
    const { wrapper, aba, campo, enviar } = await montar({
      cadastro: () =>
        recusa(400, 'Confere os campos marcados.', {
          senha: 'Faltou a senha.',
          temIdadeMinima: 'Precisa ter 13 anos ou mais.',
        }),
    })
    await aba('Criar conta').trigger('click')
    await enviar()
    const recadoDe = (nome: string) =>
      wrapper.get(`[id="${campo(nome).attributes('aria-describedby')}"]`).text()
    expect(recadoDe('senha')).toBe('Faltou a senha.')
    expect(recadoDe('temIdadeMinima')).toBe('Precisa ter 13 anos ou mais.')
    expect(campo('nome').attributes('aria-invalid')).toBeUndefined()
    expect(document.activeElement).toBe(campo('senha').element)
    expect(wrapper.find('[role="alert"]').exists()).toBe(false)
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

describe('EntrarView: o que a tela promete', () => {
  it('até a H19, avisa que o progresso continua neste navegador', async () => {
    const { wrapper } = await montar()
    expect(wrapper.get('.por-enquanto').text()).toContain('continua só neste navegador')
    expect(wrapper.text()).not.toContain('levar meu progresso')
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
