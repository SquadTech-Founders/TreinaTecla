// Ajudante dos testes: uma API de mentira com o contrato de verdade (os 5 módulos) e um
// vocabulário pequeno, só com palavras da linha central.
import { vi } from 'vitest'

import type { Vocabulario } from '@/api/vocabulario'
import { mascaraDasTeclas } from '@/curso/vocabulario'
import { ETAPAS, PALAVRAS_EXEMPLO } from '@/motor/__tests__/dados'

export function vocabularioCom(palavras: readonly string[]): Vocabulario {
  return {
    versao: 'teste',
    total: palavras.length,
    palavras: palavras.map((texto) => ({ texto, mascara: mascaraDasTeclas(texto), zipf: 4 })),
  }
}

/** Troca o fetch do navegador. Desfaça com vi.unstubAllGlobals(). */
export function usarApiDeMentira(vocabulario = vocabularioCom(PALAVRAS_EXEMPLO)) {
  vi.stubGlobal(
    'fetch',
    vi.fn<typeof fetch>(async (endereco) => {
      const corpo = String(endereco) === '/api/vocabulario' ? vocabulario : ETAPAS
      return new Response(JSON.stringify(corpo))
    }),
  )
}
