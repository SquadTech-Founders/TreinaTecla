// O mapa de calor em português: o nome, a cor e a explicação de cada estado, e a dica da tecla
// escolhida. Quem decide o estado é o motor (classificarTecla).
import type { Etapa } from '@/api/etapas'
import { formatarPrecisao } from '@/formatos'
import {
  classificarTecla,
  nomeTecla,
  ritmoDaTecla,
  type ContextoMotor,
  type EstadoAluno,
  type EstadoTecla,
} from '@/motor'
import type { AulaSalva } from '@/progresso/formato'
import { indiceDaVez } from './modulos'

/** Na ordem da legenda: do começo até dominar. */
export const ESTADOS: readonly {
  estado: EstadoTecla
  nome: string
  /** O nome curto, como aparece na legenda. */
  legenda: string
  explicacao: string
}[] = [
  {
    estado: 'aquisicao',
    nome: 'Aquisição',
    legenda: 'Aquisição',
    explicacao: 'ainda aprendendo',
  },
  {
    estado: 'desenvolvimento',
    nome: 'Em desenvolvimento',
    legenda: 'Desenvolvimento',
    explicacao: 'acerta, mas pensa',
  },
  { estado: 'estavel', nome: 'Estável', legenda: 'Estável', explicacao: 'tá no jeito' },
  {
    estado: 'consolidada',
    nome: 'Consolidada',
    legenda: 'Consolidada',
    explicacao: 'passou nas revisões',
  },
  {
    estado: 'recuperacao',
    nome: 'Em recuperação',
    legenda: 'Em recuperação',
    explicacao: 'deu uma enferrujada',
  },
]

/** A cor de cada estado. O valor está em identidade.css. */
export const COR_DO_ESTADO: Readonly<Record<EstadoTecla, string>> = {
  aquisicao: 'var(--erro)',
  desenvolvimento: 'var(--aviso)',
  estavel: 'var(--info)',
  consolidada: 'var(--sucesso)',
  recuperacao: 'var(--laranja)',
}

export function nomeDoEstado(estado: EstadoTecla): string {
  return ESTADOS.find((item) => item.estado === estado)!.nome
}

/**
 * Até qual módulo as teclas já foram ensinadas. O módulo da vez só conta depois da aula dele:
 * antes disso, o mapa não cobra nem treina uma tecla que ninguém apresentou (P05). -1 = nenhuma.
 */
export function indiceEnsinado(
  etapas: readonly Etapa[],
  aluno: EstadoAluno,
  aulas: Readonly<Record<string, AulaSalva>>,
): number {
  const daVez = indiceDaVez(etapas, aluno)
  return aulas[etapas[daVez]?.id ?? '']?.concluida ? daVez : daVez - 1
}

function ehLenta(ctx: ContextoMotor, ritmo: number | null): ritmo is number {
  return ritmo !== null && ritmo > ctx.config.FATOR_LENTIDAO
}

const umaCasa = new Intl.NumberFormat('pt-BR', { maximumFractionDigits: 1 })

/** "no ritmo" ou "1,6x mais lenta" que as outras. */
export function ritmoEmTexto(ctx: ContextoMotor, ritmo: number | null): string {
  if (ritmo === null) return '—'
  if (!ehLenta(ctx, ritmo)) return 'no ritmo'
  return `${umaCasa.format(ritmo)}x mais lenta`
}

/** Por que a tecla está nesse estado, e o que falta para ela melhorar. */
export function dicaDaTecla(ctx: ContextoMotor, aluno: EstadoAluno, tecla: string): string {
  const c = ctx.config
  const u = aluno.unidades[tecla]
  const nome = nomeTecla(tecla)
  const lenta = ehLenta(ctx, ritmoDaTecla(aluno, tecla))
  const faltaPratica = !u || u.tentativas < c.MIN_TENTATIVAS_TECLA

  switch (classificarTecla(ctx, aluno, tecla)) {
    case 'aquisicao':
      if (!u) return `Você ainda não treinou o ${nome}. É normal começar por aqui.`
      if (u.precisao >= c.PRECISAO_AQUISICAO) {
        return `Tá indo bem! Falta só prática: a cor pode mudar a partir de ${c.MIN_TENTATIVAS_TECLA} tentativas.`
      }
      return faltaPratica
        ? `Ainda aprendendo: tem pouca prática e a precisão tá abaixo de ${formatarPrecisao(c.PRECISAO_AQUISICAO)}.`
        : `A precisão ainda tá abaixo de ${formatarPrecisao(c.PRECISAO_AQUISICAO)}. Vai com calma: primeiro acerta, depois corre.`
    case 'desenvolvimento': {
      const meta = formatarPrecisao(c.PRECISAO_POR_TECLA)
      if (u!.precisao >= c.PRECISAO_POR_TECLA) {
        return 'Você acerta, mas ainda pensa antes. Mais umas rodadas e vai.'
      }
      return lenta
        ? `Falta a precisão chegar em ${meta}, e o dedo ainda pensa antes de ir.`
        : `Quase estável: falta a precisão chegar em ${meta}.`
    }
    case 'estavel':
      return 'Tá no jeito. Falta só provar nas revisões que fica.'
    case 'consolidada':
      return 'Passou nas revisões e continua firme. Nada pra fazer aqui.'
    case 'recuperacao':
      return lenta
        ? 'Já foi firme, mas ficou mais lenta que as outras. Umas rodadas trazem ela de volta.'
        : `Já foi firme, mas a precisão caiu pra menos de ${formatarPrecisao(c.PRECISAO_RECUPERACAO)}. Umas rodadas trazem ela de volta.`
  }
}
