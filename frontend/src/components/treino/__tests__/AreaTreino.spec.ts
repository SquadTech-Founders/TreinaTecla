import { afterEach, describe, expect, it, vi } from 'vitest'

import { enableAutoUnmount, mount } from '@vue/test-utils'
import { createPinia } from 'pinia'
import { apertar, teclar, type OpcoesTecla } from '@/__tests__/teclado'
import {
  analisarSessao,
  criarEstado,
  registrarSessao,
  type Conteudo,
  type Evento,
  type NivelAjuda,
} from '@/motor'
import { CTX } from '@/motor/__tests__/dados'
import { useSomStore } from '@/stores/som'
import { useTextoStore } from '@/stores/texto'
import AreaTreino from '../AreaTreino.vue'

enableAutoUnmount(afterEach)

const CONTEUDO: Conteudo = {
  texto: 'asa dfd',
  itens: [
    { texto: 'asa', tipo: 'palavra' },
    { texto: 'dfd', tipo: 'motor' },
  ],
}

/** Sem ajuda visual (nível 5): estes testes são da digitação. A ajuda tem os dela. */
function montarArea(conteudo = CONTEUDO, ajuda: NivelAjuda = 5) {
  const wrapper = mount(AreaTreino, {
    props: { ctx: CTX, conteudo, ajuda, liberadas: [...'asdf '] },
    global: { plugins: [createPinia()] },
    attachTo: document.body, // sem estar na página, o campo não recebe foco
  })
  const campo = wrapper.get('textarea').element
  let t = 0
  /** Digita os caracteres, um a cada 200 ms. */
  async function digitar(caracteres: string, opcoes: OpcoesTecla = {}) {
    for (const caractere of caracteres) {
      teclar(campo, caractere, { t, ...opcoes })
      t += 200
    }
    await wrapper.vm.$nextTick()
  }
  return { wrapper, campo, digitar }
}

describe('eventos no formato do motor (critério da H06)', () => {
  it('cada tecla vira { esperado, digitado, t }, inclusive as erradas', async () => {
    const { wrapper, digitar } = montarArea()
    await digitar('afsa dfd')

    const [eventos] = wrapper.emitted('terminou')![0] as [Evento[]]
    expect(eventos).toEqual([
      { esperado: 'a', digitado: 'a', t: 0 },
      { esperado: 's', digitado: 'f', t: 200 },
      { esperado: 's', digitado: 's', t: 400 },
      { esperado: 'a', digitado: 'a', t: 600 },
      { esperado: ' ', digitado: ' ', t: 800 },
      { esperado: 'd', digitado: 'd', t: 1000 },
      { esperado: 'f', digitado: 'f', t: 1200 },
      { esperado: 'd', digitado: 'd', t: 1400 },
    ])
  })

  it('o registrarSessao do motor aceita os eventos e mede a sessão', async () => {
    const { wrapper, digitar } = montarArea()
    await digitar('afsa dfd')

    const [eventos] = wrapper.emitted('terminou')![0] as [Evento[]]
    const { estado, resultado } = registrarSessao(CTX, criarEstado(), eventos, '2026-12-14', {
      tipo: 'treino',
    })
    expect(resultado).toMatchObject({ caracteres: 7, acertos: 6, erros: 1, duracaoMs: 1400 })
    expect(estado.unidades.s).toMatchObject({ tentativas: 1, acertos: 0 })
    expect(estado.unidades.d).toMatchObject({ tentativas: 2, acertos: 2 })
  })

  it('avisa a cada tecla, para os números ao vivo', async () => {
    const { wrapper, digitar } = montarArea()
    await digitar('as')
    expect(wrapper.emitted('digitou')).toHaveLength(2)
    expect(wrapper.emitted('terminou')).toBeUndefined()
  })
})

