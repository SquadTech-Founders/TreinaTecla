// Catálogo de módulos do curso, vindo do backend (GET /api/etapas).
//
// O endereço é relativo ("/api/..."): no desenvolvimento, o Vite repassa para
// o backend na porta 8080 tudo o que começa com /api (ver vite.config.ts).
// Assim o navegador só conversa com um endereço e não precisa de CORS.

/** O que conta como "conteúdo novo" no teste de um módulo. */
export type Foco = 'novas' | 'alternancia' | 'tudo'

/** Um módulo do curso. Igual ao EtapaDto do backend: é o contrato da API. */
export interface Etapa {
  id: string
  modulo: number
  nome: string
  /** Uma tecla por item: o espaço é ' ' e o ç é 'ç'. Vazio = módulo sem tecla nova. */
  teclasNovas: string[]
  foco: Foco
  /** 0 = velocidade não é eliminatória (RN09). */
  metaPpm: number
  /** 0.96 = 96%. */
  precisaoMin: number
  /** Testes aprovados que o módulo pede para avançar (RN15). */
  sessoesNecessarias: number
  /** Em quantos dias diferentes esses testes precisam estar (RN15). */
  diasNecessarios: number
  revisar: boolean
  /** true = teste com ajuda solicitada não vale (RN17). */
  semAjuda: boolean
}

/** Busca os módulos do curso, na ordem. Lança erro se a API não responder 200. */
export async function listarEtapas(): Promise<Etapa[]> {
  const resposta = await fetch('/api/etapas')
  if (!resposta.ok) {
    throw new Error(`GET /api/etapas respondeu ${resposta.status}`)
  }
  return (await resposta.json()) as Etapa[]
}
