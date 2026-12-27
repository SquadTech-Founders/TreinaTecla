// A configuração do Chart.js para os dois gráficos da tela Progresso: uma linha por dia treinado, a
// meta tracejada e uma linha em pé onde cada módulo começou.
//
// Só entram as peças que o gráfico usa, para o navegador baixar menos.
import {
  CategoryScale,
  Chart,
  LinearScale,
  LineController,
  LineElement,
  PointElement,
  Tooltip,
  type ChartConfiguration,
  type Plugin,
} from 'chart.js'

Chart.register(CategoryScale, LinearScale, LineController, LineElement, PointElement, Tooltip)
export { Chart }

/** Acima disso, as bolinhas viram um borrão: fica só a linha. */
const MAXIMO_DE_BOLINHAS = 40
/** Altura de cada fileira de nomes de módulo, em cima do gráfico. */
const FILEIRA = 16
/** Nomes mais perto que isso ficam em fileiras diferentes. */
const DISTANCIA_MINIMA = 34

export interface DadosDoGrafico {
  /** Os dias, já no formato da tela ("26/12"). */
  rotulos: readonly string[]
  valores: readonly number[]
  /** O valor como aparece ao passar o mouse: "96,1%". */
  textos: readonly string[]
  /** null = o módulo não cobra. */
  meta: number | null
  /** posicao: qual dos rótulos. */
  marcos: readonly { posicao: number; texto: string }[]
  eixo: { minimo: number; maximo: number; sufixo: string }
}

/** O canvas não entende var(--roxo): as cores chegam já lidas do tema. */
export interface CoresDoGrafico {
  linha: string
  meta: string
  marco: string
  texto: string
  grade: string
  fonte: string
}

export function montarGrafico(
  dados: DadosDoGrafico,
  cores: CoresDoGrafico,
): ChartConfiguration<'line', number[], string> {
  const fonte = { family: cores.fonte, size: 12 }
  return {
    type: 'line',
    data: {
      labels: [...dados.rotulos],
      datasets: [
        {
          data: [...dados.valores],
          borderColor: cores.linha,
          backgroundColor: cores.linha,
          borderWidth: 3,
          pointRadius: dados.rotulos.length > MAXIMO_DE_BOLINHAS ? 0 : 3,
          pointHitRadius: 12,
        },
      ],
    },
    options: {
      animation: false,
      maintainAspectRatio: false,
      layout: { padding: { top: 2 * FILEIRA + 6, right: 12 } },
      interaction: { mode: 'index', intersect: false },
      scales: {
        x: {
          // Um dia só fica no meio, e não colado no canto
          offset: dados.rotulos.length === 1,
          grid: { display: false },
          border: { color: cores.grade },
          ticks: { color: cores.texto, font: fonte, maxRotation: 0, autoSkipPadding: 16 },
        },
        y: {
          min: dados.eixo.minimo,
          max: dados.eixo.maximo,
          grid: { color: cores.grade },
          border: { display: false },
          ticks: {
            color: cores.texto,
            font: fonte,
            maxTicksLimit: 6,
            precision: 0,
            callback: (valor) => `${valor}${dados.eixo.sufixo}`,
          },
        },
      },
      plugins: {
        tooltip: {
          displayColors: false,
          titleFont: fonte,
          bodyFont: fonte,
          callbacks: { label: ({ dataIndex }) => dados.textos[dataIndex] ?? '' },
        },
      },
    },
    plugins: [linhasDeFundo(dados, cores)],
  }
}

/** A meta e o começo de cada módulo, atrás da linha do aluno. */
function linhasDeFundo({ meta, marcos }: DadosDoGrafico, cores: CoresDoGrafico): Plugin<'line'> {
  return {
    id: 'linhas-de-fundo',
    beforeDatasetsDraw({ ctx, chartArea, scales }) {
      const { left, right, top, bottom } = chartArea
      const riscar = (cor: string, de: [number, number], ate: [number, number]) => {
        ctx.strokeStyle = cor
        ctx.beginPath()
        ctx.moveTo(...de)
        ctx.lineTo(...ate)
        ctx.stroke()
      }
      ctx.save()
      ctx.lineWidth = 1.5
      ctx.setLineDash([5, 5])
      if (meta !== null) {
        const y = scales.y!.getPixelForValue(meta)
        riscar(cores.meta, [left, y], [right, y])
      }
      ctx.fillStyle = cores.marco
      ctx.font = `700 12px ${cores.fonte}`
      ctx.textAlign = 'center'
      const nomes = fileirasDosMarcos(marcos.map((m) => scales.x!.getPixelForValue(m.posicao)))
      for (const [i, { x, fileira }] of nomes.entries()) {
        const base = top - 9 - fileira * FILEIRA
        riscar(cores.marco, [x, base + 4], [x, bottom])
        ctx.fillText(marcos[i]!.texto, x, base)
      }
      ctx.restore()
    },
  }
}

/** Nome colado no anterior sobe uma fileira, para um não escrever em cima do outro. */
export function fileirasDosMarcos(posicoes: readonly number[]): { x: number; fileira: number }[] {
  let fileira = 0
  return posicoes.map((x, i) => {
    const anterior = posicoes[i - 1]
    const perto = anterior !== undefined && x - anterior < DISTANCIA_MINIMA
    fileira = perto ? 1 - fileira : 0
    return { x, fileira }
  })
}
