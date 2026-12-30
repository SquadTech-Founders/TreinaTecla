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

/** O bloco do CSS que começa com este seletor. */
function bloco(seletor: string): string {
  const inicio = identidade.indexOf(`\n${seletor} {`)
  if (inicio < 0) throw new Error(`Não achei o bloco ${seletor}`)
  return identidade.slice(inicio, identidade.indexOf('}', inicio))
}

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

/** As cores valendo com estes blocos, um por cima do outro, como o navegador faz. */
function coresCom(...seletores: string[]): Record<string, string> {
  const achados = seletores.flatMap((seletor) => [
    ...bloco(seletor).matchAll(/--([\w-]+):\s*([^;]+);/g),
  ])
  return Object.fromEntries(achados.map(([, nome, valor]) => [nome, valor]))
}

/** [r, g, b, a] de "#abc", "#aabbcc" ou "rgba(1, 2, 3, 0.5)". */
function lerCor(cor: string): number[] {
  if (!cor.startsWith('#')) return cor.match(/[\d.]+/g)!.map(Number)
  const hex = cor.length === 4 ? cor.slice(1).replace(/./g, '$&$&') : cor.slice(1)
  const canais = [0, 2, 4].map((i) => parseInt(hex.slice(i, i + 2), 16))
  return canais.concat(1)
}

/** O contraste da WCAG, de 1 a 21. Fundo transparente é visto em cima do painel. */
function contraste(cores: Record<string, string>, frente: string, fundo: string): number {
  const painel = lerCor(cores.painel!)
  const [r, g, b, a = 1] = lerCor(cores[fundo]!)
  const atras = [r!, g!, b!].map((canal, i) => canal * a + painel[i]! * (1 - a))
  const brilho = (cor: number[]) => {
    const [vermelho, verde, azul] = cor.map((canal) => {
      const c = canal / 255
      return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4
    })
    return 0.2126 * vermelho! + 0.7152 * verde! + 0.0722 * azul!
  }
  const [claro, escuro] = [brilho(lerCor(cores[frente]!)), brilho(atras)].sort((x, y) => y - x)
  return (claro! + 0.05) / (escuro! + 0.05)
}

/** Texto e o fundo em que ele aparece. */
const FUNDOS = ['fundo', 'painel', 'painel2']
const TEXTOS_ROXOS = [
  ['texto-no-roxo', 'roxo-botao'],
  ['texto-no-roxo', 'roxo-hover'],
  ...[...FUNDOS, 'roxo-fundo'].map((fundo) => ['roxo-texto', fundo]),
]
const TODOS_OS_TEXTOS = [
  ...TEXTOS_ROXOS,
  ...['texto', 'texto2', 'erro', 'sucesso', 'aviso', 'info', 'laranja'].flatMap((texto) =>
    FUNDOS.map((fundo) => [texto, fundo]),
  ),
  ...['erro', 'sucesso', 'aviso'].map((texto) => [texto, `${texto}-fundo`]),
]
const BORDAS = ['borda', 'borda2', 'roxo', 'roxo-borda'].flatMap((borda) =>
  FUNDOS.map((fundo) => [borda, fundo]),
)

/** Os pares que ficam abaixo do mínimo. */
function reprovados(cores: Record<string, string>, pares: string[][], minimo: number) {
  return pares
    .map(([frente, fundo]) => ({
      par: `${frente} em ${fundo}`,
      valor: contraste(cores, frente!, fundo!),
    }))
    .filter(({ valor }) => valor < minimo)
}

const ESCURO = [':root', "[data-tema='escuro']"]
const CLARO = [':root', "[data-tema='claro']"]
const ROXO_LEGIVEL = ":root:not([data-tema='claro'])[data-roxo='legivel']"
const ALTO_NO_ESCURO = ":root:not([data-tema='claro'])[data-contraste='alto']"
const ALTO_NO_CLARO = "[data-tema='claro'][data-contraste='alto']"

