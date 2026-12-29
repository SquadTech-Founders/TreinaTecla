// Ajudante dos testes: a conta no servidor, de mentira. Junta o que chega com a mesma regra do
// backend (ProgressoRepository.java), arredonda como as colunas do banco e devolve tudo no GET.
// Com ela, um teste faz o papel de dois computadores na mesma conta.
import type {
  MissaoDaApi,
  ModuloDoAluno,
  ProgressoDaApi,
  SessaoDaApi,
  UnidadeDaApi,
} from '@/api/progresso'

export class ContaDeMentira {
  /** Código da sessão → quantas vezes ela chegou. */
  readonly vezes = new Map<string, number>()
  /** Quantas vezes o progresso já foi apagado. */
  recomecos = 0
  private comeco = { papoRetoVisto: false, modulo0Concluido: false }
  private readonly modulos = new Map<string, ModuloDoAluno>()
  private readonly unidades = new Map<string, UnidadeDaApi>()
  private readonly sessoes = new Map<string, SessaoDaApi>()
  private readonly missoes = new Map<string, MissaoDaApi>()

  /** O POST /api/progresso, já com o recomeço conferido. */
  juntar(chega: ProgressoDaApi) {
    this.comeco = {
      papoRetoVisto: this.comeco.papoRetoVisto || chega.comeco.papoRetoVisto,
      modulo0Concluido: this.comeco.modulo0Concluido || chega.comeco.modulo0Concluido,
    }
    for (const novo of chega.modulos) {
      const tem = this.modulos.get(novo.etapaId)
      this.modulos.set(novo.etapaId, tem ? juntarModulo(tem, novo) : novo)
    }
    for (const crua of chega.unidades) {
      const nova = {
        ...crua,
        precisao: Number(crua.precisao.toFixed(5)),
        tempoMs: crua.tempoMs === null ? null : Number(crua.tempoMs.toFixed(1)),
      }
      const tem = this.unidades.get(nova.unidade)
      const vale = tem && tem.tentativas >= nova.tentativas ? tem : nova
      const consolidadaEm = menor(tem?.consolidadaEm, nova.consolidadaEm)
      this.unidades.set(nova.unidade, { ...vale, consolidadaEm })
    }
    for (const nova of chega.sessoes) {
      const tem = this.sessoes.get(nova.codigo) ?? nova
      this.sessoes.set(nova.codigo, { ...tem, dedoCerto: nova.dedoCerto ?? tem.dedoCerto })
      this.vezes.set(nova.codigo, (this.vezes.get(nova.codigo) ?? 0) + 1)
    }
    for (const nova of chega.missoes) {
      const tem = this.missoes.get(nova.inicio)
      if (!tem || Date.parse(nova.respondidaEm) > Date.parse(tem.respondidaEm)) {
        this.missoes.set(nova.inicio, nova)
      }
    }
  }

  /** O DELETE /api/progresso. */
  apagar(): number {
    this.comeco = { papoRetoVisto: false, modulo0Concluido: false }
    this.modulos.clear()
    this.unidades.clear()
    this.sessoes.clear()
    this.missoes.clear()
    return ++this.recomecos
  }

  /** O GET /api/progresso. */
  tudo(): ProgressoDaApi {
    return {
      recomecos: this.recomecos,
      comeco: this.comeco,
      modulos: [...this.modulos.values()],
      unidades: [...this.unidades.values()],
      sessoes: [...this.sessoes.values()]
        .map((sessao) => ({ ...sessao, porUnidade: [] }))
        .sort((a, b) => Date.parse(a.iniciadaEm) - Date.parse(b.iniciadaEm)),
      missoes: [...this.missoes.values()].sort((a, b) => a.inicio.localeCompare(b.inicio)),
    }
  }
}

function juntarModulo(tem: ModuloDoAluno, novo: ModuloDoAluno): ModuloDoAluno {
  const maisNova =
    !tem.revisao ||
    (novo.revisao &&
      (novo.revisao.proxima > tem.revisao.proxima ||
        (novo.revisao.proxima === tem.revisao.proxima && novo.revisao.falhas > tem.revisao.falhas)))
  return {
    etapaId: tem.etapaId,
    aulaPartes: Math.max(tem.aulaPartes, novo.aulaPartes),
    aulaConcluida: tem.aulaConcluida || novo.aulaConcluida,
    dominadaEm: menor(tem.dominadaEm, novo.dominadaEm),
    revisao: maisNova ? novo.revisao : tem.revisao,
  }
}

function menor(a: string | null | undefined, b: string | null): string | null {
  if (a && b) return a < b ? a : b
  return a ?? b
}
