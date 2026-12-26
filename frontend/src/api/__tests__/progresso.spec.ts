import { afterEach, describe, expect, it, vi } from 'vitest'

import { buscarProgresso, enviarProgresso, TokenVencido, type ProgressoDaApi } from '../progresso'

const CORPO: ProgressoDaApi = {
  comeco: { papoRetoVisto: true, modulo0Concluido: false },
  modulos: [],
  unidades: [],
  sessoes: [],
}

function apiQueResponde(status: number, corpo: string | null = null) {
  const mandar = vi.fn<typeof fetch>(async () => new Response(corpo, { status }))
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

  it('busca tudo o que a conta tem, também com o token no cabeçalho', async () => {
    const buscar = apiQueResponde(200, JSON.stringify(CORPO))
    expect(await buscarProgresso('meu-token')).toEqual(CORPO)
    expect(buscar).toHaveBeenCalledExactlyOnceWith('/api/progresso', {
      headers: { Authorization: 'Bearer meu-token' },
    })
  })

  it.each([
    ['POST', (token: string) => enviarProgresso(token, CORPO)],
    ['GET', buscarProgresso],
  ])('%s: 401 é o token que venceu; o resto é erro comum', async (metodo, pedir) => {
    apiQueResponde(401)
    await expect(pedir('velho')).rejects.toBeInstanceOf(TokenVencido)
    apiQueResponde(500)
    const erro = await pedir('bom').catch((motivo: unknown) => motivo)
    expect(erro).not.toBeInstanceOf(TokenVencido)
    expect(erro).toEqual(new Error(`${metodo} /api/progresso respondeu 500`))
  })
})
