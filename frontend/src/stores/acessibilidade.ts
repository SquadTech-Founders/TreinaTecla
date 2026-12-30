// As opções de Acessibilidade das Configurações (H30). Cada uma vira um atributo da tag <html>, e
// quem muda a tela é o CSS (assets/identidade.css e assets/base.css): nenhum componente precisa
// saber que elas existem.
//
// Tudo começa como o app sempre foi. A única que olha para o sistema é a de animações: enquanto a
// pessoa não mexer nela, vale o que o Windows (ou o celular) pede.
import { defineStore } from 'pinia'
import { computed, onScopeDispose, ref, watch } from 'vue'

import { lerTexto, salvar } from './navegador'

/** Chave no localStorage, com um JSON dentro. O script do index.html lê a mesma chave. */
export const CHAVE_ACESSIBILIDADE = 'treinatecla.acessibilidade'

interface EscolhaAcessibilidade {
  /** null = a pessoa ainda não escolheu: segue o sistema. */
  menosAnimacao: boolean | null
  contrasteAlto: boolean
  /** Só muda o tema escuro: no claro, o roxo já é fácil de ler. */
  roxoLegivel: boolean
  /** O risco embaixo da letra da vez. */
  sublinhar: boolean
}
export type OpcaoAcessibilidade = keyof EscolhaAcessibilidade

export const ACESSIBILIDADE_PADRAO: Readonly<EscolhaAcessibilidade> = {
  menosAnimacao: null,
  contrasteAlto: false,
  roxoLegivel: false,
  sublinhar: true,
}

const SISTEMA_PEDE_MENOS = '(prefers-reduced-motion: reduce)'

/** O que está salvo, conferido campo por campo: o que não servir volta ao padrão. */
function lerEscolha(): EscolhaAcessibilidade {
  let salvo: Partial<Record<OpcaoAcessibilidade, unknown>> | null = null
  try {
    salvo = JSON.parse(lerTexto(CHAVE_ACESSIBILIDADE) ?? 'null')
  } catch {
    // Alguém mexeu na mão
  }
  const ler = <T>(valor: unknown, padrao: T) => (typeof valor === 'boolean' ? valor : padrao)
  return {
    menosAnimacao: ler(salvo?.menosAnimacao, ACESSIBILIDADE_PADRAO.menosAnimacao),
    contrasteAlto: ler(salvo?.contrasteAlto, ACESSIBILIDADE_PADRAO.contrasteAlto),
    roxoLegivel: ler(salvo?.roxoLegivel, ACESSIBILIDADE_PADRAO.roxoLegivel),
    sublinhar: ler(salvo?.sublinhar, ACESSIBILIDADE_PADRAO.sublinhar),
  }
}

export const useAcessibilidadeStore = defineStore('acessibilidade', () => {
  const escolha = ref(lerEscolha())

  const sistema = window.matchMedia(SISTEMA_PEDE_MENOS)
  const sistemaPedeMenos = ref(sistema.matches)
  const aoMudarSistema = () => (sistemaPedeMenos.value = sistema.matches)
  sistema.addEventListener('change', aoMudarSistema)
  onScopeDispose(() => sistema.removeEventListener('change', aoMudarSistema))

  /** O que está valendo agora: é o que as caixinhas mostram. */
  const ligadas = computed<Record<OpcaoAcessibilidade, boolean>>(() => ({
    ...escolha.value,
    menosAnimacao: escolha.value.menosAnimacao ?? sistemaPedeMenos.value,
  }))

  function marcarNaPagina({
    menosAnimacao,
    contrasteAlto,
    roxoLegivel,
    sublinhar,
  }: typeof ligadas.value) {
    const atributos = {
      animacoes: menosAnimacao ? 'menos' : null,
      contraste: contrasteAlto ? 'alto' : null,
      roxo: roxoLegivel ? 'legivel' : null,
      sublinhar: sublinhar ? null : 'nao',
    }
    const { dataset } = document.documentElement
    for (const [nome, valor] of Object.entries(atributos)) {
      if (valor) dataset[nome] = valor
      else delete dataset[nome]
    }
  }
  watch(ligadas, marcarNaPagina, { flush: 'sync', immediate: true })

  function mudar(opcao: OpcaoAcessibilidade, ligada: boolean) {
    escolha.value = { ...escolha.value, [opcao]: ligada }
    salvar(CHAVE_ACESSIBILIDADE, JSON.stringify(escolha.value))
  }

  return { ligadas, mudar }
})
