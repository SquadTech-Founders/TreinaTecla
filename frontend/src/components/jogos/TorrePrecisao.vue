<script setup lang="ts">
// O desenho da Torre de precisão (mockup): a torre de um lado e a sequência da vez do outro. Quem sabe
// quantos andares estão de pé e qual é a sequência é o modo (jogos/torre.ts).
import { computed } from 'vue'

import type { ModoDaTorre } from '@/jogos/torre'
import type { Partida } from '@/jogos/tipos'
import type { ContextoMotor } from '@/motor'

const props = defineProps<{ ctx: ContextoMotor; jogo: ModoDaTorre; partida: Partida }>()

const TEXTOS = {
  proximo: (n: number) => `andar ${n}?`,
  subir: (n: number) => `Digita a sequência inteira sem errar pra subir o andar ${n}:`,
  errou: 'Essa não sobe mais. Termina ela com calma, que já vem outra:',
  espaco: 'espaço',
  escondida: '\u00B7',
  motor: 'sublinhado pontilhado = exercício motor (não é palavra)',
  graus: (graus: number, fim: number) => `inclinação: ${graus} de ${fim} graus`,
}
/** Quantos andares cabem no desenho. Torre mais alta que isso mostra só o topo. */
const CABEM = 8

const andares = computed(() => props.partida.placar.altura!.andares)
/** Os andares que aparecem, de baixo para cima. */
const naTela = computed(() => {
  const escondidos = Math.max(0, andares.value - CABEM)
  return Array.from({ length: andares.value - escondidos }, (_, lugar) => ({
    lugar,
    numero: escondidos + lugar + 1,
  }))
})

const blocos = computed(() => props.jogo.blocos(props.partida))
const letras = computed(() => blocos.value.flatMap((bloco) => bloco.letras))
const errou = computed(() => props.jogo.errou(props.partida))
const graus = computed(() => props.jogo.graus(props.partida))
const digitacao = computed(() => props.partida.digitacao)
/** Só falta o espaço do fim. */
const faltaEspaco = computed(
  () => digitacao.value.posicao - letras.value[0]!.posicao === letras.value.length - 1,
)
/** Quanto da sequência já saiu, de 0 a 1. */
const feito = computed(
  () => (digitacao.value.posicao - letras.value[0]!.posicao) / letras.value.length,
)

function classesDaLetra(posicao: number) {
  const { posicao: cursor, errado, posicoesComErro } = digitacao.value
  return {
    feita: posicao < cursor,
    atual: posicao === cursor,
    errada: posicao === cursor && errado !== null,
    'teve-erro': posicoesComErro.has(posicao),
  }
}
</script>

<template>
  <div class="canteiro">
    <!-- O placar já diz a altura: o leitor de tela pula o desenho -->
    <div class="lado">
      <div class="torre" aria-hidden="true">
        <div class="predio" :style="{ '--graus': `${graus ?? 0}deg` }">
          <TransitionGroup name="andar">
            <span
              v-for="{ lugar, numero } in naTela"
              :key="numero"
              class="andar"
              :style="{ '--lugar': lugar }"
            ></span>
          </TransitionGroup>
          <span class="andar proximo" :class="{ errou }" :style="{ '--lugar': naTela.length }">
            {{ TEXTOS.proximo(andares + 1) }}
          </span>
        </div>
        <span class="chao"></span>
      </div>
      <p v-if="graus !== null" class="graus">
        {{ TEXTOS.graus(graus, ctx.config.TORRE_TORTA_FIM) }}
      </p>
    </div>

    <div class="sequencia">
      <p :class="{ aviso: errou }">{{ errou ? TEXTOS.errou : TEXTOS.subir(andares + 1) }}</p>
      <p class="texto">
        <span
          v-for="{ motor, letras: doBloco } in blocos"
          :key="doBloco[0]!.posicao"
          class="bloco"
          :class="{ motor }"
          ><span
            v-for="{ posicao, letra, escondida } in doBloco"
            :key="posicao"
            class="letra"
            :class="[classesDaLetra(posicao), { espaco: letra === ' ' }]"
            >{{ escondida ? TEXTOS.escondida : letra }}</span
          ></span
        ><span class="confirma" :class="{ apagado: !faltaEspaco }">{{ TEXTOS.espaco }}</span>
      </p>
      <div class="barra" aria-hidden="true">
        <div :class="{ errou }" :style="{ width: `${feito * 100}%` }"></div>
      </div>
      <p class="legenda" :class="{ apagado: !blocos.some((bloco) => bloco.motor) }">
        {{ TEXTOS.motor }}
      </p>
    </div>
  </div>
