// Cadastro, login e "Esqueci minha senha", no backend (/api/auth/...).
//
// Quem mantém a pessoa logada é um cookie que o JavaScript não consegue ler: o navegador
// guarda e manda sozinho. Por isso não há token nem senha em lugar nenhum deste código. A
// API também devolve um token de acesso, que a H19 vai usar para enviar as sessões.

/** A conta. Igual ao UsuarioDto do backend. */
export interface Usuario {
  nome: string
  email: string
}

/** O que a aba "Entrar" manda. Igual ao PedidoLoginDto do backend. */
export interface PedidoLogin {
  email: string
  senha: string
  /** false = sai ao fechar o navegador. */
  continuarConectado: boolean
}

/** O que a aba "Criar conta" manda. Igual ao PedidoCadastroDto do backend. */
export interface PedidoCadastro extends PedidoLogin {
  nome: string
  /** A caixinha "Tenho 13 anos ou mais" (DEC-036). */
  temIdadeMinima: boolean
}

/** O que a tela "Criar a senha nova" manda. Igual ao PedidoNovaSenhaDto do backend. */
export interface PedidoNovaSenha {
  /** Veio no link do e-mail. Funciona uma vez só. */
  codigo: string
  senha: string
}

/** Um campo do formulário. O código do link não aparece na tela, mas pode ser o que está errado. */
export type CampoDaConta = keyof PedidoCadastro | keyof PedidoNovaSenha

const SEM_RESPOSTA = 'Não deu pra falar com o servidor. Confere a internet e tenta de novo.'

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

async function postar(endereco: string, corpo?: unknown): Promise<Response> {
  try {
    return await fetch(endereco, {
      method: 'POST',
      headers: corpo === undefined ? undefined : { 'Content-Type': 'application/json' },
      body: corpo === undefined ? undefined : JSON.stringify(corpo),
    })
  } catch {
    throw new ErroDaConta(SEM_RESPOSTA)
  }
}

/** Lê o erro que a API mandou. Sem corpo (ex.: backend desligado), usa a frase geral. */
async function erroDa(resposta: Response): Promise<ErroDaConta> {
  const corpo = (await resposta.json().catch(() => ({}))) as CorpoDeErro
  return new ErroDaConta(corpo.detail ?? SEM_RESPOSTA, corpo.campos)
}

async function usuarioDa(resposta: Response): Promise<Usuario> {
  if (!resposta.ok) throw await erroDa(resposta)
  return ((await resposta.json()) as { usuario: Usuario }).usuario
}

/** Cria a conta e já entra nela. */
export async function cadastrar(pedido: PedidoCadastro): Promise<Usuario> {
  return usuarioDa(await postar('/api/auth/cadastro', pedido))
}

export async function entrar(pedido: PedidoLogin): Promise<Usuario> {
  return usuarioDa(await postar('/api/auth/login', pedido))
}

/** Continua o login que o cookie guarda. null = não tem login aberto, precisa da senha. */
export async function renovar(): Promise<Usuario | null> {
  const resposta = await postar('/api/auth/refresh')
  return resposta.status === 401 ? null : usuarioDa(resposta)
}

/** Encerra o login no servidor. Só o servidor consegue apagar o cookie. */
export async function sair(): Promise<void> {
  const resposta = await postar('/api/auth/logout')
  if (!resposta.ok) throw await erroDa(resposta)
}

/**
 * Pede o link para criar outra senha e devolve quantos minutos ele vale. A resposta é a mesma
 * com ou sem conta naquele e-mail.
 */
export async function pedirLinkDeSenha(email: string): Promise<number> {
  const resposta = await postar('/api/auth/senha/pedir', { email })
  if (!resposta.ok) throw await erroDa(resposta)
  return ((await resposta.json()) as { validadeEmMinutos: number }).validadeEmMinutos
}

/** O link ainda vale? Devolve o e-mail da conta. Se não vale, o erro vem no campo "codigo". */
export async function conferirLinkDeSenha(codigo: string): Promise<string> {
  const resposta = await postar('/api/auth/senha/conferir', { codigo })
  if (!resposta.ok) throw await erroDa(resposta)
  return ((await resposta.json()) as { email: string }).email
}

/** Troca a senha e já entra. Os outros computadores saem da conta. */
export async function trocarSenha(pedido: PedidoNovaSenha): Promise<Usuario> {
  return usuarioDa(await postar('/api/auth/senha/trocar', pedido))
}
