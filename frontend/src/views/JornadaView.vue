<script setup lang="ts">
// Jornada (tela 06 dos mockups): onde o aluno está no curso e o próximo passo dele.
//
// Só mostra o que já tem dado de verdade.
//
// Em tela larga são duas colunas: o caminho do curso e, do lado, a meta do dia, a missão da
// semana (só depois de liberar), as teclas que dão trabalho e o convite para um jogo, que só aparece
// quando dá para jogar. Na estreita vira uma só, com a meta e a missão antes dos módulos e o resto no
// fim.
//
// As revisões vêm antes de tudo (RN19). Elas não trancam nada: só ficam com o botão roxo.
//
// O Módulo 0 é destacado, mas não tranca o Módulo 1 (DEC-171).
//
// No topo, onde o progresso mora (H17): uma faixa discreta no dia a dia (FaixaProgresso) e a
// caixa amarela quando o navegador não deixa salvar. Quem acabou de entrar na conta vê, antes
// de tudo, a pergunta sobre os treinos feitos sem conta (CartaoLevar).
//
// Quem entrou num computador novo ainda não tem nada para mostrar: até o progresso chegar da
// conta, a tela inteira é a EsperaDaConta (H20).
import { computed, useTemplateRef } from 'vue'

import AvisoApi from '@/components/AvisoApi.vue'
import BotaoAcao from '@/components/base/BotaoAcao.vue'
import CaixaAviso from '@/components/base/CaixaAviso.vue'
import CartaoLevar from '@/components/jornada/CartaoLevar.vue'
import CartaoModulo from '@/components/jornada/CartaoModulo.vue'
import CartaoRevisao from '@/components/jornada/CartaoRevisao.vue'
import EsperaDaConta from '@/components/jornada/EsperaDaConta.vue'
import FaixaProgresso from '@/components/jornada/FaixaProgresso.vue'
import CartaoMeta from '@/components/meta/CartaoMeta.vue'
import AvisoMissao from '@/components/missoes/AvisoMissao.vue'
import { useAgora } from '@/composables/useAgora'
import { useModulos } from '@/composables/useModulos'
import { indiceEnsinado } from '@/curso/mapa'
import { cursoConcluido, indiceDaVez, nomeCurto, situacaoDoModulo } from '@/curso/modulos'
import { formatarPrecisao } from '@/formatos'
import { diaDoAluno, nomeTecla, revisoesPendentes, teclasInstaveis } from '@/motor'
import { useEnvioStore } from '@/stores/envio'
import { useProgressoStore } from '@/stores/progresso'
import { useTecladoStore } from '@/stores/teclado'

// Emoji escrito como código (\u...), para o arquivo ter só caracteres comuns
const TEXTOS = {
  titulo: 'E aí! Bora treinar hoje? \u{1F4AA}',
  porDia: 'Um pouquinho por dia rende mais que maratona.',
  carregando: 'Buscando os módulos… \u23F3',
  trabalho: 'Tá te dando trabalho',
  aprendendo: 'ainda aprendendo',
  quaseLa: 'quase lá',
  verMapa: 'Ver o mapa de calor',
  tedio: 'Bateu o tédio?',
  jogue: (tecla: string | undefined) =>
    `Joga uma partida. Conta na meta do dia${tecla ? ` e ajuda no ${tecla}` : ''}.`,
  jogar: 'Jogar Caça às letras',
  modulo0: 'Módulo 0 · Posicionamento das mãos',
  concluido: 'Concluído. F e J já são de casa.',
  rever: 'Rever',
  comecePorAqui: 'Comece por aqui: onde cada dedo mora. Sem nota.',
  fazer: 'Fazer o Módulo 0',
  bloqueadoTitulo: 'Seu navegador não tá deixando salvar',
  bloqueado:
    'Dá pra treinar, mas o progresso some quando fechar a aba. Confere se ele não tá bloqueando os dados dos sites.',
  versaoNovaTitulo: 'Tem uma versão mais nova do TreinaTecla aberta',
  versaoNova:
    'Recarrega a página pra continuar de onde parou. Até lá, o que você fizer nesta aba não fica salvo.',
  semAbnt2Antes: 'O Módulo 1 funciona assim mesmo, mas o Ç entra no Módulo 2.',
  semAbnt2: 'O Ç já entrou no curso. Se ele não sair no seu teclado, vale trocar o layout.',
  fimTitulo: 'Linha central dominada! \u{1F3C6}',
  fim: 'Você passou em todos os módulos que existem até aqui. As próximas letras tão a caminho. Até lá, as revisões e um pouquinho de treino seguram o que você aprendeu.',
  continuarTreinando: 'Continuar treinando',
  recarregar: 'Recarregar a página',
  recomecouTitulo: 'Não deu pra ler o progresso salvo',
  recomecou:
    'Ele tava estragado, então o TreinaTecla começou do zero neste navegador. Uma cópia do antigo ficou guardada.',
}

