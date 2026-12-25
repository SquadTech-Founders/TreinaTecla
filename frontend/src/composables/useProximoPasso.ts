// O próximo passo de quem está num treino ou numa recuperação: o que ainda falta para o teste, se
// ele já dá para fazer, e se há uma revisão esperando no módulo. As duas telas mostram o mesmo
// resumo no fim (ResumoRodada).
import { computed, type Ref } from 'vue'

import { proximoDia } from '@/curso/dias'
import {
  avancoDaEtapa,
  diaDoAluno,
  revisoesPendentes,
  teclasInstaveis,
  teclasParaRecuperar,
  type ContextoMotor,
} from '@/motor'
import { useProgressoStore } from '@/stores/progresso'
import { useAgora } from './useAgora'

/** @param indice o módulo que está na tela */
export function useProximoPasso(ctx: Ref<ContextoMotor>, indice: Ref<number>) {
  const progresso = useProgressoStore()
  const agora = useAgora()
  const etapa = computed(() => ctx.value.etapas[indice.value])
  const hoje = computed(() => diaDoAluno(ctx.value, agora.value))

  /** O que falta para o teste liberar, depois de um que não passou. */
  const caminho = computed(() => progresso.caminhoDeVolta(ctx.value, indice.value))
  /** As teclas que a recuperação miraria agora. */
  const fracas = computed(() => teclasParaRecuperar(ctx.value, progresso.aluno, indice.value))

  /** O caminho para o teste. Módulo já dominado não tem mais teste. */
  const teste = computed(() => {
    if (!etapa.value || indice.value !== progresso.aluno.etapaAtual) return undefined
    if (caminho.value.length > 0) return 'bloqueado'
    const aprovados = progresso.aluno.etapas[etapa.value.id]?.sessoesQualificadas ?? []
    if (avancoDaEtapa(etapa.value, aprovados, hoje.value).esperaOutroDia) return 'espera'
    const instaveis = teclasInstaveis(ctx.value, progresso.aluno, indice.value)
    return instaveis.length === 0 ? 'pronto' : 'liberado'
  })

  /** O número do módulo, se ele tem revisão esperando. */
  const revisao = computed(() => {
    const pendentes = revisoesPendentes(ctx.value, progresso.aluno, hoje.value)
    return pendentes.some((p) => p.indice === indice.value) ? etapa.value?.modulo : undefined
  })

  /** Quando um teste volta a contar: "amanhã, a partir das 4h". */
  const quando = computed(() => proximoDia(ctx.value, agora.value))

  return { caminho, fracas, teste, revisao, quando }
}
