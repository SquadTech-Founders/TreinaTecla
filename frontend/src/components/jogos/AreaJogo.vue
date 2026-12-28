<script setup lang="ts">
// A área de qualquer jogo: captura as teclas, conta o tempo, mostra o placar e o recado do erro. O
// desenho do jogo entra no slot e recebe a partida; as regras vêm do contrato (src/jogos/tipos.ts).
//
// O relógio começa na primeira tecla e para na pausa. Pausado, o desenho some: senão daria para ler a
// próxima letra com o tempo parado.
import { computed, onMounted, shallowRef, useTemplateRef, watch } from 'vue'

import AjudaVisual from '@/components/teclado/AjudaVisual.vue'
import CaixaPausa from '@/components/treino/CaixaPausa.vue'
import RecadoTecla from '@/components/treino/RecadoTecla.vue'
import { useCapturaTeclas } from '@/composables/useCapturaTeclas'
import { useCronometro } from '@/composables/useCronometro'
import { useRecado } from '@/composables/useRecado'
import { formatarNumero, formatarPrecisao, formatarTempo } from '@/formatos'
import { iniciarPartida, passarTempo, teclarNaPartida } from '@/jogos/partida'
import type { Jogo, NumeroDoPlacar, Partida, PedidoDeConteudo } from '@/jogos/tipos'
import { analisarSessao, errosSeguidos, pausarDigitacao } from '@/motor'
import { useSomStore } from '@/stores/som'

const props = defineProps<{
  /** Uma partida só: para outra, monte o componente de novo. */
  jogo: Jogo
  pedido: PedidoDeConteudo
}>()

const emit = defineEmits<{
  terminou: [partida: Partida]
  gravando: [valor: boolean]
  /** Saiu a primeira tecla. */
  comecou: []
}>()

const TEXTOS = {
  area: 'Área do jogo',
  placar: 'Placar',
  campo: 'Digite o que o jogo pedir',
  pontos: 'Pontos',
  sequencia: 'Sequência certinha',
  erros: 'Erros',
  palavras: 'Palavras',
  precisao: 'Precisão',
  andares: 'Andares',
  perfeitas: 'Perfeitas seguidas',
  tempo: 'Tempo',
  faltam: 'Faltam',
  vidas: 'Vidas',
  restam: ({ restam, total }: { restam: number; total: number }) => `${restam} de ${total}`,
}

// shallowRef: a partida é trocada inteira a cada tecla, não precisa ser reativa por dentro
const partida = shallowRef(iniciarPartida(props.jogo, props.pedido))
const acabou = shallowRef(false)
const digitacao = computed(() => partida.value.digitacao)
const comecou = computed(() => digitacao.value.eventos.length > 0)

const som = useSomStore()
const campo = useTemplateRef('campo')
const { gravando, capsLock, acentoEsperando, focar, soltar } = useCapturaTeclas(
  campo,
  (caractere, t) => {
    if (acabou.value) return
    if (comecou.value) {
      // O relógio só se atualiza de tempos em tempos, e o anel precisa do instante da tecla
      atualizar()
      partida.value = passarTempo(props.jogo, props.pedido, partida.value, tempoMs.value)
      if (conferirFim()) return
    } else emit('comecou')
    partida.value = teclarNaPartida(props.jogo, props.pedido, partida.value, caractere, t)
    som.aoDigitar(digitacao.value.errado !== null)
    conferirFim()
  },
)

const { passou: tempoMs, atualizar } = useCronometro(
  computed(() => gravando.value && comecou.value),
)
watch(tempoMs, (agora) => {
  if (acabou.value) return
  partida.value = passarTempo(props.jogo, props.pedido, partida.value, agora)
  conferirFim()
})

/** Acabou? Avisa uma vez só. */
function conferirFim(): boolean {
  if (!props.jogo.fim(props.pedido.ctx, partida.value)) return false
  acabou.value = true
  soltar()
  emit('terminou', partida.value)
  return true
}

watch(
  gravando,
  (valor) => {
    if (!valor) {
      partida.value = { ...partida.value, digitacao: pausarDigitacao(partida.value.digitacao) }
    }
    emit('gravando', valor)
  },
  { flush: 'sync' },
)

// Abriu a tela: já dá para jogar, sem precisar clicar
onMounted(focar)

/** Botão Pausar / Continuar do cabeçalho. */
function alternarPausa() {
  if (gravando.value) soltar()
  else focar()
}
defineExpose({ alternarPausa })

const { erro, aviso } = useRecado(digitacao, capsLock, acentoEsperando)
const travou = computed(
  () => errosSeguidos(digitacao.value) >= props.pedido.ctx.config.ERROS_PARA_DICA,
)
const proxima = computed(() => digitacao.value.alvos[digitacao.value.posicao])

