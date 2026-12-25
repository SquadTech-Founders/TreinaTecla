// A recuperação na tela: o nome dela e em que parte o aluno está. Quem escolhe as teclas e monta
// o conteúdo é o motor (teclasParaRecuperar e gerarRecuperacao).
import { nomeTecla, type Conteudo, type ParteRecuperacao } from '@/motor'

export const NOME_DA_PARTE: Readonly<Record<ParteRecuperacao, string>> = {
  vizinhas: 'Vizinhas',
  maos: 'Duas mãos',
  palavras: 'Palavras',
}

/** ['k', 'j'] → "recuperação do K e do J" */
export function recuperacaoDe(teclas: readonly string[]): string {
  const nomes = teclas.map((tecla) => `do ${nomeTecla(tecla)}`)
  const ultima = nomes.pop() ?? ''
  return `recuperação ${nomes.length > 0 ? `${nomes.join(', ')} e ` : ''}${ultima}`
}

/** O mesmo, para começar um título: "Recuperação do K e do J". */
export function tituloDaRecuperacao(teclas: readonly string[]): string {
  const nome = recuperacaoDe(teclas)
  return `${nome.charAt(0).toUpperCase()}${nome.slice(1)}`
}

export interface TrechoDaRecuperacao {
  parte: ParteRecuperacao
  /** Quantos caracteres do texto já foram quando esta parte acaba, com o espaço do fim. */
  fim: number
}

/** As partes que o texto tem, na ordem. No módulo 1 são duas: ainda não há a outra mão. */
export function trechosDaRecuperacao(conteudo: Conteudo): TrechoDaRecuperacao[] {
  const trechos: TrechoDaRecuperacao[] = []
  let fim = 0
  for (const { texto, parte } of conteudo.itens) {
    if (!parte) continue
    fim += [...texto].length + 1
    const ultimo = trechos[trechos.length - 1]
    if (ultimo?.parte === parte) ultimo.fim = fim
    else trechos.push({ parte, fim })
  }
  return trechos
}
