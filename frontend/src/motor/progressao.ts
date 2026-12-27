// Sessão, teste, avanço e revisões (doc 02, seções 7 e 8).
//
// Treino e teste atualizam as médias das teclas, mas só o TESTE aprova
// (DEC-010). O aluno avança quando junta X testes aprovados em Y dias
// diferentes (RN15). O módulo com revisão entra na escada 1-3-7-14-30-60 dias
// e depois na manutenção a cada 90 dias.

import type { Etapa } from '@/api/etapas'
import { analisarSessao } from './analise'
import { classificarTecla } from './dominio'
import { clonarEstado, etapaNoIndice, registroDaEtapa, teclasAte } from './estado'
import { aplicarObservacoes } from './metricas'
import { resumirTeclas, transicoesLentas } from './resultado'
import { somarDias } from './util'
import type { ConfigMotor } from './config'
import type {
  ContextoMotor,
  DadosSessao,
  Dia,
  EstadoAluno,
  Evento,
  Motivo,
  ProgressoEtapa,
  ResultadoRevisao,
  ResultadoSessao,
  Revisao,
  RevisaoPendente,
  TipoSessao,
} from './tipos'

export interface OpcoesSessao {
  /** Padrão: 'teste'. */
  tipo?: TipoSessao
  /** O aluno pediu ajuda ou fez o teste com o teclado visível (doc 02, seção 10). */
  usouAjuda?: boolean
  /**
   * O módulo em que o treino foi feito. Padrão: o atual. Só vale no treino (dá para treinar
   * de novo um módulo já dominado); o teste é sempre do módulo atual.
   */
  indice?: number
  /** Jogo de letras soltas: só a precisão das teclas conta (OpcoesAnalise). */
  letrasSoltas?: boolean
}

/**
 * As teclas liberadas até o módulo que ainda não chegaram na precisão que o teste cobra de
 * cada uma (RN14). Tecla nunca vista também conta.
 */
export function teclasInstaveis(ctx: ContextoMotor, estado: EstadoAluno, indice: number): string[] {
  return teclasAte(ctx, indice).filter(
    (tecla) => (estado.unidades[tecla]?.precisao ?? 0) < ctx.config.PRECISAO_POR_TECLA,
  )
}

/**
 * As teclas que a recuperação mira: as de menor média entre as que o teste ainda reprovaria, da
 * pior para a melhor. O espaço fica de fora porque já separa todos os itens de qualquer treino.
 * Lista vazia = nenhuma tecla fraca, então não há o que recuperar.
 */
export function teclasParaRecuperar(
  ctx: ContextoMotor,
  estado: EstadoAluno,
  indice: number,
): string[] {
  const media = (tecla: string) => estado.unidades[tecla]?.precisao ?? 0
  return teclasInstaveis(ctx, estado, indice)
    .filter((tecla) => tecla !== ' ')
    .sort((a, b) => media(a) - media(b))
    .slice(0, ctx.config.QTD_TECLAS_RECUPERACAO)
}

/** O que faltou para o teste valer. Lista vazia = aprovado. */
export function motivosParaNaoQualificar(
  ctx: ContextoMotor,
  estado: EstadoAluno,
  dados: DadosSessao,
  indiceEtapa: number,
  { usouAjuda = false }: { usouAjuda?: boolean } = {},
): Motivo[] {
  const c = ctx.config
  const etapa = etapaNoIndice(ctx, indiceEtapa)
  const motivos: Motivo[] = []

  if (dados.caracteres < c.MIN_CARACTERES_TESTE) {
    motivos.push({
      tipo: 'teste_curto',
      caracteres: dados.caracteres,
      minimo: c.MIN_CARACTERES_TESTE,
    })
  }
  if (dados.precisao < etapa.precisaoMin) {
    motivos.push({ tipo: 'precisao', precisao: dados.precisao, meta: etapa.precisaoMin })
  }
  // metaPpm 0 = velocidade não é eliminatória (RN09)
  if (etapa.metaPpm > 0 && dados.ppm < etapa.metaPpm) {
    motivos.push({ tipo: 'velocidade', ppm: dados.ppm, meta: etapa.metaPpm })
  }
  if (dados.taxaHesitacao > c.MAX_HESITACAO) {
    motivos.push({ tipo: 'travadas', taxa: dados.taxaHesitacao, maximo: c.MAX_HESITACAO })
  }
  if (etapa.semAjuda && usouAjuda) motivos.push({ tipo: 'usou_ajuda' }) // RN17

  // RN14: cada tecla avaliada precisa estar boa, não só a média
  const instaveis = teclasInstaveis(ctx, estado, indiceEtapa)
  if (instaveis.length) motivos.push({ tipo: 'teclas_instaveis', teclas: instaveis })
  return motivos
}

