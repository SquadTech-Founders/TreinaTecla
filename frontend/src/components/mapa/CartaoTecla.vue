<script setup lang="ts">
// Os detalhes da tecla escolhida no mapa de calor (mockup "Mapa de calor"): o estado, os números, o
// que falta e o botão para treinar só ela. A tecla rara que ficou para trás também ganha o do jogo.
import { computed } from 'vue'

import BotaoAcao from '@/components/base/BotaoAcao.vue'
import SimboloEstado from '@/components/mapa/SimboloEstado.vue'
import { COR_DO_ESTADO, dicaDaTecla, nomeDoEstado, ritmoEmTexto } from '@/curso/mapa'
import { MODO_DIFICEIS } from '@/jogos/catalogo'
import { formatarMs, formatarPrecisaoExata } from '@/formatos'
import { classificarTecla, nomeTecla, ritmoDaTecla, type ContextoMotor } from '@/motor'
import { useProgressoStore } from '@/stores/progresso'
import { codigoDoCaractere } from '@/teclado/abnt2'
import { dedoDaTecla, descreverDedo } from '@/teclado/dedos'

const props = defineProps<{
  ctx: ContextoMotor
  tecla: string
  /** Quase não tem palavra e ficou para trás: sugere o Caça às letras (DEC-204). */
  rara: boolean
}>()

const TEXTOS = {
  precisao: 'Precisão média',
  tempo: 'Tempo médio',
  tentativas: 'Tentativas',
  ritmo: 'Ritmo',
  semDado: '—',
  espaco: 'O espaço já aparece em todo treino, então não precisa de uma rodada só dele.',
}

const progresso = useProgressoStore()

const nome = computed(() => nomeTecla(props.tecla))
const estado = computed(() => classificarTecla(props.ctx, progresso.aluno, props.tecla))
const dedo = computed(() => {
  const dono = dedoDaTecla(codigoDoCaractere(props.tecla) ?? '')
  return dono ? descreverDedo(dono) : ''
})

const numeros = computed(() => {
  const u = progresso.aluno.unidades[props.tecla]
  const minimo = props.ctx.config.MIN_TENTATIVAS_TECLA
  const tentativas = u?.tentativas ?? 0
  return [
    [TEXTOS.precisao, u ? formatarPrecisaoExata(u.precisao) : TEXTOS.semDado],
    [TEXTOS.tempo, u?.tempoMs ? formatarMs(u.tempoMs) : TEXTOS.semDado],
    // Até o mínimo, a conta diz quanto falta para a cor poder mudar
    [TEXTOS.tentativas, tentativas < minimo ? `${tentativas} de ${minimo}` : `${tentativas}`],
    [TEXTOS.ritmo, ritmoEmTexto(props.ctx, ritmoDaTecla(progresso.aluno, props.tecla))],
  ] as const
})
</script>

<template>
  <section class="cartao" aria-labelledby="titulo-tecla">
    <div class="topo">
      <kbd :class="{ espaco: tecla === ' ' }" :style="{ borderColor: COR_DO_ESTADO[estado] }">{{
        nome
      }}</kbd>
      <div>
        <h2 id="titulo-tecla">
          <span class="so-leitor">{{ nome }}: </span>
          {{ nomeDoEstado(estado) }}
          <SimboloEstado :estado="estado" :style="{ color: COR_DO_ESTADO[estado] }" />
        </h2>
        <p>{{ dedo }}</p>
      </div>
    </div>
    <dl>
      <div v-for="[rotulo, valor] in numeros" :key="rotulo">
        <dt>{{ rotulo }}</dt>
        <dd>{{ valor }}</dd>
      </div>
    </dl>
    <p class="dica">{{ dicaDaTecla(ctx, progresso.aluno, tecla) }}</p>
    <p v-if="tecla === ' '" class="dica">{{ TEXTOS.espaco }}</p>
    <BotaoAcao v-else :to="{ name: 'foco', query: { tecla } }">Treinar só o {{ nome }}</BotaoAcao>
    <BotaoAcao
      v-if="rara"
      :to="{ name: 'caca-letras', query: { modo: MODO_DIFICEIS } }"
      variante="contorno"
    >
      Caçar o {{ nome }} num jogo
    </BotaoAcao>
  </section>
</template>

<style scoped>
.cartao {
  display: flex;
  flex-direction: column;
  gap: 14px;
  padding: 22px;
  border: 1px solid var(--borda);
  border-radius: var(--raio-g);
  background: var(--painel);
}

.topo {
  display: flex;
  align-items: center;
  gap: 16px;
}

kbd {
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
  width: 64px;
  height: 64px;
  border: 2px solid var(--borda);
  border-radius: var(--raio-m);
  font-family: var(--fonte-digitacao);
  font-size: 30px;
  font-weight: 700;
}

kbd.espaco {
  font-size: 14px;
}

h2 {
  margin: 0;
  font-size: 22px;
}

h2 svg {
  width: 16px;
  height: 16px;
}

p {
  margin: 0;
  color: var(--texto2);
  font-size: 14px;
  line-height: 1.5;
}

dl {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 12px;
  margin: 0;
}

dt {
  color: var(--texto2);
  font-size: 13px;
}

dd {
  margin: 3px 0 0;
  font-family: var(--fonte-titulo);
  font-size: 20px;
  font-weight: 700;
}
</style>
