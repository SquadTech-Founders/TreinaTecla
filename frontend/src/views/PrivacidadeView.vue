<script setup lang="ts">
// Política de privacidade (tela 15 dos mockups). Cada frase daqui tem que ser verdade no código: mudou
// o que o app guarda, ou por quanto tempo, muda aqui também, e a VERSAO_TERMOS (src/legal.ts).
import { RouterLink } from 'vue-router'

import { CONTATO, RESPONSAVEL, VALE_DESDE } from '@/legal'
</script>

<template>
  <div class="legal">
    <header>
      <p v-if="!CONTATO" class="rascunho">Rascunho · revisar antes do beta público</p>
      <h1>Privacidade, sem juridiquês</h1>
      <p class="abertura">
        Um app que mexe com teclado precisa ser transparente. Então aqui vai o que a gente faz e o
        que não faz.
      </p>
    </header>

    <section class="teclado">
      <span class="gravando" aria-hidden="true"></span>
      <div>
        <h2>Onde a gente escuta o teclado</h2>
        <p>
          Só dentro da área de treino, e sempre com o aviso
          <strong>"Gravando teclas só nesta área"</strong> na tela. Saiu do treino, mudou de aba ou
          de tela: a gente para de escutar. As telinhas que conferem o seu teclado, antes do
          primeiro treino, guardam só o resultado.
        </p>
      </div>
    </section>

    <div class="dupla">
      <section>
        <h2 class="guarda">O que a gente guarda</h2>
        <ul>
          <li>O resumo de cada treino, teste e jogo: precisão, velocidade, tempo, pontos</li>
          <li>Como você tá em cada tecla (o que vira o mapa de calor)</li>
          <li>Até onde você foi no curso, e o que respondeu sobre o dedo certo e as missões</li>
          <li>Se tiver conta: nome ou apelido, e-mail, senha embaralhada e o aceite dos termos</li>
        </ul>
      </section>
      <section>
        <h2 class="nao-guarda">O que a gente não guarda</h2>
        <ul>
          <li>Cada tecla que você aperta, uma por uma</li>
          <li>O que você digita fora do treino</li>
          <li>Câmera, microfone, localização: nem pedimos</li>
          <li>Sua idade: quem cria conta só confirma que tem 13 anos ou mais</li>
        </ul>
      </section>
    </div>

    <section>
      <h2>Onde isso fica</h2>
      <p><strong>Sem conta,</strong> só neste navegador. Nada do seu treino vai pra internet.</p>
      <p>
        <strong>Com conta,</strong> no nosso servidor também, pra você continuar em outro
        computador. Quando você clica em Sair, a cópia deste navegador é apagada. Se algum treino
        ainda não subiu, ela fica, porque é a única.
      </p>
      <p>
        Tema, sons e tamanho do texto ficam só no navegador. O único cookie é o que mantém você na
        sua conta. Não tem anúncio nem rastreador.
      </p>
    </section>

    <section>
      <h2>Pra que serve</h2>
      <p>
        Pra montar os seus treinos, mostrar a sua evolução e guardar tudo na sua conta. O e-mail
        serve pra entrar, criar outra senha e receber avisos da conta. Propaganda, não.
      </p>
      <p>
        Quem tenta entrar, criar conta ou recuperar a senha também tem o endereço de rede (IP)
        anotado por um tempinho. É o que impede alguém de ficar chutando a sua senha.
      </p>
      <p class="apagado">
        Em juridiquês: os dados da conta servem pra execução do contrato, que são os termos de uso,
        e o endereço de rede, pro legítimo interesse de proteger as contas (LGPD, artigo 7, incisos
        V e IX).
      </p>
    </section>

    <section>
      <h2>Por quanto tempo</h2>
      <ul>
        <li>Sua conta e o seu progresso: até você excluir</li>
        <li>
          O e-mail de quem pediu pra criar conta e não terminou: 24 horas, mais 1 hora no máximo pra
          faxina passar
        </li>
        <li>O endereço de rede das tentativas: menos de 2 horas</li>
        <li>O que tá só no navegador: até você apagar por aqui ou limpar o navegador</li>
      </ul>
    </section>

    <section>
      <h2>Quem mais vê</h2>
      <p>
        Outros alunos, ninguém. A gente não vende nem empresta os seus dados. Só passam por eles as
        empresas que mantêm o app no ar e entregam os e-mails, e só pra isso.
      </p>
    </section>

    <section>
      <h2>Tem menos de 18?</h2>
      <p>
        Pra criar conta, precisa ter 13 anos ou mais, e a ideia é ler esta página e os termos com o
        seu pai, a sua mãe ou quem cuida de você. Com menos de 13, dá pra fazer o curso inteiro sem
        conta.
      </p>
    </section>

    <section id="direitos">
      <h2>Seus direitos (LGPD)</h2>
      <p>
        Você pode ver, corrigir, levar embora e apagar os seus dados. Seu nome você muda nas
        configurações, e a sua evolução tá na tela Progresso.
      </p>
      <p>
        Excluir a conta apaga todos os seus dados do servidor, na hora e sem volta. Se você usava
        ela em outro computador, a cópia de lá sai por "Tirar a conta deste navegador", nas
        configurações de lá. Sem conta, apagar o progresso limpa tudo deste navegador.
      </p>
      <p class="contato">
        Quem responde pelos dados é a {{ RESPONSAVEL }}.
        <template v-if="CONTATO">
          Dúvida ou pedido: <a :href="`mailto:${CONTATO}`">{{ CONTATO }}</a
          >.
        </template>
        <template v-else>O e-mail de contato entra aqui antes do beta público.</template>
        Se a gente não resolver, dá pra reclamar na ANPD, que fiscaliza isso no Brasil.
      </p>
      <RouterLink :to="{ name: 'configuracoes' }" class="link">
        Ir pras configurações de privacidade
      </RouterLink>
    </section>

    <p class="apagado">
      Vale desde {{ VALE_DESDE }}. Se mudar algo importante, a gente avisa antes de valer. Lê também
      os <RouterLink :to="{ name: 'termos' }">termos de uso</RouterLink>.
    </p>
  </div>
</template>

<style scoped src="./legal.css"></style>
<style scoped>
.teclado {
  flex-direction: row;
  gap: 16px;
}

.teclado div {
  display: flex;
  flex-direction: column;
  gap: 6px;
  min-width: 0;
}

/* A bolinha do aviso "Gravando", do cabeçalho do treino */
.gravando {
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
  width: 44px;
  height: 44px;
  border-radius: var(--raio-m);
  background: var(--erro-fundo);
}

.gravando::before {
  content: '';
  width: 12px;
  height: 12px;
  border-radius: 50%;
  background: var(--erro);
}

.dupla {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(min(100%, 320px), 1fr));
  gap: 16px;
}

.guarda {
  color: var(--sucesso);
}

.nao-guarda {
  color: var(--erro);
}
</style>
