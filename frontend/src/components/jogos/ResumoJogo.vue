<script setup lang="ts">
// O fim da partida: os pontos, o recorde e como cada tecla ficou. Igual para todos os jogos.
import { computed, onMounted, useTemplateRef } from 'vue'

import BotaoAcao from '@/components/base/BotaoAcao.vue'
import FestaDaMeta from '@/components/meta/FestaDaMeta.vue'
import TeclaPorTecla from '@/components/resultado/TeclaPorTecla.vue'
import { formatarNumero, formatarPrecisaoExata } from '@/formatos'
import type { IdDoJogo, MotivoDoFim, Placar } from '@/jogos/tipos'
import type { ConfigMotor, ResultadoSessao } from '@/motor'

const props = defineProps<{
  config: ConfigMotor
  /** Para voltar para a escolha do modo. */
  jogo: IdDoJogo
  motivo: MotivoDoFim
  placar: Placar
  /** O jogo é de palavras: mostra quantas a pessoa terminou. */
  comPalavras: boolean
  resultado: ResultadoSessao
  /** O recorde antes desta partida. null = foi a primeira. */
  recordeAntes: number | null
}>()
const emit = defineEmits<{ deNovo: [] }>()

// Emoji escrito como código (\u...), para o arquivo ter só caracteres comuns
const TEXTOS = {
  tempo: 'Acabou o tempo! \u{1F3AE}',
  erro: 'Errou, acabou! \u{1F3AE}',
  todas: 'Você fez todas! \u{1F389}',
  vidas: 'Acabaram as vidas! \u{1F327}\uFE0F',
  queda: 'Caiu uma, acabou! \u{1F327}\uFE0F',
  agua: 'A água tomou conta! \u{1F30A}',
  pronta: 'Torre pronta! \u{1F389}',
  desabou: 'A torre não aguentou! \u{1F9F1}',
  recorde: 'Novo recorde! \u{1F3C6}',
  pontos: 'Pontos',
  seuRecorde: 'Seu recorde',
  palavras: 'Palavras',
  andares: 'Andares de pé',
  maior: 'Torre mais alta',
  certas: 'Certas de primeira',
  sequencia: 'Melhor sequência',
  extra: 'Conta na meta do dia e no mapa de calor, mas não aprova módulo.',
  deNovo: 'Jogar de novo',
  outroModo: 'Trocar de modo',
}

/** Na primeira partida não há o que bater, e zero ponto não é recorde de ninguém. */
const bateu = computed(
  () => props.recordeAntes !== null && props.placar.pontos > props.recordeAntes,
)

const numeros = computed(() => {
  const { acertos, erros, precisao } = props.resultado
  const { pontos, melhorSequencia, palavras, altura } = props.placar
  return [
    [TEXTOS.pontos, formatarNumero(pontos)],
    [TEXTOS.seuRecorde, formatarNumero(Math.max(pontos, props.recordeAntes ?? 0))],
    ...(props.comPalavras ? [[TEXTOS.palavras, formatarNumero(palavras)] as const] : []),
    ...(altura
      ? [
          [TEXTOS.andares, String(altura.andares)] as const,
          [TEXTOS.maior, String(altura.maior)] as const,
        ]
      : []),
    [TEXTOS.certas, `${acertos} de ${acertos + erros} (${formatarPrecisaoExata(precisao)})`],
    // Na Torre, "sequência" é outra coisa
    ...(altura ? [] : [[TEXTOS.sequencia, formatarNumero(melhorSequencia)] as const]),
  ] as const
})

// O jogo sumiu da tela: leva o foco para o título. Não vai para o botão porque um espaço
// apertado no embalo começaria outra partida sem querer.
const titulo = useTemplateRef('titulo')
onMounted(() => titulo.value?.focus())
</script>

<template>
  <section class="resumo" aria-labelledby="titulo-resumo">
    <h2 id="titulo-resumo" ref="titulo" tabindex="-1">
      {{ bateu ? TEXTOS.recorde : TEXTOS[motivo] }}
    </h2>
    <dl>
      <div v-for="[rotulo, valor] in numeros" :key="rotulo">
        <dt>{{ rotulo }}</dt>
        <dd>{{ valor }}</dd>
      </div>
    </dl>
    <TeclaPorTecla :resultado="resultado" :config="config" onde="nesta partida" />
    <FestaDaMeta />
    <p>{{ TEXTOS.extra }}</p>
    <div class="botoes">
      <BotaoAcao @click="emit('deNovo')">{{ TEXTOS.deNovo }}</BotaoAcao>
      <BotaoAcao :to="{ name: jogo }" variante="secundario">{{ TEXTOS.outroModo }}</BotaoAcao>
    </div>
  </section>
</template>

<style scoped>
.resumo {
  display: flex;
  flex-direction: column;
  gap: 22px;
  padding: 32px;
  border: 2px solid var(--borda);
  border-radius: 18px;
  background: var(--painel);
}

h2 {
  margin: 0;
  font-size: 28px;
}

h2:focus {
  outline: none; /* o foco aqui é só para o leitor de tela */
}

dl {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(180px, 1fr));
  gap: 12px;
  margin: 0;
}

dl div {
  padding: 16px;
  border: 1px solid var(--borda);
  border-radius: var(--raio-m);
}

dt {
  color: var(--texto2);
  font-size: 13px;
}

dd {
  margin: 4px 0 0;
  font-family: var(--fonte-titulo);
  font-size: 24px;
  font-weight: 700;
}

p {
  margin: 0;
  color: var(--texto2);
}

.botoes {
  display: flex;
  flex-wrap: wrap;
  gap: 12px;
}
</style>
