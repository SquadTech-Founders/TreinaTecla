// As telas que abrem pelo link de um e-mail: terminar a conta e criar a senha nova.
//
// O código vem depois do # do endereço (/nova-senha#codigo=...). O navegador não manda essa
// parte para servidor nenhum, então ele não fica em log. Ao abrir, a tela pergunta para a API
// se o link ainda vale: ninguém preenche o formulário para só depois descobrir que não.
import { ref, watch } from 'vue'
import { useRoute } from 'vue-router'

import { ErroDaConta } from '@/api/conta'

export type SituacaoDoLink = 'conferindo' | 'vale' | 'nao-vale' | 'sem-resposta'

/**
 * @param rota          o nome da rota em que o link abre
 * @param conferirNaApi pergunta se o link vale e devolve de qual e-mail ele é
 */
export function useLinkDoEmail(rota: string, conferirNaApi: (codigo: string) => Promise<string>) {
  const route = useRoute()

  const situacao = ref<SituacaoDoLink>('conferindo')
  /** Por que o link não vale. A frase vem da API, com o prazo que está na configuração dela. */
  const motivo = ref('')
  const email = ref('')

  /** O código do endereço, ou null se a pessoa já está indo para outra tela. */
  function codigoDoEndereco(): string | null {
    if (route.name !== rota) return null
    return new URLSearchParams(route.hash.slice(1)).get('codigo') ?? ''
  }

  async function conferir() {
    const codigo = codigoDoEndereco()
    if (codigo === null) return
    situacao.value = 'conferindo'
    try {
      const dono = await conferirNaApi(codigo)
      if (codigo !== codigoDoEndereco()) return // abriu outro link nesta mesma aba
      email.value = dono
      situacao.value = 'vale'
    } catch (erro) {
      if (!(erro instanceof ErroDaConta)) throw erro
      if (codigo !== codigoDoEndereco()) return
      if (!linkNaoVale(erro)) situacao.value = 'sem-resposta'
    }
  }
  watch(codigoDoEndereco, conferir, { immediate: true })

  /** Se o erro é do link, a tela inteira vira o aviso. */
  function linkNaoVale(erro: ErroDaConta): boolean {
    if (!erro.campos.codigo) return false
    motivo.value = erro.campos.codigo
    situacao.value = 'nao-vale'
    return true
  }

  return { situacao, motivo, email, codigoDoEndereco, conferir, linkNaoVale }
}
