<script setup lang="ts">
// Mapa de calor: o teclado com cada tecla na cor do quanto o aluno domina ela, e os detalhes da
// tecla escolhida. Daqui sai o treino de uma tecla só (/foco).
//
// Dá para escolher clicando no desenho ou nos botões embaixo dele. Os botões são o caminho de
// quem usa Tab ou leitor de tela; o desenho é um atalho para o mouse e o dedo.
//
// Só entram as teclas já ensinadas. A tela abre na mais fraca ou na do endereço (?tecla=k), que é
// como o treino de uma tecla devolve a pessoa para cá.
import { computed, ref, useTemplateRef } from 'vue'
import { useRoute } from 'vue-router'

import AvisoApi from '@/components/AvisoApi.vue'
import BotaoAcao from '@/components/base/BotaoAcao.vue'
import EsperaDaConta from '@/components/jornada/EsperaDaConta.vue'
import CartaoTecla from '@/components/mapa/CartaoTecla.vue'
import SimboloEstado from '@/components/mapa/SimboloEstado.vue'
import TecladoVirtual from '@/components/teclado/TecladoVirtual.vue'
import { useModulos } from '@/composables/useModulos'
import { useRarasAtrasadas } from '@/composables/useRarasAtrasadas'
import { COR_DO_ESTADO, ESTADOS, indiceEnsinado, nomeDoEstado } from '@/curso/mapa'
import { formatarMs } from '@/formatos'
import { mapaDeCalor, nomeTecla, teclasMaisFracas, transicoesMaisLentas } from '@/motor'
import { useEnvioStore } from '@/stores/envio'
import { useProgressoStore } from '@/stores/progresso'
import { codigoDoCaractere } from '@/teclado/abnt2'

// Emoji escrito como código (\u...), para o arquivo ter só caracteres comuns
const TEXTOS = {
  titulo: 'Mapa de calor',
  explicacao:
    'Cada tecla na cor do quanto você domina ela. Escolhe uma pra ver os detalhes e treinar só ela.',
  carregando: 'Buscando suas teclas… \u23F3',
  desenho: 'Teclado com cada tecla na cor do estado dela. Os botões abaixo dizem o mesmo.',
  escolher: 'Escolher tecla',
  legenda: 'O que cada cor quer dizer',
  vazioTitulo: 'Seu mapa começa na primeira aula',
  vazio: 'As teclas ganham cor aqui conforme você aprende e treina cada uma.',
  irPraJornada: 'Ir pra Jornada',
  lentas: 'Transições mais lentas',
  lentasExplica: 'Par de letras seguidas conta como se fosse uma tecla.',
  semLentas: 'Aparecem aqui depois de uns treinos.',
}

const route = useRoute()
const progresso = useProgressoStore()
const envio = useEnvioStore()
const { situacao, ctx, carregar } = useModulos()

const ensinadoAte = computed(() =>
  indiceEnsinado(ctx.value.etapas, progresso.aluno, progresso.aulas),
)
const estados = computed(() => mapaDeCalor(ctx.value, progresso.aluno, ensinadoAte.value))
const teclas = computed(() => Object.keys(estados.value))

const escolhida = ref(route.query.tecla)
const tecla = computed(() => {
  const pedida = teclas.value.find((t) => t === escolhida.value)
  if (pedida) return pedida
  const letras = teclas.value.filter((t) => t !== ' ')
  return teclasMaisFracas(ctx.value.config, progresso.aluno, letras, 1)[0]
})

/** Destas, o cartão também sugere o jogo. */
const raras = useRarasAtrasadas(ctx, ensinadoAte)

const lentas = computed(() => transicoesMaisLentas(ctx.value, progresso.aluno))

/** O botão clicado sumiu (EsperaDaConta): o foco vai para o começo da tela. */
const titulo = useTemplateRef('titulo')
</script>

