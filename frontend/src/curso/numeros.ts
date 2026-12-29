// Os números da digitação. No treino e na recuperação, uma linha que muda a cada tecla. No teste e
// na revisão, quatro cartões, cada um com a sua meta e se passou, e a frase do que deu certo.
import type { Etapa } from '@/api/etapas'
import {
  formatarPpm,
  formatarPrecisao,
  formatarPrecisaoExata,
  formatarTempo,
  formatarTravadas,
} from '@/formatos'
import {
  analisarSessao,
  metaPpmDaRevisao,
  type ConfigMotor,
  type ContextoMotor,
  type DadosSessao,
  type Evento,
  type Motivo,
  type ResultadoRevisao,
  type ResultadoSessao,
} from '@/motor'

/** Antes disso o PPM ainda pula demais para dizer alguma coisa. */
const MIN_CARACTERES_PPM = 10

/**
 * "14 PPM · 96% · 1:42", atualizado a cada tecla.
 * @param semPpm na Memória dos dedos, a velocidade não diz nada: o tempo é de lembrar
 */
export function numerosAoVivo(
  ctx: ContextoMotor,
  eventos: readonly Evento[],
  semPpm = false,
): string {
  const dados = analisarSessao(ctx, eventos)
  return [
    ...(semPpm ? [] : [dados.caracteres >= MIN_CARACTERES_PPM ? formatarPpm(dados.ppm) : '— PPM']),
    eventos.length > 0 ? formatarPrecisao(dados.precisao) : '—%',
    formatarTempo(dados.duracaoMs),
  ].join(' · ')
}

export interface NumeroDoTeste {
  nome: string
  valor: string
  /** "meta 96%". null = o módulo não cobra (velocidade nos módulos 1 a 4: RN09). */
  meta: string | null
  passou: boolean
  /** Como entra na frase do que deu certo: "tamanho (158 caracteres)". */
  naFrase: string
}

export function numerosDoTeste(
  resultado: ResultadoSessao,
  etapa: Etapa,
  config: ConfigMotor,
): NumeroDoTeste[] {
  return numeros(resultado, {
    precisao: etapa.precisaoMin,
    ppm: etapa.metaPpm,
    travadas: config.MAX_HESITACAO,
    caracteres: config.MIN_CARACTERES_TESTE,
  })
}

/** Os números da revisão: metas mais leves, e travada não reprova (doc 01, seção 9). */
export function numerosDaRevisao(
  resultado: ResultadoRevisao,
  etapa: Etapa,
  ctx: ContextoMotor,
): NumeroDoTeste[] {
  return numeros(resultado, {
    precisao: ctx.config.PRECISAO_REVISAO,
    ppm: metaPpmDaRevisao(ctx, etapa),
    travadas: null,
    caracteres: ctx.config.MIN_CARACTERES_REVISAO,
  })
}

/** ppm 0 e travadas null = não cobra. */
interface Metas {
  precisao: number
  ppm: number
  travadas: number | null
  caracteres: number
}

function numeros(resultado: DadosSessao & { motivos: Motivo[] }, metas: Metas): NumeroDoTeste[] {
  // Quem decide é o motor: aqui só se pergunta se ele reclamou daquele número
  const passou = (tipo: Motivo['tipo']) => !resultado.motivos.some((m) => m.tipo === tipo)
  const precisao = formatarPrecisaoExata(resultado.precisao)
  const ppm = formatarPpm(metas.ppm > 0 ? Math.floor(resultado.ppm) : resultado.ppm)
  const travadas = formatarTravadas(resultado.taxaHesitacao)
  return [
    {
      nome: 'Precisão',
      valor: precisao,
      meta: `meta ${formatarPrecisaoExata(metas.precisao)}`,
      passou: passou('precisao'),
      naFrase: `precisão (${precisao})`,
    },
    {
      nome: 'Velocidade',
      valor: ppm,
      meta: metas.ppm > 0 ? `meta ${formatarPpm(metas.ppm)}` : null,
      passou: passou('velocidade'),
      naFrase: `velocidade (${ppm})`,
    },
    {
      nome: 'Travadas',
      valor: travadas,
      meta: metas.travadas === null ? null : `máx. ${formatarPrecisaoExata(metas.travadas)}`,
      passou: passou('travadas'),
      naFrase: `travadas (${travadas})`,
    },
    {
      nome: 'Caracteres',
      valor: String(resultado.caracteres),
      meta: `mín. ${metas.caracteres}`,
      passou: passou('teste_curto'),
      naFrase: `tamanho (${resultado.caracteres} caracteres)`,
    },
  ]
}

/** "Tamanho (158 caracteres) e travadas (6%) passaram de boa". null = nada passou. */
export function fraseDoQuePassou(numeros: readonly NumeroDoTeste[]): string | null {
  const certos = numeros.filter((numero) => numero.meta !== null && numero.passou)
  if (certos.length === 0) return null
  const partes = certos.map((numero) => numero.naFrase)
  const ultima = partes.pop()
  const frase = partes.length > 0 ? `${partes.join(', ')} e ${ultima}` : `${ultima}`
  const plural = certos.length > 1 || certos[0]?.nome === 'Travadas'
  return `${frase.charAt(0).toUpperCase()}${frase.slice(1)} ${plural ? 'passaram' : 'passou'} de boa`
}
