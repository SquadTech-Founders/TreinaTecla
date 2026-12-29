// Como os números e os nomes aparecem na tela (padrão brasileiro).
import { nomeTecla, type Dia, type NivelAjuda } from '@/motor'

const porcentagem = new Intl.NumberFormat('pt-BR', { style: 'percent', maximumFractionDigits: 0 })
const umaCasa = new Intl.NumberFormat('pt-BR', { style: 'percent', maximumFractionDigits: 1 })
const umaCasaDecimal = new Intl.NumberFormat('pt-BR', {
  minimumFractionDigits: 1,
  maximumFractionDigits: 1,
})
const inteiro = new Intl.NumberFormat('pt-BR', { maximumFractionDigits: 0 })

/** 0.964 → "96%" */
export function formatarPrecisao(precisao: number): string {
  return porcentagem.format(precisao)
}

/**
 * 0.9527 → "95,2%". Arredonda para baixo: com 95,96%, a tela não pode dizer "96%" para quem
 * reprovou porque a meta é 96%.
 */
export function formatarPrecisaoExata(precisao: number): string {
  // O 1e-9 corrige contas como 0.29 * 1000 = 289.99999999999994
  return umaCasa.format(Math.floor(precisao * 1000 + 1e-9) / 1000)
}

/**
 * 0.0804 → "8,1%". Arredonda para cima, porque travada tem máximo: com 8,04%, a tela não
 * pode dizer "8%" para quem reprovou porque o máximo é 8%.
 */
export function formatarTravadas(taxa: number): string {
  // O max evita o "-0%" de quem não travou nenhuma vez
  return umaCasa.format(Math.max(0, Math.ceil(taxa * 1000 - 1e-9)) / 1000)
}

/** 13.6 → "14 PPM" */
export function formatarPpm(ppm: number): string {
  return `${inteiro.format(ppm)} PPM`
}

/** 419.6 → "420 ms" */
export function formatarMs(ms: number): string {
  return `${inteiro.format(ms)} ms`
}

/** 102000 → "1:42" */
export function formatarTempo(ms: number): string {
  const segundos = Math.round(ms / 1000)
  return `${Math.floor(segundos / 60)}:${String(segundos % 60).padStart(2, '0')}`
}

/** 8100000 → "2h 15min". Só minutos inteiros, como na meta do dia. */
export function formatarHoras(ms: number): string {
  const minutos = Math.floor(ms / 60_000)
  const horas = Math.floor(minutos / 60)
  if (horas === 0) return `${minutos} min`
  const resto = minutos % 60
  return resto === 0 ? `${inteiro.format(horas)}h` : `${inteiro.format(horas)}h ${resto}min`
}

/** Quanto um link vale: 30 → "30 minutos", 1440 → "24 horas" */
export function formatarPrazo(minutos: number): string {
  if (minutos >= 60 && minutos % 60 === 0) {
    const horas = minutos / 60
    return horas === 1 ? '1 hora' : `${horas} horas`
  }
  return minutos === 1 ? '1 minuto' : `${minutos} minutos`
}

/** 1 → "1 treino", 14 → "14 treinos" */
export function formatarTreinos(quantos: number): string {
  return quantos === 1 ? '1 treino' : `${inteiro.format(quantos)} treinos`
}

/** 1240 → "1.240" */
export function formatarNumero(numero: number): string {
  return inteiro.format(numero)
}

/** 1 → "1 ponto", 1240 → "1.240 pontos" */
export function formatarPontos(quantos: number): string {
  return quantos === 1 ? '1 ponto' : `${inteiro.format(quantos)} pontos`
}

/** 612 → "0,6s" */
export function formatarSegundos(ms: number): string {
  return `${umaCasaDecimal.format(ms / 1000)}s`
}

/** 1 → "1 dia", 4 → "4 dias" */
export function formatarDias(quantos: number): string {
  return quantos === 1 ? '1 dia' : `${inteiro.format(quantos)} dias`
}

/** "ana" → "A", para o círculo do perfil. Um emoji não vira meio emoji: quebra em letras inteiras. */
export function inicialDoNome(nome: string): string {
  return ([...nome][0] ?? '').toLocaleUpperCase('pt-BR')
}

/** '2026-12-28' → "28/12" */
export function formatarDia(dia: Dia): string {
  const [, mes, diaDoMes] = dia.split('-')
  return `${diaDoMes}/${mes}`
}

const diaDaSemana = new Intl.DateTimeFormat('pt-BR', { weekday: 'long', timeZone: 'UTC' })

/** '2026-12-31' → "quinta" */
export function formatarDiaDaSemana(dia: Dia): string {
  return diaDaSemana.format(new Date(`${dia}T00:00:00Z`)).replace('-feira', '')
}

/** ['f', 'j', 'g'] → "F, J e G" */
export function listarTeclas(teclas: readonly string[]): string {
  const nomes = teclas.map(nomeTecla)
  const ultima = nomes.pop() ?? ''
  return nomes.length > 0 ? `${nomes.join(', ')} e ${ultima}` : ultima
}

/** O nível de ajuda no selo do treino e do teste: "Ajuda: completa (nível 1)". */
export const NOME_DA_AJUDA: Readonly<Record<NivelAjuda, string>> = {
  1: 'completa (nível 1)',
  2: 'parcial (nível 2)',
  3: 'sob demanda (nível 3)',
  4: 'mínima (nível 4)',
  5: 'só o texto (nível 5)',
}