const teclado = useTecladoStore()
const progresso = useProgressoStore()
const envio = useEnvioStore()
const agora = useAgora()

const { situacao, ctx, carregar } = useModulos()

/** Quem foi direto para a aula do Módulo 1 já escolheu: o Módulo 0 sai do destaque. */
const comecaPeloModulo0 = computed(
  () => !progresso.modulo0Concluido && !Object.values(progresso.aulas).some((a) => a.concluida),
)

/** "Esses treinos são seus?" espera resposta: até lá, o botão roxo é só o dela. */
const perguntando = computed(() => progresso.paraLevar !== null)

const concluiu = computed(() => cursoConcluido(ctx.value.etapas, progresso.aluno))
const daVez = computed(() => indiceDaVez(ctx.value.etapas, progresso.aluno))

/** Os módulos na escada de revisões, vencidas ou não. */
const revisoes = computed(() =>
  ctx.value.etapas.flatMap((etapa) => {
    const revisao = progresso.aluno.etapas[etapa.id]?.revisao
    return revisao ? [{ etapa, revisao }] : []
  }),
)
const temRevisaoHoje = computed(
  () =>
    revisoesPendentes(ctx.value, progresso.aluno, diaDoAluno(ctx.value, agora.value)).length > 0,
)

const modulos = computed(() =>
  ctx.value.etapas.map((etapa, indice) => {
    const modulo = situacaoDoModulo(ctx.value.etapas, progresso.aluno, indice)
    return {
      etapa,
      situacao: modulo,
      recado: recado(indice),
      principal:
        modulo === 'atual' &&
        !comecaPeloModulo0.value &&
        !temRevisaoHoje.value &&
        !perguntando.value,
    }
  }),
)

/** O que o módulo trancado diz: o próximo conta como abre; os outros, o que vem por aí. */
function recado(indice: number): string {
  const etapa = ctx.value.etapas[indice]!
  const anterior = ctx.value.etapas[indice - 1]
  if (anterior && indice === progresso.aluno.etapaAtual + 1) {
    const nome = anterior.teclasNovas.length > 0 ? nomeCurto(anterior) : `Módulo ${anterior.modulo}`
    return `Libera quando você dominar o ${nome}`
  }
  if (etapa.id === 'gh') return 'Os indicadores vão dar uma esticadinha'
  if (etapa.foco === 'alternancia') return 'As duas mãos trabalhando juntas'
  if (etapa.foco === 'tudo') {
    const { sessoesNecessarias: testes, diasNecessarios: dias } = etapa
    return `O chefão: ${testes} testes em ${dias} dias diferentes${etapa.semAjuda ? ', sem ajuda' : ''}`
  }
  return `Teclas novas: ${etapa.teclasNovas.map(nomeTecla).join(', ')}`
}

/** As duas teclas mais fracas entre as que ele já treinou e que o teste ainda reprovaria. */
const dandoTrabalho = computed(() => {
  const { unidades } = progresso.aluno
  return teclasInstaveis(ctx.value, progresso.aluno, daVez.value)
    .flatMap((tecla) => {
      const metrica = unidades[tecla]
      return metrica ? [{ tecla: nomeTecla(tecla), precisao: metrica.precisao }] : []
    })
    .sort((a, b) => a.precisao - b.precisao)
    .slice(0, 2)
    .map(({ tecla, precisao }) => {
      const aprendendo = precisao < ctx.value.config.PRECISAO_AQUISICAO
      return {
        tecla,
        aprendendo,
        texto: `${formatarPrecisao(precisao)} · ${aprendendo ? TEXTOS.aprendendo : TEXTOS.quaseLa}`,
      }
    })
})

