<script setup lang="ts">
// Desenho do teclado ABNT2. Não captura nada do teclado de verdade.
//
//   neutro (padrão)  todas as teclas iguais, com uma em destaque (checagem do teclado)
//   cores            cada tecla na cor do dedo que aperta ela
//   maos             os dez dedos por cima das teclas, cada um na sua casa
//   estados          mapa de calor: cada tecla na cor do quanto o aluno domina ela, com o símbolo no
//                    canto. É o único que recebe clique, e só como atalho: quem usa precisa ter
//                    também botões de verdade, porque para o leitor de tela isto é uma imagem
import { computed } from 'vue'

import SimboloEstado from '@/components/mapa/SimboloEstado.vue'
import { COR_DO_ESTADO } from '@/curso/mapa'
import type { EstadoTecla } from '@/motor'
import { codigoDoCaractere, LINHAS_ABNT2 } from '@/teclado/abnt2'
import { COR_DO_DEDO, dedoDaTecla, TECLAS_DA_CASA } from '@/teclado/dedos'

const props = defineProps<{
  /** event.code da tecla que fica brilhando. */
  destaque?: string
  /** O que o leitor de tela diz no lugar do desenho. */
  descricao: string
  /** Pinta cada tecla com a cor do dedo dela (DEC-028). */
  cores?: boolean
  /** As teclas já ensinadas ('a', 'ç', ' '). As outras ficam apagadas. Sem isto, nenhuma apaga. */
  liberadas?: readonly string[]
  /** Mostra os dedos por cima das teclas. O da tecla em destaque acende e vai até ela. */
  maos?: boolean
  /** Teclas um pouco mais baixas. */
  compacto?: boolean
  /** As teclas do mapa de calor: { a: 'estavel' }. As outras ficam apagadas. */
  estados?: Readonly<Record<string, EstadoTecla>>
}>()
/** Clicou numa tecla do mapa de calor ('a'). */
const emit = defineEmits<{ escolheu: [tecla: string] }>()

/** O F e o J têm um risquinho para achar a posição das mãos sem olhar. */
const COM_RISQUINHO = new Set(['KeyF', 'KeyJ'])

const codigosLiberados = computed(
  () => props.liberadas && new Set(props.liberadas.map(codigoDoCaractere)),
)

/** As teclas do mapa de calor pelo event.code. */
const doMapa = computed(
  () =>
    props.estados &&
    new Map(
      Object.entries(props.estados).map(([tecla, estado]) => [
        codigoDoCaractere(tecla),
        { tecla, estado },
      ]),
    ),
)

/**
 * Onde está cada dedo (event.code → aceso ou não). Todos descansam em casa, menos o da
 * tecla em destaque, que vai até ela: para o G, o indicador sai do F.
 */
const dedosNasTeclas = computed(() => {
  const lugares = new Map<string, boolean>()
  if (!props.maos) return lugares
  const daVez = props.destaque ? dedoDaTecla(props.destaque) : null
  for (const casa of TECLAS_DA_CASA) {
    const dono = dedoDaTecla(casa)
    const ehDaVez = dono?.dedo === daVez?.dedo && dono?.mao === daVez?.mao
    lugares.set(ehDaVez && props.destaque ? props.destaque : casa, ehDaVez)
  }
  return lugares
})

const linhas = computed(() =>
  LINHAS_ABNT2.map((linha, i) =>
    linha.map((tecla) => {
      const dono = props.cores ? dedoDaTecla(tecla.codigo) : null
      const noMapa = doMapa.value?.get(tecla.codigo)
      const cor = noMapa ? COR_DO_ESTADO[noMapa.estado] : dono ? COR_DO_DEDO[dono.dedo] : undefined
      return {
        ...tecla,
        noMapa,
        estilo: { flexGrow: tecla.largura, color: cor },
        classes: {
          colorida: cor !== undefined,
          apagada:
            (doMapa.value && !noMapa) ||
            (dono !== null && codigosLiberados.value?.has(tecla.codigo) === false),
          clicavel: noMapa !== undefined,
          extra: !/^(Key|Semicolon|Space)/.test(tecla.codigo),
          destaque: tecla.codigo === props.destaque,
          miuda: tecla.rotulo.length > 1,
        },
        dedo: dedosNasTeclas.value.has(tecla.codigo)
          ? {
              classes: [
                dedoDaTecla(tecla.codigo)?.mao,
                dedoDaTecla(tecla.codigo)?.dedo,
                { aceso: dedosNasTeclas.value.get(tecla.codigo) },
              ],
              // O dedo vem de baixo: atravessa as fileiras que ficam depois desta
              estilo: { '--fileiras': LINHAS_ABNT2.length - 1 - i },
            }
          : null,
      }
    }),
  ),
)
</script>

<template>
  <div
    class="teclado"
    :class="{ compacto, 'com-maos': maos, 'com-estados': estados }"
    role="img"
    :aria-label="descricao"
  >
    <div v-for="(linha, i) in linhas" :key="i" class="linha">
      <span
        v-for="{ codigo, rotulo, estilo, classes, dedo, noMapa } in linha"
        :key="codigo"
        class="tecla"
        :class="classes"
        :style="estilo"
        @click="noMapa && emit('escolheu', noMapa.tecla)"
      >
        <span v-if="dedo" class="dedo" :class="dedo.classes" :style="dedo.estilo"></span>
        <template v-if="maos && codigo === 'Space'">
          <span class="dedo polegar esquerda" :class="{ aceso: codigo === destaque }"></span>
          <span class="dedo polegar direita" :class="{ aceso: codigo === destaque }"></span>
        </template>
        <span class="rotulo" :class="{ risquinho: COM_RISQUINHO.has(codigo) }">{{ rotulo }}</span>
        <SimboloEstado v-if="noMapa" class="simbolo" :estado="noMapa.estado" />
      </span>
    </div>
  </div>
