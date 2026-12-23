<script setup lang="ts">
// Jornada provisória: o Módulo 0, a lista de módulos vinda da API (H02b) e o atalho para
// experimentar o treino (H06).
// A Jornada de verdade, com o progresso do aluno e as revisões, chega na H12a.
//
// No topo, onde o progresso mora (H17): uma faixa discreta no dia a dia e a caixa
// amarela quando o navegador não deixa salvar.
import ListaModulos from '@/components/ListaModulos.vue'
import BotaoAcao from '@/components/base/BotaoAcao.vue'
import CaixaAviso from '@/components/base/CaixaAviso.vue'
import { useProgressoStore } from '@/stores/progresso'
import { useTecladoStore } from '@/stores/teclado'

// Emoji escrito como código (\u...), para o arquivo ter só caracteres comuns
const TEXTOS = {
  modulo0: 'Módulo 0 · Posicionamento das mãos',
  concluido: 'Concluído. F e J já são de casa.',
  rever: 'Rever',
  comecePorAqui: 'Comece por aqui: onde cada dedo mora. Sem nota.',
  fazer: 'Fazer o Módulo 0',
  icone: '\u{1F4BE}',
  salvo:
    'Seu progresso fica salvo neste navegador. Limpar os dados do navegador (ou usar janela anônima) apaga ele. Quando a conta chegar, dá pra levar pra outro computador.',
  bloqueadoTitulo: 'Seu navegador não tá deixando salvar',
  bloqueado:
    'Dá pra treinar, mas o progresso some quando fechar a aba. Confere se ele não tá bloqueando os dados dos sites.',
  versaoNovaTitulo: 'Tem uma versão mais nova do TreinaTecla aberta',
  versaoNova:
    'Recarrega a página pra continuar de onde parou. Até lá, o que você fizer nesta aba não fica salvo.',
  recarregar: 'Recarregar a página',
  recomecouTitulo: 'Não deu pra ler o progresso salvo',
  recomecou:
    'Ele tava estragado, então o TreinaTecla começou do zero neste navegador. Uma cópia do antigo ficou guardada.',
}

const teclado = useTecladoStore()
const progresso = useProgressoStore()

function recarregar() {
  window.location.reload()
}
</script>

<template>
  <div class="jornada">
    <div class="titulo">
      <h1>Jornada</h1>
      <p>
        Por enquanto, a Jornada mostra o Módulo 0 e a lista dos módulos do curso. O resto do seu
        progresso aparece aqui nas próximas versões, mas o treino do Módulo 1 já dá pra
        experimentar.
      </p>
    </div>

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
    <CaixaAviso v-else-if="progresso.situacao === 'versao-nova'" :titulo="TEXTOS.versaoNovaTitulo">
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
    <p v-else class="salvo">
      <span aria-hidden="true">{{ TEXTOS.icone }}</span>
      {{ TEXTOS.salvo }}
    </p>

    <!-- Quem seguiu sem ABNT2 continua sabendo disso, e tem como refazer a checagem -->
    <CaixaAviso v-if="teclado.layout === 'outro'" titulo="Seu teclado ainda não tá em ABNT2">
      <template #icone>
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6">
          <rect x="2" y="6" width="20" height="12" rx="2" />
          <path d="M6 10h1M10 10h1M14 10h1M17 10h1M7 14h10" stroke-linecap="round" />
        </svg>
      </template>
      O Módulo 1 funciona assim mesmo, mas o Ç entra no Módulo 2.
      <template #acoes>
        <BotaoAcao :to="{ name: 'checar-teclado' }" variante="secundario">
          Refazer a checagem
        </BotaoAcao>
      </template>
    </CaixaAviso>

    <!-- Módulo 0 (tela 06 dos mockups): sem nota, então é só feito ou não feito -->
    <section class="modulo0" :class="{ concluido: progresso.modulo0Concluido }">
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
        :variante="progresso.modulo0Concluido ? 'secundario' : 'primario'"
      >
        {{ progresso.modulo0Concluido ? TEXTOS.rever : TEXTOS.fazer }}
      </BotaoAcao>
    </section>

    <BotaoAcao
      :to="{ name: 'treino' }"
      :variante="progresso.modulo0Concluido ? 'primario' : 'secundario'"
      class="treinar"
    >
      Experimentar o treino
    </BotaoAcao>
    <ListaModulos />
  </div>
</template>

<style scoped>
.jornada {
  max-width: 760px;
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

/* O botão do tamanho do texto, não da largura toda */
.treinar {
  align-self: flex-start;
}

h1 {
  margin: 0;
  font-size: 34px;
}

.titulo p {
  margin: 0;
  color: var(--texto2);
  font-size: 16px;
  line-height: 1.5;
}

/* A faixa discreta: informa sem disputar atenção com o Módulo 0. O ícone fica no meio da
   altura da frase, quantas linhas ela tiver */
.salvo {
  display: flex;
  align-items: center;
  gap: 10px;
  margin: 0;
  padding: 10px 14px;
  border: 1px solid var(--borda);
  border-radius: var(--raio-m);
  background: var(--painel2);
  color: var(--texto2);
  font-size: 13px;
  line-height: 1.5;
}

.modulo0 {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 16px;
  padding: 18px 20px;
  border: 2px solid var(--roxo);
  border-radius: var(--raio-g);
  background: var(--painel);
}

.modulo0.concluido {
  border: 1px solid var(--borda);
}

.selo {
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
  width: 44px;
  height: 44px;
  border-radius: var(--raio-m);
  background: var(--roxo);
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

@media (max-width: 640px) {
  .jornada {
    padding: 24px 20px;
  }
}
</style>
