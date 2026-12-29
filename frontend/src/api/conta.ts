// Criar conta, login, "Esqueci minha senha" (/api/auth/...) e o que quem está logado muda na própria
// conta: o nome, a senha, e excluir ela.
//
// Quem mantém a pessoa logada é um cookie que o JavaScript não consegue ler: o navegador
// guarda e manda sozinho. A API também devolve um token de acesso, que vale 15 minutos e
// acompanha os pedidos que precisam de login (api/progresso.ts). Ele fica só na memória da
// store (stores/conta.ts), nunca no localStorage.

import { TokenVencido } from './progresso'

/** A conta. Igual ao UsuarioDto do backend. */
export interface Usuario {
  /** Separa o progresso de duas contas neste navegador. Não abre nada: quem abre é o token. */
  id: number
  nome: string
  email: string
}

/** Quem entrou, e o token dele. O que a tela usa do AcessoDto do backend. */
export interface Acesso {
  token: string
  usuario: Usuario
}

/** O que a aba "Entrar" manda. Igual ao PedidoLoginDto do backend. */
export interface PedidoLogin {
  email: string
  senha: string
  /** false = sai ao fechar o navegador. */
  continuarConectado: boolean
}

/** O que a aba "Criar conta" manda. Igual ao PedidoCadastroDto do backend. */
export interface PedidoCadastro {
  email: string
  /** A caixinha "Tenho 13 anos ou mais" (DEC-036). */
  temIdadeMinima: boolean
}

/** O que a tela "Terminar minha conta" manda. Igual ao PedidoContaNovaDto do backend. */
export interface PedidoContaNova {
  /** Veio no link do e-mail. Funciona uma vez só. */
  codigo: string
  nome: string
  senha: string
  /** false = sai ao fechar o navegador. */
  continuarConectado: boolean
  /** Com qual texto dos termos a pessoa concordou (VERSAO_TERMOS). null = não marcou a caixinha. */
  termosVersao: string | null
}

/** O que a tela "Criar a senha nova" manda. Igual ao PedidoNovaSenhaDto do backend. */
export interface PedidoNovaSenha {
  /** Veio no link do e-mail. Funciona uma vez só. */
  codigo: string
  senha: string
}

/** O que a tela Configurações manda. Igual ao PedidoMudarSenhaDto do backend. */
export interface PedidoMudarSenha {
  senhaAtual: string
  senha: string
}

/** Um campo do formulário. O código do link não aparece na tela, mas pode ser o que está errado. */
export type CampoDaConta = keyof PedidoCadastro | keyof PedidoContaNova | keyof PedidoMudarSenha

export const SEM_RESPOSTA = 'Não deu pra falar com o servidor. Confere a internet e tenta de novo.'

/** A API disse não, ou nem respondeu. A mensagem já vem pronta para a tela. */
export class ErroDaConta extends Error {
  constructor(
    mensagem: string,
    /** Campo → o que está errado nele. Vazio se o erro não é de um campo. */
    readonly campos: Partial<Record<CampoDaConta, string>> = {},
  ) {
    super(mensagem)
    this.name = 'ErroDaConta'
  }
}

/** O corpo de erro da API (Problem Details): só o que a tela usa. */
interface CorpoDeErro {
  detail?: string
  campos?: Partial<Record<CampoDaConta, string>>
}

async function mandar(
  method: 'POST' | 'PATCH',
  endereco: string,
  corpo?: unknown,
  token?: string,
): Promise<Response> {
  try {
    return await fetch(endereco, {
      method,
      headers: {
        ...(corpo !== undefined && { 'Content-Type': 'application/json' }),
        ...(token !== undefined && { Authorization: `Bearer ${token}` }),
      },
      body: corpo === undefined ? undefined : JSON.stringify(corpo),
    })
  } catch {
    throw new ErroDaConta(SEM_RESPOSTA)
  }
}

function postar(endereco: string, corpo?: unknown): Promise<Response> {
  return mandar('POST', endereco, corpo)
}

/** Lê o erro que a API mandou. Sem corpo (ex.: backend desligado), usa a frase geral. */
async function erroDa(resposta: Response): Promise<ErroDaConta> {
  const corpo = (await resposta.json().catch(() => ({}))) as CorpoDeErro
  return new ErroDaConta(corpo.detail ?? SEM_RESPOSTA, corpo.campos)
}

