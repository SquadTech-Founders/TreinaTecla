<script setup lang="ts">
// "Papo reto antes de começar" (tela 05 dos mockups): o passo 2 do onboarding, logo
// depois da checagem do teclado. Explica a curva de adaptação: quem já digita do seu
// jeito fica mais lento no começo, e isso é normal (doc 01, seção 15). É o remédio do
// risco "abandono no começo" do doc 03.
//
// "Entendi" encerra o onboarding e leva para o Módulo 0, ou para a tela que pediu a
// checagem (?depois=treino).
import { computed } from 'vue'
import { useRoute, useRouter } from 'vue-router'

import BotaoAcao from '@/components/base/BotaoAcao.vue'
import { CONFIG_PADRAO } from '@/motor'
import { rotaDepois } from '@/router/depois'
import { useProgressoStore } from '@/stores/progresso'

const TEXTOS = {
  irProModulo0: 'Entendi, bora pro Módulo 0',
  irPraTelaPedida: 'Entendi, bora lá',
  voltar: 'Voltar',
  curva: 'Como costuma ser a curva',
  descricaoCurva:
    'Gráfico ilustrativo: a velocidade com a técnica nova começa abaixo do jeito antigo, cai um pouco e depois passa dele',
  ilustracao:
    'Ilustração. Cada pessoa tem o seu ritmo: tem gente que vira a chave em semanas, tem gente que leva meses.',
}

/** A hora em que o dia do aluno vira (RN16): vem da configuração, como no motor. */
const VIRADA = `${CONFIG_PADRAO.HORA_VIRADA_DIA}h da manhã`

const route = useRoute()
const router = useRouter()
const progresso = useProgressoStore()

/** A tela que pediu a checagem, se houver uma válida. */
const pedida = computed(() => rotaDepois(router, route, ''))
const destino = computed(() => pedida.value || 'modulo-0')

/** O Voltar volta para a checagem, sem perder a tela pedida. */
const voltar = computed(() => ({
  name: 'checar-teclado',
  query: pedida.value ? { depois: pedida.value } : {},
}))

function entendi() {
  progresso.marcarPapoReto()
  router.push({ name: destino.value })
}
</script>

<template>
  <div class="papo">
    <section class="texto">
      <h1>Papo reto antes de começar</h1>
      <p class="chamada">
        Se você já digita do seu jeito (com dois dedos, catando milho, tudo bem), vai ficar
        <strong>mais lento no começo</strong>. Isso é normal e passa. Não desiste nessa fase.
      </p>

      <ol class="dicas">
        <li>
          <span class="numero" aria-hidden="true">1</span>
          <span
            ><strong>Precisão primeiro.</strong> Errar menos agora é o que te deixa rápido
            depois.</span
          >
        </li>
        <li>
          <span class="numero" aria-hidden="true">2</span>
          <span
            ><strong>Um pouquinho todo dia</strong> vale mais que uma maratona no domingo. Quem fixa
            a técnica é o sono.</span
          >
        </li>
        <li>
          <span class="numero" aria-hidden="true">3</span>
          <span
            ><strong>Use fora daqui também.</strong> Mensagem, trabalho da faculdade: dez dedos
            sempre que der.</span
          >
        </li>
        <li>
          <span class="numero" aria-hidden="true">4</span>
          <span
            >Pra gente, o seu dia <strong>vira às {{ VIRADA }}</strong
            >. Treinou à 1h? Conta pro dia anterior.</span
          >
        </li>
      </ol>

      <div class="botoes">
        <BotaoAcao grande @click="entendi">
          {{ destino === 'modulo-0' ? TEXTOS.irProModulo0 : TEXTOS.irPraTelaPedida }}
        </BotaoAcao>
        <BotaoAcao :to="voltar" variante="secundario" grande>{{ TEXTOS.voltar }}</BotaoAcao>
      </div>
    </section>

    <figure class="curva">
      <figcaption>{{ TEXTOS.curva }}</figcaption>
      <svg viewBox="0 0 460 260" role="img" :aria-label="TEXTOS.descricaoCurva">
        <line x1="40" y1="220" x2="440" y2="220" class="eixo" />
        <line x1="40" y1="20" x2="40" y2="220" class="eixo" />
        <line x1="40" y1="120" x2="440" y2="120" class="antigo" />
        <text x="440" y="110" text-anchor="end" class="rotulo">seu jeito antigo</text>
        <path
          d="M40 175 C 90 200, 130 205, 170 185 S 260 120, 300 95 S 400 45, 440 38"
          class="novo"
        />
        <circle cx="140" cy="200" r="6" class="chata" />
        <text x="150" y="246" class="rotulo chata">fase chata (normal!)</text>
        <text x="440" y="24" text-anchor="end" class="rotulo forte">dez dedos</text>
        <text x="40" y="14" class="rotulo miudo">velocidade</text>
        <text x="440" y="246" text-anchor="end" class="rotulo miudo">tempo de treino</text>
      </svg>
      <p>{{ TEXTOS.ilustracao }}</p>
    </figure>
  </div>
</template>

<style scoped>
.papo {
  max-width: 1120px;
  margin: 0 auto;
  padding: 48px 40px;
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 40px;
}

.texto {
  flex: 1 1 420px;
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: 20px;
}

h1 {
  margin: 0;
  font-size: 38px;
  line-height: 1.15;
}

p {
  margin: 0;
  line-height: 1.6;
}

.chamada {
  color: var(--texto2);
  font-size: 17px;
}

.chamada strong {
  color: var(--texto);
}

.dicas {
  margin: 0;
  padding: 0;
  list-style: none;
  display: flex;
  flex-direction: column;
  gap: 14px;
}

.dicas li {
  display: flex;
  align-items: flex-start;
  gap: 14px;
  font-size: 15px;
  line-height: 1.6;
}

.numero {
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
  width: 34px;
  height: 34px;
  border-radius: 10px;
  background: var(--roxo-fundo);
  color: var(--roxo-texto);
  font-weight: 700;
}

.botoes {
  display: flex;
  flex-wrap: wrap;
  gap: 12px;
  margin-top: 6px;
}

.curva {
  flex: 1 1 460px;
  min-width: 0;
  margin: 0;
  display: flex;
  flex-direction: column;
  gap: 12px;
  padding: 26px;
  border: 1px solid var(--borda);
  border-radius: 18px;
  background: var(--painel);
}

figcaption {
  font-family: var(--fonte-titulo);
  font-size: 18px;
  font-weight: 700;
}

.curva svg {
  width: 100%;
  height: auto;
}

.curva p {
  color: var(--texto2);
  font-size: 13px;
  line-height: 1.5;
}

/* --- O gráfico ------------------------------------------------------------ */

.eixo {
  stroke: var(--borda);
  stroke-width: 2;
}

.antigo {
  stroke: var(--texto2);
  stroke-width: 2;
  stroke-dasharray: 6 6;
}

.novo {
  fill: none;
  stroke: var(--roxo);
  stroke-width: 4;
  stroke-linecap: round;
}

.rotulo {
  fill: var(--texto2);
  font-family: var(--fonte-texto);
  font-size: 13px;
}

.miudo {
  font-size: 12px;
}

.forte {
  fill: var(--roxo);
  font-weight: 700;
}

.chata {
  fill: var(--aviso);
}

/* Celular: é tela de leitura, então funciona nele também (DEC-136) */
@media (max-width: 640px) {
  .papo {
    padding: 28px 20px;
    gap: 28px;
  }

  h1 {
    font-size: 30px;
  }

  .curva {
    padding: 18px;
  }
}
</style>
