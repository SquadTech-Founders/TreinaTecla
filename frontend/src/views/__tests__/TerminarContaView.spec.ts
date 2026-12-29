import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import {
  acessoDe,
  ANA,
  linkNaoVale,
  linkVale,
  recusa,
  semInternet,
  usarLoginDeMentira,
} from '@/__tests__/apiDaConta'
import { esperarRota, montarNaRota } from '@/__tests__/montar'
import { VERSAO_TERMOS } from '@/legal'
import { useContaStore } from '@/stores/conta'
import { flushPromises } from '@vue/test-utils'
import TerminarContaView from '../TerminarContaView.vue'

beforeEach(() => {
  localStorage.clear()
})
afterEach(() => {
  vi.unstubAllGlobals()
  document.body.innerHTML = ''
})

async function montar(
  respostas: Parameters<typeof usarLoginDeMentira>[0],
  endereco = '/terminar-conta#codigo=abc-123_X',
) {
  const pedidos = usarLoginDeMentira({ 'cadastro/conferir': linkVale, ...respostas })
  const { wrapper, router } = await montarNaRota(TerminarContaView, endereco, { naPagina: true })
  await flushPromises()
  const campo = (nome: string) => wrapper.get<HTMLInputElement>(`[name="${nome}"]`)
  const criar = async (nome: string, senha: string) => {
    await campo('nome').setValue(nome)
    await campo('senha').setValue(senha)
    await wrapper.get('form').trigger('submit')
    await flushPromises()
  }
  const recadoDe = (nome: string) =>
    wrapper.get(`[id="${campo(nome).attributes('aria-describedby')}"]`).text()
  return { wrapper, router, pedidos, campo, criar, recadoDe }
}

