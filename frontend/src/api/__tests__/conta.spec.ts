import { afterEach, describe, expect, it, vi } from 'vitest'

import {
  acessoDe,
  ANA,
  linkNaoVale,
  linkPedido,
  linkVale,
  recusa,
  semInternet,
  usarLoginDeMentira,
} from '@/__tests__/apiDaConta'
import {
  concluirCadastro,
  conferirCadastro,
  conferirLinkDeSenha,
  entrar,
  ErroDaConta,
  mudarNome,
  mudarSenha,
  pedirCadastro,
  pedirLinkDeSenha,
  renovar,
  sair,
  trocarSenha,
} from '../conta'
import { TokenVencido } from '../progresso'

afterEach(() => {
  vi.unstubAllGlobals()
})

/** O que sobra do AcessoDto para a tela. */
const ACESSO = { token: 'token-de-teste', usuario: ANA }

const LOGIN = { email: 'ana@teste.com', senha: 'o gato comeu', continuarConectado: true }

describe('api/conta', () => {
  it('entrar manda e-mail, senha e a escolha da caixinha, e devolve a conta com o token', async () => {
    const pedidos = usarLoginDeMentira({ login: () => acessoDe(ANA) })
    expect(await entrar(LOGIN)).toEqual(ACESSO)
    expect(pedidos).toEqual([{ endereco: 'login', corpo: LOGIN }])
  })

  it('erro da API vira a frase e os campos que ela mandou', async () => {
    usarLoginDeMentira({
      login: () => recusa(400, 'Confere os campos marcados.', { senha: 'Faltou a senha.' }),
    })
    const erro = await entrar(LOGIN).catch((motivo: unknown) => motivo)
    expect(erro).toBeInstanceOf(ErroDaConta)
    expect(erro).toMatchObject({
      message: 'Confere os campos marcados.',
      campos: { senha: 'Faltou a senha.' },
    })
  })

  it.each([
    ['sem internet', semInternet],
    [
      'com o backend desligado (o Vite responde 502, sem JSON)',
      () => new Response('', { status: 502 }),
    ],
  ])('%s, a mensagem diz o que fazer', async (_, login) => {
    usarLoginDeMentira({ login })
    await expect(entrar(LOGIN)).rejects.toThrow('Não deu pra falar com o servidor')
  })

  it('renovar devolve a conta, ou null quando precisa da senha', async () => {
    usarLoginDeMentira({ refresh: () => acessoDe(ANA) })
    expect(await renovar()).toEqual(ACESSO)
    usarLoginDeMentira({ refresh: () => new Response(null, { status: 401 }) })
    expect(await renovar()).toBeNull()
  })

  it('renovar com a API fora do ar é erro, e não "saiu da conta"', async () => {
    usarLoginDeMentira({ refresh: () => new Response('', { status: 502 }) })
    await expect(renovar()).rejects.toBeInstanceOf(ErroDaConta)
  })

  it('sair só dá certo quando o servidor confirma', async () => {
    usarLoginDeMentira({ logout: () => new Response(null, { status: 204 }) })
    await expect(sair()).resolves.toBeUndefined()
    usarLoginDeMentira({ logout: () => new Response('', { status: 502 }) })
    await expect(sair()).rejects.toBeInstanceOf(ErroDaConta)
  })
})

describe('api/conta: criar conta', () => {
  it('pedir o link manda só o e-mail e a confirmação dos 13 anos, e devolve a validade', async () => {
    const pedidos = usarLoginDeMentira({ cadastro: () => linkPedido(1440) })
    const pedido = { email: 'ana@teste.com', temIdadeMinima: true }
    expect(await pedirCadastro(pedido)).toBe(1440)
    expect(pedidos).toEqual([{ endereco: 'cadastro', corpo: pedido }])
  })

  it('o código do link vai no corpo do pedido, nunca no endereço', async () => {
    const pedidos = usarLoginDeMentira({
      'cadastro/conferir': linkVale,
      'cadastro/concluir': () => acessoDe(ANA, 201),
    })
    const pedido = {
      codigo: 'abc',
      nome: 'Ana',
      senha: 'o gato comeu',
      continuarConectado: false,
      termosVersao: '2026-12-29',
    }
    expect(await conferirCadastro('abc')).toBe('ana@teste.com')
    expect(await concluirCadastro(pedido)).toEqual(ACESSO)
    expect(pedidos).toEqual([
      { endereco: 'cadastro/conferir', corpo: { codigo: 'abc' } },
      { endereco: 'cadastro/concluir', corpo: pedido },
    ])
  })

  it('tentativas demais: a frase da API', async () => {
    usarLoginDeMentira({ cadastro: () => recusa(429, 'Espera 15 minutos.') })
    await expect(pedirCadastro({ email: 'ana@teste.com', temIdadeMinima: true })).rejects.toThrow(
      'Espera 15 minutos.',
    )
  })
})

