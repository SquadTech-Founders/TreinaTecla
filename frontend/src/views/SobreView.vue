<script setup lang="ts">
// Sobre (mockup Sobre.dc.html): quem faz o TreinaTecla e os créditos do que não é nosso.
import logoSquadTech from '@/assets/squadtech.png'
import BotaoAcao from '@/components/base/BotaoAcao.vue'
import ListaCreditos from '@/components/sobre/ListaCreditos.vue'
import { BIBLIOTECAS, FONTES, LISTA_DE_PALAVRAS, PALAVRAS } from '@/creditos'
import { CONTATO, GITHUB, RESPONSAVEL } from '@/legal'
</script>

<template>
  <div class="sobre">
    <header>
      <h1>Quem faz o TreinaTecla</h1>
      <p class="abertura">
        Um curso de digitação com os dez dedos, em português e feito pro teclado ABNT2. Aqui você só
        avança quando domina de verdade: precisão primeiro, velocidade depois.
      </p>
    </header>

    <section class="equipe">
      <img :src="logoSquadTech" alt="Logo da SquadTech" width="96" height="96" />
      <div class="texto">
        <h2>Um produto {{ RESPONSAVEL }}</h2>
        <p>
          A SquadTech é a empresa, e o <strong>Founders</strong> é o grupo responsável pelo
          TreinaTecla.
        </p>
        <p>
          A gente é da área de tecnologia e aprende construindo. Queria um curso feito pro nosso
          teclado, com Ç, acento e palavra de verdade, que só deixa avançar quem domina. Então
          resolveu fazer: um produto de verdade, com capricho, do zero.
        </p>
        <a :href="GITHUB" class="link">SquadTech Founders no GitHub</a>
      </div>
    </section>

    <section>
      <h2>Créditos</h2>
      <p class="apagado">Esse app fica em pé graças a projetos abertos. Valeu, galera!</p>
      <ListaCreditos titulo="As palavras" :creditos="PALAVRAS" />
      <p class="lista-de-palavras">
        A nossa lista sai do cruzamento dos dois, menos as palavras que a gente bloqueou. Ela também
        é aberta: <a :href="LISTA_DE_PALAVRAS.arquivo">pega aqui</a> e usa, dando o crédito e
        mantendo a licença <a :href="LISTA_DE_PALAVRAS.licenca">CC BY-SA 4.0</a>.
      </p>
      <ListaCreditos titulo="As letras" :creditos="FONTES" />
      <ListaCreditos titulo="O código" :creditos="BIBLIOTECAS" />
    </section>

    <section class="chamada">
      <div v-if="CONTATO" class="texto">
        <h2>Fala com a gente</h2>
        <p>
          Achou um bug, teve uma ideia de jogo, quer elogiar?
          <a :href="`mailto:${CONTATO}`">{{ CONTATO }}</a>
        </p>
      </div>
      <h2 v-else>Agora é com os seus dedos</h2>
      <BotaoAcao :to="{ name: 'jornada' }">Bora treinar</BotaoAcao>
    </section>
  </div>
</template>

<style scoped>
.sobre {
  display: flex;
  flex-direction: column;
  gap: 22px;
  max-width: 960px;
  margin: 0 auto;
  padding: 44px 32px;
}

h1 {
  margin: 0;
  font-size: 38px;
  line-height: 1.15;
}

h2 {
  margin: 0;
  font-size: 22px;
}

p {
  margin: 0;
  font-size: 16px;
  line-height: 1.6;
}

.abertura {
  margin-top: 10px;
  color: var(--texto2);
  font-size: 17px;
}

.apagado {
  color: var(--texto2);
  font-size: 15px;
}

section {
  display: flex;
  flex-direction: column;
  gap: 20px;
  min-width: 0;
  padding: 26px;
  border: 1px solid var(--borda);
  border-radius: var(--raio-g);
  background: var(--painel);
}

.equipe {
  flex-flow: row wrap;
  align-items: center;
  gap: 24px;
}

.equipe img {
  flex-shrink: 0;
  object-fit: contain;
}

.texto {
  display: flex;
  flex: 1 1 380px;
  flex-direction: column;
  gap: 10px;
  min-width: 0;
}

.link {
  align-self: flex-start;
  font-size: 15px;
  font-weight: 700;
}

.lista-de-palavras {
  font-size: 15px;
}

.chamada {
  flex-flow: row wrap;
  align-items: center;
  justify-content: space-between;
  gap: 14px;
  border-color: var(--roxo-borda);
  background: var(--roxo-fundo);
}

@media (max-width: 640px) {
  .sobre {
    padding: 28px 20px 40px;
  }

  h1 {
    font-size: 30px;
  }

  section {
    padding: 20px;
  }

  .texto {
    flex-basis: 100%;
  }
}
</style>
