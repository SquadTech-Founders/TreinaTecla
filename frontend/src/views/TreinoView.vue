<script setup lang="ts">
// Tela de treino (tela 09 dos mockups), nos 6 formatos que se revezam (H27).
//
// O formato muda a cada rodada: o app sorteia, e a pessoa troca antes da primeira tecla ou escolhe
// sempre. As regras de cada um estão em curso/formatosDeTreino.ts.
//
// Monta uma rodada com o gerador do motor, entrega para a AreaTreino e, no fim,
// registra a sessão: as teclas fracas desta rodada puxam a próxima. Treino nunca
// aprova (DEC-010).
//
// As palavras são as reais do vocabulário (H10), só as que o módulo já libera.
// O progresso fica salvo neste navegador (H17): fechar e abrir de novo continua de
// onde parou, e o selo "Rodada" conta as rodadas de hoje no módulo.
//
// Antes do primeiro treino vem a aula (P05); depois, o teste fica a um clique (H12a). Para quem
// reprovou, a rodada é o primeiro passo da volta, e a recuperação pode ser o segundo (H16). O
// endereço pode pedir um módulo já dominado (?modulo=1), para treinar de novo (H12b).
import { computed, shallowRef, ref, useTemplateRef } from 'vue'
import { useRoute, useRouter } from 'vue-router'

import AvisoApi from '@/components/AvisoApi.vue'
import BotaoAcao from '@/components/base/BotaoAcao.vue'
import EscolhaMaos from '@/components/teclado/EscolhaMaos.vue'
import AreaTreino from '@/components/treino/AreaTreino.vue'
import CabecalhoTreino from '@/components/treino/CabecalhoTreino.vue'
import EscolhaAlvo from '@/components/treino/EscolhaAlvo.vue'
import EscolhaFormato from '@/components/treino/EscolhaFormato.vue'
import MetronomoDoRitmo from '@/components/treino/MetronomoDoRitmo.vue'
import ResumoRodada from '@/components/treino/ResumoRodada.vue'
import { useCurso } from '@/composables/useCurso'
import { useProximoPasso } from '@/composables/useProximoPasso'
import {
  alvoMaisFraco,
  andamentoDoAluno,
  conteudoDoFormato,
  explicarAlvo,
  formatoDe,
  sortearFormato,
  teclasDoAlvo,
  type AlvoDoDedoMestre,
  type IdDoFormato,
  type Situacao,
} from '@/curso/formatosDeTreino'
import { moduloPedido } from '@/curso/modulos'
import { numerosAoVivo } from '@/curso/numeros'
import { recuperacaoDe } from '@/curso/recuperacao'
import { palavrasLiberadas } from '@/curso/vocabulario'
import { formatarTravadas, NOME_DA_AJUDA } from '@/formatos'
import {
  analisarSessao,
  diaDoAluno,
  nivelDeAjuda,
  teclasAte,
  type Conteudo,
  type Evento,
  type ResultadoSessao,
} from '@/motor'
import { useProgressoStore } from '@/stores/progresso'
import { useTreinoStore } from '@/stores/treino'

// Emoji escritos como código (\u...), para o arquivo ter só caracteres comuns
const TEXTOS = {
  tituloPadrao: 'Treino',
  carregando: 'Montando o seu treino… \u23F3',
  formato: 'Formato:',
  trocar: 'Trocar formato',
  ajuda: 'Ajuda:',
  semAjuda: 'Ajuda desligada nesta rodada',
  folga: 'O teclado tá de folga nessa rodada. Confia nos dedos \u{1F60E}',
  travadas: 'Travadas nesta rodada:',
  porBatida: 'uma tecla por batida, sem pressa',
  explicacao:
    'Treino não aprova ninguém: ele te deixa afiado pro teste. Errou? O cursor espera a tecla certa, e o erro fica contado.',
  irProTeste: 'Tô pronto, ir pro teste',
  testeDepois: 'O teste libera de novo no fim desta rodada.',
  recuperacaoDepois: (recuperacao: string) =>
    `Depois desta rodada vem a ${recuperacao}, e o teste libera de novo.`,
  faltaRecuperacao: (recuperacao: string) => `Pro teste liberar, falta a ${recuperacao}.`,
  recuperar: 'Fazer a recuperação',
}