const placar = computed(() => {
  const { pontos, sequencia, palavras, altura } = partida.value.placar
  const { erros, precisao } = analisarSessao(props.pedido.ctx, digitacao.value.eventos)
  const numeros: Record<NumeroDoPlacar, { valor: string; classe?: string }> = {
    sequencia: { valor: String(sequencia), classe: 'certa' },
    erros: { valor: String(erros), classe: 'errada' },
    palavras: { valor: formatarNumero(palavras) },
    // Antes da primeira tecla não há o que medir
    precisao: { valor: comecou.value ? formatarPrecisao(precisao) : '-' },
    andares: { valor: String(altura?.andares ?? 0) },
    perfeitas: { valor: String(altura?.perfeitas ?? 0), classe: 'certa' },
  }
  return [
    { rotulo: TEXTOS.pontos, valor: formatarNumero(pontos) },
    ...props.jogo.numeros.map((nome) => ({ rotulo: TEXTOS[nome], ...numeros[nome] })),
    ...quantoFalta(partida.value),
  ]
})
const vidas = computed(() => partida.value.placar.vidas)

/** O último quadro do placar: o tempo que resta ou, sem relógio, quantas letras, palavras ou sequências faltam. */
function quantoFalta(agora: Partida) {
  const { limiteMs } = agora.placar
  if (limiteMs !== null) {
    // Arredonda para cima: 0:00 só quando acabou
    const segundos = Math.ceil(Math.max(0, limiteMs - agora.tempoMs) / 1000)
    return [{ rotulo: TEXTOS.tempo, valor: formatarTempo(segundos * 1000) }]
  }
  const faltam = props.jogo.faltam(props.pedido.ctx, agora)
  return faltam === null ? [] : [{ rotulo: TEXTOS.faltam, valor: String(faltam) }]
}
</script>

<template>
  <div class="jogo">
    <dl class="placar" :aria-label="TEXTOS.placar">
      <div v-for="{ rotulo, valor, classe } in placar" :key="rotulo">
        <dt>{{ rotulo }}</dt>
        <dd :class="classe">{{ valor }}</dd>
      </div>
      <div v-if="vidas">
        <dt>{{ TEXTOS.vidas }}</dt>
        <dd class="vidas" role="img" :aria-label="TEXTOS.restam(vidas)">
          <svg
            v-for="n in vidas.total"
            :key="n"
            :class="{ perdida: n > vidas.restam }"
            viewBox="0 0 24 24"
            aria-hidden="true"
          >
            <path d="M12 21s-8-5.3-8-11a4.5 4.5 0 0 1 8-2.8A4.5 4.5 0 0 1 20 10c0 5.7-8 11-8 11z" />
          </svg>
        </dd>
      </div>
    </dl>

    <!-- mousedown.prevent: clicar dentro da área não tira o foco do campo (nem pausa) -->
    <section
      class="area"
      :class="{ gravando }"
      :aria-label="TEXTOS.area"
      @mousedown.prevent
      @click="focar"
    >
      <textarea
        ref="campo"
        class="campo"
        :aria-label="TEXTOS.campo"
        aria-describedby="desenho-do-jogo"
        autocomplete="off"
        autocapitalize="off"
        autocorrect="off"
        spellcheck="false"
      ></textarea>
      <div class="quadro">
        <div id="desenho-do-jogo" class="desenho" :class="{ escondido: !gravando }">
          <slot :partida="partida" />
        </div>
        <CaixaPausa v-if="!gravando && !acabou" :comecou="comecou" />
      </div>
      <AjudaVisual
        :nivel="4"
        :proxima="proxima"
        :liberadas="pedido.teclas"
        :tem-recado="aviso !== null || erro !== null"
        :travou="travou"
      >
        <template #recado><RecadoTecla :aviso="aviso" :erro="erro" /></template>
      </AjudaVisual>
    </section>
  </div>
</template>

<style scoped>
.jogo {
  display: flex;
  flex-direction: column;
  gap: 18px;
}

.placar {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(150px, 1fr));
  gap: 12px;
  margin: 0;
}

.placar div {
  padding: 14px 16px;
  border: 1px solid var(--borda);
  border-radius: 14px;
  background: var(--painel);
}

dt {
  color: var(--texto2);
  font-size: 13px;
}

dd {
  margin: 4px 0 0;
  font-family: var(--fonte-titulo);
  font-size: 28px;
  font-weight: 700;
  font-variant-numeric: tabular-nums;
}

.certa {
  color: var(--sucesso);
}

.errada {
  color: var(--erro);
}

.vidas {
  display: flex;
  gap: 6px;
}

.vidas svg {
  width: 26px;
  height: 1.2em;
  fill: var(--erro);
  stroke: var(--erro);
  stroke-width: 2;
}

.vidas .perdida {
  fill: none;
  stroke: var(--texto2);
}

.area {
  position: relative;
  display: flex;
  flex-direction: column;
  gap: 18px;
  padding: 28px 32px;
  border: 2px solid var(--borda);
  border-radius: 20px;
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
}

/* Some sem sair do lugar: a tela não pula na pausa */
.escondido {
  visibility: hidden;
}

/* Tela baixa (notebook): o placar e a área precisam aparecer juntos */
@media (max-height: 840px) {
  .jogo {
    gap: 12px;
  }

  .placar div {
    padding: 8px 14px;
  }

  dd {
    font-size: 22px;
  }

  .area {
    gap: 12px;
    padding: 18px 32px;
  }
}
</style>
