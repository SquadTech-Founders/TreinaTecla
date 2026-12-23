// Os quatro números do teste, cada um com a sua meta e se passou. A tela de resultado mostra
// os cartões e, para quem não passou, a frase do que deu certo.
import type { Etapa } from '@/api/etapas'
import { formatarPpm, formatarPrecisaoExata, formatarTravadas } from '@/formatos'
import type { ConfigMotor, Motivo, ResultadoSessao } from '@/motor'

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
  // Quem decide é o motor: aqui só se pergunta se ele reclamou daquele número
  const passou = (tipo: Motivo['tipo']) => !resultado.motivos.some((m) => m.tipo === tipo)
  const precisao = formatarPrecisaoExata(resultado.precisao)
  const ppm = formatarPpm(etapa.metaPpm > 0 ? Math.floor(resultado.ppm) : resultado.ppm)
  const travadas = formatarTravadas(resultado.taxaHesitacao)
  return [
    {
      nome: 'Precisão',
      valor: precisao,
      meta: `meta ${formatarPrecisaoExata(etapa.precisaoMin)}`,
      passou: passou('precisao'),
      naFrase: `precisão (${precisao})`,
    },
    {
      nome: 'Velocidade',
      valor: ppm,
      meta: etapa.metaPpm > 0 ? `meta ${formatarPpm(etapa.metaPpm)}` : null,
      passou: passou('velocidade'),
      naFrase: `velocidade (${ppm})`,
    },
    {
      nome: 'Travadas',
      valor: travadas,
      meta: `máx. ${formatarPrecisaoExata(config.MAX_HESITACAO)}`,
      passou: passou('travadas'),
      naFrase: `travadas (${travadas})`,
    },
    {
      nome: 'Caracteres',
      valor: String(resultado.caracteres),
      meta: `mín. ${config.MIN_CARACTERES_TESTE}`,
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