describe('TerminarContaView: o link vale', () => {
  it('só diz que o e-mail foi confirmado depois de conferir o link', async () => {
    let responder: (resposta: Response) => void = () => {}
    const { wrapper, pedidos } = await montar({
      'cadastro/conferir': () => new Promise<Response>((resolve) => (responder = resolve)),
    })
    expect(pedidos).toEqual([{ endereco: 'cadastro/conferir', corpo: { codigo: 'abc-123_X' } }])
    expect(wrapper.get('h1').text()).toBe('Terminar minha conta')
    expect(wrapper.get('[role="status"]').text()).toBe('Conferindo o link...')
    expect(wrapper.find('form').exists()).toBe(false)
    responder(linkVale())
    await flushPromises()
    expect(wrapper.get('h1').text()).toBe('E-mail confirmado! Falta pouco')
    expect(wrapper.find('form').exists()).toBe(true)
  })

  it('escolhe nome e senha, a conta nasce e a pessoa vai para a Jornada', async () => {
    const { router, pedidos, campo, criar } = await montar({
      'cadastro/concluir': () => acessoDe(ANA, 201),
    })
    await campo('continuarConectado').setValue(true)
    await campo('termosVersao').setValue(true)
    await criar('Ana', 'o gato comeu')
    await esperarRota(router, 'jornada')
    expect(useContaStore().usuario).toEqual(ANA)
    expect(pedidos.slice(1)).toEqual([
      {
        endereco: 'cadastro/concluir',
        corpo: {
          codigo: 'abc-123_X',
          nome: 'Ana',
          senha: 'o gato comeu',
          continuarConectado: true,
          termosVersao: VERSAO_TERMOS,
        },
      },
    ])
  })

  it('o gerenciador de senhas sabe de qual conta é a senha, e "Continuar conectado" começa desmarcado', async () => {
    const { campo } = await montar({})
    expect(campo('email').element.value).toBe('ana@teste.com')
    expect(campo('email').attributes('autocomplete')).toBe('username')
    expect(campo('email').element.hidden).toBe(true)
    expect(campo('senha').attributes('autocomplete')).toBe('new-password')
    expect(campo('continuarConectado').element.checked).toBe(false)
  })

  it('erro nos campos: cada recado embaixo do seu, o foco no primeiro, e dá para tentar de novo', async () => {
    let vez = 0
    const { wrapper, router, campo, criar, recadoDe } = await montar({
      'cadastro/concluir': () =>
        ++vez === 1
          ? recusa(400, 'Confere.', { nome: 'Como a gente te chama?', senha: 'Faltou a senha.' })
          : acessoDe(ANA, 201),
    })
    await criar('', '')
    expect(recadoDe('nome')).toBe('Como a gente te chama?')
    expect(recadoDe('senha')).toBe('Faltou a senha.')
    expect(document.activeElement).toBe(campo('nome').element)
    expect(wrapper.find('[role="alert"]').exists()).toBe(false)
    await criar('Ana', 'o gato comeu')
    await esperarRota(router, 'jornada')
  })

  it('os termos (H29): começa desmarcado, e os dois textos abrem em outra aba', async () => {
    const { wrapper, campo } = await montar({})
    expect(campo('termosVersao').element.checked).toBe(false)
    const links = wrapper.findAll('form a')
    expect(links.map((link) => [link.text(), link.attributes('href')])).toEqual([
      ['política de privacidade', '/privacidade'],
      ['termos de uso', '/termos'],
    ])
    expect(links.every((link) => link.attributes('target') === '_blank')).toBe(true)
    const rotulo = wrapper.get(`label[for="${campo('termosVersao').attributes('id')}"]`).text()
    expect(rotulo.replace(/\s+/g, ' ')).toBe(
      'Li a política de privacidade e concordo com os termos de uso.',
    )
  })

  it('sem concordar com os termos: a API recusa, e o recado e o foco vão para a caixinha', async () => {
    const { pedidos, campo, criar, recadoDe } = await montar({
      'cadastro/concluir': () => recusa(400, 'Confere.', { termosVersao: 'Precisa concordar.' }),
    })
    await criar('Ana', 'o gato comeu')
    expect(pedidos[pedidos.length - 1]?.corpo).toMatchObject({ termosVersao: null })
    expect(recadoDe('termosVersao')).toBe('Precisa concordar.')
    expect(document.activeElement).toBe(campo('termosVersao').element)
  })

  it('sem internet na hora de criar: mostra o recado e mantém o que foi digitado', async () => {
    const { wrapper, campo, criar } = await montar({ 'cadastro/concluir': semInternet })
    await criar('Ana', 'o gato comeu')
    expect(wrapper.get('[role="alert"]').text()).toContain('Não deu pra falar com o servidor')
    expect(campo('senha').element.value).toBe('o gato comeu')
    expect(wrapper.get('button[type="submit"]').text()).toBe('Criar conta e entrar')
  })

  it('clicar duas vezes manda um pedido só', async () => {
    const { wrapper, pedidos } = await montar({
      'cadastro/concluir': () => new Promise<Response>(() => {}),
    })
    await wrapper.get('form').trigger('submit')
    await wrapper.get('form').trigger('submit')
    expect(wrapper.get('button[type="submit"]').text()).toBe('Criando...')
    expect(pedidos).toHaveLength(2) // conferir + um concluir
  })
})

describe('TerminarContaView: o link não vale', () => {
  it('vencido ou usado: diz por quê e dá os dois caminhos, pedir outro ou entrar', async () => {
    const { wrapper } = await montar({ 'cadastro/conferir': linkNaoVale })
    expect(wrapper.get('h1').text()).toBe('Esse link não vale mais')
    expect(wrapper.text()).toContain('Ele dura 30 minutos. Pede outro.')
    expect(
      wrapper.findAll('.acoes a').map((link) => [link.text(), link.attributes('href')]),
    ).toEqual([
      ['Pedir outro link', '/entrar?aba=criar'],
      ['Entrar', '/entrar'],
    ])
    expect(wrapper.find('form').exists()).toBe(false)
  })

  it('venceu enquanto a pessoa escolhia a senha: o mesmo aviso', async () => {
    const { wrapper, criar } = await montar({ 'cadastro/concluir': linkNaoVale })
    await criar('Ana', 'o gato comeu')
    expect(wrapper.get('h1').text()).toBe('Esse link não vale mais')
  })

  it('API fora do ar: não culpa o link, e dá para tentar de novo', async () => {
    let vez = 0
    const { wrapper } = await montar({
      'cadastro/conferir': () => (++vez === 1 ? semInternet() : linkVale()),
    })
    expect(wrapper.text()).not.toContain('não vale mais')
    await wrapper.get('.acoes button').trigger('click')
    await flushPromises()
    expect(wrapper.find('form').exists()).toBe(true)
  })
})
