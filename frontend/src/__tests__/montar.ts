// Ajudante dos testes: monta um componente já dentro de uma rota, com o Vue
// Router (histórico em memória, sem mexer na barra de endereço) e o Pinia.
import { mount, type ComponentMountingOptions } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import type { Component } from 'vue'
import { createMemoryHistory } from 'vue-router'

import { criarRouter } from '@/router'

export async function montarNaRota(
  componente: Component,
  caminho: string,
  opcoes: {
    stubs?: Record<string, boolean>
    /** Põe o componente no document, para os campos poderem receber foco. */
    naPagina?: boolean
  } = {},
) {
  // Como no main.ts, o Pinia vem antes: o router consulta a store do teclado
  const pinia = createPinia()
  setActivePinia(pinia)
  const router = criarRouter(createMemoryHistory())
  await router.push(caminho)
  await router.isReady()

  const montagem: ComponentMountingOptions<Component> = {
    global: { plugins: [router, pinia], stubs: opcoes.stubs },
    attachTo: opcoes.naPagina ? document.body : undefined,
  }
  const wrapper = mount(componente, montagem)
  return { wrapper, router }
}
