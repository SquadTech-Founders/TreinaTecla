<script setup lang="ts">
// Configurações e perfil (tela 14 dos mockups). Tudo vale na hora do clique, sem "Salvar".
//
// Tema, tamanho do texto, sons, acessibilidade, mãos e layout do teclado são do computador: ficam
// neste navegador e não vão para a conta. A pessoa pode querer claro no trabalho e escuro em casa.
import { computed } from 'vue'
import { RouterLink } from 'vue-router'

import BotaoAcao from '@/components/base/BotaoAcao.vue'
import GrupoOpcoes from '@/components/base/GrupoOpcoes.vue'
import ApagarProgresso from '@/components/configuracoes/ApagarProgresso.vue'
import CartaoConfig from '@/components/configuracoes/CartaoConfig.vue'
import EscolhaAcessibilidade from '@/components/configuracoes/EscolhaAcessibilidade.vue'
import EscolhaSom from '@/components/configuracoes/EscolhaSom.vue'
import ExcluirConta from '@/components/configuracoes/ExcluirConta.vue'
import PerfilConta from '@/components/configuracoes/PerfilConta.vue'
import TirarConta from '@/components/configuracoes/TirarConta.vue'
import { OPCOES_MAOS, useMaosStore } from '@/stores/maos'
import { useTecladoStore } from '@/stores/teclado'
import { OPCOES_TEMA, useTemaStore } from '@/stores/tema'
import { OPCOES_TEXTO, useTextoStore } from '@/stores/texto'

const TEXTOS = {
  titulo: 'Configurações',
  aparencia: 'Aparência',
  tema: 'Tema',
  tamanho: 'Tamanho do texto no treino',
  amostra: 'asa fada sala falsa',
  som: 'Som no treino',
  acessibilidade: 'Acessibilidade',
  teclado: 'Teclado e mãos',
  layout: 'Layout:',
  refazer: 'Refazer a checagem do teclado',
  fazer: 'Fazer a checagem do teclado',
  maos: 'Mãos na ajuda completa',
  dados: 'Privacidade e dados',
  politica: 'Ler a política de privacidade',
  termos: 'Ler os termos de uso',
}

const LAYOUTS = {
  abnt2: { nome: 'ABNT2', selo: 'confirmado', certo: true },
  outro: { nome: 'não é ABNT2', selo: 'o Ç não saiu', certo: false },
  nenhum: { nome: 'ainda não conferido', selo: null, certo: false },
} as const

const tema = useTemaStore()
const texto = useTextoStore()
const maos = useMaosStore()
const teclado = useTecladoStore()

const layout = computed(() => LAYOUTS[teclado.layout ?? 'nenhum'])
</script>

<template>
  <div class="configuracoes">
    <h1>{{ TEXTOS.titulo }}</h1>

    <PerfilConta />

    <CartaoConfig :titulo="TEXTOS.aparencia">
      <GrupoOpcoes
        :titulo="TEXTOS.tema"
        :opcoes="OPCOES_TEMA"
        :model-value="tema.escolha"
        @update:model-value="tema.escolher"
      />
      <GrupoOpcoes
        :titulo="TEXTOS.tamanho"
        :opcoes="OPCOES_TEXTO"
        :model-value="texto.tamanho"
        @update:model-value="texto.escolher"
      />
      <p class="amostra" aria-hidden="true" :style="{ '--escala': texto.escala }">
        {{ TEXTOS.amostra }}
      </p>
    </CartaoConfig>

    <div class="dupla">
      <CartaoConfig :titulo="TEXTOS.som">
        <EscolhaSom />
      </CartaoConfig>

      <CartaoConfig :titulo="TEXTOS.acessibilidade">
        <EscolhaAcessibilidade />
      </CartaoConfig>
    </div>

    <CartaoConfig :titulo="TEXTOS.teclado">
      <p class="layout">
        {{ TEXTOS.layout }} <strong>{{ `${layout.nome} ` }}</strong>
        <span v-if="layout.selo" class="selo" :class="{ certo: layout.certo }">{{
          layout.selo
        }}</span>
      </p>
      <!-- O "depois" traz a pessoa de volta para cá -->
      <BotaoAcao
        class="checagem"
        variante="secundario"
        :to="{ name: 'checar-teclado', query: { depois: 'configuracoes' } }"
      >
        {{ teclado.layout ? TEXTOS.refazer : TEXTOS.fazer }}
      </BotaoAcao>
      <GrupoOpcoes
        :titulo="TEXTOS.maos"
        :opcoes="OPCOES_MAOS"
        :model-value="maos.posicao"
        @update:model-value="maos.escolher"
      />
    </CartaoConfig>

    <CartaoConfig :titulo="TEXTOS.dados">
      <p class="textos">
        <RouterLink :to="{ name: 'privacidade' }">{{ TEXTOS.politica }}</RouterLink>
        <RouterLink :to="{ name: 'termos' }">{{ TEXTOS.termos }}</RouterLink>
      </p>
      <ApagarProgresso />
      <ExcluirConta />
      <TirarConta />
    </CartaoConfig>
  </div>
</template>

<style scoped>
.configuracoes {
  display: flex;
  flex-direction: column;
  gap: 18px;
  max-width: 1120px;
  margin: 0 auto;
  padding: 32px;
}

h1 {
  margin: 0;
  font-size: 34px;
}

/* O tamanho do texto da área de treino, para comparar */
.amostra {
  margin: 0;
  color: var(--texto2);
  font-family: var(--fonte-digitacao);
  font-size: calc(34px * var(--escala));
  line-height: 1.3;
  letter-spacing: 1px;
}

.dupla {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(min(100%, 400px), 1fr));
  gap: 18px;
}

.layout {
  margin: 0;
  font-size: 15px;
}

.selo {
  margin-left: 6px;
  padding: 3px 8px;
  border-radius: 20px;
  background: var(--aviso-fundo);
  color: var(--aviso);
  font-size: 12px;
  font-weight: 700;
}

.selo.certo {
  background: var(--sucesso-fundo);
  color: var(--sucesso);
}

.checagem {
  align-self: flex-start;
}

.textos {
  display: flex;
  flex-wrap: wrap;
  gap: 10px 24px;
  margin: 0;
  font-size: 15px;
  font-weight: 700;
}

@media (max-width: 640px) {
  .configuracoes {
    padding: 24px 20px;
  }

  h1 {
    font-size: 28px;
  }

  .amostra {
    font-size: calc(24px * var(--escala));
  }
}
</style>
