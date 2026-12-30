<script setup lang="ts">
// Módulo 0 · Posicionamento das mãos (tela 07 dos mockups; doc 01, seção 6.1).
//
// Três partes, sem nota (DEC-140):
//   1. Ache o F e o J: os risquinhos que deixam achar a casa sem olhar
//   2. Cada dedo tem a sua casa: o dedo de cada tecla (igual ao mockup)
//   3. Testa a casa: acende uma tecla por vez, e a pessoa aperta com o dedo certo
// O checklist da postura fica do lado nas três.
//
// Concluir só marca que a pessoa passou pelas três partes (no progresso salvo, H17). Não
// tem teste, não alimenta o motor e não vai para o banco.
import { computed, nextTick, ref, useTemplateRef } from 'vue'
import { useRouter } from 'vue-router'

import BotaoAcao from '@/components/base/BotaoAcao.vue'
import BotaoTema from '@/components/layout/BotaoTema.vue'
import TesteDaCasa from '@/components/modulo0/TesteDaCasa.vue'
import TecladoVirtual from '@/components/teclado/TecladoVirtual.vue'
import { sequenciaDaCasa, TECLAS_DO_TESTE } from '@/curso/modulo0'
import { CONFIG_PADRAO } from '@/motor'
import { useProgressoStore } from '@/stores/progresso'
import { rotuloDaTecla } from '@/teclado/abnt2'
import {
  COR_DO_DEDO,
  dedoDaTecla,
  descreverDedo,
  NOME_DO_DEDO,
  TECLAS_DA_CASA,
} from '@/teclado/dedos'

const TEXTOS = {
  jornada: 'Jornada',
  modulo: 'Módulo 0 · Posicionamento das mãos',
  semNota: 'sem nota',
  anterior: 'Anterior',
  concluir: 'Concluir o Módulo 0',
  falta: 'Aperta as teclas que acenderem pra concluir.',
  maoEsquerda: 'Mão esquerda',
  maoDireita: 'Mão direita',
  desenhoFJ: 'Teclado ABNT2 com só o F e o J acesos: os dois têm um risquinho embaixo da letra.',
  desenhoCasa:
    'Teclado ABNT2 com uma cor por dedo e os dez dedos descansando na casa: A S D F, J K L Ç e os polegares no espaço.',
  postura: 'Checklist da postura',
}

const PARTES = [
  { titulo: 'Ache o F e o J', proximo: 'Próximo: cada dedo na sua casa' },
  { titulo: 'Cada dedo tem a sua casa', proximo: 'Próximo: testa a casa' },
  { titulo: 'Testa a casa', proximo: null },
] as const

/** Os cartões da parte 2: uma tecla da casa por dedo, da esquerda para a direita. */
const CASAS = TECLAS_DA_CASA.map((codigo) => {
  const dono = dedoDaTecla(codigo)!
  const tecla = rotuloDaTecla(codigo)!
  return {
    codigo,
    tecla,
    dedo: NOME_DO_DEDO[dono.dedo],
    cor: COR_DO_DEDO[dono.dedo],
    leitura: `${tecla}: ${descreverDedo(dono)}`,
  }
})

const router = useRouter()
const progresso = useProgressoStore()

const parte = ref(1)
const atual = computed(() => PARTES[parte.value - 1]!)
/** A parte 3 foi até o fim. Vale enquanto a tela estiver aberta. */
const testeFeito = ref(false)
const sequencia = sequenciaDaCasa(CONFIG_PADRAO.VEZES_TECLA_CASA, Math.random)

const titulo = useTemplateRef('titulo')
const botaoConcluir = useTemplateRef('botaoConcluir')

/** Troca de parte: volta para o topo e leva o foco para o título novo. */
async function irPara(nova: number) {
  parte.value = nova
  await nextTick()
  window.scrollTo({ top: 0 })
  // Na parte 3, quem fica com o foco é a caixa do teste (ela já escuta as teclas)
  if (nova < 3 || testeFeito.value) titulo.value?.focus()
}

async function terminouTeste() {
  testeFeito.value = true
  await nextTick()
  botaoConcluir.value?.$el.focus() // agora é só apertar Enter
}

function concluir() {
  progresso.concluirModulo0()
  router.push({ name: 'jornada' })
}
</script>

