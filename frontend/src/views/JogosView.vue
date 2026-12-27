<script setup lang="ts">
// Jogos (mockup): um cartão por jogo, com o que ele treina e o recorde.
//
// Abrem depois da aula do Módulo 1, porque um jogo só usa tecla já ensinada (RN01). No celular a tela
// aparece inteira, e o botão Jogar leva para o aviso de teclado.
import { computed, useTemplateRef } from 'vue'

import AvisoApi from '@/components/AvisoApi.vue'
import BotaoAcao from '@/components/base/BotaoAcao.vue'
import EsperaDaConta from '@/components/jornada/EsperaDaConta.vue'
import CapaDoJogo from '@/components/jogos/CapaDoJogo.vue'
import { useModulos } from '@/composables/useModulos'
import { indiceEnsinado } from '@/curso/mapa'
import { formatarPontos } from '@/formatos'
import { JOGOS, NOME_DA_HABILIDADE, recordeDe } from '@/jogos/catalogo'
import { useEnvioStore } from '@/stores/envio'
import { useProgressoStore } from '@/stores/progresso'

// Emoji escrito como código (\u...), para o arquivo ter só caracteres comuns
const TEXTOS = {
  titulo: 'Jogos',
  explicacao:
    'Cada jogo treina uma coisa diferente e só usa as teclas que você já aprendeu. Conta na meta do dia e no mapa de calor, mas não aprova módulo.',
  carregando: 'Arrumando os jogos… \u23F3',
  recorde: 'Seu recorde:',
  jogar: 'Jogar',
  emBreve: 'Em breve',
  trancado: 'Os jogos abrem depois da aula do Módulo 1: eles só usam tecla que você já conhece.',
  irPraJornada: 'Ir pra Jornada',
  mais: 'Mais jogos chegam depois.',
}

const progresso = useProgressoStore()
const envio = useEnvioStore()
const { situacao, ctx, carregar } = useModulos()

const abertos = computed(
  () => indiceEnsinado(ctx.value.etapas, progresso.aluno, progresso.aulas) >= 0,
)
const jogos = computed(() =>
  JOGOS.map((jogo) => ({ ...jogo, recorde: recordeDe(progresso.sessoes, jogo.id) })),
)

/** O botão clicado sumiu (EsperaDaConta): o foco vai para o começo da tela. */
const titulo = useTemplateRef('titulo')
</script>

<template>
  <div class="jogos">
    <div class="titulo">
      <h1 ref="titulo" tabindex="-1">{{ TEXTOS.titulo }}</h1>
      <p>{{ TEXTOS.explicacao }}</p>
    </div>

    <EsperaDaConta v-if="envio.esperandoConta" @respondeu="titulo?.focus()" />
    <p v-else-if="situacao === 'carregando'" role="status">{{ TEXTOS.carregando }}</p>
    <AvisoApi v-else-if="situacao === 'erro'" @tentar="carregar" />
    <template v-else>
      <section v-if="!abertos" class="trancado">
        <p>{{ TEXTOS.trancado }}</p>
        <BotaoAcao :to="{ name: 'jornada' }">{{ TEXTOS.irPraJornada }}</BotaoAcao>
      </section>
      <ul>
        <li v-for="jogo in jogos" :key="jogo.id" :class="{ pronto: jogo.regras && abertos }">
          <CapaDoJogo :jogo="jogo.id" />
          <div class="sobre">
            <span class="habilidade">{{ NOME_DA_HABILIDADE[jogo.habilidade] }}</span>
            <h2>{{ jogo.nome }}</h2>
            <p class="descricao">{{ jogo.descricao }}</p>
            <p v-if="jogo.recorde !== null">
              {{ TEXTOS.recorde }} <strong>{{ formatarPontos(jogo.recorde) }}</strong>
            </p>
            <p v-if="!jogo.regras" class="em-breve">{{ TEXTOS.emBreve }}</p>
            <BotaoAcao
              v-else-if="abertos"
              :to="{ name: jogo.id }"
              :aria-label="`${TEXTOS.jogar} ${jogo.nome}`"
            >
              {{ TEXTOS.jogar }}
            </BotaoAcao>
          </div>
        </li>
      </ul>
      <p>{{ TEXTOS.mais }}</p>
    </template>
  </div>
</template>

<style scoped>
.jogos {
  display: flex;
  flex-direction: column;
  gap: 22px;
  max-width: 1280px;
  margin: 0 auto;
  padding: 32px;
}

.titulo {
  display: flex;
  flex-direction: column;
  gap: 6px;
}

h1 {
  margin: 0;
  font-size: 34px;
}

/* Recebe o foco só para o leitor de tela começar por ele: não é de clicar */
h1:focus {
  outline: none;
}

p {
  margin: 0;
  color: var(--texto2);
  line-height: 1.5;
}

.trancado {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 14px;
  padding: 16px 20px;
  border: 1px solid var(--roxo-borda);
  border-radius: var(--raio-g);
  background: var(--roxo-fundo);
}

.trancado p {
  flex: 1 1 300px;
  color: var(--texto);
}

ul {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(min(300px, 100%), 1fr));
  gap: 18px;
  margin: 0;
  padding: 0;
  list-style: none;
}

li {
  display: flex;
  flex-direction: column;
  overflow: hidden;
  border: 1px solid var(--borda);
  border-radius: 18px;
  background: var(--painel);
}

li.pronto {
  border: 2px solid var(--roxo);
}

.sobre {
  display: flex;
  flex: 1;
  flex-direction: column;
  gap: 10px;
  padding: 22px;
}

.habilidade {
  align-self: flex-start;
  padding: 4px 10px;
  border-radius: 20px;
  background: var(--painel2);
  color: var(--texto2);
  font-size: 12px;
  font-weight: 700;
}

h2 {
  margin: 0;
  font-size: 24px;
}

.descricao {
  flex: 1;
  font-size: 15px;
}

strong {
  color: var(--texto);
}

.em-breve {
  padding: 11px;
  border: 1px dashed var(--borda);
  border-radius: var(--raio-m);
  font-size: 15px;
  font-weight: 700;
  text-align: center;
}

@media (max-width: 640px) {
  .jogos {
    padding: 24px 20px;
  }
}
</style>