const route = useRoute()
const router = useRouter()
const progresso = useProgressoStore()
const preferencias = useTreinoStore()
const { situacao, ctx, vocabulario, carregar } = useCurso(abrir)

/** O módulo em treino. Muda só entre uma rodada e outra. */
const indice = ref(0)
const etapa = computed(() => ctx.value.etapas[indice.value])
/**
 * A foto do progresso no começo da rodada. A ajuda e as teclas da rodada saem dela, então
 * não mudam no meio, nem quando outra aba salva alguma coisa.
 */
const estado = shallowRef(progresso.aluno)

/** O número no selo: as rodadas de treino de hoje neste módulo, contando esta. */
const rodada = ref(1)
/** Muda a cada rodada nova, para a AreaTreino começar do zero (o número do selo pode repetir). */
const chaveRodada = ref(0)
const conteudo = shallowRef<Conteudo>({ texto: '', itens: [] })
const eventos = shallowRef<readonly Evento[]>([])
/** Preenchido no fim da rodada: troca a área de treino pelo resumo. */
const resultado = shallowRef<ResultadoSessao | null>(null)
const gravando = ref(false)

const formato = shallowRef(formatoDe('linha-corrida'))
/** Os cartões dos formatos estão na tela, no lugar da área de treino. */
const escolhendo = ref(false)
/** Só do Dedo mestre: o par de dedos ou a mão. */
const alvo = ref<AlvoDoDedoMestre>('indicador')
/** Só do Ritmo: as batidas por minuto. */
const andamento = ref(ctx.value.config.RITMO_INICIAL)

const area = useTemplateRef('area')

const titulo = computed(() => {
  return etapa.value ? `${etapa.value.nome} — ${TEXTOS.tituloPadrao}` : TEXTOS.tituloPadrao
})

// Só mudam no fim da rodada, junto com o estado: a ajuda nunca some no meio dela
const nivelDoAluno = computed(() => nivelDeAjuda(ctx.value, estado.value, indice.value))
const ajuda = computed(() => formato.value.ajuda ?? nivelDoAluno.value)
const liberadas = computed(() => teclasAte(ctx.value, indice.value))
/** No Dedo mestre, as teclas dos outros dedos ficam apagadas no desenho. */
const acesas = computed(() =>
  formato.value.id === 'dedo-mestre'
    ? [...teclasDoAlvo(alvo.value, liberadas.value), ' ']
    : liberadas.value,
)
const desenho = computed(() => {
  if (formato.value.id === 'palavra-em-foco') return 'foco'
  return formato.value.id === 'memoria-dos-dedos' ? 'memoria' : 'linha'
})

const { caminho, fracas, teste, revisao, quando } = useProximoPasso(ctx, indice)
/** A rodada já foi, e o que falta para o teste liberar é a recuperação. */
const faltaRecuperacao = computed(() => caminho.value[0] === 'recuperacao')

/** Para quem reprovou: o que falta até o teste, contando esta rodada. */
const testeDepois = computed(() => {
  if (!caminho.value.includes('recuperacao')) return TEXTOS.testeDepois
  const recuperacao = recuperacaoDe(fracas.value)
  return faltaRecuperacao.value
    ? TEXTOS.faltaRecuperacao(recuperacao)
    : TEXTOS.recuperacaoDepois(recuperacao)
})

/** O que decide quais formatos dá para fazer agora. */
const situacaoDaEscolha = computed<Situacao>(() => ({
  feitos: progresso.formatosFeitos,
  ajuda: nivelDoAluno.value,
  teclas: liberadas.value,
  volta:
    caminho.value.includes('treino') || progresso.precisaTreinarParaRevisar(etapa.value?.id ?? ''),
}))

const semPpm = computed(() => formato.value.id === 'memoria-dos-dedos')
const aoVivo = computed(() => numerosAoVivo(ctx.value, eventos.value, semPpm.value))
const travadas = computed(() =>
  formatarTravadas(analisarSessao(ctx.value, eventos.value).taxaHesitacao),
)

