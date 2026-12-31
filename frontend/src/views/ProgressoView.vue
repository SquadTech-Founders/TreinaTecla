<script setup lang="ts">
// Progresso (tela Progresso dos mockups): a evolução do aluno, com os dados das sessões dele.
//
// A precisão vem primeiro: a velocidade é consequência. O período vale para os três primeiros
// cartões e para os gráficos. O embalo, os dias treinados e os módulos são sempre os de hoje.
//
// Tudo sai do progresso salvo neste navegador, que já traz o que a conta tem (H20). Funciona no
// celular: é para cá que o aviso de teclado manda quem não pode treinar.
import { computed, ref, useTemplateRef } from 'vue'

import AvisoApi from '@/components/AvisoApi.vue'
import BotaoAcao from '@/components/base/BotaoAcao.vue'
import EsperaDaConta from '@/components/jornada/EsperaDaConta.vue'
import CaminhoDosModulos from '@/components/progresso/CaminhoDosModulos.vue'
import CartaoNumero from '@/components/progresso/CartaoNumero.vue'
import type { DadosDoGrafico } from '@/components/progresso/grafico'
import GraficoPorDia from '@/components/progresso/GraficoPorDia.vue'
import QuadroDeDias from '@/components/progresso/QuadroDeDias.vue'
import { useEmbalo, useHoje } from '@/composables/useEmbalo'
import { useModulos } from '@/composables/useModulos'
import {
  descreverGrafico,
  detalheDoEmbalo,
  entraNoGrafico,
  marcosDosModulos,
  mudancaDaPrecisao,
  mudancaDoPpm,
  PERIODOS,
  ppmDoDia,
  precisaoDoDia,
  sessoesDoPeriodo,
  type Periodo,
} from '@/curso/evolucao'
import { indiceDaVez } from '@/curso/modulos'
import {
  formatarDia,
  formatarDias,
  formatarHoras,
  formatarPpm,
  formatarPrecisaoExata,
} from '@/formatos'
import {
  compararComeco,
  desempenho,
  diasTreinados,
  evolucaoPorDia,
  maiorEmbalo,
  metaDoDia,
} from '@/motor'
import { useEnvioStore } from '@/stores/envio'
import { useProgressoStore } from '@/stores/progresso'

// Emoji escrito como código (\u...), para o arquivo ter só caracteres comuns
const TEXTOS = {
  titulo: 'Seu progresso',
  explicacao: 'Olha a precisão primeiro. A velocidade é consequência.',
  carregando: 'Buscando seu progresso… \u23F3',
  periodo: 'Período',
  vazioTitulo: 'Seu progresso começa na primeira aula',
  vazio: 'Depois dela, os gráficos mostram como você evolui a cada dia.',
  irPraJornada: 'Ir pra Jornada',
  precisao: 'Precisão média',
  velocidade: 'Velocidade média',
  tempo: 'Tempo treinado',
  embalo: 'Embalo',
  semNumero: '—',
  comparar: 'Treina em mais um dia pra comparar',
  precisaoPorDia: 'Precisão por dia',
  velocidadePorDia: 'Velocidade por dia',
  oQueEPpm: 'PPM = palavras por minuto',
  semTreino: 'Aparece aqui depois do primeiro treino.',
  semTreinoNoPeriodo: 'Nenhum treino nesse período.',
  oQueEntra:
    'M1, M2... marcam o dia em que cada módulo começou. É normal cair um pouco ali, porque chegam teclas novas. A prática da aula, o treino de uma tecla só, a Memória dos dedos, o Dedo mestre e os jogos contam no tempo, mas ficam fora da precisão e da velocidade.',
}

const progresso = useProgressoStore()
const envio = useEnvioStore()
const embalo = useEmbalo()
const hoje = useHoje()
const { situacao, ctx, carregar } = useModulos()

const periodo = ref<Periodo>('30')
const noPeriodo = computed(() => sessoesDoPeriodo(progresso.sessoes, periodo.value, hoje.value))
const medidas = computed(() => noPeriodo.value.filter(entraNoGrafico))

