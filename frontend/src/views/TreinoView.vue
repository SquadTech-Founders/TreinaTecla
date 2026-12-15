<script setup lang="ts">
// Tela de treino (tela 09 dos mockups), no formato "linha corrida".
//
// Monta uma rodada com o gerador do motor, entrega para a AreaTreino e, no fim,
// registra a sessão: as teclas fracas desta rodada puxam a próxima. Treino nunca
// aprova (DEC-010).
//
// Ainda falta, cada coisa na sua história: teclado virtual (H08), palavras reais
// (H10), o caminho aula → treino → teste (H12) e salvar o progresso (H17). Por
// isso todo mundo começa no módulo 1 e o estado do aluno some ao sair da tela.
import { computed, onMounted, shallowRef, ref, useTemplateRef } from 'vue'

import { listarEtapas } from '@/api/etapas'
import AvisoApi from '@/components/AvisoApi.vue'
import AreaTreino from '@/components/treino/AreaTreino.vue'
import CabecalhoTreino from '@/components/treino/CabecalhoTreino.vue'
import ResumoRodada from '@/components/treino/ResumoRodada.vue'
import { formatarPpm, formatarPrecisao, formatarTempo } from '@/formatos'
import {
  CONFIG_PADRAO,
  analisarSessao,
  criarEstado,
  diaDoAluno,
  gerarExercicio,
  registrarSessao,
  type Conteudo,
  type ContextoMotor,
  type Evento,
  type ResultadoSessao,
} from '@/motor'

/** Vocabulário liberado: vazio até a H10. Sem palavras, o motor gera só exercício motor (RN12). */
const PALAVRAS: readonly string[] = []

/** Antes disso o PPM ainda pula demais para dizer alguma coisa. */
const MIN_CARACTERES_PPM = 10

// Emoji escritos como código (\u...), para o arquivo ter só caracteres comuns
const TEXTOS = {
  tituloPadrao: 'Treino',
  carregando: 'Montando o seu treino… \u23F3',
  formato: 'Formato: linha corrida',
  explicacao:
    'Treino não aprova ninguém: ele te deixa afiado pro teste. Errou? O cursor espera a tecla certa, e o erro fica contado.',
}

const situacao = ref<'carregando' | 'pronto' | 'erro'>('carregando')
// shallowRef: o motor devolve tudo novo a cada passo, não precisa ser reativo por dentro
const ctx = shallowRef<ContextoMotor>({ etapas: [], config: CONFIG_PADRAO })
const estado = shallowRef(criarEstado())

const rodada = ref(0)
const conteudo = shallowRef<Conteudo>({ texto: '', itens: [] })
const eventos = shallowRef<readonly Evento[]>([])
/** Preenchido no fim da rodada: troca a área de treino pelo resumo. */
const resultado = shallowRef<ResultadoSessao | null>(null)
const gravando = ref(false)

const area = useTemplateRef('area')

const titulo = computed(() => {
  const etapa = ctx.value.etapas[estado.value.etapaAtual]
  return etapa ? `${etapa.nome} — ${TEXTOS.tituloPadrao}` : TEXTOS.tituloPadrao
})

/** "14 PPM · 96% · 1:42", atualizado a cada tecla. */
const aoVivo = computed(() => {
  const dados = analisarSessao(ctx.value, eventos.value)
  const temPpm = dados.caracteres >= MIN_CARACTERES_PPM
  return [
    temPpm ? formatarPpm(dados.ppm) : '— PPM',
    eventos.value.length ? formatarPrecisao(dados.precisao) : '—%',
    formatarTempo(dados.duracaoMs),
  ].join(' · ')
})

async function carregar() {
  situacao.value = 'carregando'
  try {
    ctx.value = { etapas: await listarEtapas(), config: CONFIG_PADRAO }
    novaRodada()
    situacao.value = 'pronto'
  } catch {
    situacao.value = 'erro'
  }
}

onMounted(carregar)

/** Uma rodada tem QTD_ITENS_PADRAO itens (30, no config.ts do motor). */
function novaRodada() {
  conteudo.value = gerarExercicio(ctx.value, estado.value, PALAVRAS)
  eventos.value = []
  resultado.value = null
  rodada.value++
}

function terminarRodada(todos: readonly Evento[]) {
  const registro = registrarSessao(ctx.value, estado.value, todos, diaDoAluno(ctx.value), {
    tipo: 'treino',
  })
  estado.value = registro.estado
  resultado.value = registro.resultado
}
</script>

<template>
  <div>
    <CabecalhoTreino
      :titulo="titulo"
      :gravando="gravando"
      :em-rodada="situacao === 'pronto' && !resultado"
      :comecou="eventos.length > 0"
      @alternar-pausa="area?.alternarPausa()"
    />

    <div class="treino">
      <p v-if="situacao === 'carregando'" class="explicacao" role="status">
        {{ TEXTOS.carregando }}
      </p>
      <AvisoApi v-else-if="situacao === 'erro'" @tentar="carregar" />
      <template v-else>
        <div class="barra">
          <span class="selo destaque">{{ TEXTOS.formato }}</span>
          <span class="selo">Rodada {{ rodada }}</span>
          <span v-if="!resultado" class="ao-vivo">{{ aoVivo }}</span>
        </div>

        <ResumoRodada v-if="resultado" :dados="resultado" @mais-uma="novaRodada" />
        <AreaTreino
          v-else
          ref="area"
          :key="rodada"
          :ctx="ctx"
          :conteudo="conteudo"
          @digitou="eventos = $event"
          @terminou="terminarRodada"
          @gravando="gravando = $event"
        />

        <p class="explicacao">{{ TEXTOS.explicacao }}</p>
      </template>
    </div>
  </div>
</template>

<style scoped>
.treino {
  display: flex;
  flex-direction: column;
  gap: 18px;
  max-width: 1120px;
  margin: 0 auto;
  padding: 28px 32px;
}

.barra {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 10px;
  font-size: 13px;
}

.selo {
  padding: 6px 12px;
  border-radius: 20px;
  background: var(--painel2);
  color: var(--texto2);
  font-weight: 700;
}

.selo.destaque {
  background: var(--roxo-fundo);
  color: var(--roxo);
}

.ao-vivo {
  margin-left: auto;
  color: var(--texto2);
  font-variant-numeric: tabular-nums;
}

.explicacao {
  margin: 0;
  color: var(--texto2);
  font-size: 14px;
  line-height: 1.5;
}
</style>