/** Chegaram os módulos e as palavras. Sem a aula feita, vai para ela. */
function abrir() {
  novaRodada()
  if (etapa.value && !progresso.aulas[etapa.value.id]?.concluida) {
    router.replace({ name: 'aula', query: route.query })
    return false
  }
  return true
}

/** Quem gosta de escolher vê os cartões primeiro. Para os outros, o app sorteia e a rodada já abre. */
function novaRodada() {
  estado.value = progresso.aluno
  indice.value = moduloPedido(ctx.value.etapas, estado.value, route.query.modulo)
  rodada.value = progresso.treinosNoDia(etapa.value?.id ?? null, diaDoAluno(ctx.value)) + 1
  resultado.value = null
  if (preferencias.escolhas.escolher) abrirEscolha()
  else sortear()
}

function abrirEscolha() {
  escolhendo.value = true
}

function sortear() {
  comecarCom(sortearFormato(ctx.value.config, situacaoDaEscolha.value))
}

function comecarCom(id: IdDoFormato) {
  formato.value = formatoDe(id)
  alvo.value = alvoMaisFraco(ctx.value, estado.value, liberadas.value)
  andamento.value = andamentoDoAluno(ctx.value.config, estado.value)
  escolhendo.value = false
  montarTexto()
}

function trocarAlvo(novo: AlvoDoDedoMestre) {
  alvo.value = novo
  montarTexto()
}

/**
 * Quase sempre são QTD_ITENS_PADRAO itens (30, no config.ts do motor): palavras reais e, para a
 * tecla com pouca palavra (como o F no módulo 1), exercício motor.
 */
function montarTexto() {
  conteudo.value = conteudoDoFormato(ctx.value, estado.value, formato.value.id, {
    palavras: palavrasLiberadas(vocabulario.value, liberadas.value),
    teclas: liberadas.value,
    alvo: alvo.value,
  })
  eventos.value = []
  chaveRodada.value++
}

/** A rodada terminou: o motor registra, e o progresso fica salvo neste navegador. */
function terminarRodada(todos: readonly Evento[]) {
  resultado.value = progresso.salvarSessao(ctx.value, todos, {
    tipo: 'treino',
    nivelAjuda: ajuda.value,
    indice: indice.value,
    formato: formato.value.id,
    letrasSoltas: formato.value.id === 'memoria-dos-dedos',
  })
  const palavras = conteudo.value.itens.filter((item) => item.tipo === 'palavra')
  progresso.lembrarPalavras(
    etapa.value!.id,
    palavras.map((item) => item.texto),
  )
}
</script>

