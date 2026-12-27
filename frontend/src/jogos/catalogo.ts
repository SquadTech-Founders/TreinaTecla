// Os jogos na tela Jogos, na ordem dela, e o recorde de cada um.
//
// Jogo novo: escreva as regras (tipos.ts), ligue elas aqui, desenhe em components/jogos/, ponha o
// desenho na JogoView e a rota em router/index.ts. Nada muda no banco nem no formato do progresso.
import type { SessaoSalva } from '@/progresso/formato'
import { cacaLetras } from './cacaLetras'
import type { Habilidade, IdDoJogo, Jogo } from './tipos'

export interface JogoDoCatalogo {
  id: IdDoJogo
  nome: string
  habilidade: Habilidade
  descricao: string
  /** null = ainda não ficou pronto: o cartão aparece com "Em breve". */
  regras: Jogo | null
}

export const JOGOS: readonly JogoDoCatalogo[] = [
  {
    id: 'caca-letras',
    nome: 'Caça às letras',
    habilidade: 'localizacao',
    descricao:
      'Aparece uma letra, você acha ela sem olhar pro teclado. Errar custa mais que demorar.',
    regras: cacaLetras,
  },
  {
    id: 'chuva-palavras',
    nome: 'Chuva de palavras',
    habilidade: 'palavras',
    descricao:
      'Palavras caindo do céu. Digita antes que elas encostem no chão. A chuva se ajusta ao seu ritmo.',
    regras: null,
  },
  {
    id: 'torre-precisao',
    nome: 'Torre de precisão',
    habilidade: 'precisao',
    descricao:
      'Cada sequência sem erro sobe um andar. Errou, a torre cai um. Aqui ninguém tem pressa.',
    regras: null,
  },
]

export const NOME_DA_HABILIDADE: Readonly<Record<Habilidade, string>> = {
  localizacao: 'Localização',
  coordenacao: 'Coordenação',
  palavras: 'Palavras reais',
  precisao: 'Precisão',
  fluidez: 'Fluidez',
}

/**
 * A maior pontuação do aluno neste jogo. null = nunca jogou. Sai das sessões, e não de um campo à
 * parte: assim dois computadores que juntam o que têm mostram o mesmo recorde.
 */
export function recordeDe(sessoes: readonly SessaoSalva[], id: IdDoJogo): number | null {
  const pontos = sessoes.flatMap((s) => (s.jogo === id && s.pontos !== null ? [s.pontos] : []))
  return pontos.length > 0 ? pontos.reduce((maior, p) => Math.max(maior, p)) : null
}
