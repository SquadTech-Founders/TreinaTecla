// Ajudante dos testes: monta um componente já dentro de uma rota, com o Vue
// Router (histórico em memória, sem mexer na barra de endereço) e o Pinia.
import { afterEach, expect, vi } from 'vitest'

import { mount, type ComponentMountingOptions } from '@vue/test-utils'
import { createPinia, disposePinia, setActivePinia, type Pinia } from 'pinia'
import type { Component } from 'vue'
import { createMemoryHistory, type Router } from 'vue-router'

import { criarRouter } from '@/router'

/**
 * Quanto uma navegação pode levar nos testes. A tela nova é baixada sob demanda e, num PC
 * carregado (Windows, antivírus, vários testes juntos), isso já passou de 1 s, o padrão do
 * vi.waitFor.
 */
const ESPERA_NAVEGACAO_MS = 10_000

/** Espera o router chegar na tela: pelo endereço ('/papo-reto?depois=treino') ou pelo nome ('jornada'). */
export async function esperarRota(router: Router, esperada: string) {
  const campo = esperada.startsWith('/') ? 'fullPath' : 'name'
  await vi.waitFor(() => expect(router.currentRoute.value[campo]).toBe(esperada), {
    timeout: ESPERA_NAVEGACAO_MS,
  })
}

/**
 * As stores de um teste não podem continuar vivas no próximo. A do envio tenta de novo 5 s depois
 * de uma falha: num PC mais lento, ela acordava no meio de outro teste e virava a store em uso.
 */
const usados: Pinia[] = []
afterEach(() => {
  for (const pinia of usados.splice(0)) disposePinia(pinia)
})

export async function montarNaRota(
  componente: Component,
  caminho: string,
  opcoes: {
    stubs?: Record<string, boolean>
    /** Põe o componente no document, para os campos poderem receber foco. */
    naPagina?: boolean
    /** O que a rota passaria para a tela. */
    props?: Record<string, unknown>
  } = {},
) {
  // Como no main.ts, o Pinia vem antes: o router consulta a store do teclado
  const pinia = createPinia()
  usados.push(pinia)
  setActivePinia(pinia)
  const router = criarRouter(createMemoryHistory())
  await router.push(caminho)
  await router.isReady()

  const montagem: ComponentMountingOptions<Component> = {
    props: opcoes.props,
    global: { plugins: [router, pinia], stubs: opcoes.stubs },
    attachTo: opcoes.naPagina ? document.body : undefined,
  }
  const wrapper = mount(componente, montagem)
  return { wrapper, router }
}
