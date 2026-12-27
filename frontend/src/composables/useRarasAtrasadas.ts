// As teclas raras que ficaram para trás (jogos/sugestao.ts), para a tela Jogos e o mapa de calor
// sugerirem o Caça às letras.
import { computed, onMounted, shallowRef, type Ref } from 'vue'

import { buscarVocabulario, type PalavraDoVocabulario } from '@/api/vocabulario'
import { palavrasLiberadas } from '@/curso/vocabulario'
import { rarasAtrasadas } from '@/jogos/sugestao'
import { teclasAte, type ContextoMotor } from '@/motor'
import { useProgressoStore } from '@/stores/progresso'

/** @param ensinadoAte o índice do último módulo com a aula feita. -1 = nenhum */
export function useRarasAtrasadas(ctx: Ref<ContextoMotor>, ensinadoAte: Ref<number>) {
  const progresso = useProgressoStore()
  /** null = ainda não chegou. */
  const vocabulario = shallowRef<readonly PalavraDoVocabulario[] | null>(null)

  onMounted(async () => {
    try {
      vocabulario.value = (await buscarVocabulario()).palavras
    } catch {
      // A sugestão é um extra: sem o vocabulário, ela só não aparece
    }
  })

  return computed(() => {
    if (!vocabulario.value) return []
    const teclas = teclasAte(ctx.value, ensinadoAte.value)
    const palavras = palavrasLiberadas(vocabulario.value, teclas)
    return rarasAtrasadas(ctx.value, progresso.aluno, teclas, palavras)
  })
}
