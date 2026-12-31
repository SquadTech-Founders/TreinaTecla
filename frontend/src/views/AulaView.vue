<script setup lang="ts">
// A aula do módulo (tela 08 dos mockups): os passos 1 a 4 do doc 01, seção 7, com as teclas
// entrando de duas em duas (DEC-109). O roteiro está em curso/aula.ts.
//
// O endereço pode pedir um módulo já dominado (?modulo=1), para rever a aula dele (H12b).
//
// Sem nota: nada dela entra nas médias. O tempo digitando conta para a meta do dia (DEC-302).
// O que fica salvo é até onde a pessoa foi: quem sai no meio volta na parte em que parou.
import { computed, nextTick, ref, shallowRef, useTemplateRef } from 'vue'
import { useRoute, useRouter } from 'vue-router'

import AvisoApi from '@/components/AvisoApi.vue'
import PassosDoModulo from '@/components/aula/PassosDoModulo.vue'
import TeclaNova from '@/components/aula/TeclaNova.vue'
import BotaoAcao from '@/components/base/BotaoAcao.vue'
import CaixaAviso from '@/components/base/CaixaAviso.vue'
import FestaDaMeta from '@/components/meta/FestaDaMeta.vue'
import EscolhaMaos from '@/components/teclado/EscolhaMaos.vue'
import AreaTreino from '@/components/treino/AreaTreino.vue'
import CabecalhoTreino from '@/components/treino/CabecalhoTreino.vue'
import { useCurso } from '@/composables/useCurso'
import { AULAS, duplaFeita, partesDaAula, PASSO_DA_PARTE, type ParteDaAula } from '@/curso/aula'
import { moduloPedido } from '@/curso/modulos'
import { palavrasLiberadas } from '@/curso/vocabulario'
import { listarTeclas } from '@/formatos'
import {
  gerarPalavras,
  gerarPratica,
  nomeTecla,
  palavrasDoModulo,
  teclasAte,
  type Conteudo,
  type Evento,
} from '@/motor'
import { useProgressoStore } from '@/stores/progresso'
import { useTecladoStore } from '@/stores/teclado'

// Emoji escritos como código (\u...), para o arquivo ter só caracteres comuns
const TEXTOS = {
  titulo: 'Aula',
  jornada: 'Jornada',
  carregando: 'Abrindo a aula… \u23F3',
  semTeclaNova: 'Sem tecla nova',
  semAbnt2Titulo: 'Essa aula ensina o Ç, e seu teclado não tá em ABNT2',
  semAbnt2:
    'Se o Ç não sair, você trava no meio da aula. Refaz a checagem: ela mostra como trocar o layout.',
  refazer: 'Refazer a checagem',
  continuarAssim: 'Continuar mesmo assim',
  devagar: 'Devagar e certinho. Pressa agora só ensina o dedo errado.',
  semNota: 'sem nota',
  praticar: (teclas: string) => `Bora praticar: ${teclas}`,
  proximaTecla: (tecla: string) => `Próxima tecla: ${tecla}`,
  anterior: 'Voltar uma parte',
  deNovo: 'Repetir',
  juntar: 'Juntar tudo',
  palavras: 'Agora com palavras reais',
  treino: 'Ir pro treino',
  fimTitulo: 'Aula feita! \u{1F389}',
  fim: 'Agora é treino: ele puxa as teclas em que você mais erra. Quando se sentir pronto, faz o teste.',
}

const route = useRoute()
const router = useRouter()
const progresso = useProgressoStore()
const teclado = useTecladoStore()
const { situacao, ctx, vocabulario, carregar } = useCurso(abrir)

const indice = ref(0)
const etapa = computed(() => ctx.value.etapas[indice.value])
const aula = computed(() => (etapa.value ? AULAS[etapa.value.id] : undefined))
const partes = computed(() => (aula.value ? partesDaAula(aula.value) : []))

const abertura = computed(() => (etapa.value ? aula.value?.abertura?.(etapa.value) : undefined))

/** O aviso de antes da aula do Ç, para quem seguiu sem ABNT2 (DEC-194). */
const avisoAbnt2 = ref(false)

