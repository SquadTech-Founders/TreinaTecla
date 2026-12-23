// A aula de cada módulo: apresentação, aquisição, combinação e palavras reais (doc 01,
// seção 7, passos 1 a 4). O treino e o teste (passos 5 e 6) são telas próprias.
//
// As teclas entram de duas em duas (DEC-109): apresenta a dupla, pratica só com ela e
// segue. No fim, junta todas e fecha com palavras de verdade. A aula não tem nota e não
// entra nas médias do motor: com duas teclas na tela, acertar é fácil demais para contar.
//
// Módulo sem tecla nova (o 3 e o 5) não tem o que apresentar: a aula abre com uma tela que
// conta o que muda e vai direto para a prática (H12b).
//
// Módulo sem aula aqui não abre (P05: nenhuma tecla sem orientação). Para abrir o próximo
// (M7), é só escrever a aula dele.
import type { Etapa } from '@/api/etapas'
import { formatarPpm, formatarPrecisao } from '@/formatos'
import type { NivelAjuda } from '@/motor'

/** Os seis passos de um módulo, na ordem em que aparecem no topo da aula. */
export const PASSOS_DO_MODULO = [
  'Apresentação',
  'Aquisição',
  'Combinação',
  'Palavras reais',
  'Treino',
  'Teste',
] as const

export interface TeclaApresentada {
  /** 'f', ' '... */
  tecla: string
  /** O movimento e uma dica. O nome do dedo vem de teclado/dedos.ts. */
  texto: string
}

/** As teclas praticadas juntas: quase sempre duas (no Módulo 5, os indicadores são quatro). */
export interface Dupla {
  /** As teclas da dupla, as que a prática repete. */
  teclas: readonly string[]
  /** O que é apresentado antes da prática (o espaço entra junto da primeira dupla). */
  apresenta?: readonly TeclaApresentada[]
  /** Entra no título da prática: "Espelho: F e J". Sem ele, "Só F e J". */
  nome?: string
}

/** A tela que abre a aula de um módulo sem tecla nova. */
export interface Abertura {
  titulo: string
  itens: readonly string[]
}

export interface Aula {
  /** Recebe o módulo porque os números (testes, dias, metas) vêm da API, nunca do texto. */
  abertura?: (etapa: Etapa) => Abertura
  duplas: readonly Dupla[]
  /** O recado que fica em cima da prática de cada dupla. */
  textoDaPratica?: string
  /** A prática com tudo junto. Sem as teclas, mistura as de todas as duplas. */
  combinacao?: { teclas?: readonly string[]; texto: string }
  /** Quanta ajuda a prática mostra. Padrão: a completa (nível 1). */
  ajuda?: NivelAjuda
}

