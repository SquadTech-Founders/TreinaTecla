// A missão da semana de quem está usando o app, para a tela Missões e para o aviso na Jornada.
import { computed, type Ref } from 'vue'

import { missoesAbertasEm, semanasDeMissao } from '@/curso/missoes'
import { diaDoAluno, type ContextoMotor } from '@/motor'
import { useProgressoStore } from '@/stores/progresso'
import { useAgora } from './useAgora'

export function useMissoes(ctx: Ref<ContextoMotor>) {
  const progresso = useProgressoStore()
  const agora = useAgora()

  const hoje = computed(() => diaDoAluno(ctx.value, agora.value))
  /** Da primeira até a de agora. Vazia = as missões ainda estão trancadas. */
  const semanas = computed(() => {
    const abertasEm = missoesAbertasEm(ctx.value.etapas, progresso.aluno)
    return abertasEm ? semanasDeMissao(abertasEm, progresso.missoes, hoje.value) : []
  })
  const atual = computed(() => semanas.value[semanas.value.length - 1])
  /** Só a semana passada ainda dá para responder. As outras, sem resposta, ficam para trás. */
  const passada = computed(() => semanas.value[semanas.value.length - 2])
  const ultimoDia = computed(() => atual.value?.fim === hoje.value)

  return { hoje, semanas, atual, passada, ultimoDia }
}