<template>
  <div class="mapa">
    <div class="titulo">
      <h1 ref="titulo" tabindex="-1">{{ TEXTOS.titulo }}</h1>
      <p>{{ TEXTOS.explicacao }}</p>
    </div>

    <EsperaDaConta v-if="envio.esperandoConta" @respondeu="titulo?.focus()" />
    <p v-else-if="situacao === 'carregando'" role="status">{{ TEXTOS.carregando }}</p>
    <AvisoApi v-else-if="situacao === 'erro'" @tentar="carregar" />
    <section v-else-if="!tecla" class="painel vazio">
      <h2>{{ TEXTOS.vazioTitulo }}</h2>
      <p>{{ TEXTOS.vazio }}</p>
      <BotaoAcao :to="{ name: 'jornada' }">{{ TEXTOS.irPraJornada }}</BotaoAcao>
    </section>
    <div v-else class="colunas">
      <section class="painel principal">
        <TecladoVirtual
          :descricao="TEXTOS.desenho"
          :estados="estados"
          :destaque="codigoDoCaractere(tecla) ?? undefined"
          @escolheu="escolhida = $event"
        />
        <div class="escolha" role="group" :aria-label="TEXTOS.escolher">
          <button
            v-for="(estado, t) in estados"
            :key="t"
            type="button"
            :aria-pressed="t === tecla"
            :style="{ borderColor: COR_DO_ESTADO[estado] }"
            @click="escolhida = t"
          >
            {{ nomeTecla(t) }}
            <SimboloEstado :estado="estado" :style="{ color: COR_DO_ESTADO[estado] }" />
            <span class="so-leitor">{{ nomeDoEstado(estado) }}</span>
          </button>
        </div>
        <ul class="legenda" :aria-label="TEXTOS.legenda">
          <li v-for="item in ESTADOS" :key="item.estado">
            <SimboloEstado :estado="item.estado" :style="{ color: COR_DO_ESTADO[item.estado] }" />
            {{ item.legenda }} · {{ item.explicacao }}
          </li>
        </ul>
      </section>
      <aside>
        <CartaoTecla :ctx="ctx" :tecla="tecla" :rara="raras.includes(tecla)" />
        <section class="painel lentas">
          <h2>{{ TEXTOS.lentas }}</h2>
          <template v-if="lentas.length > 0">
            <ul>
              <li v-for="item in lentas" :key="item.transicao">
                <b>{{ item.transicao }}</b> · {{ formatarMs(item.tempoMs) }}
              </li>
            </ul>
            <p>{{ TEXTOS.lentasExplica }}</p>
          </template>
          <p v-else>{{ TEXTOS.semLentas }}</p>
        </section>
      </aside>
    </div>
  </div>
</template>

<style scoped>
.mapa {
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

h2 {
  margin: 0;
  font-size: 18px;
}

p {
  margin: 0;
  color: var(--texto2);
  line-height: 1.5;
}

.colunas {
  display: flex;
  flex-wrap: wrap;
  align-items: flex-start;
  gap: 22px;
}

.painel {
  display: flex;
  flex-direction: column;
  gap: 18px;
  padding: 24px;
  border: 1px solid var(--borda);
  border-radius: var(--raio-g);
  background: var(--painel);
}

.principal {
  flex: 999 1 640px;
  min-width: 0;
}

.vazio {
  align-items: flex-start;
}

aside {
  display: flex;
  flex: 1 1 300px;
  flex-direction: column;
  gap: 16px;
  min-width: 0;
}

.escolha {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}

.escolha button {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  min-width: 56px;
  min-height: 44px; /* alvo de clique confortável */
  padding: 0 12px;
  border: 2px solid var(--borda);
  border-radius: 10px;
  background: var(--painel);
  color: var(--texto);
  font-family: var(--fonte-digitacao);
  font-size: 15px;
  font-weight: 700;
  cursor: pointer;
}

.escolha button:hover {
  background: var(--painel2);
}

.escolha button[aria-pressed='true'] {
  background: var(--roxo-fundo);
  box-shadow: 0 0 0 3px var(--roxo);
}

ul {
  display: flex;
  flex-wrap: wrap;
  gap: 8px 16px;
  margin: 0;
  padding: 0;
  list-style: none;
}

.legenda {
  color: var(--texto2);
  font-size: 13px;
}

.legenda li {
  display: flex;
  align-items: center;
  gap: 6px;
}

.lentas {
  gap: 10px;
  padding: 22px;
}

.lentas p {
  font-size: 13px;
}

b {
  font-family: var(--fonte-digitacao);
}

@media (max-width: 640px) {
  .mapa {
    padding: 24px 20px;
  }

  .principal {
    padding: 16px;
  }
}
</style>
