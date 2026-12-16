// Ajudante dos testes: imita o que o navegador faz quando uma tecla é apertada
// num <textarea>. O jsdom não tem teclado de verdade: aqui os eventos saem na
// mesma ordem, e o texto entra no campo do mesmo jeito.

export interface OpcoesTecla {
  /** A posição física (event.code), quando ela importa: 'Space', 'ShiftLeft', 'Semicolon'. */
  code?: string
  /** O instante da tecla (event.timeStamp), em milissegundos. */
  t?: number
  /** Tecla segurada: o navegador repete o keydown sozinho. */
  repeat?: boolean
  capsLock?: boolean
}

export function apertar(campo: HTMLElement, key: string, opcoes: OpcoesTecla = {}) {
  const { t = 0, code = '', repeat = false, capsLock = false } = opcoes
  const evento = new KeyboardEvent('keydown', {
    key,
    code,
    repeat,
    modifierCapsLock: capsLock,
    bubbles: true,
    cancelable: true,
  })
  Object.defineProperty(evento, 'timeStamp', { value: t })
  campo.dispatchEvent(evento)
  return evento
}

/** O texto chega no campo: beforeinput (que pode cancelar) e depois input. */
export function entrar(
  campo: HTMLTextAreaElement,
  data: string | null,
  { inputType = 'insertText', isComposing = false } = {},
) {
  const antes = new InputEvent('beforeinput', { data, inputType, isComposing, cancelable: true })
  campo.dispatchEvent(antes)
  if (antes.defaultPrevented) return
  // Numa composição, o texto novo substitui o provisório; fora dela, é somado
  campo.value = isComposing ? (data ?? '') : campo.value + (data ?? '')
  campo.dispatchEvent(new InputEvent('input', { data, inputType, isComposing }))
}

/** Uma tecla comum: desce e o caractere aparece no campo. */
export function teclar(campo: HTMLTextAreaElement, caractere: string, opcoes: OpcoesTecla = {}) {
  apertar(campo, caractere, opcoes)
  entrar(campo, caractere)
}
