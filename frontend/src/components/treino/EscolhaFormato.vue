<script setup lang="ts">
// A escolha do formato da rodada: um cartão por formato. O que não dá agora diz por quê.
import { computed, onMounted, useTemplateRef } from 'vue'

import BotaoAcao from '@/components/base/BotaoAcao.vue'
import CampoMarcar from '@/components/base/CampoMarcar.vue'
import {
  FORMATOS,
  travaDoFormato,
  type IdDoFormato,
  type Situacao,
  type Trava,
} from '@/curso/formatosDeTreino'
import { formatarPrecisao } from '@/formatos'
import type { ConfigMotor } from '@/motor'
import { useTreinoStore } from '@/stores/treino'

const props = defineProps<{
  situacao: Situacao
  config: ConfigMotor
}>()

const emit = defineEmits<{
  escolheu: [formato: IdDoFormato]
  /** Deixou para o app. */
  sorteou: []
}>()

const TEXTOS = {
  titulo: 'Como você quer treinar agora?',
  explicacao: 'O formato muda a cada rodada, pra não virar decoreba.',
  sortear: 'Deixa o app escolher',
  sempre: 'Quero escolher o formato em toda rodada',
  dicaSempre: 'Desmarcado, o app escolhe, e você troca quando quiser.',
}

const AVISOS: Readonly<Record<Trava, string>> = {
  repetido: 'Você acabou de fazer esse. Ele volta na próxima rodada.',
  dificil: `Abre quando a sua precisão no módulo chegar em ${formatarPrecisao(props.config.AJUDA_COMPLETA_ABAIXO)}.`,
  'duas-maos': 'Abre no Módulo 2, quando chegam as teclas da outra mão.',
  volta: 'Não vale pra essa rodada: agora é hora de treinar todas as teclas.',
}

const treino = useTreinoStore()
const sempre = computed({
  get: () => treino.escolhas.escolher,
  set: (escolher) => treino.mudar({ escolher }),
})

const formatos = computed(() =>
  FORMATOS.map((formato) => {
    const trava = travaDoFormato(formato, props.situacao)
    return { ...formato, aviso: trava && AVISOS[trava] }
  }),
)

// O texto do treino saiu da tela e levou o foco: ele vem para o começo da escolha
const titulo = useTemplateRef('titulo')
onMounted(() => titulo.value?.focus())
</script>

<template>
  <section class="formatos" aria-labelledby="titulo-formatos">
    <h2 id="titulo-formatos" ref="titulo" tabindex="-1">{{ TEXTOS.titulo }}</h2>
    <p>{{ TEXTOS.explicacao }}</p>
    <ul>
      <li v-for="{ id, nome, treina, descricao, aviso } in formatos" :key="id">
        <button type="button" :disabled="aviso !== null" @click="emit('escolheu', id)">
          <strong>{{ nome }}</strong>
          <span>{{ descricao }}</span>
          <span class="pe">{{ aviso ?? `Treina: ${treina.toLowerCase()}` }}</span>
        </button>
      </li>
    </ul>
    <div class="embaixo">
      <CampoMarcar
        v-model="sempre"
        name="escolher"
        :rotulo="TEXTOS.sempre"
        :dica="TEXTOS.dicaSempre"
      />
      <BotaoAcao variante="contorno" @click="emit('sorteou')">{{ TEXTOS.sortear }}</BotaoAcao>
    </div>
  </section>
</template>

<style scoped>
.formatos {
  display: flex;
  flex-direction: column;
  gap: 14px;
}

h2 {
  margin: 0;
  font-size: 28px;
}

h2:focus {
  outline: none; /* o foco aqui é só para o leitor de tela */
}

p {
  margin: 0;
  color: var(--texto2);
  font-size: 15px;
  line-height: 1.5;
}

ul {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(min(280px, 100%), 1fr));
  gap: 14px;
  margin: 8px 0;
  padding: 0;
  list-style: none;
}

button:not(.botao) {
  display: flex;
  flex-direction: column;
  gap: 8px;
  width: 100%;
  height: 100%;
  min-height: 140px;
  padding: 18px 20px;
  border: 1px solid var(--roxo-borda);
  border-radius: var(--raio-g);
  background: var(--painel);
  color: var(--texto2);
  font-family: var(--fonte-texto);
  font-size: 15px;
  line-height: 1.5;
  text-align: left;
  cursor: pointer;
}

button:not(.botao):hover:enabled {
  border-color: var(--roxo);
  background: var(--roxo-fundo);
}

button:not(.botao):disabled {
  border: 1px dashed var(--borda);
  cursor: not-allowed;
}

strong {
  color: var(--texto);
  font-family: var(--fonte-titulo);
  font-size: 20px;
}

/* O que treina e o aviso ficam no pé do cartão, alinhados entre os vizinhos */
.pe {
  margin-top: auto;
  font-size: 14px;
}

button:disabled .pe {
  color: var(--texto);
}

.embaixo {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 14px;
}
</style>