async function acessoDa(resposta: Response): Promise<Acesso> {
  if (!resposta.ok) throw await erroDa(resposta)
  const { token, usuario } = (await resposta.json()) as Acesso
  return { token, usuario }
}

/** Pede um link por e-mail e devolve quantos minutos ele vale. */
async function pedirLink(endereco: string, corpo: unknown): Promise<number> {
  const resposta = await postar(endereco, corpo)
  if (!resposta.ok) throw await erroDa(resposta)
  return ((await resposta.json()) as { validadeEmMinutos: number }).validadeEmMinutos
}

/** O link ainda vale? Devolve de qual e-mail ele é. Se não vale, o erro vem no campo "codigo". */
async function conferirLink(endereco: string, codigo: string): Promise<string> {
  const resposta = await postar(endereco, { codigo })
  if (!resposta.ok) throw await erroDa(resposta)
  return ((await resposta.json()) as { email: string }).email
}

/**
 * Passo 1 de criar a conta: pede o link para o e-mail. A resposta é a mesma com ou sem conta
 * naquele e-mail, e a conta ainda não existe.
 */
export function pedirCadastro(pedido: PedidoCadastro): Promise<number> {
  return pedirLink('/api/auth/cadastro', pedido)
}

export function conferirCadastro(codigo: string): Promise<string> {
  return conferirLink('/api/auth/cadastro/conferir', codigo)
}

/** Passo 2: a conta nasce, com o e-mail do link, e a pessoa já entra nela. */
export async function concluirCadastro(pedido: PedidoContaNova): Promise<Acesso> {
  return acessoDa(await postar('/api/auth/cadastro/concluir', pedido))
}

export async function entrar(pedido: PedidoLogin): Promise<Acesso> {
  return acessoDa(await postar('/api/auth/login', pedido))
}

/** Continua o login que o cookie guarda. null = não tem login aberto, precisa da senha. */
export async function renovar(): Promise<Acesso | null> {
  const resposta = await postar('/api/auth/refresh')
  return resposta.status === 401 ? null : acessoDa(resposta)
}

/** Encerra o login no servidor. Só o servidor consegue apagar o cookie. */
export async function sair(): Promise<void> {
  const resposta = await postar('/api/auth/logout')
  if (!resposta.ok) throw await erroDa(resposta)
}

/** Pede o link para criar outra senha. A resposta é a mesma com ou sem conta naquele e-mail. */
export function pedirLinkDeSenha(email: string): Promise<number> {
  return pedirLink('/api/auth/senha/pedir', { email })
}

export function conferirLinkDeSenha(codigo: string): Promise<string> {
  return conferirLink('/api/auth/senha/conferir', codigo)
}

/** Troca a senha e já entra. Os outros computadores saem da conta. */
export async function trocarSenha(pedido: PedidoNovaSenha): Promise<Acesso> {
  return acessoDa(await postar('/api/auth/senha/trocar', pedido))
}

/** Muda como o app chama quem está logado. Devolve a conta já com o nome novo. */
export async function mudarNome(token: string, nome: string): Promise<Usuario> {
  const resposta = await mandar('PATCH', '/api/me', { nome }, token)
  if (resposta.status === 401) throw new TokenVencido()
  if (!resposta.ok) throw await erroDa(resposta)
  return (await resposta.json()) as Usuario
}

/** Muda a senha de quem está logado. Os outros computadores saem, e este recebe um token novo. */
export async function mudarSenha(token: string, pedido: PedidoMudarSenha): Promise<Acesso> {
  const resposta = await mandar('POST', '/api/auth/senha/mudar', pedido, token)
  if (resposta.status === 401) throw new TokenVencido()
  return acessoDa(resposta)
}

/** Exclui a conta de quem está logado, com tudo o que é dela. Senha errada: o erro vem no campo "senha". */
export async function excluirConta(token: string, senha: string): Promise<void> {
  const resposta = await mandar('POST', '/api/me/excluir', { senha }, token)
  if (resposta.status === 401) throw new TokenVencido()
  if (!resposta.ok) throw await erroDa(resposta)
}
