// Os módulos do curso, para as telas de consulta (Jornada e mapa de calor), que não precisam do
// vocabulário. Aula, treino e teste usam o useCurso.
import { onMounted, ref, shallowRef, watch } from 'vue'

import { listarEtapas } from '@/api/etapas'
import { CONFIG_PADRAO, type ContextoMotor } from '@/motor'
import { useEnvioStore } from '@/stores/envio'

export function useModulos() {
  const envio = useEnvioStore()
  const situacao = ref<'carregando' | 'pronto' | 'erro'>('carregando')
  const ctx = shallowRef<ContextoMotor>({ etapas: [], config: CONFIG_PADRAO })

  /** Busca os módulos na API. Roda ao abrir a página e no botão "Tentar de novo". */
  async function carregar() {
    situacao.value = 'carregando'
    try {
      ctx.value = { etapas: await listarEtapas(), config: CONFIG_PADRAO }
      situacao.value = 'pronto'
    } catch {
      situacao.value = 'erro'
    }
  }
  onMounted(carregar)

  // O servidor voltou, e o progresso chegou: os módulos também podem ter falhado na mesma queda
  watch(
    () => envio.esperandoConta,
    (esperando) => {
      if (!esperando && situacao.value === 'erro') void carregar()
    },
  )

  return { situacao, ctx, carregar }
}
