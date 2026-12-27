// Utilitários do motor: contas, sorteios e datas. Nenhuma regra do curso aqui.

import type { Aleatorio, ContextoMotor, Dia } from './tipos'

const MS_POR_HORA = 3_600_000
const MS_POR_DIA = 24 * MS_POR_HORA

/** Soma uma lista de números, na ordem (a ordem importa no último dígito do ponto flutuante). */
export function soma(valores: readonly number[]): number {
  return valores.reduce((total, valor) => total + valor, 0)
}

/** Mediana de uma lista; null se a lista estiver vazia. */
export function mediana(valores: readonly number[]): number | null {
  if (valores.length === 0) return null
  const ordenados = [...valores].sort((a, b) => a - b)
  const meio = Math.floor(ordenados.length / 2)
  // Com a lista não vazia, os índices abaixo sempre existem
  const centro = ordenados[meio] as number
  return ordenados.length % 2 ? centro : ((ordenados[meio - 1] as number) + centro) / 2
}

/** Sorteia um item com probabilidade proporcional ao seu peso. */
export function sortearPonderado<T>(
  itens: readonly T[],
  pesos: readonly number[],
  rng: Aleatorio,
): T {
  let resto = rng() * soma(pesos)
  for (const [i, item] of itens.entries()) {
    resto -= pesos[i] ?? 0
    if (resto <= 0 || i === itens.length - 1) return item
  }
  throw new Error('sortearPonderado: a lista está vazia')
}

/** Sorteia um item da lista, todos com a mesma chance. */
export function sortear<T>(itens: readonly T[], rng: Aleatorio): T {
  if (itens.length === 0) throw new Error('sortear: a lista está vazia')
  return itens[Math.floor(rng() * itens.length)] as T
}

/** Embaralha a lista ali mesmo (Fisher-Yates) e devolve a própria lista. */
export function embaralhar<T>(lista: T[], rng: Aleatorio): T[] {
  for (let i = lista.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1))
    ;[lista[i], lista[j]] = [lista[j] as T, lista[i] as T]
  }
  return lista
}

/**
 * Dia do aluno (RN16): a data no fuso do navegador, menos HORA_VIRADA_DIA horas.
 * Treino à 1h da manhã conta para o dia anterior, porque o que consolida é o sono.
 */
export function diaDoAluno(ctx: Pick<ContextoMotor, 'config'>, data: Date = new Date()): Dia {
  const d = new Date(data.getTime() - ctx.config.HORA_VIRADA_DIA * MS_POR_HORA)
  const mes = String(d.getMonth() + 1).padStart(2, '0')
  const dia = String(d.getDate()).padStart(2, '0')
  return `${d.getFullYear()}-${mes}-${dia}`
}

/** Soma n dias a um dia AAAA-MM-DD (em UTC, para o fuso não atrapalhar a conta). */
export function somarDias(dia: Dia, n: number): Dia {
  const d = new Date(`${dia}T00:00:00Z`)
  d.setUTCDate(d.getUTCDate() + n)
  return d.toISOString().slice(0, 10)
}

/** Quantos dias vão de um até o outro: de 24/12 a 26/12, 2. */
export function diasEntre(de: Dia, ate: Dia): number {
  return Math.round((Date.parse(ate) - Date.parse(de)) / MS_POR_DIA)
}

/** Junta por dia, do mais antigo ao mais novo. */
export function porDia<T extends { dia: Dia }>(itens: readonly T[]): [Dia, T[]][] {
  const dias = new Map<Dia, T[]>()
  for (const item of itens) {
    const doDia = dias.get(item.dia)
    if (doDia) doDia.push(item)
    else dias.set(item.dia, [item])
  }
  return [...dias].sort(([a], [b]) => (a < b ? -1 : 1))
}

/** A letra sem o acento: 'ã' → 'a'. O 'ç' continua 'ç': ele é outra tecla, não um c com acento. */
export function semAcento(letra: string): string {
  return letra
    .normalize('NFD')
    .replace(/[\u0300-\u0303\u0308]/g, '')
    .normalize('NFC')
}

/** Nome da tecla para mostrar na tela: 'f' → 'F', ' ' → 'espaço'. */
export function nomeTecla(tecla: string): string {
  return tecla === ' ' ? 'espaço' : tecla.toUpperCase()
}
