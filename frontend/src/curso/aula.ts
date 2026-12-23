// A aula de cada módulo: apresentação, aquisição, combinação e palavras reais (doc 01,
// seção 7, passos 1 a 4). O treino e o teste (passos 5 e 6) são telas próprias.
//
// As teclas entram de duas em duas (DEC-109): apresenta a dupla, pratica só com ela e
// segue. No fim, junta todas e fecha com palavras de verdade. A aula não tem nota e não
// entra nas médias do motor: com duas teclas na tela, acertar é fácil demais para contar.
//
// Módulo sem aula aqui ainda não abre (P05: nenhuma tecla sem orientação). Para abrir o
// próximo (H12b), é só escrever a aula dele.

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

/** Uma dupla de teclas novas. */
export interface Dupla {
  /** As teclas da dupla, as que a prática repete. */
  teclas: readonly string[]
  /** O que é apresentado antes da prática (o espaço entra junto da primeira dupla). */
  apresenta: readonly TeclaApresentada[]
}

export interface Aula {
  duplas: readonly Dupla[]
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
}

/** Um pedaço da aula: uma tela de apresentação ou uma prática curta. */
export type ParteDaAula =
  | { tipo: 'apresentacao'; dupla: number; tecla: TeclaApresentada }
  | { tipo: 'aquisicao'; dupla: number; teclas: readonly string[] }
  | { tipo: 'combinacao'; teclas: readonly string[] }
  | { tipo: 'palavras'; teclas: readonly string[] }

/** O passo do módulo (posição em PASSOS_DO_MODULO) em que cada parte acontece. */
export const PASSO_DA_PARTE: Readonly<Record<ParteDaAula['tipo'], number>> = {
  apresentacao: 0,
  aquisicao: 1,
  combinacao: 2,
  palavras: 3,
}

/** A aula em ordem: cada dupla (apresentações e prática), todas juntas e palavras reais. */
export function partesDaAula(aula: Aula): ParteDaAula[] {
  const todas = aula.duplas.flatMap((dupla) => dupla.teclas)
  return [
    ...aula.duplas.flatMap(({ apresenta, teclas }, dupla): ParteDaAula[] => [
      ...apresenta.map((tecla): ParteDaAula => ({ tipo: 'apresentacao', dupla, tecla })),
      { tipo: 'aquisicao', dupla, teclas },
    ]),
    { tipo: 'combinacao', teclas: todas },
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
