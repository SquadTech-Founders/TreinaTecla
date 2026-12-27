// Os jogos na tela Jogos, na ordem dela, os modos de cada um e o recorde de cada modo.
//
// Jogo novo: escreva as regras (tipos.ts), ligue elas aqui, desenhe em components/jogos/, ponha o
// desenho na JogoView e a rota em router/index.ts. Modo novo num jogo que já existe: só as regras e
// mais um item em modos. Nada muda no banco nem no formato do progresso.
import { CONFIG_PADRAO, temDuasMaos } from '@/motor'
import type { SessaoSalva } from '@/progresso/formato'
import {
  contraORelogio,
  duasMaos,
  pisca,
  relampago,
  semErrar,
  soAsDificeis,
  sobrevivencia,
  tranquilo,
} from './cacaLetras'
import type { Habilidade, IdDoJogo, IdDoModo, Jogo } from './tipos'

export interface ModoDoCatalogo {
  /** Como aparece no endereço: /jogos/caca-letras?modo=relampago */
  endereco: string
  nome: string
  descricao: string
  regras: Jogo
  /** Nem sempre dá para jogar: o que falta e como saber, pelas teclas já ensinadas. */
  trava?: { abre: (teclas: readonly string[]) => boolean; aviso: string }
}

export interface JogoDoCatalogo {
  id: IdDoJogo
  nome: string
  habilidade: Habilidade
  descricao: string
  /** Nenhum = ainda não ficou pronto: o cartão aparece com "Em breve". */
  modos: readonly ModoDoCatalogo[]
}

/** O modo que traz as teclas mais fracas: é para ele que a sugestão leva. */
export const MODO_DIFICEIS = 'dificeis'

// Os números dos textos saem da configuração: mudou lá, o texto acompanha
const MINUTOS = CONFIG_PADRAO.JOGO_DURACAO_MS / 60_000
const RELAMPAGO_S = CONFIG_PADRAO.CACA_RELAMPAGO_MS / 1000

const MODOS_DA_CACA: readonly ModoDoCatalogo[] = [
  {
    endereco: 'relogio',
    nome: 'Contra o relógio',
    descricao: `${MINUTOS} minutos. O anel em volta da letra aperta conforme você acerta.`,
    regras: contraORelogio,
  },
  {
    endereco: 'relampago',
    nome: 'Relâmpago',
    descricao: `O mesmo jogo em ${RELAMPAGO_S} segundos. Pra quando o tempo tá curto.`,
    regras: relampago,
  },
  {
    endereco: 'sobrevivencia',
    nome: 'Sobrevivência',
    descricao: 'Acerto dá tempo, erro tira o dobro. Quantas letras você aguenta?',
    regras: sobrevivencia,
  },
  {
    endereco: 'sem-errar',
    nome: 'Sem errar',
    descricao: 'Errou uma, acabou. Sem relógio, então vai com calma.',
    regras: semErrar,
  },
  {
    endereco: 'tranquilo',
    nome: 'Tranquilo',
    descricao: `${CONFIG_PADRAO.CACA_TRANQUILO_LETRAS} letras, sem relógio e sem anel. Só você e o teclado.`,
    regras: tranquilo,
  },
  {
    endereco: MODO_DIFICEIS,
    nome: 'Só as difíceis',
    descricao: `${MINUTOS} minutos só com as teclas que mais te dão trabalho.`,
    regras: soAsDificeis,
  },
  {
    endereco: 'pisca',
    nome: 'Pisca',
    descricao: 'A letra aparece e some. Você digita de cabeça.',
    regras: pisca,
  },
  {
    endereco: 'duas-maos',
    nome: 'Duas mãos',
    descricao: 'Uma letra de cada mão, sempre trocando.',
    regras: duasMaos,
    trava: { abre: temDuasMaos, aviso: 'Abre depois da aula do Módulo 2, com a mão direita.' },
  },
]

export const JOGOS: readonly JogoDoCatalogo[] = [
  {
    id: 'caca-letras',
    nome: 'Caça às letras',
    habilidade: 'localizacao',
    descricao:
      'Aparece uma letra, você acha ela sem olhar pro teclado. Errar custa mais que demorar.',
    modos: MODOS_DA_CACA,
  },
  {
    id: 'chuva-palavras',
    nome: 'Chuva de palavras',
    habilidade: 'palavras',
    descricao:
      'Palavras caindo do céu. Digita antes que elas encostem no chão. A chuva se ajusta ao seu ritmo.',
    modos: [],
  },
  {
    id: 'torre-precisao',
    nome: 'Torre de precisão',
    habilidade: 'precisao',
    descricao:
      'Cada sequência sem erro sobe um andar. Errou, a torre cai um. Aqui ninguém tem pressa.',
    modos: [],
  },
]

export const NOME_DA_HABILIDADE: Readonly<Record<Habilidade, string>> = {
  localizacao: 'Localização',
  coordenacao: 'Coordenação',
  palavras: 'Palavras reais',
  precisao: 'Precisão',
  fluidez: 'Fluidez',
}

/** Dá para jogar este modo com estas teclas? */
export function modoAberto({ trava }: ModoDoCatalogo, teclas: readonly string[]): boolean {
  return trava?.abre(teclas) ?? true
}

/**
 * A maior pontuação do aluno neste modo. null = nunca jogou. Sai das sessões, e não de um campo à
 * parte: assim dois computadores que juntam o que têm mostram o mesmo recorde.
 */
export function recordeDe(sessoes: readonly SessaoSalva[], id: IdDoModo): number | null {
  const pontos = sessoes.flatMap((s) => (s.jogo === id && s.pontos !== null ? [s.pontos] : []))
  return pontos.length > 0 ? pontos.reduce((maior, p) => Math.max(maior, p)) : null
}
