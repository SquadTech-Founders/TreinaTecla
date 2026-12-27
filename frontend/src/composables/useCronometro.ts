// Um relógio que só anda enquanto pode: nos jogos, pausar para o tempo.
import { onBeforeUnmount, ref, watch, type Ref } from 'vue'

/** De quanto em quanto o número se atualiza. A conta usa o relógio do navegador, e não isto. */
const ATUALIZA_MS = 100

/** Quantos milissegundos se passaram com o rodando ligado. */
export function useCronometro(rodando: Readonly<Ref<boolean>>): Readonly<Ref<number>> {
  const passou = ref(0)
  let desde = 0
  let relogio: ReturnType<typeof setInterval> | undefined

  function atualizar() {
    const agora = performance.now()
    passou.value += agora - desde
    desde = agora
  }

  function parar() {
    clearInterval(relogio)
    relogio = undefined
  }

  watch(
    rodando,
    (ligou) => {
      if (ligou) {
        desde = performance.now()
        relogio = setInterval(atualizar, ATUALIZA_MS)
      } else if (relogio !== undefined) {
        atualizar()
        parar()
      }
    },
    { flush: 'sync', immediate: true },
  )
  onBeforeUnmount(parar)

  return passou
}
