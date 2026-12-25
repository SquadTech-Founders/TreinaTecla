import { afterEach, describe, expect, it, vi } from 'vitest'

import { enviarProgresso, TokenVencido, type ProgressoParaEnviar } from '../progresso'

const CORPO: ProgressoParaEnviar = {
  comeco: { papoRetoVisto: true, modulo0Concluido: false },
  modulos: [],
  unidades: [],
  sessoes: [],
}

function apiQueResponde(status: number) {
  const mandar = vi.fn<typeof fetch>(async () => new Response(null, { status }))
  vi.stubGlobal('fetch', mandar)
  return mandar
}
afterEach(() => {
  vi.unstubAllGlobals()
})

describe('api/progresso', () => {
  it('manda o progresso com o token no cabeçalho, nunca no endereço', async () => {
    const mandar = apiQueResponde(204)
    await enviarProgresso('meu-token', CORPO)
    expect(mandar).toHaveBeenCalledExactlyOnceWith('/api/progresso', {
      method: 'POST',
      headers: { Authorization: 'Bearer meu-token', 'Content-Type': 'application/json' },
      body: JSON.stringify(CORPO),
    })
  })

  it('401 é o token que venceu; o resto é erro comum', async () => {
    apiQueResponde(401)
    await expect(enviarProgresso('velho', CORPO)).rejects.toBeInstanceOf(TokenVencido)
    apiQueResponde(500)
    const erro = await enviarProgresso('bom', CORPO).catch((motivo: unknown) => motivo)
    expect(erro).toBeInstanceOf(Error)
    expect(erro).not.toBeInstanceOf(TokenVencido)
  })
})
