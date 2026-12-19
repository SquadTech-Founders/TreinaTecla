// Vocabulário validado do curso, vindo do backend (GET /api/vocabulario).
//
// Vem a lista inteira de uma vez (umas 26 mil palavras) e o navegador escolhe
// as que o aluno já pode digitar, pela máscara de bits (curso/vocabulario.ts).
// Assim o treino nunca espera a rede no meio da digitação.
//
// Cache: a resposta leva a versão no ETag e "Cache-Control: no-cache". O
// próprio navegador guarda a cópia e, da próxima vez, pergunta se mudou: se
// não mudou, a API responde 304 sem corpo e o fetch devolve a cópia guardada.
// Não precisa de código nenhum aqui para isso.

/** Uma palavra. Igual ao PalavraDto do backend: é o contrato da API. */
export interface PalavraDoVocabulario {
  /** Em minúsculas: "não", "faça". */
  texto: string
  /** Soma de (1 << bit) das teclas que a palavra exige, com os bits da tabela tecla. */
  mascara: number
  /** Frequência na escala Zipf: 3 a uns 8 (maior = mais comum). */
  zipf: number
}

/** O vocabulário inteiro. Igual ao VocabularioDto do backend. */
export interface Vocabulario {
  /** Muda sempre que alguma palavra muda. */
  versao: string
  total: number
  /** Da mais comum para a menos comum. */
  palavras: PalavraDoVocabulario[]
}

/** Busca o vocabulário validado. Lança erro se a API não responder 200. */
export async function buscarVocabulario(): Promise<Vocabulario> {
  const resposta = await fetch('/api/vocabulario')
  if (!resposta.ok) {
    throw new Error(`GET /api/vocabulario respondeu ${resposta.status}`)
  }
  return (await resposta.json()) as Vocabulario
}
