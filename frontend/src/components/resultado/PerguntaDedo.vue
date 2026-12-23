<script setup lang="ts">
// "Você usou o dedo certo?": a autoavaliação do fim do teste (doc 01, seção 15). O navegador
// sabe a tecla, nunca o dedo, então o jeito é perguntar. É opcional e não muda a nota.
import { RESPOSTAS_DEDO, type RespostaDedo } from '@/progresso/formato'

const resposta = defineModel<RespostaDedo | null>({ required: true })

const TEXTOS = {
  titulo: 'Rapidinho, sem julgamento',
  pergunta: 'Você usou o dedo certo em cada tecla?',
  explicacao: 'O navegador não vê seus dedos, e a resposta não muda a nota.',
}

const OPCOES: Readonly<Record<RespostaDedo, { texto: string; dica: string }>> = {
  sim: {
    texto: 'Sim, quase sempre',
    dica: 'Boa! É esse hábito que traz a velocidade depois.',
  },
  'as-vezes': {
    texto: 'Às vezes não',
    dica: 'Normal no começo. No próximo treino, vai mais devagar e volta cada dedo pra casa dele.',
  },
  'nao-reparei': {
    texto: 'Nem reparei',
    dica: 'Tranquilo. No próximo treino, escolhe um dedo só e repara se ele volta pra casa.',
  },
}
</script>

<template>
  <section class="pergunta-dedo">
    <h3>{{ TEXTOS.titulo }}</h3>
    <fieldset>
      <legend>{{ TEXTOS.pergunta }}</legend>
      <label v-for="opcao in RESPOSTAS_DEDO" :key="opcao" :class="{ marcada: resposta === opcao }">
        <input v-model="resposta" type="radio" name="dedo-certo" :value="opcao" />
        {{ OPCOES[opcao].texto }}
      </label>
    </fieldset>
    <!-- role="status": quem usa leitor de tela ouve a dica quando ela troca -->
    <p role="status" :class="{ dica: resposta }">
      {{ resposta ? OPCOES[resposta].dica : TEXTOS.explicacao }}
    </p>
  </section>
</template>

<style scoped>
.pergunta-dedo {
  display: flex;
  flex-direction: column;
  gap: 14px;
}

h3 {
  margin: 0;
  font-size: 20px;
}

fieldset {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  min-width: 0;
  margin: 0;
  padding: 0;
  border: 0;
}

legend {
  margin-bottom: 12px;
  padding: 0;
  font-size: 15px;
}

label {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  min-height: 44px;
  padding: 0 16px;
  border: 1px solid var(--borda);
  border-radius: var(--raio-m);
  font-size: 14px;
  font-weight: 700;
  cursor: pointer;
}

label:hover {
  border-color: var(--roxo-borda);
}

label.marcada {
  border-color: var(--roxo);
  background: var(--roxo-fundo);
}

label:focus-within {
  outline: 2px solid var(--roxo);
  outline-offset: 2px;
}

input {
  margin: 0;
  accent-color: var(--roxo);
  outline: none; /* o contorno fica no rótulo inteiro */
}

p {
  margin: 0;
  color: var(--texto2);
  font-size: 13px;
  line-height: 1.5;
}

.dica {
  color: var(--texto);
  font-size: 15px;
}
</style>