<template>
  <div class="tela">
    <header class="cabecalho">
      <BotaoAcao :to="{ name: 'jornada' }" variante="secundario">
        <svg
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          stroke-width="2"
          aria-hidden="true"
        >
          <path d="M15 18l-6-6 6-6" />
        </svg>
        {{ TEXTOS.jornada }}
      </BotaoAcao>
      <p class="modulo">{{ TEXTOS.modulo }}</p>
      <span class="parte">Parte {{ parte }} de 3 · {{ TEXTOS.semNota }}</span>
      <BotaoTema />
    </header>

    <div class="corpo">
      <section class="conteudo">
        <div class="topo">
          <h1 ref="titulo" tabindex="-1">{{ atual.titulo }}</h1>
          <p v-if="parte === 1">
            Olha o F e o J no teclado: cada um tem um <strong>risquinho</strong> em alto-relevo.
            Quase todo teclado tem, até o de notebook. É ele que deixa você achar o lugar das mãos
            sem olhar.
          </p>
          <p v-else-if="parte === 2">
            Passa o dedo no F e no J: sentiu um risquinho? É ali que os indicadores moram. Os outros
            dedos se encaixam do lado, e os polegares descansam no espaço.
          </p>
          <p v-else>
            Deixa os dedos na casa. Quando uma tecla acender, aperta ela com o dedo aceso e volta
            pra casa. Não vale nota: é só pra pegar o jeito.
          </p>
        </div>

        <!-- Parte 1: o F e o J -->
        <div v-if="parte === 1" class="painel">
          <TecladoVirtual cores :liberadas="['f', 'j']" :descricao="TEXTOS.desenhoFJ" />
          <ol class="passos">
            <li>Fecha o olho.</li>
            <li>Passa os indicadores devagar pela fileira do meio.</li>
            <li>Sentiu os risquinhos? O indicador esquerdo fica no F, e o direito no J.</li>
          </ol>
        </div>

        <!-- Parte 2: a casa de cada dedo -->
        <div v-else-if="parte === 2" class="painel">
          <ul class="casas">
            <li
              v-for="casa in CASAS"
              :key="casa.codigo"
              :style="{ color: casa.cor }"
              :aria-label="casa.leitura"
            >
              <span aria-hidden="true">{{ casa.dedo }}</span>
              <kbd aria-hidden="true">{{ casa.tecla }}</kbd>
            </li>
          </ul>
          <div class="maos" aria-hidden="true">
            <span>{{ TEXTOS.maoEsquerda }}</span
            ><span>{{ TEXTOS.maoDireita }}</span>
          </div>
          <TecladoVirtual cores maos :liberadas="TECLAS_DO_TESTE" :descricao="TEXTOS.desenhoCasa" />
          <p class="nota">
            As teclas apagadas ainda não são com você. Cada cor é um dedo, e a cor é a mesma nas
            duas mãos.
          </p>
        </div>

        <!-- Parte 3: testa a casa -->
        <template v-else>
          <div v-if="testeFeito" class="painel pronto" role="status">
            <h2>A casa é sua!</h2>
            <p>
              Mandou bem. No Módulo 1, a mão esquerda começa a trabalhar: A, S, D, F e o espaço.
            </p>
          </div>
          <TesteDaCasa v-else :sequencia="sequencia" @terminou="terminouTeste" />
        </template>

        <nav class="navegacao" aria-label="Partes do Módulo 0">
          <div class="barras" aria-hidden="true">
            <span v-for="n in 3" :key="n" :class="{ feita: n <= parte }"></span>
          </div>
          <div class="botoes">
            <BotaoAcao v-if="parte > 1" variante="secundario" @click="irPara(parte - 1)">
              {{ TEXTOS.anterior }}
            </BotaoAcao>
            <BotaoAcao v-if="atual.proximo" @click="irPara(parte + 1)">
              {{ atual.proximo }}
            </BotaoAcao>
            <BotaoAcao v-else-if="testeFeito" ref="botaoConcluir" @click="concluir">
              {{ TEXTOS.concluir }}
            </BotaoAcao>
            <p v-else class="falta">{{ TEXTOS.falta }}</p>
          </div>
        </nav>
      </section>

      <aside class="postura" :aria-label="TEXTOS.postura">
        <h2>{{ TEXTOS.postura }}</h2>
        <div class="item">
          <svg
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            stroke-width="2"
            aria-hidden="true"
          >
            <path d="M12 3v18M8 7l4-4 4 4" />
          </svg>
          <p><strong>Costas apoiadas.</strong> Nada de digitar corcunda.</p>
        </div>
        <div class="item">
          <svg
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            stroke-width="2"
            aria-hidden="true"
          >
            <path d="M4 14c4-6 12-6 16 0" />
          </svg>
          <p><strong>Pulsos soltinhos</strong>, sem afundar na mesa.</p>
        </div>
        <div class="item">
          <svg
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            stroke-width="2"
            aria-hidden="true"
          >
            <path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12z" />
            <circle cx="12" cy="12" r="3" />
          </svg>
          <p><strong>Olho na tela</strong>, não no teclado. Vai dar vontade de espiar. Resiste.</p>
        </div>
        <div class="item">
          <svg
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            stroke-width="2"
            aria-hidden="true"
          >
            <path d="M3 12h4l3-8 4 16 3-8h4" />
          </svg>
          <p>
            <strong>Depois de cada tecla, volta pra casa.</strong> É isso que faz achar tudo sem
            olhar.
          </p>
        </div>
      </aside>
    </div>
  </div>
