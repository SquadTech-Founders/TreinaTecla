// O que a aula, o treino e o teste precisam antes de abrir: os módulos e o vocabulário da
// API, com a situação da busca para a tela mostrar "carregando" ou o aviso.
import { onMounted, ref, shallowRef } from 'vue'

import { listarEtapas } from '@/api/etapas'
import { buscarVocabulario, type PalavraDoVocabulario } from '@/api/vocabulario'
import { CONFIG_PADRAO, type ContextoMotor } from '@/motor'

/**
 * @param aoChegar prepara a tela quando tudo chegou. Devolve false se a tela não vai abrir
 * (a pessoa foi mandada para outra).
 */
export function useCurso(aoChegar: () => boolean) {
  const situacao = ref<'carregando' | 'pronto' | 'erro'>('carregando')
  // shallowRef: são listas grandes que nunca mudam por dentro
  const ctx = shallowRef<ContextoMotor>({ etapas: [], config: CONFIG_PADRAO })
  /** O vocabulário inteiro. Cada tela usa só as palavras com teclas já ensinadas (RN01). */
  const vocabulario = shallowRef<readonly PalavraDoVocabulario[]>([])

  async function carregar() {
    situacao.value = 'carregando'
    try {
      // As duas buscas saem juntas: uma não espera a outra
      const [etapas, todas] = await Promise.all([listarEtapas(), buscarVocabulario()])
      ctx.value = { etapas, config: CONFIG_PADRAO }
      vocabulario.value = todas.palavras
    } catch {
      situacao.value = 'erro'
      return
    }
    if (aoChegar()) situacao.value = 'pronto'
  }

  onMounted(carregar)

  return { situacao, ctx, vocabulario, carregar }
}
