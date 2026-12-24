<script setup lang="ts">
// "Tecla por tecla": como cada tecla ficou depois do teste, da revisão ou da rodada de treino.
//
// O número grande é a média da tecla, contando os treinos, porque é ela que aprova (RN14).
// Os erros desta sessão vão embaixo: dá para acertar tudo no teste e a média ainda não ter
// chegado lá, e sem as duas coisas juntas a reprovação pareceria injusta.
import { computed } from 'vue'

import { formatarPrecisaoExata } from '@/formatos'
import { nomeTecla, type ConfigMotor, type ResultadoSessao, type ResultadoTecla } from '@/motor'

const props = defineProps<{
  resultado: Pick<ResultadoSessao, 'porTecla' | 'transicoesLentas'>
  /** Em que sessão foram os erros: "neste teste". */
  onde: string
  config: ConfigMotor
}>()

const TEXTOS = {
  titulo: 'Tecla por tecla',
  semMedia: '—',
  naoTreinou: 'ainda não treinou',
  lenta: 'Transição mais lenta:',
  lentas: 'Transições mais lentas:',
  pensa: 'Você acerta, mas ainda pensa antes.',
}

const legenda = computed(() => {
  const meta = formatarPrecisaoExata(props.config.PRECISAO_POR_TECLA)
  return `O número é a sua média em cada tecla, contando os treinos. A meta é ${meta}.`
})

function naSessao({ precisao, tentativas, erros }: ResultadoTecla): string {
  if (precisao === null) return TEXTOS.naoTreinou
  if (tentativas === 0) return `não caiu ${props.onde}`
  if (erros === 0) return `sem erro ${props.onde}`
  return `${erros} ${erros === 1 ? 'erro' : 'erros'} ${props.onde}`
}

/** A tecla que chegou na meta nesta sessão com o maior salto. */
const virou = computed(() => {
  const { PRECISAO_POR_TECLA: meta, GANHO_DESTAQUE: minimo } = props.config
  const [melhor] = props.resultado.porTecla
    .flatMap(({ tecla, antes, precisao }) =>
      antes !== null && precisao !== null && antes < meta && precisao >= meta
        ? [{ tecla, antes, precisao, ganho: precisao - antes }]
        : [],
    )
    .filter(({ ganho }) => ganho >= minimo)
    .sort((a, b) => b.ganho - a.ganho)
  if (!melhor) return null
  const de = formatarPrecisaoExata(melhor.antes)
  const para = formatarPrecisaoExata(melhor.precisao)
  return `O ${nomeTecla(melhor.tecla)} virou o jogo: saiu de ${de} pra ${para}.`
})
</script>

<template>
  <section class="tecla-por-tecla">
    <h3>{{ TEXTOS.titulo }}</h3>
    <ul>
      <li v-for="item in resultado.porTecla" :key="item.tecla" :class="{ abaixo: !item.naMeta }">
        <kbd :class="{ espaco: item.tecla === ' ' }">{{ nomeTecla(item.tecla) }}</kbd>
        <strong>{{
          item.precisao === null ? TEXTOS.semMedia : formatarPrecisaoExata(item.precisao)
        }}</strong>
        <span>{{ naSessao(item) }}</span>
      </li>
    </ul>
    <p>{{ legenda }}</p>
    <p v-if="virou" class="virou">{{ virou }}</p>
    <p v-if="resultado.transicoesLentas.length > 0" class="lentas">
      {{ resultado.transicoesLentas.length === 1 ? TEXTOS.lenta : TEXTOS.lentas }}
      <template v-for="(transicao, i) in resultado.transicoesLentas" :key="transicao">
        <template v-if="i > 0"> e </template><b>{{ transicao }}</b> </template
      >. {{ TEXTOS.pensa }}
    </p>
  </section>
</template>

<style scoped>
.tecla-por-tecla {
  display: flex;
  flex-direction: column;
  gap: 14px;
  min-width: 0;
}

h3 {
  margin: 0;
  font-size: 20px;
}

ul {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(84px, 1fr));
  gap: 10px;
  margin: 0;
  padding: 0;
  list-style: none;
}

li {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 4px;
  padding: 12px 6px;
  border: 2px solid var(--info);
  border-radius: var(--raio-m);
  text-align: center;
}

li.abaixo {
  border-color: var(--aviso);
  background: var(--aviso-fundo);
}

kbd {
  font-family: var(--fonte-digitacao);
  font-size: 24px;
  font-weight: 700;
  line-height: 32px;
}

kbd.espaco {
  font-size: 16px;
}

li strong {
  font-size: 15px;
}

.abaixo strong {
  color: var(--aviso);
}

li span {
  color: var(--texto2);
  font-size: 12px;
  line-height: 1.35;
}

p {
  margin: 0;
  color: var(--texto2);
  font-size: 14px;
  line-height: 1.5;
}

.virou {
  color: var(--sucesso);
  font-weight: 700;
}

b {
  color: var(--texto);
  font-family: var(--fonte-digitacao);
}
</style>