</template>

<style scoped>
/* --- Cabeçalho (o mesmo jeito da tela de treino: sem menu, para não distrair) --- */
.cabecalho {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 12px 20px;
  padding: 14px 32px;
  border-bottom: 1px solid var(--borda);
  background: var(--painel);
}

.modulo {
  flex: 1 1 300px;
  margin: 0;
  font-family: var(--fonte-titulo);
  font-size: 18px;
  font-weight: 700;
}

.parte {
  color: var(--texto2);
  font-size: 14px;
}

/* --- Corpo: o conteúdo da parte e, do lado, o checklist da postura --------- */
.corpo {
  max-width: 1280px;
  margin: 0 auto;
  padding: 36px 32px;
  display: flex;
  flex-wrap: wrap;
  align-items: flex-start;
  gap: 28px;
}

.conteudo {
  flex: 999 1 640px;
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: 20px;
}

.topo {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

h1 {
  margin: 0;
  font-size: 34px;
  line-height: 1.15;
}

/* O título recebe o foco ao trocar de parte (leitor de tela); a borda não precisa aparecer */
h1:focus {
  outline: none;
}

p {
  margin: 0;
  line-height: 1.6;
}

.topo p {
  color: var(--texto2);
  font-size: 17px;
}

.topo strong {
  color: var(--texto);
}

.painel {
  display: flex;
  flex-direction: column;
  gap: 16px;
  padding: 24px;
  border: 1px solid var(--borda);
  border-radius: 18px;
  background: var(--painel);
}

.passos {
  margin: 0;
  padding-left: 22px;
  font-size: 16px;
  line-height: 1.8;
}

.casas {
  margin: 0;
  padding: 0;
  list-style: none;
  display: grid;
  grid-template-columns: repeat(8, minmax(0, 1fr));
  gap: 8px;
  text-align: center;
  font-size: 12px;
  font-weight: 700;
}

.casas li {
  display: flex;
  flex-direction: column;
  gap: 2px;
  padding: 8px 4px;
  border-radius: var(--raio-p);
  background: var(--painel2);
}

.casas kbd {
  font-family: var(--fonte-digitacao);
  font-size: 16px;
}

.maos {
  display: flex;
  justify-content: space-between;
  color: var(--texto2);
  font-size: 13px;
  font-weight: 700;
}

.nota {
  color: var(--texto2);
  font-size: 14px;
  line-height: 1.5;
}

.pronto {
  border-color: var(--sucesso);
  background: var(--sucesso-fundo);
}

.pronto h2 {
  margin: 0;
  color: var(--sucesso);
  font-size: 24px;
}

.navegacao {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
}

.barras {
  display: flex;
  gap: 8px;
}

.barras span {
  width: 28px;
  height: 8px;
  border-radius: 5px;
  background: var(--borda);
}

.barras .feita {
  background: var(--roxo);
}

.botoes {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 10px;
}

.falta {
  color: var(--texto2);
  font-size: 14px;
}

.postura {
  flex: 1 1 300px;
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: 14px;
}

.postura h2 {
  margin: 0;
  font-size: 20px;
}

.item {
  display: flex;
  gap: 12px;
  padding: 16px;
  border: 1px solid var(--borda);
  border-radius: 14px;
  background: var(--painel);
  font-size: 15px;
}

.item svg {
  flex-shrink: 0;
  width: 24px;
  height: 24px;
  color: var(--roxo-texto);
}

.item p {
  line-height: 1.5;
}

/* Janela estreita: os cartões dos dedos em duas linhas, uma por mão */
@media (max-width: 720px) {
  .casas {
    grid-template-columns: repeat(4, minmax(0, 1fr));
  }

  /* Com duas linhas, "Mão esquerda | Mão direita" não bate mais com as colunas */
  .maos {
    display: none;
  }

  .corpo {
    padding: 24px 20px;
  }
}

/* Tela baixa (notebook): menos espaço em volta, para o teste caber junto com o texto */
@media (max-height: 840px) {
  .corpo {
    padding-top: 20px;
    padding-bottom: 20px;
  }

  .conteudo {
    gap: 14px;
  }

  h1 {
    font-size: 28px;
  }

  .topo p {
    font-size: 16px;
  }
}
</style>