/**
 * RN15: quanto falta para fechar o módulo, com X testes aprovados em pelo menos Y dias
 * diferentes.
 * @param aprovados um dia por teste aprovado (sessoesQualificadas)
 * @param hoje o dia do aluno (use diaDoAluno)
 */
export function avancoDaEtapa(
  etapa: Etapa,
  aprovados: readonly Dia[],
  hoje: Dia,
): ProgressoEtapa & { fechou: boolean } {
  const diasAprovados = [...new Set(aprovados)].sort()
  const faltamTestes = etapa.sessoesNecessarias - aprovados.length
  const faltamDias = etapa.diasNecessarios - diasAprovados.length
  return {
    testes: aprovados.length,
    testesNecessarios: etapa.sessoesNecessarias,
    dias: diasAprovados.length,
    diasNecessarios: etapa.diasNecessarios,
    diasAprovados,
    // Cada dia que falta já traz pelo menos um teste. Se eles bastam, outro hoje não adianta
    esperaOutroDia: faltamDias > 0 && faltamTestes <= faltamDias && diasAprovados.includes(hoje),
    fechou: faltamTestes <= 0 && faltamDias <= 0,
  }
}

/**
 * Registra uma sessão do módulo atual. Devolve o estado novo e o resultado;
 * o estado que chegou não muda.
 * @param dia o dia do aluno, 'AAAA-MM-DD' (use diaDoAluno)
 */
export function registrarSessao(
  ctx: ContextoMotor,
  estado: EstadoAluno,
  eventos: readonly Evento[],
  dia: Dia,
  { tipo = 'teste', usouAjuda = false, indice: indiceDoTreino, letrasSoltas }: OpcoesSessao = {},
): { estado: EstadoAluno; resultado: ResultadoSessao } {
  const indice = (tipo === 'treino' ? indiceDoTreino : undefined) ?? estado.etapaAtual
  const etapa = ctx.etapas[indice] // undefined = linha central já concluída
  const { observacoes, ...dados } = analisarSessao(ctx, eventos, { letrasSoltas })
  const novo = aplicarObservacoes(ctx, estado, observacoes)
  const detalhes = {
    porTecla: resumirTeclas(ctx, estado, novo, dados, indice),
    transicoesLentas: transicoesLentas(ctx, dados),
    paraRecuperar: teclasParaRecuperar(ctx, novo, indice),
  }

  if (!etapa || tipo === 'treino') {
    // Treino (ou curso concluído): só alimenta as médias das teclas
    const resultado: ResultadoSessao = {
      ...dados,
      ...detalhes,
      etapaId: etapa?.id ?? null,
      tipo,
      qualificou: false,
      motivos: [],
      avancou: false,
      progresso: null,
    }
    return { estado: novo, resultado }
  }

  const motivos = motivosParaNaoQualificar(ctx, novo, dados, indice, { usouAjuda })
  const qualificou = motivos.length === 0
  const registro = registroDaEtapa(novo, etapa.id)
  if (qualificou) registro.sessoesQualificadas.push(dia)

  const { fechou: avancou, ...progresso } = avancoDaEtapa(etapa, registro.sessoesQualificadas, dia)
  if (avancou) dominarEtapaAtual(ctx, novo, etapa, dia)

  const resultado: ResultadoSessao = {
    ...dados,
    ...detalhes,
    etapaId: etapa.id,
    tipo,
    qualificou,
    motivos,
    avancou,
    progresso,
  }
  return { estado: novo, resultado }
}

