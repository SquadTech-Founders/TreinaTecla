import { readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'

// Critério de aceite da H03: a identidade visual é trocável em UM arquivo.
// Este teste lê o código-fonte do frontend como texto e confere que nenhuma
// cor ou fonte foi escrita fora de assets/identidade.css.

const SRC = join(import.meta.dirname, '..') // a pasta src/
const IDENTIDADE = 'assets/identidade.css'

const identidade = readFileSync(join(SRC, IDENTIDADE), 'utf-8')

/** Todo o código do app: .vue, .ts e .css (sem os testes e sem o identidade.css). */
const codigo = Object.fromEntries(
  readdirSync(SRC, { recursive: true, encoding: 'utf-8' })
    .map((caminho) => caminho.replace(/\\/g, '/')) // no Windows, a barra vem invertida
    .filter((caminho) => /\.(vue|ts|css)$/.test(caminho))
    .filter((caminho) => !caminho.includes('__tests__/') && caminho !== IDENTIDADE)
    .sort()
    .map((caminho): [string, string] => [caminho, readFileSync(join(SRC, caminho), 'utf-8')]),
)

/** O que conta como cor ou fonte escrita direto (em vez de var(--...)). */
const PROIBIDOS = [
  { motivo: 'cor em hexadecimal', regra: /#[0-9a-f]{3,8}\b/gi },
  { motivo: 'cor em rgb/hsl', regra: /\b(?:rgba?|hsla?)\(/gi },
  { motivo: 'cor pelo nome', regra: /:\s*(?:white|black)\b/gi },
  { motivo: 'fonte escrita direto', regra: /font-family\s*:(?!\s*var\()[^;]+/gi },
]

/** Nomes das variáveis declaradas (--nome:) num trecho de CSS. */
function declaradas(css: string): string[] {
  return [...css.matchAll(/(--[\w-]+)\s*:/g)].map((achado) => achado[1] as string)
}

/** Variáveis do bloco CSS cujo seletor contém o texto dado, em ordem alfabética. */
function variaveisDoBloco(seletor: string): string[] {
  const inicio = identidade.indexOf(seletor)
  return declaradas(identidade.slice(inicio, identidade.indexOf('}', inicio))).sort()
}

describe('identidade visual em um arquivo só', () => {
  it('acha os arquivos do app para conferir', () => {
    expect(Object.keys(codigo)).toContain('App.vue')
    expect(Object.keys(codigo)).toContain('assets/base.css')
    expect(Object.keys(codigo).length).toBeGreaterThan(15)
  })

  it('nenhum arquivo fora do identidade.css escreve cor ou fonte direto', () => {
    const problemas: string[] = []
    for (const [arquivo, texto] of Object.entries(codigo)) {
      for (const { motivo, regra } of PROIBIDOS) {
        for (const achado of texto.matchAll(regra)) {
          problemas.push(`${arquivo}: ${motivo} (${achado[0]})`)
        }
      }
    }
    expect(problemas).toEqual([])
  })

  it('toda variável usada no app existe no identidade.css', () => {
    const existentes = new Set(declaradas(identidade))
    const faltando: string[] = []
    for (const [arquivo, texto] of Object.entries(codigo)) {
      // Medida calculada pelo próprio componente, no :style ('--fileiras': 2)
      const daqui = new Set([...texto.matchAll(/'(--[\w-]+)':/g)].map((achado) => achado[1]))
      for (const achado of texto.matchAll(/var\((--[\w-]+)/g)) {
        const nome = achado[1] as string
        if (!existentes.has(nome) && !daqui.has(nome)) faltando.push(`${arquivo}: ${nome}`)
      }
    }
    expect(faltando).toEqual([])
  })

  it('o tema claro tem exatamente as mesmas variáveis do escuro', () => {
    const escuro = variaveisDoBloco("[data-tema='escuro']")
    const claro = variaveisDoBloco("[data-tema='claro']")
    expect(escuro.length).toBeGreaterThan(20)
    expect(claro).toEqual(escuro)
  })
})
