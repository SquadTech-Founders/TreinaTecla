// Captura de teclas (doc 02, seção 2): transforma o teclado em caracteres com tempo.
//
// Usa um <textarea> invisível com foco e dois eventos juntos:
//   keydown  → QUANDO a tecla desceu (event.timeStamp, em milissegundos);
//   input    → QUAL caractere saiu, já pronto. É o que resolve o ç, o Shift e
//              as teclas mortas: ´ e depois a chegam aqui como um "á" só.
//
// O caractere é lido do próprio campo, que é esvaziado em seguida. Cada navegador
// e sistema monta o acento com uma sequência diferente de eventos, mas em todos o
// texto final está no campo quando a composição acaba.
//
// Privacidade (RN20): os ouvintes de teclado só existem enquanto o campo está com
// foco. Perdeu o foco (clicou fora, trocou de aba, saiu da tela), param na hora.
import { onBeforeUnmount, onMounted, ref, type Ref } from 'vue'

/** Só texto digitado entra. Colar, arrastar, desfazer, Backspace e Enter ficam de fora. */
const ENTRADAS_ACEITAS = new Set(['insertText', 'insertCompositionText'])

export function useCapturaTeclas(
  campo: Readonly<Ref<HTMLTextAreaElement | null>>,
  aoDigitar: (caractere: string, t: number) => void,
) {
  /** O campo está com foco: as teclas estão sendo capturadas agora. */
  const gravando = ref(false)
  const capsLock = ref(false)

  /** A última tecla que desceu: quando, e se é repetição de tecla segurada. */
  let ultimaTecla: { t: number; segurada: boolean } | null = null

  function aoApertar(evento: KeyboardEvent) {
    ultimaTecla = { t: evento.timeStamp, segurada: evento.repeat }
    if (evento.key !== 'CapsLock') capsLock.value = evento.getModifierState('CapsLock')
    // Na própria tecla Caps Lock, o Windows informa o estado depois da mudança e o
    // Linux, o de antes. Então aqui só inverte; a tecla seguinte confirma o valor.
    else if (!evento.repeat) capsLock.value = !capsLock.value
  }

  function antesDeEntrar(evento: InputEvent) {
    if (!ENTRADAS_ACEITAS.has(evento.inputType)) evento.preventDefault()
  }

  function aoEntrar(evento: Event) {
    // No meio de uma composição (o acento ainda sem a letra): espera ela acabar
    if (!(evento as InputEvent).isComposing) lerCampo()
  }

  /** Tira do campo o que foi digitado e avisa, caractere por caractere. */
  function lerCampo() {
    const elemento = campo.value
    if (!elemento) return
    const texto = elemento.value.normalize('NFC')
    elemento.value = ''
    // Sem keydown antes não foi o teclado; tecla segurada não é digitação
    if (!ultimaTecla || ultimaTecla.segurada) return
    for (const caractere of texto) aoDigitar(caractere, ultimaTecla.t)
  }

  function ligar() {
    const elemento = campo.value
    if (!elemento || gravando.value) return
    gravando.value = true
    ultimaTecla = null
    capsLock.value = false // ainda não dá para saber: a primeira tecla diz
    elemento.value = '' // acento que ficou pela metade quando o foco saiu
    elemento.addEventListener('keydown', aoApertar)
    elemento.addEventListener('beforeinput', antesDeEntrar)
    elemento.addEventListener('input', aoEntrar)
    elemento.addEventListener('compositionend', lerCampo)
  }

  function desligar() {
    const elemento = campo.value
    if (!elemento || !gravando.value) return
    gravando.value = false
    elemento.removeEventListener('keydown', aoApertar)
    elemento.removeEventListener('beforeinput', antesDeEntrar)
    elemento.removeEventListener('input', aoEntrar)
    elemento.removeEventListener('compositionend', lerCampo)
    // Ao trocar de janela, o navegador guarda o foco e devolveria sozinho na volta.
    // Soltando aqui, a captura só volta quando a pessoa clicar para continuar.
    elemento.blur()
  }

  onMounted(() => {
    campo.value?.addEventListener('focus', ligar)
    campo.value?.addEventListener('blur', desligar)
  })
  onBeforeUnmount(desligar)

  return {
    gravando,
    capsLock,
    /** Põe o foco no campo: começa (ou volta) a capturar. */
    focar: () => campo.value?.focus({ preventScroll: true }),
    /** Tira o foco do campo: para de capturar. */
    soltar: () => campo.value?.blur(),
  }
}