describe('api/conta: esqueci minha senha', () => {
  it('pedir o link manda o e-mail e devolve por quanto tempo ele vale', async () => {
    const pedidos = usarLoginDeMentira({
      'senha/pedir': () => linkPedido(30),
    })
    expect(await pedirLinkDeSenha('ana@teste.com')).toBe(30)
    expect(pedidos).toEqual([{ endereco: 'senha/pedir', corpo: { email: 'ana@teste.com' } }])
  })

  it('o código do link vai no corpo do pedido, nunca no endereço', async () => {
    const pedidos = usarLoginDeMentira({
      'senha/conferir': linkVale,
      'senha/trocar': () => acessoDe(ANA),
    })
    expect(await conferirLinkDeSenha('abc')).toBe('ana@teste.com')
    expect(await trocarSenha({ codigo: 'abc', senha: 'o gato comeu' })).toEqual(ACESSO)
    expect(pedidos).toEqual([
      { endereco: 'senha/conferir', corpo: { codigo: 'abc' } },
      { endereco: 'senha/trocar', corpo: { codigo: 'abc', senha: 'o gato comeu' } },
    ])
  })

  it('link vencido: o erro vem no campo do código', async () => {
    usarLoginDeMentira({ 'senha/conferir': linkNaoVale })
    await expect(conferirLinkDeSenha('abc')).rejects.toMatchObject({
      campos: { codigo: 'Ele dura 30 minutos. Pede outro.' },
    })
  })

  it('sem internet: a mensagem de sempre', async () => {
    usarLoginDeMentira({ 'senha/pedir': semInternet })
    await expect(pedirLinkDeSenha('ana@teste.com')).rejects.toThrow('Não deu pra falar com')
  })
})

describe('api/conta: o que quem está logado muda (H34)', () => {
  const SENHAS = { senhaAtual: 'o gato comeu', senha: 'a gata bebeu' }
  const cabecalhos = () => vi.mocked(fetch).mock.calls[0]![1]!.headers

  it('o nome vai com o token no cabeçalho, e volta a conta com o nome novo', async () => {
    const anaClara = { ...ANA, nome: 'Ana Clara' }
    const pedidos = usarLoginDeMentira({ '/api/me': () => new Response(JSON.stringify(anaClara)) })
    expect(await mudarNome('meu-token', 'Ana Clara')).toEqual(anaClara)
    expect(pedidos).toEqual([{ endereco: '/api/me', corpo: { nome: 'Ana Clara' } }])
    expect(vi.mocked(fetch).mock.calls[0]![1]!.method).toBe('PATCH')
    expect(cabecalhos()).toMatchObject({ Authorization: 'Bearer meu-token' })
  })

  it('a senha vai com a atual e o token, e volta um acesso novo', async () => {
    const pedidos = usarLoginDeMentira({ 'senha/mudar': () => acessoDe(ANA) })
    expect(await mudarSenha('meu-token', SENHAS)).toEqual(ACESSO)
    expect(pedidos).toEqual([{ endereco: 'senha/mudar', corpo: SENHAS }])
    expect(cabecalhos()).toMatchObject({ Authorization: 'Bearer meu-token' })
  })

  it('recusa da API vem no campo, e 401 é o token que venceu', async () => {
    const recado = { senhaAtual: 'Essa não é a sua senha atual.' }
    usarLoginDeMentira({
      'senha/mudar': () => recusa(400, 'Confere os campos marcados.', recado),
      '/api/me': () => recusa(400, 'Confere os campos marcados.', { nome: 'Usa até 60 letras.' }),
    })
    await expect(mudarSenha('t', SENHAS)).rejects.toMatchObject({ campos: recado })
    await expect(mudarNome('t', 'x')).rejects.toMatchObject({
      campos: { nome: 'Usa até 60 letras.' },
    })

    const semLogin = () => new Response(null, { status: 401 })
    usarLoginDeMentira({ 'senha/mudar': semLogin, '/api/me': semLogin })
    await expect(mudarSenha('t', SENHAS)).rejects.toBeInstanceOf(TokenVencido)
    await expect(mudarNome('t', 'x')).rejects.toBeInstanceOf(TokenVencido)
  })
})