/** A parte na tela. */
const posicao = ref(0)
const parte = computed(() => partes.value[posicao.value])
/** A prática da parte chegou ao fim: mostra o "feito" e o próximo passo. */
const terminou = ref(false)
/** Quantas partes já foram fechadas nesta passada pela aula (rever começa do zero). */
const fechadas = ref(0)

const conteudo = shallowRef<Conteudo>({ texto: '', itens: [] })
const chave = ref(0)
const comecou = ref(false)
const gravando = ref(false)

const feitas = computed(() =>
  (aula.value?.duplas ?? []).map((_, i) => duplaFeita(partes.value, i, fechadas.value)),
)

/** As dos módulos anteriores e as apresentadas nesta aula, contando a parte da tela. */
const liberadas = computed(() => [
  ...teclasAte(ctx.value, indice.value - 1),
  ...partes.value
    .slice(0, posicao.value + 1)
    .flatMap((p) => (p.tipo === 'apresentacao' ? [p.tecla.tecla] : [])),
])

const area = useTemplateRef('area')
const titulo = useTemplateRef('titulo')

/** Chegaram os módulos e as palavras: abre a aula do módulo da vez, onde ela parou. */
function abrir() {
  indice.value = moduloPedido(ctx.value.etapas, progresso.aluno, route.query.modulo)
  if (!aula.value) {
    router.replace({ name: 'jornada' })
    return false
  }
  const salva = progresso.aulas[etapa.value!.id]
  const comeco = !salva || salva.concluida ? 0 : salva.partesFeitas
  avisoAbnt2.value =
    teclado.layout === 'outro' && !salva?.concluida && etapa.value!.teclasNovas.includes('ç')
  fechadas.value = Math.min(comeco, partes.value.length - 1)
  mostrar(fechadas.value)
  return true
}

function mostrar(nova: number) {
  posicao.value = nova
  terminou.value = false
  comecou.value = false
  gravando.value = false
  if (parte.value && ehPratica(parte.value)) praticar(parte.value)
}

type Pratica = Exclude<ParteDaAula, { tipo: 'abertura' | 'apresentacao' }>

/** As partes de digitar. As outras são só de ler, e o botão leva para a seguinte. */
function ehPratica(p: ParteDaAula): p is Pratica {
  return p.tipo !== 'abertura' && p.tipo !== 'apresentacao'
}
const praticando = computed(() => parte.value !== undefined && ehPratica(parte.value))

/** Troca de parte: volta para o topo e leva o foco para o título novo. */
async function irPara(nova: number) {
  mostrar(nova)
  await nextTick()
  window.scrollTo({ top: 0 })
  // Na prática, quem fica com o foco é a área: ela já escuta as teclas
  if (!praticando.value) titulo.value?.focus()
}

function praticar(p: Pratica) {
  const { AULA_VEZES_AQUISICAO, AULA_VEZES_COMBINACAO, AULA_PALAVRAS } = ctx.value.config
  const vezes = p.tipo === 'aquisicao' ? AULA_VEZES_AQUISICAO : AULA_VEZES_COMBINACAO
  if (p.tipo === 'palavras') {
    const palavras = palavrasLiberadas(vocabulario.value, liberadas.value)
    // De preferência, as que usam o que o módulo ensina
    const doModulo = palavrasDoModulo(etapa.value!, palavras)
    const escolha = doModulo.length > 0 ? doModulo : palavras
    conteudo.value = gerarPalavras(escolha, liberadas.value, AULA_PALAVRAS)
  }
  // Sem palavra liberada nenhuma, a parte vira exercício motor (RN13)
  if (p.tipo !== 'palavras' || conteudo.value.itens.length === 0) {
    conteudo.value = gerarPratica(ctx.value, p.teclas, vezes)
  }
  comecou.value = false
  chave.value++
}

function fecharParte() {
  fechadas.value = Math.max(fechadas.value, posicao.value + 1)
  progresso.salvarParteDaAula(
    etapa.value!.id,
    posicao.value + 1,
    posicao.value + 1 === partes.value.length,
  )
}

