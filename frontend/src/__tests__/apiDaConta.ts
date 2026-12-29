// Ajudante dos testes: o login de mentira. Cada endereço de /api/auth responde o que o
// teste mandar, no formato de verdade do backend, e os pedidos ficam anotados.
import { vi } from 'vitest'

import type { Usuario } from '@/api/conta'

export const ANA: Usuario = { id: 7, nome: 'Ana', email: 'ana@teste.com' }
export const BIA: Usuario = { id: 8, nome: 'Bia', email: 'bia@teste.com' }

/** 200 (ou 201) de quem entrou: o AcessoDto do backend. */
export function acessoDe(usuario: Usuario, status = 200): Response {
  const corpo = { token: 'token-de-teste', expiraEmSegundos: 900, usuario }
  return new Response(JSON.stringify(corpo), { status })
}

/** Um erro da API (Problem Details). */
export function recusa(status: number, detail: string, campos?: Record<string, string>): Response {
  return new Response(JSON.stringify({ title: 'Erro', status, detail, campos }), { status })
}

/** O link do e-mail venceu, já foi usado ou é inventado. */
export const linkNaoVale = () =>
  recusa(400, 'Confere os campos marcados.', { codigo: 'Ele dura 30 minutos. Pede outro.' })

/** 202: o link foi pedido. A mesma resposta com ou sem conta. */
export const linkPedido = (validadeEmMinutos: number) =>
  new Response(JSON.stringify({ validadeEmMinutos }), { status: 202 })

/** 200: o link do e-mail vale, e é da Ana. */
export const linkVale = () => new Response(JSON.stringify({ email: ANA.email }))

type Endereco =
  | 'cadastro'
  | 'cadastro/conferir'
  | 'cadastro/concluir'
  | 'login'
  | 'refresh'
  | 'logout'
  | 'senha/pedir'
  | 'senha/conferir'
  | 'senha/trocar'
  | 'senha/mudar'
  | '/api/me'
  | '/api/me/excluir'
type Resposta = () => Response | Promise<Response>

/** Troca o fetch do navegador. Desfaça com vi.unstubAllGlobals(). */
export function usarLoginDeMentira(respostas: Partial<Record<Endereco, Resposta>>) {
  const pedidos: { endereco: string; corpo: unknown }[] = []
  vi.stubGlobal(
    'fetch',
    vi.fn<typeof fetch>(async (url, opcoes) => {
      const endereco = String(url).replace('/api/auth/', '')
      const corpo = typeof opcoes?.body === 'string' ? JSON.parse(opcoes.body) : undefined
      pedidos.push({ endereco, corpo })
      const resposta = respostas[endereco as Endereco]
      if (!resposta) throw new Error(`Pedido inesperado: ${String(url)}`)
      return resposta()
    }),
  )
  return pedidos
}

/** Sem internet, ou com o servidor fora do ar. */
export function semInternet(): never {
  throw new TypeError('Failed to fetch')
}
