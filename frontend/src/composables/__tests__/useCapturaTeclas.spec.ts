import { afterEach, describe, expect, it } from 'vitest'

import { enableAutoUnmount, mount } from '@vue/test-utils'
import { defineComponent, h, useTemplateRef } from 'vue'
import { apertar, entrar, teclar } from '@/__tests__/teclado'
import { useCapturaTeclas } from '../useCapturaTeclas'

enableAutoUnmount(afterEach)

/** Monta um campo com a captura ligada e guarda tudo o que ela avisar. */
function montarCaptura() {
  const digitados: [string, number][] = []
  let captura!: ReturnType<typeof useCapturaTeclas>
  const Componente = defineComponent({
    setup() {
      const campo = useTemplateRef<HTMLTextAreaElement>('campo')
      captura = useCapturaTeclas(campo, (caractere, t) => digitados.push([caractere, t]))
      return () => h('textarea', { ref: 'campo' })
    },
  })
  const wrapper = mount(Componente, { attachTo: document.body })
  const campo = wrapper.get('textarea').element
  captura.focar()
  return { wrapper, campo, captura, digitados }
}

describe('tecla comum', () => {
  it('avisa o caractere (do input) com o tempo (do keydown) e esvazia o campo', () => {
    const { campo, digitados } = montarCaptura()
    teclar(campo, 'a', { t: 100.5 })
    teclar(campo, 'ç', { t: 250 })
    teclar(campo, ' ', { t: 400 })
    expect(digitados).toEqual([
      ['a', 100.5],
      ['ç', 250],
      [' ', 400],
    ])
    expect(campo.value).toBe('')
  })

  it('tecla segurada conta uma vez só', () => {
    const { campo, digitados } = montarCaptura()
    teclar(campo, 'a', { t: 0 })
    teclar(campo, 'a', { t: 500, repeat: true })
    teclar(campo, 'a', { t: 530, repeat: true })
    teclar(campo, 's', { t: 700 })
    expect(digitados).toEqual([
      ['a', 0],
      ['s', 700],
    ])
  })

  it.each(['deleteContentBackward', 'insertLineBreak', 'insertFromPaste', 'insertFromDrop'])(
    'não deixa entrar %s (Backspace, Enter, colar, arrastar)',
    (inputType) => {
      const { campo, digitados } = montarCaptura()
      apertar(campo, 'x')
      entrar(campo, 'asdf', { inputType })
      expect(digitados).toEqual([])
      expect(campo.value).toBe('')
    },
  )

  it('texto que não veio do teclado é descartado', () => {
    const { campo, digitados } = montarCaptura()
    entrar(campo, 'a')
    expect(digitados).toEqual([])
    expect(campo.value).toBe('')
  })
})

// O acento no ABNT2 é tecla morta: só aparece junto com a tecla seguinte. Cada
// navegador e sistema conta essa história com eventos diferentes.
describe('teclas mortas', () => {
  // [o que a pessoa aperta, o provisório, o que sai]
  const COMPOSICOES: [string, string, string][] = [
    ['´ + a', '´', 'á'],
    ['~ + a', '~', 'ã'],
    ['Shift+~ + e', '^', 'ê'],
    ['´ + ç', '´', '´ç'],
    ['~ + ç', '~', '~ç'],
  ]

  it.each(COMPOSICOES)('%s no Windows: o caractere já chega pronto', (_, __, pronto) => {
    const { campo, digitados } = montarCaptura()
    apertar(campo, 'Dead', { t: 100 })
    teclar(campo, pronto, { t: 220 })
    expect(digitados).toEqual([...pronto].map((caractere) => [caractere, 220]))
  })

  it.each(COMPOSICOES)('%s no Chrome do Linux: input e depois compositionend', (_, meio, fim) => {
    const { campo, digitados } = montarCaptura()
    const composicao = { inputType: 'insertCompositionText', isComposing: true }
    apertar(campo, 'Process', { t: 100 })
    entrar(campo, meio, composicao)
    expect(digitados).toEqual([]) // só o acento ainda não é um caractere
    apertar(campo, 'Process', { t: 220 })
    entrar(campo, fim, composicao)
    campo.dispatchEvent(new CompositionEvent('compositionend', { data: fim }))
    expect(digitados).toEqual([...fim].map((caractere) => [caractere, 220]))
  })

  it.each(COMPOSICOES)('%s com o input depois do compositionend (Firefox)', (_, meio, fim) => {
    const { campo, digitados } = montarCaptura()
    apertar(campo, 'Dead', { t: 100 })
    entrar(campo, meio, { inputType: 'insertCompositionText', isComposing: true })
    apertar(campo, 'Process', { t: 220 })
    campo.value = fim
    campo.dispatchEvent(new CompositionEvent('compositionend', { data: fim }))
    campo.dispatchEvent(new InputEvent('input', { data: fim, inputType: 'insertCompositionText' }))
    expect(digitados).toEqual([...fim].map((caractere) => [caractere, 220])) // uma vez só
  })

  /** A sequência medida no Chrome do Linux: o acento fica no campo até a próxima tecla. */
  function comporNoLinux(campo: HTMLTextAreaElement, meio: string, fim: string, code = '') {
    const composicao = { inputType: 'insertCompositionText', isComposing: true }
    apertar(campo, 'Process', { t: 100 })
    entrar(campo, meio, composicao)
    apertar(campo, 'Process', { t: 220, code })
    entrar(campo, fim, composicao)
    campo.dispatchEvent(new CompositionEvent('compositionend', { data: fim }))
  }

  it('´ + s (não combinam): acento e letra, no Windows e no Linux (que junta os dois)', () => {
    const windows = montarCaptura()
    apertar(windows.campo, 'Dead', { t: 100 })
    apertar(windows.campo, 's', { t: 220 })
    entrar(windows.campo, '´s')
    const linux = montarCaptura()
    comporNoLinux(linux.campo, '´', '\u015B') // s com agudo

    const esperado = [
      ['´', 220],
      ['s', 220],
    ]
    expect(windows.digitados).toEqual(esperado)
    expect(linux.digitados).toEqual(esperado)
  })

  it("´ + espaço: sai o acento sozinho, no Windows e no Linux (que entrega ')", () => {
    const windows = montarCaptura()
    apertar(windows.campo, 'Dead', { t: 100 })
    apertar(windows.campo, ' ', { t: 220, code: 'Space' })
    entrar(windows.campo, '´')
    const linux = montarCaptura()
    comporNoLinux(linux.campo, '´', "'", 'Space')

    expect(windows.digitados).toEqual([['´', 220]])
    expect(linux.digitados).toEqual([['´', 220]])
  })

  it('o apóstrofo, que tem tecla própria, continua apóstrofo', () => {
    const { campo, digitados } = montarCaptura()
    teclar(campo, "'", { t: 10, code: 'Backquote' })
    expect(digitados).toEqual([["'", 10]])
  })
})