/** Os jogos abrem depois da primeira aula. */
const podeJogar = computed(
  () => indiceEnsinado(ctx.value.etapas, progresso.aluno, progresso.aulas) >= 0,
)
/** O jogo ajuda na letra mais fraca. O espaço não cai nele. */
const letraFraca = computed(
  () => dandoTrabalho.value.find(({ tecla }) => tecla !== nomeTecla(' '))?.tecla,
)

/** O botão que tinha o foco sumiu junto com o cartão: o foco vai para o começo da tela. */
const titulo = useTemplateRef('titulo')

function recarregar() {
  window.location.reload()
}
</script>

<template>
  <div class="jornada">
    <div class="titulo">
      <h1 ref="titulo" tabindex="-1">{{ TEXTOS.titulo }}</h1>
      <p>
        {{ TEXTOS.porDia }}
        <template v-if="dandoTrabalho[0]">Hoje o foco é: {{ dandoTrabalho[0].tecla }}.</template>
      </p>
    </div>

    <EsperaDaConta v-if="envio.esperandoConta" @respondeu="titulo?.focus()" />
    <div v-else class="colunas">
      <div class="antes">
        <!-- Acabou de entrar na conta, e este navegador tem treinos feitos sem conta (H19) -->
        <CartaoLevar
          v-if="situacao === 'pronto' && progresso.paraLevar"
          :ctx="ctx"
          :sem-conta="progresso.paraLevar"
          @respondeu="titulo?.focus()"
        />

        <!-- Antes do conteúdo novo: a revisão vencida vem na frente do conteúdo novo (RN19) -->
        <CartaoRevisao v-for="item in revisoes" :key="item.etapa.id" :ctx="ctx" v-bind="item" />

        <!-- Onde o progresso mora (H17). Problema vira a caixa amarela; o normal é só a faixa -->
        <CaixaAviso v-if="progresso.situacao === 'bloqueado'" :titulo="TEXTOS.bloqueadoTitulo">
          <template #icone>
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6">
              <path d="M5 4h11l3 3v13H5z" stroke-linejoin="round" />
              <path d="M8 4v5h7V4M8 20v-6h8v6" stroke-linejoin="round" />
              <path d="M3 3l18 18" stroke-linecap="round" />
            </svg>
          </template>
          {{ TEXTOS.bloqueado }}
        </CaixaAviso>
        <CaixaAviso
          v-else-if="progresso.situacao === 'versao-nova'"
          :titulo="TEXTOS.versaoNovaTitulo"
        >
          <template #icone>
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6">
              <path d="M20 12a8 8 0 1 1-2.3-5.6" stroke-linecap="round" />
              <path d="M20 4v5h-5" stroke-linecap="round" stroke-linejoin="round" />
            </svg>
          </template>
          {{ TEXTOS.versaoNova }}
          <template #acoes>
            <BotaoAcao @click="recarregar">{{ TEXTOS.recarregar }}</BotaoAcao>
          </template>
        </CaixaAviso>
        <CaixaAviso v-else-if="progresso.recomecou" :titulo="TEXTOS.recomecouTitulo">
          <template #icone>
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6">
              <path d="M12 3l10 18H2z" stroke-linejoin="round" />
              <path d="M12 10v5M12 18v.5" stroke-linecap="round" />
            </svg>
          </template>
          {{ TEXTOS.recomecou }}
        </CaixaAviso>
        <!-- Com a pergunta aberta, "Tudo guardado" pareceria falar dos treinos dela -->
        <FaixaProgresso v-else-if="!perguntando" />

        <!-- Quem seguiu sem ABNT2 continua sabendo disso, e tem como refazer a checagem -->
        <CaixaAviso v-if="teclado.layout === 'outro'" titulo="Seu teclado ainda não tá em ABNT2">
          <template #icone>
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6">
              <rect x="2" y="6" width="20" height="12" rx="2" />
              <path d="M6 10h1M10 10h1M14 10h1M17 10h1M7 14h10" stroke-linecap="round" />
            </svg>
          </template>
          {{ progresso.aluno.etapaAtual > 0 ? TEXTOS.semAbnt2 : TEXTOS.semAbnt2Antes }}
          <template #acoes>
            <BotaoAcao :to="{ name: 'checar-teclado' }" variante="secundario">
              Refazer a checagem
            </BotaoAcao>
          </template>
        </CaixaAviso>
      </div>

      <div v-if="situacao === 'pronto'" class="lado">
        <CartaoMeta :ctx="ctx" />
        <AvisoMissao :ctx="ctx" />
        <section v-if="dandoTrabalho.length > 0" class="trabalho" aria-labelledby="titulo-trabalho">
          <h2 id="titulo-trabalho">{{ TEXTOS.trabalho }}</h2>
          <ul>
            <li v-for="item in dandoTrabalho" :key="item.tecla">
              <kbd :class="{ aprendendo: item.aprendendo }">{{ item.tecla }}</kbd> {{ item.texto }}
            </li>
          </ul>
          <RouterLink :to="{ name: 'mapa-de-calor' }" class="ver-mapa">
            {{ TEXTOS.verMapa }}
          </RouterLink>
        </section>
        <section v-if="podeJogar" class="tedio" aria-labelledby="titulo-tedio">
          <h2 id="titulo-tedio">{{ TEXTOS.tedio }}</h2>
          <p>{{ TEXTOS.jogue(letraFraca) }}</p>
          <BotaoAcao :to="{ name: 'caca-letras' }" variante="contorno">{{
            TEXTOS.jogar
          }}</BotaoAcao>
        </section>
      </div>

      <div class="curso">
        <!-- Módulo 0 (tela 06 dos mockups): sem nota, então é só feito ou não feito -->
        <section
          class="modulo0"
          :class="{
            concluido: progresso.modulo0Concluido,
            destacado: comecaPeloModulo0 && !perguntando,
          }"
        >
          <span class="selo" aria-hidden="true">
            <svg
              v-if="progresso.modulo0Concluido"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              stroke-width="2.6"
            >
              <path d="M5 12l5 5 9-10" />
            </svg>
            <template v-else>0</template>
          </span>
          <div class="sobre">
            <h2>{{ TEXTOS.modulo0 }}</h2>
            <p>{{ progresso.modulo0Concluido ? TEXTOS.concluido : TEXTOS.comecePorAqui }}</p>
          </div>
          <BotaoAcao
            :to="{ name: 'modulo-0' }"
            :variante="comecaPeloModulo0 && !perguntando ? 'primario' : 'secundario'"
          >
            {{ progresso.modulo0Concluido ? TEXTOS.rever : TEXTOS.fazer }}
          </BotaoAcao>
        </section>

        <p v-if="situacao === 'carregando'" class="espera" role="status">{{ TEXTOS.carregando }}</p>
        <AvisoApi v-else-if="situacao === 'erro'" @tentar="carregar" />
        <template v-else>
          <section v-if="concluiu" class="fim" aria-labelledby="titulo-fim">
            <div>
              <h2 id="titulo-fim">{{ TEXTOS.fimTitulo }}</h2>
              <p>{{ TEXTOS.fim }}</p>
            </div>
            <BotaoAcao
              :to="{ name: 'treino' }"
              :variante="temRevisaoHoje ? 'secundario' : 'primario'"
            >
              {{ TEXTOS.continuarTreinando }}
            </BotaoAcao>
          </section>
          <ol class="modulos">
            <CartaoModulo
              v-for="modulo in modulos"
              :key="modulo.etapa.id"
              :ctx="ctx"
              v-bind="modulo"
            />
          </ol>
        </template>
      </div>
    </div>
  </div>