export const AULAS: Readonly<Record<string, Aula>> = {
  asdf: {
    duplas: [
      {
        teclas: ['f', 'd'],
        apresenta: [
          {
            tecla: 'f',
            texto:
              'Essa é a do risquinho. O indicador já mora em cima dela: é só apertar e voltar.',
          },
          {
            tecla: 'd',
            texto: 'Vizinha do F. O médio já tá em cima: aperta e volta, sem levantar a mão.',
          },
          {
            tecla: ' ',
            texto:
              'O espaço separa uma sequência da outra. Usa o polegar que for mais confortável pra você.',
          },
        ],
      },
      {
        teclas: ['s', 'a'],
        apresenta: [
          {
            tecla: 's',
            texto:
              'O anelar gosta de levar os vizinhos junto. Tenta mexer só ele: aperta e volta pra casa.',
          },
          {
            tecla: 'a',
            texto:
              'O mindinho é o mais fraquinho, e o A aparece em quase toda palavra. Aperta de leve e volta.',
          },
        ],
      },
    ],
  },

  jklc: {
    duplas: [
      {
        teclas: ['j', 'k'],
        apresenta: [
          {
            tecla: 'j',
            texto:
              'A outra do risquinho. O indicador da mão direita já mora em cima dela: aperta e volta.',
          },
          {
            tecla: 'k',
            texto:
              'Vizinha do J, com o dedo médio. Ela quase não aparece em português, então aqui o treino dela é com exercício, e não com palavra.',
          },
        ],
      },
      {
        teclas: ['l', 'ç'],
        apresenta: [
          {
            tecla: 'l',
            texto: 'O anelar de novo, agora do lado direito. Mexe só ele: aperta e volta pra casa.',
          },
          {
            tecla: 'ç',
            texto:
              'A casa do mindinho direito, coladinha no L. É uma tecla só dela: não precisa de acento nem de Shift.',
          },
        ],
      },
    ],
  },

  // Pares em espelho: o mesmo dedo, uma vez em cada mão (DEC-109)
  integracao: {
    abertura: (etapa) => ({
      titulo: 'Agora as duas mãos jogam juntas',
      itens: [
        'Nenhuma tecla nova: aqui você junta o que já sabe.',
        'Cada dupla é um espelho: o mesmo dedo, uma vez em cada mão. F e J, por exemplo, são os dois indicadores.',
        'Trocar uma mão pela outra é um erro bem comum. Vai devagar que ele some.',
        testesEmDias(etapa),
      ],
    }),
    duplas: [
      { nome: 'Espelho', teclas: ['f', 'j'] },
      { nome: 'Espelho', teclas: ['d', 'k'] },
      { nome: 'Espelho', teclas: ['s', 'l'] },
      { nome: 'Espelho', teclas: ['a', 'ç'] },
    ],
    textoDaPratica: 'Mesmo dedo, mãos diferentes. Pensa no lado antes de apertar.',
    combinacao: { texto: 'Agora as oito teclas da casa se misturam, com as duas mãos no jogo.' },
  },

  gh: {
    duplas: [
      {
        teclas: ['g', 'h'],
        apresenta: [
          {
            tecla: 'g',
            texto:
              'A primeira fora da casa. O indicador esquerdo estica um tiquinho pro lado, aperta o G e volta pro risquinho do F.',
          },
          {
            tecla: 'h',
            texto:
              'A mesma esticadinha, agora com o indicador direito: sai do J, aperta o H e volta pro risquinho.',
          },
        ],
      },
    ],
    // Só com G e H, a combinação repetiria a prática da dupla: o que falta treinar é ir e voltar
    combinacao: {
      teclas: ['f', 'g', 'h', 'j'],
      texto: 'Cada indicador agora cuida de duas teclas: F e G na esquerda, H e J na direita.',
    },
  },

  // A mais comprida, de propósito: um grupo por par de dedos e depois tudo junto (DEC-192)
  linha_central: {
    abertura: (etapa) => ({
      titulo: 'Esse é o chefão \u{1F44A}',
      itens: [
        'Nenhuma tecla nova: é a linha central inteira, do A ao Ç.',
        testesEmDias(etapa),
        `A precisão mínima do teste é ${formatarPrecisao(etapa.precisaoMin)}, e agora a velocidade conta: ${formatarPpm(etapa.metaPpm)}.`,
        'Teste feito com ajuda não vale. Por isso o teclado já não aparece nesta aula. Travou? Aqui e no treino dá pra pedir ajuda à vontade.',
      ],
    }),
    duplas: [
      { nome: 'Indicadores', teclas: ['f', 'g', 'h', 'j'] },
      { nome: 'Médios', teclas: ['d', 'k'] },
      { nome: 'Anelares', teclas: ['s', 'l'] },
      { nome: 'Mindinhos', teclas: ['a', 'ç'] },
    ],
    textoDaPratica: 'Sem teclado na tela. Vai no ritmo em que dá pra acertar.',
    combinacao: { texto: 'As dez teclas da linha central, misturadas.' },
    ajuda: 3,
  },
}

/** "Pra dominar o módulo: 3 testes aprovados, em 3 dias diferentes. ..." */
function testesEmDias({ sessoesNecessarias: testes, diasNecessarios: dias }: Etapa): string {
  return `Pra dominar o módulo: ${testes} testes aprovados, em ${dias} dias diferentes. Voltar outro dia ajuda a fixar.`
}

/** Um pedaço da aula: uma tela de apresentação ou uma prática curta. */
export type ParteDaAula =
  | { tipo: 'abertura' }
  | { tipo: 'apresentacao'; dupla: number; tecla: TeclaApresentada }
  | { tipo: 'aquisicao'; dupla: number; teclas: readonly string[] }
  | { tipo: 'combinacao'; teclas: readonly string[] }
  | { tipo: 'palavras'; teclas: readonly string[] }

/** O passo do módulo (posição em PASSOS_DO_MODULO) em que cada parte acontece. */
export const PASSO_DA_PARTE: Readonly<Record<ParteDaAula['tipo'], number>> = {
  abertura: 0,
  apresentacao: 0,
  aquisicao: 1,
  combinacao: 2,
  palavras: 3,
}

/** A aula em ordem: a abertura, se tiver, cada dupla (apresentações e prática), todas juntas e palavras reais. */
export function partesDaAula(aula: Aula): ParteDaAula[] {
  const todas = aula.duplas.flatMap((dupla) => dupla.teclas)
  return [
    ...(aula.abertura ? [{ tipo: 'abertura' } as const] : []),
    ...aula.duplas.flatMap(({ apresenta = [], teclas }, dupla): ParteDaAula[] => [
      ...apresenta.map((tecla): ParteDaAula => ({ tipo: 'apresentacao', dupla, tecla })),
      { tipo: 'aquisicao', dupla, teclas },
    ]),
    { tipo: 'combinacao', teclas: aula.combinacao?.teclas ?? todas },
    { tipo: 'palavras', teclas: todas },
  ]
}

/** A dupla já foi praticada? (O "feito" verde no topo da aula.) */
export function duplaFeita(
  partes: readonly ParteDaAula[],
  dupla: number,
  partesFeitas: number,
): boolean {
  const pratica = partes.findIndex((parte) => parte.tipo === 'aquisicao' && parte.dupla === dupla)
  return pratica !== -1 && partesFeitas > pratica
}