const cartoes = computed(() => {
  const numeros = desempenho(medidas.value)
  const mudou = compararComeco(ctx.value, medidas.value)
  const recorde = maiorEmbalo(ctx.value, progresso.sessoes, hoje.value)
  const { metaMin } = metaDoDia(ctx.value, progresso.aluno, progresso.sessoes, hoje.value)
  const semMudanca = { texto: numeros ? TEXTOS.comparar : semTreino.value, subiu: false }
  const precisao = mudou ? mudancaDaPrecisao(mudou.precisao, periodo.value) : semMudanca
  const ppm = mudou ? mudancaDoPpm(mudou.ppm, periodo.value) : semMudanca
  return [
    {
      titulo: TEXTOS.precisao,
      valor: numeros ? formatarPrecisaoExata(numeros.precisao) : TEXTOS.semNumero,
      detalhe: precisao.texto,
      subiu: precisao.subiu,
    },
    {
      titulo: TEXTOS.velocidade,
      valor: numeros ? formatarPpm(numeros.ppm) : TEXTOS.semNumero,
      detalhe: ppm.texto,
      subiu: ppm.subiu,
    },
    {
      titulo: TEXTOS.tempo,
      valor: formatarHoras(noPeriodo.value.reduce((total, s) => total + s.duracaoMs, 0)),
      detalhe: `em ${formatarDias(new Set(noPeriodo.value.map((s) => s.dia)).size)}`,
    },
    {
      titulo: TEXTOS.embalo,
      valor: formatarDias(embalo.value),
      detalhe: detalheDoEmbalo(embalo.value, recorde, metaMin),
    },
  ]
})

const semTreino = computed(() =>
  progresso.sessoes.some(entraNoGrafico) ? TEXTOS.semTreinoNoPeriodo : TEXTOS.semTreino,
)

const dias = computed(() => evolucaoPorDia(medidas.value))
const etapa = computed(() => ctx.value.etapas[indiceDaVez(ctx.value.etapas, progresso.aluno)])

/** O que os dois gráficos têm em comum. */
const base = computed(() => ({
  rotulos: dias.value.map(({ dia }) => formatarDia(dia)),
  marcos: marcosDosModulos(ctx.value.etapas, progresso.sessoes.filter(entraNoGrafico)).flatMap(
    ({ dia, texto }) => {
      const posicao = dias.value.findIndex((d) => d.dia === dia)
      return posicao >= 0 ? [{ posicao, texto }] : []
    },
  ),
}))

const graficoDaPrecisao = computed<DadosDoGrafico>(() => {
  const valores = dias.value.map((d) => d.precisao * 100)
  return {
    ...base.value,
    valores,
    textos: dias.value.map(precisaoDoDia),
    meta: etapa.value ? etapa.value.precisaoMin * 100 : null,
    // Começa em 85%, como no mockup, ou no múltiplo de 5 logo abaixo do pior dia
    eixo: { minimo: Math.floor(Math.min(85, ...valores) / 5) * 5, maximo: 100, sufixo: '%' },
  }
})

const graficoDaVelocidade = computed<DadosDoGrafico>(() => {
  const valores = dias.value.map((d) => d.ppm)
  const meta = etapa.value?.metaPpm || null // 0 = o módulo não cobra velocidade (RN09)
  return {
    ...base.value,
    valores,
    textos: dias.value.map(ppmDoDia),
    meta,
    eixo: {
      minimo: 0,
      maximo: Math.ceil(Math.max(20, meta ?? 0, ...valores) / 5) * 5,
      sufixo: '',
    },
  }
})

const notaDaPrecisao = computed(() =>
  etapa.value ? `meta dos testes: ${formatarPrecisaoExata(etapa.value.precisaoMin)}` : '',
)
const notaDaVelocidade = computed(() =>
  etapa.value?.metaPpm ? `meta dos testes: ${formatarPpm(etapa.value.metaPpm)}` : TEXTOS.oQueEPpm,
)

const treinados = computed(() => diasTreinados(ctx.value, progresso.sessoes))

/** O botão clicado sumiu (EsperaDaConta): o foco vai para o começo da tela. */
const titulo = useTemplateRef('titulo')
</script>