</template>

<style scoped>
.teclado {
  display: flex;
  flex-direction: column;
  gap: 6px;
  font-family: var(--fonte-digitacao);
}

.linha {
  display: flex;
  gap: 6px;
}

.tecla {
  position: relative;
  flex: 1 1 0; /* a largura de cada tecla vem do flex-grow, no template */
  min-width: 0;
  height: 46px;
  border: 1px solid var(--borda);
  border-radius: var(--raio-p);
  background: var(--painel2);
  color: var(--texto2);
  font-size: 15px;
  font-weight: 700;
}

.compacto .tecla {
  height: 40px;
}

/* Tela baixa (notebook): encolhe para caber junto com o texto do treino */
@media (max-height: 840px) {
  .teclado .tecla {
    height: 38px;
  }
}

.miuda {
  font-size: 11px;
}

.rotulo {
  position: relative;
  z-index: 2; /* a letra fica por cima do dedo */
  display: flex;
  align-items: center;
  justify-content: center;
  height: 100%;
}

.risquinho::after {
  content: '';
  position: absolute;
  bottom: 4px;
  left: calc(50% - 7px);
  width: 14px;
  height: 2px;
  border-radius: 2px;
  background: currentColor;
}

/* A cor do dedo chega como "color"; o fundo e a borda são a mesma cor, mais fraca */
.colorida {
  border-color: color-mix(in srgb, currentColor var(--tecla-borda), transparent);
  background: color-mix(in srgb, currentColor var(--tecla-fundo), transparent);
}

.colorida .rotulo {
  color: color-mix(in srgb, currentColor var(--tecla-rotulo), var(--texto));
}

/* Ainda não ensinada: tudo mais fraco (opacity na tecla inteira apagaria o dedo também) */
.apagada {
  border-color: color-mix(
    in srgb,
    currentColor calc(var(--tecla-borda) * var(--tecla-apagada)),
    transparent
  );
  background: color-mix(
    in srgb,
    currentColor calc(var(--tecla-fundo) * var(--tecla-apagada)),
    transparent
  );
}

.apagada .rotulo {
  opacity: var(--tecla-apagada);
}

.destaque {
  z-index: 1; /* o dedo aceso passa por cima das fileiras de baixo */
  box-shadow:
    0 0 0 3px var(--roxo),
    0 0 22px var(--roxo-borda);
  transform: translateY(-2px);
}

/* Fora das cores, a tecla em destaque ganha a cor do texto */
.destaque:not(.colorida) {
  color: var(--texto);
}

/* --- Mapa de calor ---------------------------------------------------------- */

.clicavel {
  cursor: pointer;
}

.clicavel:hover {
  background: color-mix(in srgb, currentColor calc(var(--tecla-fundo) * 2), transparent);
}

.simbolo {
  position: absolute;
  top: 4px;
  right: 4px;
  width: 10px;
  height: 10px;
}

/* No celular, as 15 colunas não cabem: ficam só as letras e o espaço, que é o que o mapa mostra */
@media (max-width: 640px) {
  .com-estados,
  .com-estados .linha {
    gap: 4px;
  }

  .com-estados .extra {
    display: none;
  }

  .com-estados .linha:first-child {
    display: none; /* a dos números */
  }

  .com-estados .linha:nth-child(4) {
    padding: 0 12%; /* só sete letras: sem isto, elas ficariam mais largas que as outras */
  }

  .com-estados .linha:last-child {
    padding: 0 20%;
  }

  .com-estados .simbolo {
    top: 2px;
    right: 2px;
    width: 8px;
    height: 8px;
  }

  .com-estados .rotulo {
    padding-top: 6px;
  }
}

/* --- Os dedos por cima ---------------------------------------------------- */

/* Corta os dedos na borda de baixo do teclado, sem cortar o brilho do destaque */
.com-maos {
  clip-path: inset(-30px -30px -4px);
}

/* Letra em cima do dedo aceso, que é da mesma cor: vai para a cor do texto */
.com-maos .destaque .rotulo {
  color: var(--texto);
}

.dedo {
  position: absolute;
  z-index: 1;
  top: 5px;
  left: 14%;
  width: 72%;
  /* Até passar da última fileira: a altura das teclas de baixo, mais os vãos */
  height: calc(var(--fileiras, 0) * (100% + 8px) + 100% + 20px);
  border-radius: 40px;
  background: var(--texto2);
  opacity: 0.22;
  transform-origin: top center;
}

.dedo.aceso {
  background: currentColor;
  opacity: var(--dedo-aceso);
}

/* Os dedos abrem em leque: a ponta fica na tecla e a base vai para a palma */
.esquerda.mindinho {
  transform: rotate(-12deg);
}

.esquerda.anelar {
  transform: rotate(-6deg);
}

.esquerda.indicador {
  transform: rotate(7deg);
}

.direita.mindinho {
  transform: rotate(12deg);
}

.direita.anelar {
  transform: rotate(6deg);
}

.direita.indicador {
  transform: rotate(-7deg);
}

.dedo.polegar {
  top: 8px;
  width: 42px;
  height: 120px;
}

.polegar.esquerda {
  left: 34%;
  transform: rotate(52deg);
}

.polegar.direita {
  right: 34%;
  left: auto;
  transform: rotate(-52deg);
}
</style>
