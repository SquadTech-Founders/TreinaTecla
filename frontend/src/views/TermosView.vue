<script setup lang="ts">
// Termos de uso: com o que a pessoa concorda ao criar a conta. Mudou o texto? Muda a VERSAO_TERMOS
// (src/legal.ts), que é o que fica guardado na conta.
import { RouterLink } from 'vue-router'

import { CONTATO, RESPONSAVEL, VALE_DESDE } from '@/legal'
</script>

<template>
  <div class="legal">
    <header>
      <p v-if="!CONTATO" class="rascunho">Rascunho · revisar antes do beta público</p>
      <h1>Termos de uso, sem enrolação</h1>
      <p class="abertura">
        O combinado entre você e a {{ RESPONSAVEL }}, que faz o TreinaTecla. É curtinho, pra você
        ler de verdade.
      </p>
    </header>

    <section>
      <h2>O que é o TreinaTecla</h2>
      <p>
        Um curso pra digitar com os dez dedos, no computador. Dá pra fazer inteiro sem conta, e é de
        graça. Se um dia tiver plano pago, a gente avisa antes, e ninguém paga nada sem aceitar.
      </p>
    </section>

    <section>
      <h2>Sua conta</h2>
      <ul>
        <li>
          Precisa ter 13 anos ou mais. Entre 13 e 17, lê isto com o seu pai, a sua mãe ou quem cuida
          de você, e cria a conta só se deixarem
        </li>
        <li>Usa um e-mail que é seu: é por ele que você recupera a senha</li>
        <li>A senha é só sua. Não passa pra ninguém</li>
      </ul>
    </section>

    <section>
      <h2>O que não vale</h2>
      <ul>
        <li>Tentar entrar na conta dos outros</li>
        <li>Tentar derrubar o app ou achar um jeito de burlar a segurança dele</li>
        <li>Usar robô pra criar contas ou inventar resultados</li>
      </ul>
      <p>
        Se alguém fizer isso, a gente pode encerrar a conta. Sempre que der, avisa antes por e-mail.
      </p>
    </section>

    <section>
      <h2>O que dá pra esperar da gente</h2>
      <p>
        O app tá em teste. A gente cuida dele e do seu progresso com carinho, mas pode dar erro,
        sair do ar ou mudar. E aprender depende do seu treino: a gente não promete velocidade nem
        prazo.
      </p>
      <p>Nada aqui tira um direito que a lei te dá.</p>
    </section>

    <section>
      <h2>De quem é o quê</h2>
      <p>
        O nome, o logo, os textos e o código do TreinaTecla são da {{ RESPONSAVEL }}. Os seus dados
        são seus: o que a gente faz com eles tá na
        <RouterLink :to="{ name: 'privacidade' }">política de privacidade</RouterLink>.
      </p>
    </section>

    <section>
      <h2>Quer parar?</h2>
      <p>
        Quando quiser, sem dar motivo: em Configurações, "Excluir minha conta" apaga tudo na hora.
      </p>
      <RouterLink :to="{ name: 'configuracoes' }" class="link">Ir pras configurações</RouterLink>
    </section>

    <p class="apagado">
      Vale desde {{ VALE_DESDE }}, pelas leis do Brasil. Se mudar algo importante, a gente avisa
      antes de valer.
    </p>
  </div>
</template>

<style scoped src="./legal.css"></style>
