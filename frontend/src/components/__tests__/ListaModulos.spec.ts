import { afterEach, describe, expect, it, vi } from 'vitest'

import { flushPromises, mount } from '@vue/test-utils'
import ListaModulos from '../ListaModulos.vue'
import type { Etapa } from '@/api/etapas'

// Quatro módulos no formato do GET /api/etapas (o contrato que o backend testa
// em backend/src/test/resources/contratos/etapas.json)
const ETAPAS: Etapa[] = [
  {
    id: 'asdf',
    modulo: 1,
    nome: 'Módulo 1 · ASDF (mão esquerda)',
    teclasNovas: ['a', 's', 'd', 'f', ' '],
    foco: 'novas',
    metaPpm: 0,
    precisaoMin: 0.96,
    sessoesNecessarias: 2,
    diasNecessarios: 1,
    revisar: false,
    semAjuda: false,
  },
  {
    id: 'jklc',
    modulo: 2,
    nome: 'Módulo 2 · JKLÇ (mão direita)',
    teclasNovas: ['j', 'k', 'l', 'ç'],
    foco: 'novas',
    metaPpm: 0,
    precisaoMin: 0.96,
    sessoesNecessarias: 2,
    diasNecessarios: 1,
    revisar: false,
    semAjuda: false,
  },
  {
    id: 'integracao',
    modulo: 3,
    nome: 'Módulo 3 · Integração das duas mãos',
    teclasNovas: [],
    foco: 'alternancia',
    metaPpm: 0,
    precisaoMin: 0.96,
    sessoesNecessarias: 2,
    diasNecessarios: 2,
    revisar: false,
    semAjuda: false,
  },
  {
    id: 'linha_central',
    modulo: 5,
    nome: 'Módulo 5 · Linha central: consolidação',
    teclasNovas: [],
    foco: 'tudo',
    metaPpm: 15,
    precisaoMin: 0.97,
    sessoesNecessarias: 3,
    diasNecessarios: 3,
    revisar: true,
    semAjuda: true,
  },
]

/** Troca o fetch do navegador por um falso que responde com o corpo e o status dados. */
function apiRespondendo(corpo: unknown, status = 200) {
  const fetchFalso = vi.fn<typeof fetch>().mockResolvedValue(
    new Response(JSON.stringify(corpo), {
      status,
      headers: { 'Content-Type': 'application/json' },
    }),
  )
  vi.stubGlobal('fetch', fetchFalso)
  return fetchFalso
}

/** Monta o componente e espera a "resposta" da API chegar. */
async function montarComResposta() {
  const wrapper = mount(ListaModulos)
  await flushPromises()
  return wrapper
}

afterEach(() => {
  vi.unstubAllGlobals()
})

describe('ListaModulos', () => {
  it('pede os módulos para GET /api/etapas', async () => {
    const fetchFalso = apiRespondendo(ETAPAS)
    await montarComResposta()
    expect(fetchFalso).toHaveBeenCalledWith('/api/etapas')
  })

  it('mostra "Buscando os módulos…" enquanto a API não responde', () => {
    // uma resposta que nunca chega
    vi.stubGlobal(
      'fetch',
      vi.fn<typeof fetch>(() => new Promise<Response>(() => {})),
    )
    const wrapper = mount(ListaModulos)
    expect(wrapper.get('[role="status"]').text()).toContain('Buscando os módulos…')
  })

  it('mostra os módulos na ordem em que vieram da API', async () => {
    apiRespondendo(ETAPAS)
    const wrapper = await montarComResposta()
    expect(wrapper.findAll('.nome').map((nome) => nome.text())).toEqual([
      'Módulo 1 · ASDF (mão esquerda)',
      'Módulo 2 · JKLÇ (mão direita)',
      'Módulo 3 · Integração das duas mãos',
      'Módulo 5 · Linha central: consolidação',
    ])
    expect(wrapper.get('h2').text()).toContain('direto da API')
  })

  it('mostra as teclas novas em maiúscula, com o espaço por extenso', async () => {
    apiRespondendo(ETAPAS)
    const wrapper = await montarComResposta()
    const teclasDoModulo = (posicao: number) =>
      wrapper
        .get(`li:nth-child(${posicao})`)
        .findAll('kbd')
        .map((tecla) => tecla.text())
    expect(teclasDoModulo(1)).toEqual(['A', 'S', 'D', 'F', 'espaço'])
    expect(teclasDoModulo(2)).toEqual(['J', 'K', 'L', 'Ç'])
  })

  it('explica o módulo sem tecla nova pelo foco dele', async () => {
    apiRespondendo(ETAPAS)
    const wrapper = await montarComResposta()
    expect(wrapper.get('li:nth-child(3)').findAll('kbd')).toHaveLength(0)
    expect(wrapper.get('li:nth-child(3) .sem-tecla').text()).toBe(
      'Sem tecla nova: alterna as duas mãos',
    )
    expect(wrapper.get('li:nth-child(4) .sem-tecla').text()).toBe(
      'Sem tecla nova: junta a linha central toda',
    )
  })

  it('monta a regra de cada módulo com os números da API', async () => {
    apiRespondendo(ETAPAS)
    const wrapper = await montarComResposta()
    expect(wrapper.findAll('.regra').map((regra) => regra.text())).toEqual([
      '2 testes aprovados · precisão 96%',
      '2 testes aprovados · precisão 96%',
      '2 testes em 2 dias diferentes · precisão 96%',
      '3 testes em 3 dias diferentes · precisão 97% · 15 ppm · sem ajuda · com revisões',
    ])
  })

  it('avisa quando a API responde com erro', async () => {
    apiRespondendo({ erro: 'falhou' }, 500)
    const wrapper = await montarComResposta()
    const aviso = wrapper.get('[role="alert"]').text()
    expect(aviso).toContain('Opa, a API não respondeu')
    expect(aviso).toContain('docker compose up -d --wait')
    expect(wrapper.find('li').exists()).toBe(false)
  })

  it('no erro, o botão "Tentar de novo" busca outra vez e mostra os módulos', async () => {
    // 1ª chamada: backend desligado. 2ª chamada (depois do clique): backend de volta.
    const fetchFalso = vi
      .fn<typeof fetch>()
      .mockRejectedValueOnce(new TypeError('Failed to fetch'))
      .mockResolvedValueOnce(
        new Response(JSON.stringify(ETAPAS), {
          headers: { 'Content-Type': 'application/json' },
        }),
      )
    vi.stubGlobal('fetch', fetchFalso)
    const wrapper = await montarComResposta()

    await wrapper.get('button').trigger('click')
    await flushPromises()

    expect(fetchFalso).toHaveBeenCalledTimes(2)
    expect(wrapper.find('[role="alert"]').exists()).toBe(false)
    expect(wrapper.findAll('li')).toHaveLength(4)
  })

  it('avisa quando nem dá para chegar na API (backend desligado)', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn<typeof fetch>().mockRejectedValue(new TypeError('Failed to fetch')),
    )
    const wrapper = await montarComResposta()
    expect(wrapper.get('[role="alert"]').text()).toContain('Opa, a API não respondeu')
  })
})
