// O critério da H12b: os módulos 2 a 5 navegáveis do início ao fim. Um aluno que acabou de
// dominar o módulo 1 faz tudo pelas telas de verdade: aula, treino e teste de cada módulo,
// voltando em outro dia quando o módulo pede, até fechar a linha central.
import { afterEach, beforeEach, expect, it, vi } from 'vitest'

import { enableAutoUnmount, flushPromises } from '@vue/test-utils'
import { usarApiDeMentira } from '@/__tests__/api'
import { montarNaRota } from '@/__tests__/montar'
import { AULA_FEITA, progressoSalvo, salvarProgresso } from '@/__tests__/progresso'
import { teclar } from '@/__tests__/teclado'
import { estadoTreinado, ETAPAS } from '@/motor/__tests__/dados'
import { CHAVE_TECLADO } from '@/stores/teclado'
import AulaView from '../AulaView.vue'
import JornadaView from '../JornadaView.vue'
import TesteView from '../TesteView.vue'
import TreinoView from '../TreinoView.vue'

enableAutoUnmount(afterEach)
beforeEach(() => {
  localStorage.clear()
  localStorage.setItem(CHAVE_TECLADO, 'abnt2')
  usarApiDeMentira()
  // Só a data é de mentira: o aluno precisa voltar em outros dias
  vi.useFakeTimers({ toFake: ['Date'], now: new Date(2026, 11, 28, 10) })
})
afterEach(() => {
  vi.useRealTimers()
  vi.unstubAllGlobals()
})

type Tela = Awaited<ReturnType<typeof montarNaRota>>['wrapper']

async function abrir(tela: typeof AulaView, endereco: string): Promise<Tela> {
  const { wrapper } = await montarNaRota(tela, endereco, { naPagina: true })
  await flushPromises()
  return wrapper
}

async function digitar(wrapper: Tela) {
  const campo = wrapper.get('textarea').element
  const texto = wrapper.get('.texto').element.textContent ?? ''
  ;[...texto].forEach((letra, i) => teclar(campo, letra, { t: i * 300 }))
  await flushPromises()
}

async function clicar(wrapper: Tela, seletor: string) {
  await wrapper.get(seletor).trigger('click')
  await flushPromises()
}

const aluno = () => progressoSalvo()!.aluno

it(
  'critério da H12b: do módulo 2 ao fim do 5, com aula, treino e teste',
  { timeout: 60_000 },
  async () => {
    salvarProgresso({ aulas: AULA_FEITA, aluno: estadoTreinado(1, [...'asdf ']) })

    for (const [indice, etapa] of ETAPAS.entries()) {
      if (indice === 0) continue
      expect(aluno().etapaAtual).toBe(indice)

      const aula = await abrir(AulaView, '/aula')
      expect(aula.get('h1').text()).toContain(etapa.nome)
      while (!progressoSalvo()!.aulas[etapa.id]?.concluida) {
        if (aula.find('textarea').exists()) await digitar(aula)
        else await clicar(aula, '.aula .botoes .primario')
      }
      aula.unmount()

      // Treina até o app dizer que as teclas chegaram na meta
      const treino = await abrir(TreinoView, '/treino')
      let rodadas = 0
      while (!treino.find('.pronto').exists()) {
        if (treino.find('.resumo').exists()) await clicar(treino, '.resumo button')
        expect(++rodadas).toBeLessThan(40)
        await digitar(treino)
      }
      treino.unmount()

      // Um teste por dia, até dominar
      let testes = 0
      while (aluno().etapaAtual === indice) {
        const teste = await abrir(TesteView, '/teste')
        await digitar(teste)
        expect(teste.find('.faltou').exists()).toBe(false)
        teste.unmount()
        testes++
        vi.setSystemTime(Date.now() + 86_400_000)
      }
      expect(testes).toBe(etapa.sessoesNecessarias)
    }

    const jornada = await abrir(JornadaView, '/jornada')
    expect(jornada.get('.fim').text()).toContain('Linha central dominada!')
    expect(jornada.findAll('.modulo.dominada')).toHaveLength(5)
  },
)
