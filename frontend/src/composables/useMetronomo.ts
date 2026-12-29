// O metrônomo do formato Ritmo. Cada batida é marcada a partir da primeira, e não da anterior: o
// setTimeout sempre atrasa um pouquinho, e os atrasos somados tirariam ele do andamento.
import { onBeforeUnmount, ref, watch, type Ref } from 'vue'

const MS_POR_MINUTO = 60_000

/**
 * @param andamento em batidas por minuto. Mudou: recomeça no andamento novo
 * @param aoBater chamado em cada batida
 * @returns quantas batidas já foram, desde que ligou
 */
export function useMetronomo(
  rodando: Readonly<Ref<boolean>>,
  andamento: Readonly<Ref<number>>,
  aoBater: () => void,
): Readonly<Ref<number>> {
  const batidas = ref(0)
  let relogio: ReturnType<typeof setTimeout> | undefined

  function marcarProxima(comeco: number, intervalo: number) {
    const proxima = comeco + (batidas.value + 1) * intervalo
    relogio = setTimeout(() => {
      batidas.value++
      aoBater()
      marcarProxima(comeco, intervalo)
    }, proxima - performance.now())
  }

  watch(
    [rodando, andamento],
    () => {
      clearTimeout(relogio)
      batidas.value = 0
      if (rodando.value) marcarProxima(performance.now(), MS_POR_MINUTO / andamento.value)
    },
    { immediate: true },
  )
  onBeforeUnmount(() => clearTimeout(relogio))

  return batidas
}