/**
 * Fecha o módulo atual: dominado, com a primeira revisão marcada (se ele tem) e o próximo aberto.
 * Mexe no estado recebido: use só numa cópia.
 */
function dominarEtapaAtual(ctx: ContextoMotor, estado: EstadoAluno, etapa: Etapa, dia: Dia): void {
  const registro = registroDaEtapa(estado, etapa.id)
  registro.status = 'dominada'
  registro.dominadaEm = dia
  if (etapa.revisar)
    registro.revisao = {
      nivel: 0,
      proxima: somarDias(dia, diasAteRevisao(ctx.config, 0)),
      falhas: 0,
    }
  estado.etapaAtual++
  const proxima = ctx.etapas[estado.etapaAtual]
  if (proxima) registroDaEtapa(estado, proxima.id)
}

/**
 * Fecha o módulo atual se os testes aprovados já bastam. No dia a dia, quem fecha é o próprio
 * teste (registrarSessao); isto é para depois de juntar dois progressos: um teste feito sem conta
 * mais um da conta podem completar o módulo.
 */
export function fecharSeCompletou(ctx: ContextoMotor, estado: EstadoAluno, hoje: Dia): EstadoAluno {
  const etapa = ctx.etapas[estado.etapaAtual]
  const aprovados = etapa && estado.etapas[etapa.id]?.sessoesQualificadas
  if (!etapa || !aprovados || !avancoDaEtapa(etapa, aprovados, hoje).fechou) return estado
  const novo = clonarEstado(estado)
  dominarEtapaAtual(ctx, novo, etapa, hoje)
  return novo
}

/** Revisões vencidas até hoje. A jornada mostra estas antes do conteúdo novo (RN19). */
export function revisoesPendentes(
  ctx: ContextoMotor,
  estado: EstadoAluno,
  hoje: Dia,
): RevisaoPendente[] {
  return ctx.etapas.flatMap((etapa, indice) => {
    const proxima = estado.etapas[etapa.id]?.revisao?.proxima
    return proxima && proxima <= hoje ? [{ indice, etapaId: etapa.id, venceuEm: proxima }] : []
  })
}

/** Em que degrau o aluno está: os que já venceu, menos um por revisão em que não passou. */
export function degrauDaRevisao(revisao: Revisao): number {
  return Math.max(0, revisao.nivel - revisao.falhas)
}

/** A velocidade que a revisão pede, em PPM inteiro (15 PPM com 85% = 13). */
export function metaPpmDaRevisao(ctx: ContextoMotor, etapa: Etapa): number {
  // O 1e-9 corrige contas como 20 * 0.55 = 11.000000000000002
  return Math.ceil(etapa.metaPpm * ctx.config.FRACAO_META_REVISAO - 1e-9)
}

/** O que faltou para passar na revisão. Lista vazia = passou. */
function motivosDaRevisao(ctx: ContextoMotor, etapa: Etapa, dados: DadosSessao): Motivo[] {
  const c = ctx.config
  const metaPpm = metaPpmDaRevisao(ctx, etapa)
  const motivos: Motivo[] = []
  if (dados.caracteres < c.MIN_CARACTERES_REVISAO) {
    motivos.push({
      tipo: 'teste_curto',
      caracteres: dados.caracteres,
      minimo: c.MIN_CARACTERES_REVISAO,
    })
  }
  if (dados.precisao < c.PRECISAO_REVISAO) {
    motivos.push({ tipo: 'precisao', precisao: dados.precisao, meta: c.PRECISAO_REVISAO })
  }
  if (dados.ppm < metaPpm) motivos.push({ tipo: 'velocidade', ppm: dados.ppm, meta: metaPpm })
  return motivos
}

