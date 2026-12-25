import { afterEach, describe, expect, it, vi } from 'vitest'

import { acessoDe, ANA, recusa, semInternet, usarLoginDeMentira } from '@/__tests__/apiDaConta'
import { cadastrar, entrar, ErroDaConta, renovar, sair } from '../conta'

afterEach(() => {
  vi.unstubAllGlobals()
})

const LOGIN = { email: 'ana@teste.com', senha: 'o gato comeu', continuarConectado: true }

describe('api/conta', () => {
  it('entrar manda e-mail, senha e a escolha da caixinha, e devolve a conta', async () => {
    const pedidos = usarLoginDeMentira({ login: () => acessoDe(ANA) })
    expect(await entrar(LOGIN)).toEqual(ANA)
    expect(pedidos).toEqual([{ endereco: 'login', corpo: LOGIN }])
  })

  it('cadastrar manda também o nome e a confirmação dos 13 anos', async () => {
    const pedidos = usarLoginDeMentira({ cadastro: () => acessoDe(ANA, 201) })
    const pedido = { ...LOGIN, nome: 'Ana', temIdadeMinima: true }
    expect(await cadastrar(pedido)).toEqual(ANA)
    expect(pedidos).toEqual([{ endereco: 'cadastro', corpo: pedido }])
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
    expect(await renovar()).toEqual(ANA)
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