// O acento apertado não mostra nada na tela: sem aviso, parece que o app travou
describe('acento esperando a letra', () => {
  it('avisa no Windows (tecla "Dead") e para quando a letra chega', () => {
    const { campo, captura } = montarCaptura()
    apertar(campo, 'Dead')
    expect(captura.acentoEsperando.value).toBe(true)
    teclar(campo, 'ã')
    expect(captura.acentoEsperando.value).toBe(false)
  })

  it('avisa no Linux (composição) e para quando a letra chega', () => {
    const { campo, captura } = montarCaptura()
    const composicao = { inputType: 'insertCompositionText', isComposing: true }
    apertar(campo, 'Process')
    entrar(campo, '~', composicao)
    expect(captura.acentoEsperando.value).toBe(true)
    apertar(campo, 'Process')
    entrar(campo, 'ã', composicao)
    expect(captura.acentoEsperando.value).toBe(false)
  })

  it('Shift não solta o acento (´ e depois Shift+A faz Á); Backspace solta', () => {
    const { campo, captura } = montarCaptura()
    apertar(campo, 'Dead', { code: 'BracketLeft' })
    apertar(campo, 'Shift', { code: 'ShiftLeft' })
    expect(captura.acentoEsperando.value).toBe(true)
    apertar(campo, 'Backspace', { code: 'Backspace' })
    expect(captura.acentoEsperando.value).toBe(false)
  })

  it('perdeu o foco com o acento esperando: ninguém digitou nada, não conta', () => {
    const { campo, captura, digitados } = montarCaptura()
    apertar(campo, 'Process')
    entrar(campo, '~', { inputType: 'insertCompositionText', isComposing: true })
    // No Linux, o navegador solta o acento no campo antes do blur
    campo.dispatchEvent(new CompositionEvent('compositionend', { data: '~' }))
    captura.soltar()
    expect(digitados).toEqual([])
    expect(captura.acentoEsperando.value).toBe(false)
  })
})

describe('foco e privacidade (RN20)', () => {
  it('só captura com foco: perdeu, para na hora; voltou, continua', () => {
    const { campo, captura, digitados } = montarCaptura()
    expect(captura.gravando.value).toBe(true)

    captura.soltar()
    expect(captura.gravando.value).toBe(false)
    teclar(campo, 'a')
    expect(digitados).toEqual([])

    captura.focar()
    teclar(campo, 's', { t: 10 })
    expect(digitados).toEqual([['s', 10]])
  })

  it('acento pela metade quando o foco saiu não aparece na volta', () => {
    const { campo, captura, digitados } = montarCaptura()
    captura.soltar()
    campo.value = '´' // o navegador fecha a composição depois do blur
    captura.focar()
    teclar(campo, 'a', { t: 10 })
    expect(digitados).toEqual([['a', 10]])
  })

  it('trocou de janela: solta o foco, para não voltar a gravar sozinho', () => {
    const { campo, captura } = montarCaptura()
    // Ao trocar de janela, o navegador avisa o blur mas guarda o campo como elemento ativo
    campo.dispatchEvent(new FocusEvent('blur'))
    expect(captura.gravando.value).toBe(false)
    expect(document.activeElement).not.toBe(campo)
  })

  it('saiu da tela: para de capturar', () => {
    const { wrapper, campo, captura, digitados } = montarCaptura()
    wrapper.unmount()
    expect(captura.gravando.value).toBe(false)
    teclar(campo, 'a')
    expect(digitados).toEqual([])
  })
})

describe('Caps Lock', () => {
  it('descobre que está ligado na primeira tecla', () => {
    const { campo, captura } = montarCaptura()
    expect(captura.capsLock.value).toBe(false)
    teclar(campo, 'A', { capsLock: true })
    expect(captura.capsLock.value).toBe(true)
  })

  // Ao desligar, o Windows já informa "desligado" no keydown; o Linux ainda diz "ligado"
  it.each([false, true])('apertou a tecla: desliga na hora (estado informado: %s)', (informado) => {
    const { campo, captura } = montarCaptura()
    teclar(campo, 'A', { capsLock: true })
    apertar(campo, 'CapsLock', { capsLock: informado })
    expect(captura.capsLock.value).toBe(false)
  })
})