async function terminouPratica(eventos: readonly Evento[]) {
  progresso.salvarPraticaDaAula(ctx.value, eventos, {
    etapaId: etapa.value!.id,
    nivelAjuda: ajuda.value,
  })
  fecharParte()
  terminou.value = true
  await nextTick()
  // No título, e não no botão: um espaço no embalo pularia a parte seguinte
  titulo.value?.focus()
}

function seguir() {
  if (!praticando.value) fecharParte()
  irPara(posicao.value + 1)
}

function repetir() {
  terminou.value = false
  mostrar(posicao.value)
}

function digitou(eventos: readonly Evento[]) {
  comecou.value = eventos.length > 0
}

const ajuda = computed(() => aula.value?.ajuda ?? 1)
const ultima = computed(() => posicao.value === partes.value.length - 1)

/** O texto do botão que leva para a parte seguinte. */
const seguinte = computed(() => {
  const p = partes.value[posicao.value + 1]
  switch (p?.tipo) {
    case 'apresentacao':
      return TEXTOS.proximaTecla(nomeTecla(p.tecla.tecla))
    case 'aquisicao':
      return TEXTOS.praticar(listarTeclas(p.teclas))
    case 'combinacao':
      return TEXTOS.juntar
    case 'palavras':
      return TEXTOS.palavras
    default:
      return ''
  }
})

const pratica = computed(() => {
  switch (parte.value?.tipo) {
    case 'aquisicao': {
      const nome = aula.value?.duplas[parte.value.dupla]?.nome
      const teclas = listarTeclas(parte.value.teclas)
      return {
        titulo: nome ? `${nome}: ${teclas}` : `Só ${teclas}`,
        texto: aula.value?.textoDaPratica ?? TEXTOS.devagar,
      }
    }
    case 'combinacao':
      return {
        titulo: 'Tudo junto',
        texto:
          aula.value?.combinacao?.texto ??
          `Agora as teclas do módulo se misturam: ${parte.value.teclas.map(nomeTecla).join(', ')}.`,
      }
    default:
      return {
        titulo: 'Palavras reais',
        texto: 'Só com as teclas que você já aprendeu dá pra escrever palavra de verdade.',
      }
  }
})
</script>

