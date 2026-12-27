<script setup lang="ts">
// Área de treino (H06): mostra o texto, captura as teclas e marca acerto e erro.
//
// Modo travado (DEC-009): errou, o cursor fica vermelho, treme, diz qual tecla saiu
// e espera a certa.
// Perdeu o foco, pausa; para voltar, é só clicar. Cada tecla vira um evento
// { esperado, digitado, t }, o formato que o motor analisa (registrarSessao).
//
// O que NÃO é daqui: o teclado, as mãos e a dica do dedo (AjudaVisual), os números da
// sessão e o resultado (a tela que usa a área cuida disso, com os eventos que ela emite).
import { computed, onMounted, shallowRef, useTemplateRef, watch } from 'vue'

import AjudaVisual from '@/components/teclado/AjudaVisual.vue'
import CaixaPausa from '@/components/treino/CaixaPausa.vue'
import RecadoTecla from '@/components/treino/RecadoTecla.vue'
import { useCapturaTeclas } from '@/composables/useCapturaTeclas'
import { useRecado } from '@/composables/useRecado'
import {
  digitarCaractere,
  errosSeguidos,
  iniciarDigitacao,
  pausarDigitacao,
  terminouDigitacao,
  type Conteudo,
  type ContextoMotor,
  type Evento,
  type NivelAjuda,
} from '@/motor'
import { useSomStore } from '@/stores/som'
import { useTextoStore } from '@/stores/texto'

const props = defineProps<{
  ctx: ContextoMotor
  /** O que digitar. Para trocar de texto, troque a :key do componente. */
  conteudo: Conteudo
  /** Quanta ajuda visual mostrar (nivelDeAjuda do motor). */
  ajuda: NivelAjuda
  /** As teclas já ensinadas ('a', 's', ' '). */
  liberadas: readonly string[]
  /** É um teste: muda os textos da ajuda. */
  teste?: boolean
}>()

const emit = defineEmits<{
  /** A cada tecla, com todos os eventos até agora. */
  digitou: [eventos: readonly Evento[]]
  /** Saiu o último caractere do texto. */
  terminou: [eventos: readonly Evento[]]
  /** true = capturando o teclado; false = pausado ou terminado. */
  gravando: [valor: boolean]
  /** Pediu o teclado de volta (só no nível 3). */
  pediuAjuda: []
}>()

const TEXTOS = {
  legendaMotor: 'sublinhado pontilhado = exercício motor (não é palavra)',
}

// shallowRef: a digitação é trocada inteira a cada tecla, não precisa ser reativa por dentro
const digitacao = shallowRef(iniciarDigitacao(props.conteudo.texto))
const terminou = computed(() => terminouDigitacao(digitacao.value))

/** As escolhas da pessoa nas Configurações. */
const som = useSomStore()
const tamanho = useTextoStore()

const campo = useTemplateRef('campo')
const { gravando, capsLock, acentoEsperando, focar, soltar } = useCapturaTeclas(
  campo,
  (caractere, t) => {
    if (terminou.value) return
    digitacao.value = digitarCaractere(props.ctx, digitacao.value, caractere, t)
    som.aoDigitar(digitacao.value.errado !== null)
    emit('digitou', digitacao.value.eventos)
    if (terminou.value) {
      soltar()
      emit('terminou', digitacao.value.eventos)
    }
  },
)

watch(
  gravando,
  (valor) => {
    if (!valor) digitacao.value = pausarDigitacao(digitacao.value)
    emit('gravando', valor)
  },
  { flush: 'sync' },
)

// Abriu a tela: já dá para digitar, sem precisar clicar
onMounted(focar)

/** Botão Pausar / Continuar do cabeçalho. */
function alternarPausa() {
  if (gravando.value) soltar()
  else focar()
}
defineExpose({ alternarPausa })

/**
 * Os itens com as letras e a posição de cada uma no texto. O espaço fica junto do
 * item anterior: assim a linha só quebra entre itens e o espaço nunca some no fim dela.
 */
const itens = computed(() => {
  let posicao = 0
  const ultimo = props.conteudo.itens.length - 1
  return props.conteudo.itens.map((item, i) => {
    const texto = item.texto.normalize('NFC') + (i < ultimo ? ' ' : '')
    return {
      motor: item.tipo === 'motor',
      letras: [...texto].map((letra) => ({ letra, posicao: posicao++ })),
    }
  })
})
const temMotor = computed(() => itens.value.some((item) => item.motor))

function classesDaLetra(posicao: number) {
  const d = digitacao.value
  const atual = posicao === d.posicao
  return {
    feita: posicao < d.posicao,
    atual,
    errada: atual && d.errado !== null,
    'teve-erro': posicao < d.posicao && d.posicoesComErro.has(posicao),
  }
}

/** A letra errada ganha uma chave nova a cada erro: o Vue recria e ela treme de novo. */
function chaveDaLetra(posicao: number) {
  const { posicao: cursor, errado, eventos } = digitacao.value
  return posicao === cursor && errado !== null ? `${posicao}-${eventos.length}` : posicao
}

