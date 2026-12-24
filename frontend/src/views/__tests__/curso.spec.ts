// O critério da H12b: os módulos 2 a 5 navegáveis do início ao fim. Um aluno que acabou de
// dominar o módulo 1 faz tudo pelas telas de verdade: aula, treino e teste de cada módulo,
// voltando em outro dia quando o módulo pede, até fechar a linha central.
import { afterEach, beforeEach, expect, it, vi } from 'vitest'

import { enableAutoUnmount, flushPromises } from '@vue/test-utils'
import { usarApiDeMentira } from '@/__tests__/api'
import { montarNaRota } from '@/__tests__/montar'
import { AULA_FEITA, aulasFeitasAte, progressoSalvo, salvarProgresso } from '@/__tests__/progresso'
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

it('critério da H14: o módulo 5 só fecha com testes em 3 dias diferentes', async () => {
  salvarProgresso({ aulas: aulasFeitasAte(5), aluno: estadoTreinado(4) })
  async function testar() {
    const teste = await abrir(TesteView, '/teste')
    if (teste.find('.caixa-aviso').exists()) await clicar(teste, '.acoes button')
    await digitar(teste)
    expect(teste.find('.faltou').exists()).toBe(false)
    teste.unmount()
  }
  const dias = () => new Set(aluno().etapas.linha_central?.sessoesQualificadas).size

  for (let i = 0; i < 3; i++) await testar() // 28/12, às 10h
  expect([aluno().etapaAtual, dias()]).toEqual([4, 1])
  vi.setSystemTime(new Date(2026, 11, 29, 3, 30)) // ainda é o dia 28: o dia vira às 4h (RN16)
  await testar()
  expect([aluno().etapaAtual, dias()]).toEqual([4, 1])
  vi.setSystemTime(new Date(2026, 11, 29, 4, 30))
  await testar()
  expect([aluno().etapaAtual, dias()]).toEqual([4, 2])
  vi.setSystemTime(new Date(2027, 0, 2, 10)) // pulou uns dias: não precisam ser seguidos
  await testar()
  expect([aluno().etapaAtual, dias()]).toEqual([5, 3])
  // Fechou o módulo: a primeira revisão já tem data (H15)
  const jornada = await abrir(JornadaView, '/jornada')
  expect(jornada.get('.revisao h2').text()).toBe('A linha central: amanhã, a partir das 4h')
})
