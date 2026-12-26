// Ler e salvar uma escolha no localStorage deste navegador (tema, tamanho do texto, som).
// Navegador que bloqueia o localStorage não quebra o app: a escolha vale até fechar a aba.

/** O que está salvo, se for uma das opções. Senão, null. */
export function lerSalvo<T extends string>(chave: string, opcoes: readonly T[]): T | null {
  const salvo = lerTexto(chave)
  return opcoes.find((opcao) => opcao === salvo) ?? null
}

export function lerTexto(chave: string): string | null {
  try {
    return localStorage.getItem(chave)
  } catch {
    return null
  }
}

export function salvar(chave: string, valor: string) {
  try {
    localStorage.setItem(chave, valor)
  } catch {
    // Bloqueado ou sem espaço: vale até fechar a aba
  }
}