/**
 * Registra a revisão de um módulo. A escada anda um degrau por vez, para cima e para baixo:
 *   passou       sobe um degrau e marca a próxima data;
 *   não passou   desce um degrau, e a revisão continua esperando (a tela pede uma rodada de
 *                treino antes da nova tentativa). Passar depois recupera um degrau: quem falha
 *                uma vez e passa em seguida fica onde estava;
 *   com ajuda    é só prática: as médias das teclas mudam, a escada não.
 * Devolve o estado novo e o resultado.
 */
export function registrarRevisao(
  ctx: ContextoMotor,
  estado: EstadoAluno,
  indiceEtapa: number,
  eventos: readonly Evento[],
  hoje: Dia,
  { usouAjuda = false }: { usouAjuda?: boolean } = {},
): { estado: EstadoAluno; resultado: ResultadoRevisao } {
  const c = ctx.config
  const etapa = etapaNoIndice(ctx, indiceEtapa)
  const { observacoes, ...dados } = analisarSessao(ctx, eventos)
  const novo = aplicarObservacoes(ctx, estado, observacoes)
  const revisao = novo.etapas[etapa.id]?.revisao // na cópia: dá para mexer
  if (!revisao) throw new Error(`O módulo "${etapa.nome}" não tem revisão agendada.`)

  const conta = !usouAjuda && revisao.proxima <= hoje
  const motivos = conta ? motivosDaRevisao(ctx, etapa, dados) : []
  const passou = conta && motivos.length === 0
  const recuperou = passou && revisao.falhas > 0
  const nivelAntes = degrauDaRevisao(revisao)

  if (passou) {
    // As falhas são descontadas da soma, e não do degrau: no primeiro não há de onde cair,
    // então quem falhou nele e passou em seguida revisa de novo amanhã, em vez de subir
    const nivel = Math.max(0, revisao.nivel + 1 - revisao.falhas)
    revisao.nivel = Math.min(nivel, c.INTERVALOS_REVISAO.length)
    revisao.falhas = 0
    revisao.proxima = somarDias(hoje, diasAteRevisao(c, revisao.nivel))
    atualizarConsolidacao(ctx, novo, hoje)
  } else if (conta) {
    revisao.falhas++
  }

  const nivel = degrauDaRevisao(revisao)
  const resultado: ResultadoRevisao = {
    ...dados,
    etapaId: etapa.id,
    conta,
    passou,
    recuperou,
    motivos,
    nivelAntes,
    nivel,
    proxima: revisao.proxima,
    emManutencao: nivel >= c.INTERVALOS_REVISAO.length,
    porTecla: resumirTeclas(ctx, estado, novo, dados, indiceEtapa),
    transicoesLentas: transicoesLentas(ctx, dados),
    paraRecuperar: teclasParaRecuperar(ctx, novo, indiceEtapa),
  }
  return { estado: novo, resultado }
}

/** Dias até a próxima revisão para quem está no degrau `nivel`. Depois da escada: manutenção. */
function diasAteRevisao(c: ConfigMotor, nivel: number): number {
  return c.INTERVALOS_REVISAO[nivel] ?? c.MANUTENCAO_DIAS
}

/**
 * Marca como consolidadas as teclas estáveis dos módulos que já chegaram ao degrau
 * NIVEL_REVISAO_CONSOLIDA (passaram nas revisões de 1, 3 e 7 dias). Mexe no estado
 * recebido: use só numa cópia.
 */
function atualizarConsolidacao(ctx: ContextoMotor, estado: EstadoAluno, hoje: Dia): void {
  ctx.etapas.forEach((etapa, indice) => {
    const nivel = estado.etapas[etapa.id]?.revisao?.nivel ?? 0
    if (!etapa.revisar || nivel < ctx.config.NIVEL_REVISAO_CONSOLIDA) return
    for (const tecla of teclasAte(ctx, indice)) {
      const u = estado.unidades[tecla]
      if (u && !u.consolidadaEm && classificarTecla(ctx, estado, tecla) === 'estavel') {
        u.consolidadaEm = hoje
      }
    }
  })
}