describe('contraste das opções de Acessibilidade (H30)', () => {
  it('a conta bate com valores conhecidos da WCAG', () => {
    const cores = { painel: '#fff', preto: '#000', cinza: '#777' }
    expect(contraste(cores, 'preto', 'painel')).toBe(21)
    expect(contraste(cores, 'cinza', 'painel')).toBeCloseTo(4.48, 2)
  })

  it('roxo mais fácil de ler: todo texto roxo do tema escuro passa de 4,5', () => {
    expect(reprovados(coresCom(...ESCURO, ROXO_LEGIVEL), TEXTOS_ROXOS, 4.5)).toEqual([])
  })

  it('o tema claro não precisa da opção: o roxo dele já passa', () => {
    expect(reprovados(coresCom(...CLARO), TEXTOS_ROXOS, 4.5)).toEqual([])
  })

  it.each([
    ['escuro', coresCom(...ESCURO, ALTO_NO_ESCURO)],
    ['claro', coresCom(...CLARO, ALTO_NO_CLARO)],
  ])('contraste alto no tema %s: texto passa de 7 e borda passa de 3', (_, cores) => {
    expect(reprovados(cores, TODOS_OS_TEXTOS, 7)).toEqual([])
    expect(reprovados(cores, BORDAS, 3)).toEqual([])
  })

  it('texto roxo usa --roxo-texto, e fundo roxo com texto em cima usa --roxo-botao', () => {
    const problemas = Object.entries(codigo)
      .filter(([arquivo]) => !arquivo.endsWith('LogoTreinaTecla.vue')) // o logo não muda de cor
      .filter(
        ([, texto]) =>
          /(?<![-\w])color: var\(--roxo\)/.test(texto) ||
          /background: var\(--roxo\);\s+color:/.test(texto),
      )
      .map(([arquivo]) => arquivo)
    expect(problemas).toEqual([])
  })

  it('ninguém olha o sistema por conta própria: animação obedece ao data-animacoes', () => {
    const problemas = Object.entries(codigo)
      .filter(([arquivo]) => arquivo !== 'stores/acessibilidade.ts')
      .filter(([, texto]) => texto.includes('prefers-reduced-motion'))
      .map(([arquivo]) => arquivo)
    expect(problemas).toEqual([])
  })
})

describe('o CSS obedece às opções de Acessibilidade (H30)', () => {
  it('reduzir animações desliga todas, e o confete some', () => {
    const regra = codigo['assets/base.css']!.match(/\[data-animacoes='menos'\] \*,[^}]*}/)?.[0]
    expect(regra).toContain('animation: none !important')
    expect(regra).toContain('transition: none !important')
    expect(codigo['components/base/ChuvaDeConfete.vue']).toMatch(
      /\[data-animacoes='menos'\] \.confete \{\s*display: none/,
    )
  })

  it('sem sublinhar, o risco some do treino, da Chuva e da Torre', () => {
    expect(bloco("[data-sublinhar='nao']")).toContain('--risco-atual: 0px')
    for (const arquivo of [
      'components/treino/letras.css',
      'components/jogos/ChuvaPalavras.vue',
      'components/jogos/TorrePrecisao.vue',
    ]) {
      expect(codigo[arquivo]).toContain('border-bottom: var(--risco-atual) solid')
    }
  })
})

describe('dá para usar sem o mouse (H30)', () => {
  /** Clique que não está num botão nem num link, e por onde o teclado faz a mesma coisa. */
  const SO_ATALHO = [
    'components/jogos/AreaJogo.vue', // o campo invisível recebe o Tab
    'components/teclado/TecladoVirtual.vue', // o mapa de calor tem os botões
    'components/treino/AreaTreino.vue', // o campo invisível recebe o Tab
  ]

  it('todo clique está em algo que o Tab alcança', () => {
    const comClique = Object.entries(codigo)
      .filter(([, texto]) =>
        /<(?:div|span|p|li|ul|section|article|img|svg|td|tr|h[1-6])\b(?:"[^"]*"|[^>"])*@click/.test(
          texto,
        ),
      )
      .map(([arquivo]) => arquivo)
    expect(comClique).toEqual(SO_ATALHO)
  })
})