describe('cursor e erro', () => {
  it('mostra o texto com o cursor na primeira letra e o exercício motor identificado (RN12)', () => {
    const { wrapper } = montarArea()
    expect(wrapper.get('.texto').element.textContent).toBe('asa dfd')
    expect(wrapper.findAll('.atual')).toHaveLength(1)
    expect(wrapper.get('.letra').classes()).toContain('atual')
    expect(wrapper.findAll('.item').map((item) => item.classes('motor'))).toEqual([false, true])
    expect(wrapper.get('.legenda').text()).toContain('exercício motor (não é palavra)')
  })

  it('só com palavras, a legenda do exercício motor some', () => {
    const { wrapper } = montarArea({ texto: 'asa', itens: [{ texto: 'asa', tipo: 'palavra' }] })
    expect(wrapper.find('.legenda').exists()).toBe(false)
  })

  it('errou: cursor vermelho parado e o recado com a tecla que saiu', async () => {
    const { wrapper, digitar } = montarArea()
    await digitar('aj')
    expect(wrapper.findAll('.feita')).toHaveLength(1)
    expect(wrapper.get('.atual').classes()).toContain('errada')
    expect(wrapper.get('.recado').text()).toBe('Saiu J, mas aqui é S. O cursor espera.')
  })

  it('errou de novo na mesma letra: ela treme outra vez (o elemento é recriado)', async () => {
    const { wrapper, digitar } = montarArea()
    await digitar('aj')
    const primeiro = wrapper.get('.errada').element
    await digitar('k')
    expect(wrapper.get('.errada').element).not.toBe(primeiro)
  })

  it('corrigiu: o recado some e o risco de erro fica (RN07)', async () => {
    const { wrapper, digitar } = montarArea()
    await digitar('ajs')
    expect(wrapper.find('.errada').exists()).toBe(false)
    expect(wrapper.get('.recado').text()).toBe('')
    expect(wrapper.findAll('.teve-erro').map((letra) => letra.text())).toEqual(['s'])
  })

  it('no espaço, o recado diz "espaço"', async () => {
    const { wrapper, digitar } = montarArea()
    await digitar('asaf')
    expect(wrapper.get('.recado').text()).toContain('aqui é espaço')
  })
})

describe('ajuda visual', () => {
  const dica = (wrapper: ReturnType<typeof montarArea>['wrapper']) =>
    wrapper.get('.dica').text().replace(/\s+/g, ' ')

  it('a cada tecla certa, a dica e a tecla acesa vão para a próxima', async () => {
    const { wrapper, digitar } = montarArea(CONTEUDO, 1)
    expect(dica(wrapper)).toBe('Próxima: A · dedo mindinho da mão esquerda')
    await digitar('a')
    expect(dica(wrapper)).toBe('Próxima: S · dedo anelar da mão esquerda')
    expect(wrapper.findAll('.tecla.destaque').map((tecla) => tecla.text())).toEqual(['S'])
  })

  it('errou: o recado toma o lugar da dica, e a tecla certa continua acesa', async () => {
    const { wrapper, digitar } = montarArea(CONTEUDO, 1)
    await digitar('f')
    expect(wrapper.find('.dica').exists()).toBe(false)
    expect(wrapper.get('.recado').text()).toBe('Saiu F, mas aqui é A. O cursor espera.')
    expect(wrapper.get('.tecla.destaque').text()).toBe('A')

    await digitar('a')
    expect(dica(wrapper)).toBe('Próxima: S · dedo anelar da mão esquerda')
  })

  it('pedir o teclado no nível 3 não pausa o treino', async () => {
    const { wrapper, digitar } = montarArea(CONTEUDO, 3)
    await digitar('a')
    await wrapper.get('button').trigger('click')
    expect(wrapper.find('.teclado').exists()).toBe(true)
    expect(wrapper.emitted('gravando')).toEqual([[true]])
    await digitar('s')
    expect(wrapper.findAll('.feita')).toHaveLength(2)
  })
})

describe('maiúscula e minúscula', () => {
  it('Caps Lock ligado: avisa e conta como erro', async () => {
    const { wrapper, digitar } = montarArea()
    await digitar('A', { capsLock: true })
    expect(wrapper.get('.aviso').text()).toContain('O Caps Lock tá ligado')
    const [eventos] = wrapper.emitted('digitou')![0] as [Evento[]]
    expect(eventos[0]).toMatchObject({ esperado: 'a', digitado: 'A' })
    expect(analisarSessao(CTX, eventos).erros).toBe(1)
  })

  it('Shift a mais: manda soltar', async () => {
    const { wrapper, digitar } = montarArea()
    await digitar('A')
    expect(wrapper.get('.aviso').text()).toContain('solta o Shift')
  })

  it('Shift faltando (para quando o curso tiver maiúsculas): manda segurar', async () => {
    const { wrapper, digitar } = montarArea({
      texto: 'Asa',
      itens: [{ texto: 'Asa', tipo: 'palavra' }],
    })
    await digitar('a')
    expect(wrapper.get('.aviso').text()).toContain('segura o Shift')
  })
})

