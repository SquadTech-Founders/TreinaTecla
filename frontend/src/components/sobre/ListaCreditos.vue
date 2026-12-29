<script setup lang="ts">
// Uma parte dos créditos: o nome, o autor, para que serve e a licença. O texto inteiro da licença só
// é baixado quando a pessoa abre.
import { reactive } from 'vue'

import type { Credito } from '@/creditos'

defineProps<{ titulo: string; creditos: Credito[] }>()

/** O texto de cada licença já aberta, ou o recado de que não deu. */
const textos = reactive<Record<string, string>>({})
const falhou = reactive<Record<string, boolean>>({})

async function abrir(evento: Event, { nome, texto }: Credito) {
  const aberto = (evento.target as HTMLDetailsElement).open
  if (!aberto || !texto || textos[nome]) return
  falhou[nome] = false
  try {
    textos[nome] = (await texto()).default
  } catch {
    falhou[nome] = true
  }
}
</script>

<template>
  <div class="parte">
    <h3>{{ titulo }}</h3>
    <ul>
      <li v-for="credito in creditos" :key="credito.nome">
        <p>
          <a :href="credito.site">{{ credito.nome }}</a
          >, de {{ credito.autor }}
        </p>
        <p class="para-que">{{ credito.paraQue }}</p>
        <details v-if="credito.texto" @toggle="abrir($event, credito)">
          <summary>
            Licença {{ credito.licenca }}<span class="so-leitor"> do {{ credito.nome }}</span>
          </summary>
          <p v-if="falhou[credito.nome]" class="para-que" role="alert">
            Não deu pra abrir o texto. Confere a internet, fecha e abre de novo.
          </p>
          <pre v-else lang="en" tabindex="0" :aria-label="`Texto da licença do ${credito.nome}`">{{
            textos[credito.nome] ?? 'Abrindo...'
          }}</pre>
        </details>
        <p v-else class="licenca">
          Licença <a :href="credito.linkDaLicenca">{{ credito.licenca }}</a>
        </p>
      </li>
    </ul>
  </div>
</template>

<style scoped>
.parte {
  display: flex;
  flex-direction: column;
  gap: 10px;
  min-width: 0;
}

h3 {
  margin: 0;
  font-size: 17px;
}

ul {
  display: flex;
  flex-direction: column;
  gap: 14px;
  margin: 0;
  padding: 0;
  list-style: none;
}

li {
  display: flex;
  flex-direction: column;
  gap: 4px;
  min-width: 0;
}

p {
  margin: 0;
  font-size: 15px;
  line-height: 1.5;
}

p > a:first-child {
  font-weight: 700;
}

.para-que {
  color: var(--texto2);
}

.licenca,
summary {
  color: var(--texto2);
  font-size: 14px;
}

.licenca > a:first-child {
  font-weight: 400;
}

summary {
  width: fit-content;
  padding: 4px 0;
  cursor: pointer;
}

summary:hover {
  color: var(--texto);
}

pre {
  max-height: 260px;
  margin: 6px 0 0;
  padding: 14px;
  overflow: auto;
  border: 1px solid var(--borda);
  border-radius: var(--raio-p);
  background: var(--painel2);
  font-family: var(--fonte-digitacao);
  font-size: 12px;
  line-height: 1.5;
  white-space: pre-wrap;
  overflow-wrap: anywhere;
}
</style>
