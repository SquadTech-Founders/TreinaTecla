// Simulação de um aluno fictício usando o motor (doc 02, seção 11).
//
// É a mesma simulação do exemplo.js de referência: mesmo aluno, mesma semente,
// mesma rotina. Foi com ela que os 3 achados apareceram, e os testes de
// simulacao.spec.ts conferem que o motor em TypeScript chega aos mesmos números.
//
// O aluno é um modelo simples: cada tecla fica mais rápida e erra menos conforme
// é praticada (melhora rápido no começo e depois achata). Ele treina de segunda a
// sexta. Por dia: revisões vencidas e depois 2 rodadas de treino → teste.
// Limitação: ele NÃO esquece, então passa em todas as revisões.

import type {
  Aleatorio,
  ContextoMotor,
  Dia,
  EstadoAluno,
  Evento,
  ResultadoRevisao,
  ResultadoSessao,
} from '../tipos'
import { nivelDeAjuda } from '../ajuda'
import { criarEstado, teclasAte } from '../estado'
import { gerarExercicio, gerarTeste } from '../gerador'
import { registrarRevisao, registrarSessao, revisoesPendentes } from '../progressao'
import { somarDias } from '../util'
import { comSemente, PALAVRAS_EXEMPLO } from './dados'

/** Aluno fictício: devolve os eventos de teclado de quem digita o texto. */
export function criarAlunoFicticio(rng: Aleatorio) {
  const pratica = new Map<string, number>() // quantas vezes já digitou cada letra
  const vizinhas = 'asdfghjklç' // o erro cai numa tecla da linha central
  return {
    digitar(texto: string): Evento[] {
      const eventos: Evento[] = []
      let t = 0
      for (const letra of texto) {
        const n = (pratica.get(letra) ?? 0) + 1
        pratica.set(letra, n)
        const probErro = 0.2 * Math.exp(-n / 120) + 0.008
        let intervalo = (230 + 900 * Math.exp(-n / 250)) * (0.8 + 0.4 * rng())
        if (rng() < 0.15 * Math.exp(-n / 300) + 0.02) intervalo *= 2.5 // travou
        t += Math.round(intervalo)
        if (rng() < probErro) {
          let errada = vizinhas.charAt(Math.floor(rng() * vizinhas.length))
          if (errada === letra) errada = 'x'
          eventos.push({ esperado: letra, digitado: errada, t })
          t += Math.round(300 + 300 * rng())
        }
        eventos.push({ esperado: letra, digitado: letra, t })
      }
      return eventos
    },
  }
}

/** Uma linha do "diário" da simulação: um teste ou uma revisão. */
export type Registro =
  | {
      tipo: 'teste'
      dia: Dia
      /** Nível de ajuda na hora do teste (1 e 2 = teclado visível = usouAjuda). */
      nivelAjuda: number
      itensMotor: number
      resultado: ResultadoSessao
    }
  | { tipo: 'revisao'; dia: Dia; resultado: ResultadoRevisao }

export interface Simulacao {
  estado: EstadoAluno
  registros: Registro[]
  /** Dia em que a linha central inteira ficou dominada (null = não chegou lá). */
  fimDaLinhaCentral: Dia | null
}

export function simular(
  ctx: ContextoMotor,
  { inicio = '2026-12-07', dias = 150, semente = 42, palavras = PALAVRAS_EXEMPLO } = {},
): Simulacao {
  const rng = comSemente(semente)
  const aluno = criarAlunoFicticio(rng)
  let estado = criarEstado()
  const registros: Registro[] = []
  let fimDaLinhaCentral: Dia | null = null

  let dia = inicio // 2026-12-07 é uma segunda-feira
  for (let d = 0; d < dias; d++, dia = somarDias(dia, 1)) {
    const diaDaSemana = new Date(`${dia}T00:00:00Z`).getUTCDay()
    if (diaDaSemana === 0 || diaDaSemana === 6) continue // fim de semana: descanso

    // 1) Revisões vencidas, antes do conteúdo novo (RN19)
    for (const pendente of revisoesPendentes(ctx, estado, dia)) {
      const teclas = teclasAte(ctx, pendente.indice)
      const exercicio = gerarExercicio(ctx, estado, palavras, { teclas, quantidade: 25, rng })
      const eventos = aluno.digitar(exercicio.texto)
      const revisao = registrarRevisao(ctx, estado, pendente.indice, eventos, dia)
      estado = revisao.estado
      registros.push({ tipo: 'revisao', dia, resultado: revisao.resultado })
    }

    // 2) Duas rodadas de treino → teste
    for (let rodada = 0; rodada < 2 && estado.etapaAtual < ctx.etapas.length; rodada++) {
      const treino = gerarExercicio(ctx, estado, palavras, { quantidade: 50, rng })
      estado = registrarSessao(ctx, estado, aluno.digitar(treino.texto), dia, {
        tipo: 'treino',
      }).estado

      const nivel = nivelDeAjuda(ctx, estado)
      const evitar = treino.itens.map((item) => item.texto)
      const teste = gerarTeste(ctx, estado, palavras, { quantidade: 30, rng, evitar })
      const eventos = aluno.digitar(teste.texto)
      const sessao = registrarSessao(ctx, estado, eventos, dia, { usouAjuda: nivel <= 2 })
      estado = sessao.estado
      registros.push({
        tipo: 'teste',
        dia,
        nivelAjuda: nivel,
        itensMotor: teste.itens.filter((item) => item.tipo === 'motor').length,
        resultado: sessao.resultado,
      })

      if (estado.etapaAtual === ctx.etapas.length && !fimDaLinhaCentral) fimDaLinhaCentral = dia
    }
  }
  return { estado, registros, fimDaLinhaCentral }
}

/** Em quantos dias diferentes o aluno fez teste no módulo (o tempo que ele ficou ali). */
export function diasNoModulo(simulacao: Simulacao, etapaId: string): number {
  const dias = simulacao.registros
    .filter((r) => r.tipo === 'teste' && r.resultado.etapaId === etapaId)
    .map((r) => r.dia)
  return new Set(dias).size
}
