// Módulo 0 · Posicionamento das mãos (doc 01, seção 6.1): o F e o J pelos risquinhos,
// o dedo de cada tecla e a postura. Não tem teste nem nota, então não é uma etapa do
// banco (V2__dados_iniciais.sql): o conteúdo mora aqui e na Modulo0View.
//
// Aqui ficam as regras da parte 3, "Testa a casa": acende uma tecla por vez e a pessoa
// aperta com o dedo certo. Errar não conta nada. Vale a POSIÇÃO da tecla (event.code), e
// não a letra que saiu: assim funciona até num teclado que ainda não está em ABNT2.
import { embaralhar, type Aleatorio } from '@/motor'
import { codigoDoCaractere } from '@/teclado/abnt2'
import { dedoDaTecla } from '@/teclado/dedos'

/** O que o "Testa a casa" pede: as oito teclas da casa e o espaço dos polegares. */
export const TECLAS_DO_TESTE: readonly string[] = [...'asdfjklç ']

/**
 * A ordem das teclas: cada uma `vezes` vezes, embaralhadas em rodadas e nunca a mesma
 * duas vezes seguidas (repetir o mesmo estímulo em seguida atrapalha: Vleugels, 2020).
 */
export function sequenciaDaCasa(vezes: number, rng: Aleatorio): string[] {
  const sequencia: string[] = []
  for (let rodada = 0; rodada < vezes; rodada++) {
    const nova = embaralhar([...TECLAS_DO_TESTE], rng)
    // Dentro de uma rodada não há repetição. Só a emenda pode repetir: aí a primeira
    // tecla da rodada troca de lugar com a segunda.
    const ultima = sequencia[sequencia.length - 1]
    if (nova[0] === ultima) [nova[0], nova[1]] = [nova[1] as string, nova[0] as string]
    sequencia.push(...nova)
  }
  return sequencia
}

/**
 * Como conta a tecla apertada (event.code) quando o pedido é `alvo` ('s', ' ').
 * null = não é tecla de escrever (Tab, Shift, Enter, setas): fica de fora.
 */
export function respostaDaTecla(alvo: string, codigo: string): 'certa' | 'errada' | null {
  if (codigo === codigoDoCaractere(alvo)) return 'certa'
  return dedoDaTecla(codigo) ? 'errada' : null
}
