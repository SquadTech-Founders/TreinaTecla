// A hora de agora, para as telas que dependem do dia do aluno (ex.: "o próximo teste que conta
// é amanhã"). Atualiza quando a pessoa volta para a aba: quem deixou a Jornada aberta de um dia
// para o outro não lê um "amanhã" que já é hoje.
import { onMounted, onUnmounted, ref, type Ref } from 'vue'

export function useAgora(): Readonly<Ref<Date>> {
  const agora = ref(new Date())

  function atualizar() {
    if (document.visibilityState === 'visible') agora.value = new Date()
  }
  onMounted(() => {
    document.addEventListener('visibilitychange', atualizar)
    window.addEventListener('focus', atualizar)
  })
  onUnmounted(() => {
    document.removeEventListener('visibilitychange', atualizar)
    window.removeEventListener('focus', atualizar)
  })
  return agora
}