<template>
  <div class="progresso">
    <div class="topo">
      <div class="titulo">
        <h1 ref="titulo" tabindex="-1">{{ TEXTOS.titulo }}</h1>
        <p>{{ TEXTOS.explicacao }}</p>
      </div>
      <div
        v-if="!envio.esperandoConta && situacao === 'pronto' && progresso.sessoes.length > 0"
        class="periodo"
        role="group"
        :aria-label="TEXTOS.periodo"
      >
        <button
          v-for="{ valor, texto } in PERIODOS"
          :key="valor"
          type="button"
          :aria-pressed="valor === periodo"
          @click="periodo = valor"
        >
          {{ texto }}
        </button>
      </div>
    </div>

    <EsperaDaConta v-if="envio.esperandoConta" @respondeu="titulo?.focus()" />
    <p v-else-if="situacao === 'carregando'" role="status">{{ TEXTOS.carregando }}</p>
    <AvisoApi v-else-if="situacao === 'erro'" @tentar="carregar" />
    <section v-else-if="progresso.sessoes.length === 0" class="vazio">
      <h2>{{ TEXTOS.vazioTitulo }}</h2>
      <p>{{ TEXTOS.vazio }}</p>
      <BotaoAcao :to="{ name: 'jornada' }">{{ TEXTOS.irPraJornada }}</BotaoAcao>
    </section>
    <template v-else>
      <dl class="numeros">
        <CartaoNumero v-for="cartao in cartoes" :key="cartao.titulo" v-bind="cartao" />
      </dl>
      <div class="pares">
        <GraficoPorDia
          :titulo="TEXTOS.precisaoPorDia"
          :nota="notaDaPrecisao"
          :descricao="descreverGrafico(TEXTOS.precisaoPorDia, dias, precisaoDoDia)"
          :dados="graficoDaPrecisao"
          :vazio="semTreino"
          cor="--roxo"
        />
        <GraficoPorDia
          :titulo="TEXTOS.velocidadePorDia"
          :nota="notaDaVelocidade"
          :descricao="descreverGrafico(TEXTOS.velocidadePorDia, dias, ppmDoDia)"
          :dados="graficoDaVelocidade"
          :vazio="semTreino"
          cor="--info"
        />
      </div>
      <p class="nota">{{ TEXTOS.oQueEntra }}</p>
      <div class="pares">
        <QuadroDeDias :treinados="treinados" :hoje="hoje" />
        <CaminhoDosModulos :ctx="ctx" />
      </div>
    </template>
  </div>
</template>

<style scoped>
.progresso {
  display: flex;
  flex-direction: column;
  gap: 22px;
  max-width: 1280px;
  margin: 0 auto;
  padding: 32px;
}

.topo {
  display: flex;
  flex-wrap: wrap;
  align-items: flex-end;
  justify-content: space-between;
  gap: 12px;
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

.periodo {
  display: flex;
  gap: 4px;
  padding: 4px;
  border-radius: var(--raio-m);
  background: var(--painel2);
}

.periodo button {
  min-height: 44px; /* alvo de clique confortável */
  padding: 0 14px;
  border: 1px solid transparent;
  border-radius: var(--raio-p);
  background: transparent;
  color: var(--texto2);
  font-family: var(--fonte-texto);
  font-size: 14px;
  font-weight: 700;
  cursor: pointer;
}

.periodo button:hover {
  color: var(--texto);
}

.periodo button[aria-pressed='true'] {
  border-color: var(--roxo-borda);
  background: var(--painel);
  color: var(--roxo-texto);
}

.numeros {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(220px, 1fr));
  gap: 12px;
  margin: 0;
}

.pares {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 22px;
}

.nota {
  font-size: 13px;
}

.vazio {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 18px;
  padding: 24px;
  border: 1px solid var(--borda);
  border-radius: var(--raio-g);
  background: var(--painel);
}

@media (max-width: 960px) {
  .pares {
    grid-template-columns: minmax(0, 1fr);
  }
}

@media (max-width: 640px) {
  .progresso {
    padding: 24px 20px;
  }
}
</style>
