// Como os números da digitação aparecem na tela (padrão brasileiro).

const porcentagem = new Intl.NumberFormat('pt-BR', { style: 'percent', maximumFractionDigits: 0 })
const inteiro = new Intl.NumberFormat('pt-BR', { maximumFractionDigits: 0 })

/** 0.964 → "96%" */
export function formatarPrecisao(precisao: number): string {
  return porcentagem.format(precisao)
}

/** 13.6 → "14 PPM" */
export function formatarPpm(ppm: number): string {
  return `${inteiro.format(ppm)} PPM`
}

/** 102000 → "1:42" */
export function formatarTempo(ms: number): string {
  const segundos = Math.round(ms / 1000)
  return `${Math.floor(segundos / 60)}:${String(segundos % 60).padStart(2, '0')}`
}