describe('acento', () => {
  /** Um texto de uma letra só. */
  const letra = (texto: string): Conteudo => ({ texto, itens: [{ texto, tipo: 'palavra' }] })

  it('esbarrou no ~ (vizinho do ç): avisa na hora, antes de sair qualquer letra', async () => {
    const { wrapper, campo, digitar } = montarArea(letra('ça'))
    apertar(campo, 'Dead')
    await wrapper.vm.$nextTick()
    expect(wrapper.get('.aviso').text()).toBe(
      'Isso aí é um acento: ele tá esperando a próxima letra.',
    )
    expect(wrapper.emitted('digitou')).toBeUndefined() // ainda não é erro

    // Seguiu com o ç: sai "~ç". O ~ conta como erro e o ç anda
    await digitar('~ç')
    expect(wrapper.find('.aviso').exists()).toBe(false)
    expect(wrapper.findAll('.teve-erro').map((feita) => feita.text())).toEqual(['ç'])
  })

  it('saiu ã no lugar de a: explica que sobrou o acento e conta como erro', async () => {
    const { wrapper, digitar } = montarArea(letra('a'))
    await digitar('ã')
    expect(wrapper.get('.aviso').text()).toBe('Saiu com acento, mas aqui é A sem acento.')
    const [eventos] = wrapper.emitted('digitou')![0] as [Evento[]]
    expect(analisarSessao(CTX, eventos).erros).toBe(1)
  })

  it('quando a letra pede acento, o acento esperando não é problema', async () => {
    const { wrapper, campo, digitar } = montarArea(letra('á'))
    apertar(campo, 'Dead')
    await wrapper.vm.$nextTick()
    expect(wrapper.find('.aviso').exists()).toBe(false)

    await digitar('a')
    expect(wrapper.get('.aviso').text()).toBe('Faltou o acento: aqui é Á.')
  })
})

describe('foco e pausa', () => {
  it('abre já gravando, sem precisar clicar', async () => {
    const { wrapper } = montarArea()
    await wrapper.vm.$nextTick()
    expect(wrapper.emitted('gravando')).toEqual([[true]])
    expect(wrapper.find('.pausa').exists()).toBe(false)
  })

  it('perdeu o foco: pausa, avisa e não captura; um clique continua de onde parou', async () => {
    const { wrapper, digitar } = montarArea()
    await digitar('as')
    wrapper.get('textarea').element.blur()
    await wrapper.vm.$nextTick()
    expect(wrapper.get('.pausa').text()).toContain('Pausado')
    expect(wrapper.emitted('gravando')).toEqual([[true], [false]])

    await digitar('a')
    expect(wrapper.findAll('.feita')).toHaveLength(2)

    await wrapper.get('.pausa button').trigger('click')
    expect(wrapper.find('.pausa').exists()).toBe(false)
    await digitar('a')
    expect(wrapper.findAll('.feita')).toHaveLength(3)
  })

  it('a pausa fica fora das médias, mesmo curta', async () => {
    const { wrapper, digitar } = montarArea()
    await digitar('as')
    wrapper.get('textarea').element.blur()
    await wrapper.get('.area').trigger('click')
    await digitar('a', { t: 1200 }) // 1 s depois do "s": sem a pausa, seria uma travada

    const eventos = (wrapper.emitted('digitou')![2] as [Evento[]])[0]
    expect(eventos[2]!.t - eventos[1]!.t).toBeGreaterThan(CTX.config.PAUSA_MS)
  })

  it('sem foco antes da primeira tecla, convida a começar', async () => {
    const { wrapper } = montarArea()
    wrapper.get('textarea').element.blur()
    await wrapper.vm.$nextTick()
    expect(wrapper.get('.pausa').text()).toContain('Bora começar?')
  })

  it('terminou: para de gravar e não mostra a pausa', async () => {
    const { wrapper, digitar } = montarArea()
    await digitar('asa dfd')
    expect(wrapper.emitted('gravando')).toEqual([[true], [false]])
    expect(wrapper.find('.pausa').exists()).toBe(false)
    expect(wrapper.emitted('terminou')).toHaveLength(1)
  })
})

describe('nível 4: dica só depois de errar seguido (H12a)', () => {
  it('um erro mostra só o recado; o segundo na mesma tecla traz a dica, e acertar tira ela', async () => {
    const { wrapper, digitar } = montarArea(CONTEUDO, 4)
    const dica = () => wrapper.find('.dica strong')
    await digitar('d')
    expect(wrapper.get('.recado').text()).toContain('Saiu')
    expect(dica().exists()).toBe(false)

    await digitar('d')
    expect(dica().text()).toBe('A')
    expect(wrapper.get('.recado').text()).toContain('Saiu')

    await digitar('a')
    expect(dica().exists()).toBe(false)
  })
})

describe('as escolhas das Configurações (H34)', () => {
  it('cada tecla avisa a store do som, dizendo se errou', async () => {
    const { digitar } = montarArea()
    const aoDigitar = vi.spyOn(useSomStore(), 'aoDigitar')
    await digitar('afs')
    expect(aoDigitar.mock.calls).toEqual([[false], [true], [false]])
  })

  it('o tamanho do texto muda na hora', async () => {
    const { wrapper } = montarArea()
    const escala = () =>
      wrapper.get<HTMLElement>('.texto').element.style.getPropertyValue('--escala')
    expect(escala()).toBe('1')
    useTextoStore().escolher('maior')
    await wrapper.vm.$nextTick()
    expect(escala()).toBe('1.25')
  })
})