</template>

<style scoped>
.canteiro {
  display: flex;
  flex-wrap: wrap;
  gap: 28px;
}

.lado {
  flex: 1 1 220px;
  min-width: 0;
}

.sequencia {
  display: flex;
  flex: 2 1 min(440px, 100%);
  flex-direction: column;
  gap: 18px;
  justify-content: center;
  min-width: 0;
}

p {
  margin: 0;
  color: var(--texto2);
  font-size: 15px;
  line-height: 1.5;
}

/* Tudo em em: cada andar ocupa 2.4em. Cabem 8, o próximo e o chão, e nada sai do quadro */
.torre {
  position: relative;
  height: 23.4em;
  font-size: 16px;
  overflow: hidden;
}

.predio {
  position: absolute;
  inset: 0 12% 0.9em;
  transform: rotate(var(--graus));
  transform-origin: bottom center;
  transition: transform 0.4s;
}

.andar {
  position: absolute;
  bottom: calc(var(--lugar) * 2.4em);
  left: calc(var(--lugar) * 3%);
  box-sizing: border-box;
  width: calc(100% - var(--lugar) * 6%);
  height: 2.1em;
  border-radius: var(--raio-p);
  background: var(--roxo);
  opacity: calc(1 - var(--lugar) * 0.06);
  transition:
    bottom 0.3s,
    left 0.3s,
    width 0.3s,
    opacity 0.3s,
    transform 0.3s;
}

.andar.proximo {
  display: flex;
  align-items: center;
  justify-content: center;
  border: 2px dashed var(--roxo);
  background: none;
  color: var(--roxo);
  font-weight: 700;
  opacity: 1;
}

.andar.proximo.errou {
  border-color: var(--erro);
  color: var(--erro);
}

/* O andar novo cai no lugar, e o que perdeu tomba para o lado */
.andar-enter-from {
  opacity: 0;
  transform: translateY(-40px);
}

.andar-leave-active {
  background: var(--erro);
}

.andar-leave-to {
  opacity: 0;
  transform: translate(60%, 40px) rotate(25deg);
}

.chao {
  position: absolute;
  inset: auto 0 0;
  height: 0.6em;
  border-radius: 4px;
  background: var(--borda);
}

.graus {
  margin-top: 8px;
  text-align: center;
}

/* Duas linhas sempre reservadas: a tela não pula quando a sequência cresce */
.texto {
  min-height: 3.4em;
  font-family: var(--fonte-digitacao);
  font-size: 32px;
  line-height: 1.7;
  letter-spacing: 1px;
}

/* Cada bloco é inteiro: a linha nunca quebra no meio dele */
.bloco {
  display: inline-block;
  white-space: pre;
}

.motor .letra:not(.espaco) {
  text-decoration: underline dotted;
  text-underline-offset: 8px;
}

.feita {
  color: var(--sucesso);
}

/* Teve erro: o risco vermelho continua depois de corrigido (RN07) */
.motor .letra.teve-erro,
.letra.teve-erro {
  text-decoration: underline solid var(--erro) 3px;
  text-underline-offset: 4px;
}

.atual {
  border-bottom: 4px solid var(--roxo);
  background: var(--roxo-fundo);
  color: var(--texto);
}

.atual.errada {
  border-bottom-color: var(--erro);
  background: var(--erro-fundo);
  color: var(--erro);
}

.confirma {
  display: inline-block;
  margin-left: 10px;
  padding: 2px 10px;
  border: 1px solid var(--roxo);
  border-radius: var(--raio-p);
  color: var(--roxo);
  font-family: var(--fonte-texto);
  font-size: 13px;
  letter-spacing: 0;
  vertical-align: middle;
}

/* Some sem sair do lugar: a sequência não pula */
.apagado {
  visibility: hidden;
}

.barra {
  height: 8px;
  overflow: hidden;
  border-radius: 6px;
  background: var(--painel2);
}

.barra div {
  height: 100%;
  background: var(--roxo);
}

.barra .errou {
  background: var(--texto2);
}

.aviso {
  color: var(--erro);
}

.legenda {
  font-size: 13px;
}

@media (prefers-reduced-motion: reduce) {
  .predio,
  .andar {
    transition: none;
  }
}

@media (max-height: 840px) {
  .torre {
    font-size: 12px;
  }

  .sequencia {
    gap: 12px;
  }

  .texto {
    font-size: 27px;
  }
}
</style>
