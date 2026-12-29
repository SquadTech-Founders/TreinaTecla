// Critério da H37: tudo o que não é nosso e chega no navegador do aluno tem autor e licença na página
// Sobre. Biblioteca nova sem crédito deixa este teste vermelho.
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { build } from 'vite'
import { afterEach, describe, expect, it, vi } from 'vitest'

import { BIBLIOTECAS, FONTES, PALAVRAS } from '@/creditos'

const RAIZ = join(import.meta.dirname, '../..') // a pasta frontend/
const lerPacote = (pasta: string) =>
  JSON.parse(readFileSync(join(RAIZ, pasta, 'package.json'), 'utf-8'))

const doNpm = [...FONTES, ...BIBLIOTECAS]
const comCredito = doNpm.flatMap(({ pacotes }) => pacotes ?? [])

afterEach(() => {
  vi.unstubAllEnvs()
})

describe('créditos', () => {
  it('toda dependência do package.json tem crédito', () => {
    const dependencias = Object.keys(lerPacote('.').dependencies)
    expect(dependencias.length).toBeGreaterThan(5)
    expect(dependencias.filter((nome) => !comCredito.includes(nome))).toEqual([])
  })

  it('o que vai de carona no app pronto também', async () => {
    // Monta o app de verdade, sem gravar nada, e lê a lista de licenças que o Vite faz. O Vitest põe
    // NODE_ENV=test, e com ele iriam junto as ferramentas de desenvolvimento do Vue
    vi.stubEnv('NODE_ENV', 'production')
    const pronto = await build({
      root: RAIZ,
      configFile: join(RAIZ, 'vite.config.ts'),
      logLevel: 'silent',
      build: { write: false, license: { fileName: 'licencas.json' } },
    })
    if (!('output' in pronto)) throw new Error('O build não devolveu os arquivos')
    const lista = pronto.output.find(({ fileName }) => fileName === 'licencas.json')
    if (lista?.type !== 'asset') throw new Error('O build não fez a lista de licenças')
    const noApp = JSON.parse(String(lista.source)).map(({ name }: { name: string }) => name)

    expect(noApp).toContain('@vue/runtime-dom') // está lendo a lista certa
    expect(noApp.filter((nome: string) => !comCredito.includes(nome))).toEqual([])
  }, 120_000)

  it.each(doNpm)(
    '$nome: a licença escrita é a do pacote, e o texto vem com o autor',
    async (credito) => {
      const siglas: Record<string, string> = { MIT: 'MIT', 'OFL-1.1': 'SIL Open Font License 1.1' }
      for (const pacote of credito.pacotes!) {
        expect(siglas[lerPacote(`node_modules/${pacote}`).license]).toBe(credito.licenca)
      }
      const { default: texto } = await credito.texto!()
      expect(texto).toContain('Copyright')
      expect(texto).toContain(credito.autor)
      expect(texto.length).toBeGreaterThan(1000)
    },
  )

  it('o que não leva o texto junto diz onde ler a licença', () => {
    for (const { texto, linkDaLicenca } of [...PALAVRAS, ...doNpm]) {
      expect(Boolean(texto)).toBe(!linkDaLicenca)
    }
  })

  it('as palavras dizem as mesmas fontes e a mesma licença do vocabulário', () => {
    const sql = readFileSync(
      join(RAIZ, '../backend/src/main/resources/db/migration/R__vocabulario.sql'),
      'utf-8',
    ).slice(0, 3000)
    expect(PALAVRAS.map(({ nome }) => nome)).toEqual(['VERO', 'wordfreq'])
    expect(sql).toContain('wordfreq 3.1.1')
    expect(sql).toContain('VERO (LibreOffice)')
    expect(sql).toContain('Segue a CC BY-SA 4.0')
  })
})