const { erro, aviso } = useRecado(digitacao, capsLock, acentoEsperando)

/** Errou seguido a mesma tecla: no nível 4, a dica do dedo aparece. */
const travou = computed(
  () => errosSeguidos(digitacao.value) >= props.ctx.config.ERROS_PARA_DICA && !terminou.value,
)

const proxima = computed(() => digitacao.value.alvos[digitacao.value.posicao])
const comecou = computed(() => digitacao.value.eventos.length > 0)
</script>

<template>
  <!-- mousedown.prevent: clicar dentro da área não tira o foco do campo (nem pausa) -->
  <section
    class="area"
    :class="{ gravando, teste }"
    aria-label="Área de treino"
    @mousedown.prevent
    @click="focar"
  >
    <!-- O campo que recebe as teclas. Invisível: quem mostra o texto é o parágrafo abaixo -->
    <textarea
      ref="campo"
      class="campo"
      aria-label="Digite o texto do treino"
      aria-describedby="texto-treino"
      autocomplete="off"
      autocapitalize="off"
      autocorrect="off"
      spellcheck="false"
    ></textarea>

    <div class="quadro">
      <p
        id="texto-treino"
        class="texto"
        :class="{ apagado: !gravando && !terminou }"
        :style="{ '--escala': tamanho.escala }"
      >
        <span v-for="(item, i) in itens" :key="i" class="item" :class="{ motor: item.motor }"
          ><span
            v-for="{ letra, posicao } in item.letras"
            :key="chaveDaLetra(posicao)"
            class="letra"
            :class="[classesDaLetra(posicao), { espaco: letra === ' ' }]"
            >{{ letra }}</span
          ></span
        >
      </p>

      <CaixaPausa v-if="!gravando && !terminou" :comecou="comecou" />
    </div>

    <AjudaVisual
      :nivel="ajuda"
      :proxima="proxima"
      :liberadas="liberadas"
      :tem-recado="aviso !== null || erro !== null"
      :travou="travou"
      :teste="teste"
      @pediu="emit('pediuAjuda')"
    >
      <template #recado>
        <RecadoTecla :aviso="aviso" :erro="erro" />
      </template>
      <template #legenda>
        <p v-if="temMotor" class="legenda">{{ TEXTOS.legendaMotor }}</p>
      </template>
    </AjudaVisual>
  </section>
</template>

<style scoped>
.area {
  position: relative;
  display: flex;
  flex-direction: column;
  gap: 18px;
  padding: 32px;
  border: 2px solid var(--borda);
  border-radius: 18px;
  background: var(--painel);
  cursor: text;
}

.area.gravando {
  border-color: var(--roxo-borda);
}

.campo {
  position: absolute;
  top: 32px;
  left: 32px;
  width: 1px;
  height: 1px;
  padding: 0;
  border: 0;
  opacity: 0;
  resize: none;
  pointer-events: none;
}

.quadro {
  position: relative;
  min-height: 150px;
}

.texto {
  margin: 0;
  color: var(--texto2);
  font-family: var(--fonte-digitacao);
  font-size: calc(34px * var(--escala));
  line-height: 1.7;
  letter-spacing: 1px;
  /* Sem isto, o Chrome não apaga o pontilhado da última linha na pausa */
  will-change: opacity;
}

.texto.apagado {
  opacity: 0.15;
}

/* Cada item é um bloco: a linha nunca quebra no meio dele */
.item {
  display: inline-block;
  white-space: pre;
}

.espaco {
  padding-right: 6px;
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

/* Errou: fica vermelha, dá uma tremidinha e o cursor espera a tecla certa */
.atual.errada {
  border-bottom-color: var(--erro);
  background: var(--erro-fundo);
  color: var(--erro);
  position: relative; /* a tremida mexe no "left": não empurra as letras do lado */
  animation: tremer 0.25s;
}

@keyframes tremer {
  25%,
  75% {
    left: -4px;
  }
  50% {
    left: 4px;
  }
}

/* Quem desliga animações no sistema fica com a cor e a frase */
@media (prefers-reduced-motion: reduce) {
  .atual.errada {
    animation: none;
  }
}

.legenda {
  margin: 0;
  color: var(--texto2);
  font-size: 13px;
}

/* Tela baixa (notebook): texto, mãos e teclado precisam aparecer juntos */
@media (max-height: 840px) {
  .area {
    gap: 12px;
    padding: 18px 32px;
  }

  .quadro {
    min-height: 106px;
  }

  .texto {
    font-size: calc(28px * var(--escala));
    line-height: 1.55;
  }

  /* O texto do teste chega a 4 linhas: menor, o teclado inteiro continua na tela */
  .teste .texto {
    font-size: calc(25px * var(--escala));
    line-height: 1.5;
  }
}
</style>
