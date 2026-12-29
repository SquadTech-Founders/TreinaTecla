// Memória dos dedos: cada sequência fica um tempo na tela e some. Pausar no meio recomeça a conta,
// porque na pausa ela fica apagada e não dá para ler.
import { computed, onBeforeUnmount, ref, watch, type Ref } from 'vue'

/**
 * @param sequencia qual é a da vez. null = este formato não esconde nada
 * @returns true enquanto ainda é hora de olhar
 */
export function useSequenciaNaTela(
  sequencia: Readonly<Ref<number | null>>,
  gravando: Readonly<Ref<boolean>>,
  tempoMs: number,
): Readonly<Ref<boolean>> {
  /** A última que já sumiu. */
  const sumiu = ref(-1)
  const mostrando = computed(() => sequencia.value !== null && sequencia.value > sumiu.value)
  let relogio: ReturnType<typeof setTimeout> | undefined

  watch(
    [mostrando, gravando],
    () => {
      clearTimeout(relogio)
      if (!mostrando.value || !gravando.value) return
      relogio = setTimeout(() => (sumiu.value = sequencia.value ?? -1), tempoMs)
    },
    { immediate: true, flush: 'sync' },
  )
  onBeforeUnmount(() => clearTimeout(relogio))

  return mostrando
}
