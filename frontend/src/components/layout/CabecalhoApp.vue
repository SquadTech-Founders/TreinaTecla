<script setup lang="ts">
// Cabeçalho de todas as telas. Tem duas versões, como nos mockups:
// - telas públicas (Início, Entrar, Sobre...): logo do TreinaTecla, logo e nome
//   da SquadTech Founders ao lado e o botão de tema (na página inicial, também
//   o "Entrar");
// - telas do app (meta.area = 'app'): logo com "SquadTech Founders" bem pequeno
//   embaixo do nome (DEC-081), menu principal no topo (DEC-030) e o atalho
//   para Configurações e perfil.
// Também nas telas do app, o selo do embalo (H36). No zero ele não aparece: não há o que mostrar.
// Quem está logado vê o círculo com a inicial dele (MenuConta), em qualquer tela, no lugar
// do "Entrar" e do atalho.
// No onboarding (checagem do teclado e papo reto), mostra também "Passo 1 de 2".
import { computed } from 'vue'
import { RouterLink, useRoute } from 'vue-router'

import logoSquadTech from '@/assets/squadtech.png'
import BotaoAcao from '@/components/base/BotaoAcao.vue'
import { useEmbalo } from '@/composables/useEmbalo'
import { formatarDias } from '@/formatos'
import { useContaStore } from '@/stores/conta'
import { useProgressoStore } from '@/stores/progresso'
import BotaoTema from './BotaoTema.vue'
import LogoTreinaTecla from './LogoTreinaTecla.vue'
import MenuConta from './MenuConta.vue'

/** Itens do menu principal, na ordem dos mockups (nome da rota + texto). */
const MENU = [
  { rota: 'jornada', texto: 'Jornada' },
  { rota: 'jogos', texto: 'Jogos' },
  { rota: 'mapa-de-calor', texto: 'Mapa de calor' },
  { rota: 'progresso', texto: 'Progresso' },
  { rota: 'missoes', texto: 'Missões' },
] as const

const route = useRoute()

const telaDoApp = computed(() => route.meta.area === 'app')

const conta = useContaStore()
const embalo = useEmbalo()

/** O passo da rota, só enquanto o onboarding não terminou: refazer a checagem não é passo. */
const progresso = useProgressoStore()
const passo = computed(() => (progresso.papoRetoVisto ? null : (route.meta.passo ?? null)))
</script>

<template>
  <header class="cabecalho">
    <div class="marcas">
      <!-- O logo sempre volta para a página inicial (DEC-082) -->
      <RouterLink :to="{ name: 'inicio' }" class="link-logo">
        <LogoTreinaTecla :com-assinatura="telaDoApp" />
      </RouterLink>
      <span v-if="!telaDoApp" class="squadtech" title="Um produto SquadTech Founders">
        <img :src="logoSquadTech" alt="" width="26" height="26" />
        SquadTech Founders
      </span>
    </div>

    <p v-if="passo" class="passos">
      <span
        v-for="n in 2"
        :key="n"
        class="barra"
        :class="{ feita: n <= passo }"
        aria-hidden="true"
      ></span>
      Passo {{ passo }} de 2
    </p>

    <nav v-if="telaDoApp" class="menu" aria-label="Menu principal">
      <!-- O RouterLink marca sozinho a tela atual com aria-current="page" -->
      <RouterLink v-for="item in MENU" :key="item.rota" :to="{ name: item.rota }" class="item">
        {{ item.texto }}
      </RouterLink>
    </nav>

    <div class="acoes">
      <span v-if="telaDoApp && embalo > 0" class="embalo">Embalo: {{ formatarDias(embalo) }}</span>
      <BotaoTema />
      <MenuConta v-if="conta.usuario" :usuario="conta.usuario" />
      <!-- Enquanto confere quem está logado, nada: senão o "Entrar" piscaria antes do círculo -->
      <BotaoAcao
        v-else-if="route.name === 'inicio' && !conta.conferindo"
        :to="{ name: 'entrar' }"
        variante="contorno"
      >
        Entrar
      </BotaoAcao>
      <RouterLink
        v-else-if="telaDoApp"
        :to="{ name: 'configuracoes' }"
        class="perfil"
        aria-label="Configurações e perfil"
      >
        <svg
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          stroke-width="2"
          aria-hidden="true"
        >
          <circle cx="12" cy="8" r="4" />
          <path d="M4 21c1.5-4 4.5-6 8-6s6.5 2 8 6" />
        </svg>
      </RouterLink>
    </div>
  </header>
</template>

<style scoped>
.cabecalho {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 12px 20px;
  padding: 14px 32px;
  border-bottom: 1px solid var(--borda);
  background: var(--painel);
}

.marcas {
  display: flex;
  align-items: center;
  gap: 14px;
}

.link-logo {
  display: flex;
  text-decoration: none;
  border-radius: var(--raio-p);
}

.squadtech {
  display: flex;
  align-items: center;
  gap: 7px;
  padding-left: 12px;
  border-left: 1px solid var(--borda);
  color: var(--texto2);
  font-family: var(--fonte-titulo);
  font-size: 13px;
  font-weight: 600;
  white-space: nowrap;
}

.squadtech img {
  object-fit: contain;
}

.passos {
  display: flex;
  align-items: center;
  gap: 10px;
  margin: 0 auto;
  color: var(--texto2);
  font-size: 14px;
}

.barra {
  width: 44px;
  height: 6px;
  border-radius: 4px;
  background: var(--borda);
}

.barra.feita {
  background: var(--roxo);
}

.menu {
  display: flex;
  flex-wrap: wrap;
  gap: 4px;
  flex: 1 1 420px;
}

.item {
  padding: 10px 14px;
  border: 1px solid transparent;
  border-radius: 10px;
  color: var(--texto2);
  font-size: 14px;
  text-decoration: none;
}

.item:hover {
  color: var(--texto);
}

.item[aria-current='page'] {
  border-color: var(--roxo-borda);
  background: var(--roxo-fundo);
  color: var(--roxo-texto);
  font-weight: 700;
}

.acoes {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 10px;
  margin-left: auto;
}

.embalo {
  padding: 7px 12px;
  border-radius: 20px;
  background: var(--aviso-fundo);
  color: var(--aviso);
  font-size: 13px;
  font-weight: 700;
  white-space: nowrap;
}

.perfil {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 44px;
  height: 44px;
  border-radius: 50%;
  background: var(--roxo-fundo);
  color: var(--roxo-texto);
}

.perfil svg {
  width: 20px;
  height: 20px;
}

/* Celular: logo e botões numa linha só, com a SquadTech Founders pequena embaixo do
   nome (como nas telas do app), e o menu na linha de baixo */
@media (max-width: 640px) {
  .cabecalho {
    padding: 14px 20px;
  }

  .marcas {
    flex-direction: column;
    align-items: flex-start;
    gap: 0;
  }

  .squadtech {
    margin-top: -8px;
    padding-left: 48px; /* alinha com o nome, depois da tecla do logo */
    border-left: 0;
    font-size: 10px;
    line-height: 1.1;
    letter-spacing: 0.3px;
  }

  .squadtech img {
    display: none;
  }

  .menu {
    order: 1;
  }

  /* Os passos também vão para a linha de baixo */
  .passos {
    order: 1;
    width: 100%;
    margin: 0;
  }
}
</style>
