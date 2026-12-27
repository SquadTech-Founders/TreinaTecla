// Dados que os testes do motor usam: o catálogo de módulos, os parâmetros e um
// vocabulário de exemplo.

import { readFileSync } from 'node:fs'
import { join } from 'node:path'

import type { Etapa } from '@/api/etapas'
import { CONFIG_PADRAO, type ConfigMotor } from '../config'
import { criarEstado, teclasAte } from '../estado'
import type { ContextoMotor, EstadoAluno, Evento, MetricaUnidade } from '../tipos'

/**
 * Os 5 módulos do curso. É o MESMO arquivo que o backend usa para conferir a
 * resposta do GET /api/etapas: se o contrato mudar, os testes do motor ficam
 * sabendo na hora.
 */
const CONTRATO = join(
  import.meta.dirname,
  '../../../../backend/src/test/resources/contratos/etapas.json',
)
export const ETAPAS: readonly Etapa[] = JSON.parse(readFileSync(CONTRATO, 'utf-8'))

/** O contexto do app de verdade: catálogo + parâmetros padrão. */
export const CTX: ContextoMotor = { etapas: ETAPAS, config: CONFIG_PADRAO }

/** O mesmo contexto com alguns parâmetros trocados (para comparar "antes e depois"). */
export function contextoCom(ajustes: Partial<ConfigMotor>): ContextoMotor {
  return { etapas: ETAPAS, config: { ...CONFIG_PADRAO, ...ajustes } }
}

/**
 * Vocabulário de exemplo: palavras reais que só usam a linha central ABNT2, já
 * sem estrangeirismos, nomes próprios e palavras inadequadas. No app, o
 * vocabulário validado vem do banco (H10).
 */
export const PALAVRAS_EXEMPLO: readonly string[] = [
  ...'asa asas das dada dadas fada fadas assa assada assadas'.split(' '),
  ...'sala salas fala falas falsa falsas salsa salada saladas sal'.split(' '),
  ...'alfafa faça faças laça laçada laçadas falda'.split(' '),
  ...'falha falhas gala galas saga sagas adaga adagas alga algas'.split(' '),
  ...'haja salgada salgadas agasalha agasalhada agasalhadas galhada galhadas'.split(' '),
]

/** O que o vocabulário de verdade libera no Módulo 1 (H10). */
export const PALAVRAS_MODULO_1: readonly string[] =
  'da as das dada asas dadas asa fadas fada assada'.split(' ')

/** Gerador de números aleatórios com semente (mulberry32): o mesmo sorteio em toda execução. */
export function comSemente(semente: number): () => number {
  let s = semente
  return () => {
    let t = (s += 0x6d2b79f5)
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

/** Eventos de quem digita o texto inteiro sem errar, sempre com o mesmo intervalo. */
export function digitar(texto: string, intervaloMs = 200): Evento[] {
  return [...texto].map((letra, i) => ({ esperado: letra, digitado: letra, t: i * intervaloMs }))
}

/** A foto de uma tecla bem treinada (99%, 200 ms), com o que mudar por cima. */
export function treinada(mudancas: Partial<MetricaUnidade> = {}): MetricaUnidade {
  return {
    tentativas: 500,
    acertos: 495,
    precisao: 0.99,
    tempoMs: 200,
    consolidadaEm: null,
    ...mudancas,
  }
}

/** Aluno no módulo do índice dado, com estas teclas já bem treinadas (padrão: todas as liberadas). */
export function estadoTreinado(
  etapaAtual: number,
  teclas = teclasAte(CTX, etapaAtual),
): EstadoAluno {
  const estado = criarEstado()
  estado.etapaAtual = etapaAtual
  for (const tecla of teclas) estado.unidades[tecla] = treinada()
  return estado
}
