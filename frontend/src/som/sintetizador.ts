// Os barulhinhos do treino, feitos na hora pelo navegador (Web Audio). Sem arquivo de som: não
// há o que baixar nem licença para cuidar, e o som sai no mesmo instante da tecla.

export type Barulho = 'tecla' | 'erro' | 'batida'

/** Como é cada um. Curtos: quem digita rápido aperta outra tecla em 100 ms. */
const RECEITAS: Record<
  Barulho,
  { onda: OscillatorType; de: number; ate: number; segundos: number; forca: number }
> = {
  // Um "toc" que cai de tom depressa, como uma tecla batendo no fundo
  tecla: { onda: 'triangle', de: 420, ate: 140, segundos: 0.04, forca: 0.5 },
  // Grave e um pouco mais comprido: dá para saber que errou sem olhar
  erro: { onda: 'square', de: 165, ate: 110, segundos: 0.13, forca: 0.22 },
  // O tique do metrônomo: agudo, para não se confundir com a tecla
  batida: { onda: 'sine', de: 980, ate: 780, segundos: 0.05, forca: 0.35 },
}

/** O exponentialRamp do Web Audio não aceita chegar no zero. */
const QUASE_NADA = 0.0001

let audio: AudioContext | null = null

/**
 * Toca um barulho. O navegador só deixa sair som depois que a pessoa mexe na página, e aqui é
 * sempre uma tecla ou um clique dela. Sem Web Audio, fica mudo e o treino segue.
 * @param volume de 0 a 100
 */
export function tocar(barulho: Barulho, volume: number) {
  if (volume <= 0 || typeof AudioContext === 'undefined') return
  try {
    audio ??= new AudioContext()
    if (audio.state !== 'running') void audio.resume().catch(() => {})
    const { onda, de, ate, segundos, forca } = RECEITAS[barulho]
    const inicio = audio.currentTime
    const fim = inicio + segundos

    const oscilador = audio.createOscillator()
    oscilador.type = onda
    oscilador.frequency.setValueAtTime(de, inicio)
    oscilador.frequency.exponentialRampToValueAtTime(ate, fim)

    // O ouvido percebe volume em proporção: ao quadrado, o 50 da barra soa como metade
    const ganho = audio.createGain()
    ganho.gain.setValueAtTime(forca * (volume / 100) ** 2, inicio)
    ganho.gain.exponentialRampToValueAtTime(QUASE_NADA, fim)

    oscilador.connect(ganho).connect(audio.destination)
    oscilador.start(inicio)
    oscilador.stop(fim)
  } catch {
    // Sem placa de som, por exemplo: o treino não pode parar por causa de um barulhinho
  }
}
