// O embalo de hoje, para o selo do cabeçalho e o cartão da meta. Muda quando uma sessão termina e
// quando a pessoa volta para uma aba que ficou aberta de um dia para o outro.
import { computed, type ComputedRef } from 'vue'

import { calcularEmbalo, CONFIG_PADRAO, diaDoAluno, type Dia } from '@/motor'
import { useProgressoStore } from '@/stores/progresso'
import { useAgora } from './useAgora'

/** O dia do aluno para as contas do embalo. */
export function useHoje(): ComputedRef<Dia> {
  const progresso = useProgressoStore()
  const agora = useAgora()
  return computed(() => {
    // Quem vira a noite treinando não sai da aba, e o "agora" fica em ontem: a sessão que acabou de
    // terminar pode ser mais nova que ele
    const ultima = progresso.sessoes[progresso.sessoes.length - 1]
    const fim = ultima ? Date.parse(ultima.iniciadaEm) + ultima.duracaoMs : 0
    return diaDoAluno({ config: CONFIG_PADRAO }, new Date(Math.max(agora.value.getTime(), fim)))
  })
}

export function useEmbalo(): ComputedRef<number> {
  const progresso = useProgressoStore()
  const hoje = useHoje()
  return computed(() => calcularEmbalo({ config: CONFIG_PADRAO }, progresso.sessoes, hoje.value))
}
