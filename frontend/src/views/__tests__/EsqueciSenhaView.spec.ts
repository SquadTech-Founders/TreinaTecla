import { afterEach, describe, expect, it, vi } from 'vitest'

import { recusa, semInternet, usarLoginDeMentira } from '@/__tests__/apiDaConta'
import { montarNaRota } from '@/__tests__/montar'
import { flushPromises } from '@vue/test-utils'
import EsqueciSenhaView from '../EsqueciSenhaView.vue'

afterEach(() => {
  vi.unstubAllGlobals()
  document.body.innerHTML = ''
})

const mandado = (minutos = 30) =>
  new Response(JSON.stringify({ validadeEmMinutos: minutos }), { status: 202 })

async function montar(pedir: () => Response | Promise<Response>) {
  const pedidos = usarLoginDeMentira({ 'senha/pedir': pedir })
  const { wrapper } = await montarNaRota(EsqueciSenhaView, '/esqueci-senha', { naPagina: true })
  const campo = wrapper.get<HTMLInputElement>('[name="email"]')
  const enviar = async () => {
    await wrapper.get('form').trigger('submit')
    await flushPromises()
  }
  return { wrapper, pedidos, campo, enviar }
}

describe('EsqueciSenhaView', () => {
  it('manda o e-mail e avisa sem dizer se ele tem conta, com o prazo que a API mandou', async () => {
    const { wrapper, pedidos, campo, enviar } = await montar(() => mandado(45))
    expect(wrapper.get('h1').text()).toContain('Esqueceu a senha? Acontece')
    expect(wrapper.get('[role="status"]').text()).toBe('')

    await campo.setValue('ana@teste.com')
    await enviar()

    expect(pedidos).toEqual([{ endereco: 'senha/pedir', corpo: { email: 'ana@teste.com' } }])
    const aviso = wrapper.get('[role="status"]').text()
    expect(aviso).toContain('Se esse e-mail tiver conta')
    expect(aviso).toContain('Ele vale por 45 minutos.')
  })

  it('não chegou? O botão vira "Mandar de novo"', async () => {
    const { wrapper, pedidos, enviar } = await montar(mandado)
    const botao = wrapper.get('button[type="submit"]')
    expect(botao.text()).toBe('Mandar o link')
    await enviar()
    expect(botao.text()).toBe('Mandar de novo')
    await enviar()
    expect(pedidos).toHaveLength(2)
  })

  it('e-mail torto: o recado fica embaixo do campo, e o foco volta para ele', async () => {
    const { wrapper, campo, enviar } = await montar(() =>
      recusa(400, 'Confere os campos marcados.', { email: 'Esse e-mail não parece certo.' }),
    )
    await campo.setValue('ana@')
    await enviar()
    expect(wrapper.get(`[id="${campo.attributes('aria-describedby')}"]`).text()).toBe(
      'Esse e-mail não parece certo.',
    )
    expect(document.activeElement).toBe(campo.element)
    expect(wrapper.find('[role="alert"]').exists()).toBe(false)
    expect(wrapper.get('[role="status"]').text()).toBe('')
  })

  it.each([
    ['pedidos demais', () => recusa(429, 'Espera 15 minutos.'), 'Espera 15 minutos.'],
    ['sem internet', semInternet, 'Não deu pra falar com o servidor'],
  ])('%s: mostra o recado e não promete e-mail nenhum', async (_, pedir, recado) => {
    const { wrapper, enviar } = await montar(pedir)
    await enviar()
    expect(wrapper.get('[role="alert"]').text()).toContain(recado)
    expect(wrapper.get('[role="status"]').text()).toBe('')
  })

  it('o segundo pedido falhou: o aviso verde do primeiro some', async () => {
    let vez = 0
    const { wrapper, enviar } = await montar(() =>
      ++vez === 1 ? mandado() : recusa(429, 'Espera 15 minutos.'),
    )
    await enviar()
    await enviar()
    expect(wrapper.get('[role="alert"]').text()).toBe('Espera 15 minutos.')
    expect(wrapper.get('[role="status"]').text()).toBe('')
  })

  it('clicar duas vezes manda um pedido só', async () => {
    let responder: (resposta: Response) => void = () => {}
    const { wrapper, pedidos } = await montar(
      () => new Promise<Response>((resolve) => (responder = resolve)),
    )
    await wrapper.get('form').trigger('submit')
    await wrapper.get('form').trigger('submit')
    expect(wrapper.get('button[type="submit"]').text()).toBe('Mandando...')
    expect(pedidos).toHaveLength(1)
    responder(mandado())
    await flushPromises()
    expect(wrapper.get('button[type="submit"]').text()).toBe('Mandar de novo')
  })

  it('lembrou da senha: volta para o login', async () => {
    const { wrapper } = await montar(mandado)
    expect(wrapper.get('.voltar').attributes('href')).toBe('/entrar')
  })
})
