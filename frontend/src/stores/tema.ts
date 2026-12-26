// Tema da interface: escuro, claro ou igual ao do sistema (Windows, celular...).
//
// A escolha fica salva no localStorage deste navegador. O tema que ela dá vira o atributo
// data-tema da tag <html>. As cores de cada tema estão em src/assets/identidade.css.
import { defineStore } from 'pinia'
import { computed, onScopeDispose, ref, watch } from 'vue'

import { lerSalvo, salvar } from './navegador'

export type Tema = 'escuro' | 'claro'
export type EscolhaTema = Tema | 'sistema'

/** Na ordem da tela Configurações. */
export const OPCOES_TEMA: readonly { valor: EscolhaTema; texto: string }[] = [
  { valor: 'escuro', texto: 'Escuro' },
  { valor: 'claro', texto: 'Claro' },
  { valor: 'sistema', texto: 'Igual ao sistema' },
]

/** Chave no localStorage. O script do index.html lê a mesma chave. */
export const CHAVE_TEMA = 'treinatecla.tema'

/** Tema da primeira visita, antes de a pessoa escolher: o escuro, a cara do TreinaTecla. */
export const TEMA_PADRAO: Tema = 'escuro'

/** O sistema está no claro? O script do index.html faz a mesma pergunta. */
const SISTEMA_CLARO = '(prefers-color-scheme: light)'

export const useTemaStore = defineStore('tema', () => {
  /** O que a pessoa escolheu. */
  const escolha = ref<EscolhaTema>(
    lerSalvo(
      CHAVE_TEMA,
      OPCOES_TEMA.map(({ valor }) => valor),
    ) ?? TEMA_PADRAO,
  )

  const sistema = window.matchMedia(SISTEMA_CLARO)
  const sistemaClaro = ref(sistema.matches)
  const aoMudarSistema = () => (sistemaClaro.value = sistema.matches)
  sistema.addEventListener('change', aoMudarSistema)
  onScopeDispose(() => sistema.removeEventListener('change', aoMudarSistema))

  /** O tema que está na tela agora. */
  const tema = computed<Tema>(() => {
    if (escolha.value !== 'sistema') return escolha.value
    return sistemaClaro.value ? 'claro' : 'escuro'
  })

  // Liga na página na mesma hora ("sync"), venha a troca da pessoa ou do sistema
  watch(tema, (novo) => (document.documentElement.dataset.tema = novo), {
    flush: 'sync',
    immediate: true,
  })

  function escolher(nova: EscolhaTema) {
    escolha.value = nova
    salvar(CHAVE_TEMA, nova)
  }

  /** O botão do cabeçalho: vai para o outro tema, e deixa de seguir o sistema. */
  function alternar() {
    escolher(tema.value === 'escuro' ? 'claro' : 'escuro')
  }

  return { escolha, tema, escolher, alternar }
})