</template>

<style scoped>
.jornada {
  max-width: 1280px;
  margin: 0 auto;
  padding: 32px;
  display: flex;
  flex-direction: column;
  gap: 24px;
}

.titulo {
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.colunas {
  display: grid;
  grid-template: auto 1fr / minmax(0, 1fr) 320px;
  gap: 24px;
}

.antes,
.curso,
.lado {
  display: flex;
  flex-direction: column;
  gap: 24px;
  min-width: 0;
}

.antes,
.curso {
  grid-column: 1;
}

.lado {
  grid-column: 2;
  grid-row: 1 / 3;
}

.espera {
  margin: 0;
  color: var(--texto2);
}

.modulos {
  display: flex;
  flex-direction: column;
  gap: 12px;
  margin: 0;
  padding: 0;
  list-style: none;
}

.fim {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 16px 24px;
  padding: 22px;
  border: 2px solid var(--roxo);
  border-radius: var(--raio-g);
  background: var(--roxo-fundo);
}

.fim > div {
  flex: 1 1 300px;
  min-width: 0;
}

.fim h2 {
  margin: 0;
  font-size: 24px;
}

.fim p {
  margin: 6px 0 0;
  font-size: 15px;
  line-height: 1.5;
}

.trabalho {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 12px 24px;
  padding: 18px 20px;
  border: 1px solid var(--borda);
  border-radius: var(--raio-g);
  background: var(--painel);
}

.tedio {
  display: flex;
  flex-direction: column;
  gap: 10px;
  padding: 18px 20px;
  border: 1px solid var(--borda);
  border-radius: var(--raio-g);
  background: var(--painel);
}

.tedio p {
  margin: 0;
  color: var(--texto2);
  font-size: 14px;
  line-height: 1.5;
}

.tedio h2,
.trabalho h2 {
  margin: 0;
  font-size: 19px;
}

.trabalho ul {
  display: flex;
  flex-wrap: wrap;
  gap: 12px 24px;
  margin: 0;
  padding: 0;
  list-style: none;
  color: var(--texto2);
  font-size: 14px;
}

.trabalho li {
  display: flex;
  align-items: center;
  gap: 12px;
}

.ver-mapa {
  padding: 10px 0;
  font-size: 14px;
  font-weight: 700;
}

kbd {
  display: flex;
  align-items: center;
  justify-content: center;
  min-width: 40px;
  height: 40px;
  padding: 0 8px;
  border: 1px solid var(--aviso);
  border-radius: 9px;
  color: var(--texto);
  font-family: var(--fonte-digitacao);
  font-weight: 700;
}

kbd.aprendendo {
  border-color: var(--erro);
}

h1 {
  margin: 0;
  font-size: 34px;
}

/* Recebe o foco só para o leitor de tela começar por ele: não é de clicar */
h1:focus {
  outline: none;
}

.titulo p {
  margin: 0;
  color: var(--texto2);
  font-size: 16px;
  line-height: 1.5;
}

.modulo0 {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 16px;
  padding: 18px 20px;
  border: 1px solid var(--borda);
  border-radius: var(--raio-g);
  background: var(--painel);
}

.modulo0.destacado {
  border: 2px solid var(--roxo);
}

.selo {
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
  width: 44px;
  height: 44px;
  border-radius: var(--raio-m);
  background: var(--roxo-botao);
  color: var(--texto-no-roxo);
  font-family: var(--fonte-titulo);
  font-size: 18px;
  font-weight: 700;
}

.concluido .selo {
  background: var(--sucesso-fundo);
  color: var(--sucesso);
}

.selo svg {
  width: 22px;
  height: 22px;
}

.sobre {
  flex: 1 1 260px;
  min-width: 0;
}

.sobre h2 {
  margin: 0;
  font-family: var(--fonte-texto);
  font-size: 16px;
}

.sobre p {
  margin: 3px 0 0;
  color: var(--texto2);
  font-size: 14px;
}

@media (max-width: 960px) {
  .jornada {
    max-width: 760px;
  }

  .colunas {
    display: flex;
    flex-direction: column;
  }

  /* As caixas do lado se separam: a meta e a missão ficam antes dos módulos, e o resto vai para o fim */
  .lado {
    display: contents;
  }

  .trabalho,
  .tedio {
    order: 1;
  }
}

@media (max-width: 640px) {
  .jornada {
    padding: 24px 20px;
  }
}
</style>
