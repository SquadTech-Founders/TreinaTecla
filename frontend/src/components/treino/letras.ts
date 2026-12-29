// O que o treino mostra de cada letra. A linha corrida e a palavra em foco desenham de jeitos
// diferentes, mas a letra feita, a da vez e a errada são iguais nas duas (letras.css).
import type { Conteudo, Digitacao } from '@/motor'

export interface ItemNaTela {
  /** Exercício motor: aparece com o pontilhado, porque não é palavra (RN12). */
  motor: boolean
  letras: { letra: string; posicao: number }[]
}

/** O que todo desenho do texto recebe da AreaTreino. */
export interface PropsDoDesenho {
  itens: readonly ItemNaTela[]
  /** O item em que o cursor está. */
  atual: number
  digitacao: Digitacao
  /** O tamanho do texto que a pessoa escolheu nas Configurações. 1 = normal. */
  escala: number
  /** É um teste: o texto é mais comprido, e a letra encolhe em tela baixa. */
  teste?: boolean
  /** Memória dos dedos: ainda é hora de olhar. */
  mostrando: boolean
  /** Memória dos dedos: quanto tempo cada sequência fica na tela. */
  mostraMs: number
  /** Errou seguido a mesma letra (ERROS_PARA_DICA). */
  travou: boolean
}

/**
 * Os itens com as letras e a posição de cada uma no texto. O espaço fica junto do item anterior:
 * assim a linha só quebra entre itens, e ele nunca some no fim dela.
 */
export function dividirEmLetras({ itens }: Conteudo, separador: string): ItemNaTela[] {
  let posicao = 0
  return itens.map((item, i) => {
    const texto = item.texto.normalize('NFC') + (i < itens.length - 1 ? separador : '')
    return {
      motor: item.tipo === 'motor',
      letras: [...texto].map((letra) => ({ letra, posicao: posicao++ })),
    }
  })
}

export function classesDaLetra(d: Digitacao, posicao: number) {
  const atual = posicao === d.posicao
  return {
    feita: posicao < d.posicao,
    atual,
    errada: atual && d.errado !== null,
    'teve-erro': posicao < d.posicao && d.posicoesComErro.has(posicao),
  }
}

/** A letra errada ganha uma chave nova a cada erro: o Vue recria e ela treme de novo. */
export function chaveDaLetra({ posicao: cursor, errado, eventos }: Digitacao, posicao: number) {
  return posicao === cursor && errado !== null ? `${posicao}-${eventos.length}` : posicao
}