<template>
  <div>
    <CabecalhoTreino
      :titulo="etapa ? `${etapa.nome} — ${TEXTOS.titulo}` : TEXTOS.titulo"
      :sair="TEXTOS.jornada"
      :gravando="gravando"
      :em-rodada="situacao === 'pronto' && praticando && !terminou && !avisoAbnt2"
      :comecou="comecou"
      @alternar-pausa="area?.alternarPausa()"
    />
    <PassosDoModulo
      v-if="situacao === 'pronto' && aula && parte"
      :atual="PASSO_DA_PARTE[parte.tipo]"
      :duplas="aula.duplas"
      :feitas="feitas"
    />

    <div class="aula">
      <p v-if="situacao === 'carregando'" class="apoio" role="status">{{ TEXTOS.carregando }}</p>
      <AvisoApi v-else-if="situacao === 'erro'" @tentar="carregar" />

      <CaixaAviso v-else-if="avisoAbnt2" :titulo="TEXTOS.semAbnt2Titulo" tag-titulo="h2">
        <template #icone>
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6">
            <rect x="2" y="6" width="20" height="12" rx="2" />
            <path d="M6 10h1M10 10h1M14 10h1M17 10h1M7 14h10" stroke-linecap="round" />
          </svg>
        </template>
        {{ TEXTOS.semAbnt2 }}
        <template #acoes>
          <BotaoAcao :to="{ name: 'checar-teclado', query: { depois: 'aula' } }">
            {{ TEXTOS.refazer }}
          </BotaoAcao>
          <BotaoAcao variante="secundario" @click="avisoAbnt2 = false">
            {{ TEXTOS.continuarAssim }}
          </BotaoAcao>
        </template>
      </CaixaAviso>

      <section v-else-if="parte?.tipo === 'abertura' && abertura" class="abertura">
        <p class="etiqueta">{{ TEXTOS.semTeclaNova }}</p>
        <h2 ref="titulo" tabindex="-1">{{ abertura.titulo }}</h2>
        <ul>
          <li v-for="item in abertura.itens" :key="item">{{ item }}</li>
        </ul>
        <div class="botoes">
          <BotaoAcao grande @click="seguir">{{ seguinte }}</BotaoAcao>
        </div>
      </section>

      <template v-else-if="parte?.tipo === 'apresentacao'">
        <h2 ref="titulo" class="so-leitor" tabindex="-1">
          Tecla nova: {{ nomeTecla(parte.tecla.tecla) }}
        </h2>
        <TeclaNova :key="parte.tecla.tecla" :apresentada="parte.tecla" :liberadas="liberadas">
          <div class="botoes">
            <BotaoAcao grande @click="seguir">{{ seguinte }}</BotaoAcao>
            <BotaoAcao v-if="posicao > 0" variante="secundario" @click="irPara(posicao - 1)">
              {{ TEXTOS.anterior }}
            </BotaoAcao>
          </div>
        </TeclaNova>
      </template>

      <section v-else-if="terminou" class="feito">
        <h2 ref="titulo" tabindex="-1">
          {{ ultima ? TEXTOS.fimTitulo : `${pratica.titulo}: feito!` }}
        </h2>
        <p v-if="ultima">{{ TEXTOS.fim }}</p>
        <FestaDaMeta />
        <div class="botoes">
          <BotaoAcao v-if="ultima" :to="{ name: 'treino', query: route.query }">{{
            TEXTOS.treino
          }}</BotaoAcao>
          <BotaoAcao v-else @click="seguir">{{ seguinte }}</BotaoAcao>
          <BotaoAcao variante="secundario" @click="repetir">{{ TEXTOS.deNovo }}</BotaoAcao>
        </div>
      </section>

      <template v-else>
        <div class="intro">
          <div>
            <h2>
              {{ pratica.titulo }} <span class="apoio">· {{ TEXTOS.semNota }}</span>
            </h2>
            <p class="apoio">{{ pratica.texto }}</p>
          </div>
          <EscolhaMaos v-if="ajuda === 1" />
        </div>
        <AreaTreino
          ref="area"
          :key="chave"
          :ctx="ctx"
          :conteudo="conteudo"
          :ajuda="ajuda"
          :liberadas="liberadas"
          @digitou="digitou"
          @terminou="terminouPratica"
          @gravando="gravando = $event"
        />
      </template>
    </div>
  </div>
</template>

<style scoped>
.aula {
  display: flex;
  flex-direction: column;
  gap: 18px;
  max-width: 1280px;
  margin: 0 auto;
  padding: 32px;
}

.intro {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 10px 20px;
  font-size: 13px;
}

h2 {
  margin: 0;
  font-size: 24px;
}

h2:focus {
  outline: none; /* o foco aqui é só para o leitor de tela */
}

p {
  margin: 0;
  font-size: 16px;
  line-height: 1.5;
}

.apoio {
  color: var(--texto2);
}

h2 .apoio {
  font-family: var(--fonte-texto);
  font-size: 15px;
  font-weight: normal;
}

.abertura {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 16px;
  padding: 32px;
  border: 1px solid var(--roxo-borda);
  border-radius: 18px;
  background: var(--painel);
}

.etiqueta {
  color: var(--roxo-texto);
  font-size: 13px;
  font-weight: 700;
  letter-spacing: 0.5px;
  text-transform: uppercase;
}

.abertura ul {
  display: flex;
  flex-direction: column;
  gap: 10px;
  margin: 0;
  padding-left: 20px;
  font-size: 17px;
  line-height: 1.5;
}

.feito {
  display: flex;
  flex-direction: column;
  gap: 16px;
  padding: 32px;
  border: 2px solid var(--sucesso);
  border-radius: 18px;
  background: var(--painel);
}

.botoes {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 12px;
}

/* Tela baixa (notebook): texto, mãos e teclado precisam aparecer juntos */
@media (max-height: 840px) {
  .aula {
    gap: 8px;
    padding: 8px 32px;
  }

  .intro > div:first-child {
    display: flex;
    flex-wrap: wrap;
    align-items: baseline;
    gap: 0 14px;
  }

  h2 {
    font-size: 20px;
  }
}
</style>
