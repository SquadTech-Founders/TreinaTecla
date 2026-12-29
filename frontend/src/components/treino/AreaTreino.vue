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
import LinhaCorrida from '@/components/treino/LinhaCorrida.vue'
import MemoriaDosDedos from '@/components/treino/MemoriaDosDedos.vue'
import { dividirEmLetras } from '@/components/treino/letras'
import PalavraEmFoco from '@/components/treino/PalavraEmFoco.vue'
import RecadoTecla from '@/components/treino/RecadoTecla.vue'
import { useCapturaTeclas } from '@/composables/useCapturaTeclas'
import { useRecado } from '@/composables/useRecado'
import { useSequenciaNaTela } from '@/composables/useSequenciaNaTela'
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
  /** Como mostrar o texto: linha corrida (o padrão), uma palavra por vez ou de memória. */
  desenho?: 'linha' | 'foco' | 'memoria'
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
  tentaLembrar: (saiu: string) => `Saiu ${saiu}. Não é essa: tenta lembrar.`,
  legendaMotor: 'sublinhado pontilhado = exercício motor (não é palavra)',
}

// shallowRef: a digitação é trocada inteira a cada tecla, não precisa ser reativa por dentro
const digitacao = shallowRef(iniciarDigitacao(props.conteudo.texto))
const terminou = computed(() => terminouDigitacao(digitacao.value))

/** Na Memória dos dedos, as sequências vêm coladas: não há espaço para digitar entre elas. */
const itens = computed(() =>
  dividirEmLetras(props.conteudo, props.desenho === 'memoria' ? '' : ' '),
)
const temMotor = computed(() => itens.value.some((item) => item.motor))
/** O item em que o cursor está. No fim do texto, continua no último. */
const itemAtual = computed(() => {
  const { posicao } = digitacao.value
  const indice = itens.value.findIndex(
    ({ letras }) => letras[letras.length - 1]!.posicao >= posicao,
  )
  return indice === -1 ? itens.value.length - 1 : indice
})

/** As escolhas da pessoa nas Configurações. */
const som = useSomStore()
const tamanho = useTextoStore()

const campo = useTemplateRef('campo')
const { gravando, capsLock, acentoEsperando, focar, soltar } = useCapturaTeclas(
  campo,
  (caractere, t) => {
    if (terminou.value || mostrando.value) return // ainda é hora de olhar a sequência
    digitacao.value = digitarCaractere(props.ctx, digitacao.value, caractere, t)
    som.aoDigitar(digitacao.value.errado !== null)
    emit('digitou', digitacao.value.eventos)
    if (terminou.value) {
      soltar()
      emit('terminou', digitacao.value.eventos)
    }
  },
)

/** Na Memória dos dedos: a sequência está na tela, e ainda não dá para digitar. */
const mostrando = useSequenciaNaTela(
  computed(() => (props.desenho === 'memoria' ? itemAtual.value : null)),
  gravando,
  props.ctx.config.MEMORIA_MOSTRA_MS,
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

const COMO_DESENHAR = { linha: LinhaCorrida, foco: PalavraEmFoco, memoria: MemoriaDosDedos }

const { erro, aviso } = useRecado(digitacao, capsLock, acentoEsperando)

/** Errou seguido a mesma tecla: no nível 4, a dica do dedo aparece. */
const travou = computed(
  () => errosSeguidos(digitacao.value) >= props.ctx.config.ERROS_PARA_DICA && !terminou.value,
)

/** Na Memória dos dedos, o primeiro erro não conta qual era a letra: a pessoa ainda tenta lembrar. */
const recado = computed(() => {
  if (props.desenho !== 'memoria' || !erro.value || travou.value) {
    return { erro: erro.value, aviso: aviso.value }
  }
  return { erro: null, aviso: aviso.value ?? TEXTOS.tentaLembrar(erro.value.saiu) }
})

const proxima = computed(() => digitacao.value.alvos[digitacao.value.posicao])
const comecou = computed(() => digitacao.value.eventos.length > 0)
</script>

<template>
  <!-- mousedown.prevent: clicar dentro da área não tira o foco do campo (nem pausa) -->
  <section
    class="area"
    :class="{ gravando }"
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
      <component
        :is="COMO_DESENHAR[desenho ?? 'linha']"
        :class="{ apagado: !gravando && !terminou }"
        :escala="tamanho.escala"
        :teste="teste"
        :itens="itens"
        :atual="itemAtual"
        :digitacao="digitacao"
        :mostrando="mostrando"
        :mostra-ms="ctx.config.MEMORIA_MOSTRA_MS"
        :travou="travou"
      />

      <CaixaPausa v-if="!gravando && !terminou" :comecou="comecou" />
    </div>

    <slot name="meio" />

    <AjudaVisual
      :nivel="ajuda"
      :proxima="proxima"
      :liberadas="liberadas"
      :tem-recado="recado.aviso !== null || recado.erro !== null"
      :travou="travou"
      :teste="teste"
      @pediu="emit('pediuAjuda')"
    >
      <template #recado>
        <RecadoTecla :aviso="recado.aviso" :erro="recado.erro" />
      </template>
      <template #legenda>
        <p v-if="temMotor && desenho !== 'memoria'" class="legenda">{{ TEXTOS.legendaMotor }}</p>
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

/* O texto fica quase sumido na pausa: dá para ver que ele continua ali, mas não para ler */
.apagado {
  opacity: 0.15;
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
}
</style>