<template>
  <div>
    <CabecalhoTreino
      :titulo="titulo"
      :gravando="gravando"
      :em-rodada="situacao === 'pronto' && !resultado && !escolhendo"
      :comecou="eventos.length > 0"
      @alternar-pausa="area?.alternarPausa()"
    />

    <div class="treino">
      <p v-if="situacao === 'carregando'" class="explicacao" role="status">
        {{ TEXTOS.carregando }}
      </p>
      <AvisoApi v-else-if="situacao === 'erro'" @tentar="carregar" />
      <EscolhaFormato
        v-else-if="escolhendo"
        :situacao="situacaoDaEscolha"
        :config="ctx.config"
        @escolheu="comecarCom"
        @sorteou="sortear"
      />
      <template v-else>
        <div class="barra">
          <span class="selo destaque">{{ TEXTOS.formato }} {{ formato.nome.toLowerCase() }}</span>
          <button
            v-if="!resultado"
            type="button"
            class="trocar"
            :disabled="eventos.length > 0"
            @click="abrirEscolha"
          >
            {{ TEXTOS.trocar }}
          </button>
          <span class="selo">Rodada {{ rodada }}</span>
          <template v-if="!resultado">
            <span v-if="formato.id === 'teclado-invisivel'" class="selo sem-ajuda">
              {{ TEXTOS.semAjuda }}
            </span>
            <span v-else class="selo">{{ TEXTOS.ajuda }} {{ NOME_DA_AJUDA[ajuda] }}</span>
            <EscolhaMaos v-if="ajuda === 1" />
            <span class="ao-vivo">{{ aoVivo }}</span>
          </template>
        </div>

        <template v-if="!resultado">
          <EscolhaAlvo
            v-if="formato.id === 'dedo-mestre'"
            :model-value="alvo"
            :travado="eventos.length > 0"
            @update:model-value="trocarAlvo"
          />
          <MetronomoDoRitmo
            v-if="formato.id === 'ritmo'"
            v-model="andamento"
            :config="ctx.config"
            :gravando="gravando"
          />
        </template>

        <ResumoRodada
          v-if="resultado"
          :formato="formato.id"
          :resultado="resultado"
          :config="ctx.config"
          :teste="teste === 'bloqueado' ? undefined : teste"
          :recuperar="faltaRecuperacao ? fracas : undefined"
          :revisao="revisao"
          :proximo-dia="quando"
          @mais-uma="novaRodada"
        />
        <AreaTreino
          v-else
          ref="area"
          :key="chaveRodada"
          :ctx="ctx"
          :conteudo="conteudo"
          :ajuda="ajuda"
          :liberadas="acesas"
          :desenho="desenho"
          @digitou="eventos = $event"
          @terminou="terminarRodada"
          @gravando="gravando = $event"
        >
          <template #meio>
            <p v-if="formato.id === 'ritmo'" class="travadas">
              {{ TEXTOS.travadas }} <strong>{{ travadas }}</strong> · {{ TEXTOS.porBatida }}
            </p>
            <p v-else-if="formato.id === 'dedo-mestre'" class="explicacao">
              {{ explicarAlvo(alvo, liberadas) }}
            </p>
            <p v-else-if="formato.id === 'teclado-invisivel'" class="folga">{{ TEXTOS.folga }}</p>
          </template>
        </AreaTreino>

        <div class="rodape">
          <p class="explicacao">{{ formato.rodape }} {{ TEXTOS.explicacao }}</p>
          <template v-if="!resultado">
            <template v-if="teste === 'bloqueado'">
              <p class="explicacao">{{ testeDepois }}</p>
              <BotaoAcao v-if="faltaRecuperacao" :to="{ name: 'recuperacao' }" variante="contorno">
                {{ TEXTOS.recuperar }}
              </BotaoAcao>
            </template>
            <BotaoAcao v-else-if="teste" :to="{ name: 'teste' }" variante="contorno">
              {{ TEXTOS.irProTeste }}
            </BotaoAcao>
          </template>
        </div>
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
  color: var(--roxo-texto);
}

.selo.sem-ajuda {
  background: var(--aviso-fundo);
  color: var(--aviso);
}

.trocar {
  min-height: 30px;
  padding: 0 12px;
  border: 1px solid var(--roxo-borda);
  border-radius: 20px;
  background: transparent;
  color: var(--roxo-texto);
  font: inherit;
  font-weight: 700;
  cursor: pointer;
}

.trocar:hover:enabled {
  background: var(--roxo-fundo);
}

/* Depois da primeira tecla, ele fica no lugar, mas não troca: a barra não pula */
.trocar:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}

.travadas {
  margin: 0;
  font-size: 15px;
}

.travadas strong {
  color: var(--sucesso);
}

/* O lugar vazio do teclado, no Teclado invisível */
.folga {
  display: flex;
  align-items: center;
  justify-content: center;
  min-height: 180px;
  margin: 0;
  padding: 0 20px;
  border: 2px dashed var(--borda);
  border-radius: 14px;
  color: var(--texto2);
  font-size: 16px;
  text-align: center;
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

.rodape {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
}

.rodape .explicacao:first-child {
  flex: 1 1 420px;
}

/* Tela baixa (notebook): texto, mãos e teclado precisam aparecer juntos */
@media (max-height: 840px) {
  .treino {
    gap: 12px;
    padding: 14px 32px;
  }
}
</style>
