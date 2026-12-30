import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import {
  acessoDe,
  ANA,
  linkNaoVale,
  linkVale as vale,
  recusa,
  semInternet,
  usarLoginDeMentira,
} from '@/__tests__/apiDaConta'
import { esperarRota, montarNaRota } from '@/__tests__/montar'
import { useContaStore } from '@/stores/conta'
import { flushPromises } from '@vue/test-utils'
import NovaSenhaView from '../NovaSenhaView.vue'

beforeEach(() => {
  localStorage.clear()
})
afterEach(() => {
  vi.unstubAllGlobals()
  document.body.innerHTML = ''
})

async function montar(
  respostas: Parameters<typeof usarLoginDeMentira>[0],
  endereco = '/nova-senha#codigo=abc-123_X',
) {
  const pedidos = usarLoginDeMentira(respostas)
  const { wrapper, router } = await montarNaRota(NovaSenhaView, endereco, { naPagina: true })
  await flushPromises()
  const campo = (nome: string) => wrapper.get<HTMLInputElement>(`[name="${nome}"]`)
  const salvar = async (senha: string, repetida = senha) => {
    await campo('senha').setValue(senha)
    await campo('repetida').setValue(repetida)
    await wrapper.get('form').trigger('submit')
    await flushPromises()
  }
  const recadoDe = (nome: string) =>
    wrapper.get(`[id="${campo(nome).attributes('aria-describedby')}"]`).text()
  return { wrapper, router, pedidos, campo, salvar, recadoDe }
}

describe('NovaSenhaView: o link vale', () => {
  it('confere o link ao abrir e só então pede a senha', async () => {
    let responder: (resposta: Response) => void = () => {}
    const { wrapper, pedidos } = await montar({
      'senha/conferir': () => new Promise<Response>((resolve) => (responder = resolve)),
    })
    expect(pedidos).toEqual([{ endereco: 'senha/conferir', corpo: { codigo: 'abc-123_X' } }])
    expect(wrapper.get('[role="status"]').text()).toBe('Conferindo o link...')
    expect(wrapper.find('form').exists()).toBe(false)
    responder(vale())
    await flushPromises()
    expect(wrapper.get('form').text()).toContain('Os outros computadores saem da conta.')
  })

  it('troca a senha, entra e vai para a Jornada, sem conferir o link de novo na saída', async () => {
    const { router, pedidos, salvar } = await montar({
      'senha/conferir': vale,
      'senha/trocar': () => acessoDe(ANA),
    })
    await salvar('o gato comeu')
    await esperarRota(router, 'jornada')
    expect(useContaStore().usuario).toEqual(ANA)
    expect(pedidos.slice(1)).toEqual([
      { endereco: 'senha/trocar', corpo: { codigo: 'abc-123_X', senha: 'o gato comeu' } },
    ])
  })

  it('o gerenciador de senhas do navegador sabe de qual conta é a senha nova', async () => {
    const { campo } = await montar({ 'senha/conferir': vale })
    expect(campo('email').element.value).toBe('ana@teste.com')
    expect(campo('email').attributes('autocomplete')).toBe('username')
    expect(campo('email').element.hidden).toBe(true)
    expect(campo('senha').attributes('autocomplete')).toBe('new-password')
  })

  it('as duas diferentes: avisa sem mandar nada para a API', async () => {
    const { pedidos, campo, salvar, recadoDe } = await montar({ 'senha/conferir': vale })
    await salvar('o gato comeu', 'o gato comeuu')
    expect(recadoDe('repetida')).toBe('As duas precisam ser iguais.')
    expect(document.activeElement).toBe(campo('repetida').element)
    expect(pedidos).toHaveLength(1)
  })

  it('senha fraca: o recado da API embaixo do campo, e dá para tentar outra', async () => {
    let vez = 0
    const { router, salvar, recadoDe } = await montar({
      'senha/conferir': vale,
      'senha/trocar': () =>
        ++vez === 1 ? recusa(400, 'Confere.', { senha: 'Que tal uma frase?' }) : acessoDe(ANA),
    })
    await salvar('flamengo10')
    expect(recadoDe('senha')).toBe('Que tal uma frase?')
    await salvar('o gato comeu')
    await esperarRota(router, 'jornada')
  })

  it('sem internet na hora de salvar: mostra o recado e mantém o que foi digitado', async () => {
    const { wrapper, campo, salvar } = await montar({
      'senha/conferir': vale,
      'senha/trocar': semInternet,
    })
    await salvar('o gato comeu')
    expect(wrapper.get('[role="alert"]').text()).toContain('Não deu pra falar com o servidor')
    expect(campo('senha').element.value).toBe('o gato comeu')
    expect(wrapper.get('button[type="submit"]').text()).toBe('Salvar e entrar')
  })

  it('clicar duas vezes manda um pedido só', async () => {
    const { wrapper, pedidos } = await montar({
      'senha/conferir': vale,
      'senha/trocar': () => new Promise<Response>(() => {}),
    })
    await wrapper.get('form').trigger('submit')
    await wrapper.get('form').trigger('submit')
    expect(wrapper.get('button[type="submit"]').text()).toBe('Salvando...')
    expect(pedidos).toHaveLength(2) // conferir + um trocar
  })
})

describe('NovaSenhaView: o link não vale', () => {
  it('vencido ou usado: diz por quê e leva para pedir outro, sem formulário', async () => {
    const { wrapper } = await montar({ 'senha/conferir': linkNaoVale })
    expect(wrapper.get('h1').text()).toBe('Esse link não vale mais')
    expect(wrapper.text()).toContain('Ele dura 30 minutos. Pede outro.')
    expect(wrapper.get('.acoes a').attributes('href')).toBe('/esqueci-senha')
    expect(wrapper.find('form').exists()).toBe(false)
  })

  it('venceu enquanto a pessoa pensava na senha: o mesmo aviso', async () => {
    const { wrapper, salvar } = await montar({
      'senha/conferir': vale,
      'senha/trocar': linkNaoVale,
    })
    await salvar('o gato comeu')
    expect(wrapper.get('h1').text()).toBe('Esse link não vale mais')
  })

  it('endereço sem código: a API responde, e o aviso é o mesmo', async () => {
    const { wrapper, pedidos } = await montar({ 'senha/conferir': linkNaoVale }, '/nova-senha')
    expect(pedidos).toEqual([{ endereco: 'senha/conferir', corpo: { codigo: '' } }])
    expect(wrapper.get('h1').text()).toBe('Esse link não vale mais')
  })

  it('abriu um link novo na mesma aba: confere o novo, e a resposta do velho não atrapalha', async () => {
    const responder: ((resposta: Response) => void)[] = []
    const { wrapper, router } = await montar({
      'senha/conferir': () => new Promise<Response>((resolve) => responder.push(resolve)),
    })
    await router.push('/nova-senha#codigo=novo')
    await flushPromises()
    responder[1]!(vale())
    await flushPromises()
    responder[0]!(linkNaoVale())
    await flushPromises()
    expect(wrapper.find('form').exists()).toBe(true)
  })

  it('API fora do ar: não culpa o link, e dá para tentar de novo', async () => {
    let vez = 0
    const { wrapper } = await montar({
      'senha/conferir': () => (++vez === 1 ? semInternet() : vale()),
    })
    expect(wrapper.text()).not.toContain('não vale mais')
    expect(wrapper.find('h1').exists()).toBe(true) // o aviso é a tela inteira
    await wrapper.get('.acoes button').trigger('click')
    await flushPromises()
    expect(wrapper.find('form').exists()).toBe(true)
  })
})
