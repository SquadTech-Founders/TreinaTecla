<script setup lang="ts">
// Lista provisória dos módulos (H02b): prova que o frontend conversa com o
// backend. Mostra o que vem do GET /api/etapas, no estilo da tela Jornada dos
// mockups. A Jornada de verdade, com o progresso do aluno, chega na H12.
import { onMounted, ref } from 'vue'

import { listarEtapas, type Etapa, type Foco } from '@/api/etapas'
import BotaoAcao from '@/components/base/BotaoAcao.vue'
import CaixaAviso from '@/components/base/CaixaAviso.vue'

// Textos (tom descontraído: DEC-027 e DEC-031). Os emoji estão escritos como
// código (\u...) para o arquivo ter só caracteres comuns.
const TEXTOS = {
  titulo: 'Os módulos do curso',
  selo: 'direto da API \u2705',
  carregando: 'Buscando os módulos… \u23F3',
  erroTitulo: 'Opa, a API não respondeu \u{1F605}',
  dicaAntes: 'Confere se o banco (',
  comandoBanco: 'docker compose up -d --wait',
  dicaDepois: ') e o backend (porta 8080) estão rodando.',
  tentarDeNovo: 'Tentar de novo',
}

/** Frase para o módulo sem tecla nova, de acordo com o foco dele. */
const SEM_TECLA_NOVA: Record<Foco, string> = {
  novas: 'Sem tecla nova',
  alternancia: 'Sem tecla nova: alterna as duas mãos',
  tudo: 'Sem tecla nova: junta a linha central toda',
}

type Situacao = 'carregando' | 'pronto' | 'erro'

const situacao = ref<Situacao>('carregando')
const etapas = ref<Etapa[]>([])

/** Busca os módulos na API. Roda ao abrir a página e no botão "Tentar de novo". */
async function carregar() {
  situacao.value = 'carregando'
  try {
    etapas.value = await listarEtapas()
    situacao.value = 'pronto'
  } catch {
    situacao.value = 'erro'
  }
}

onMounted(carregar)

/** Como a tecla aparece na teclinha: letra maiúscula e o espaço por extenso. */
function rotuloTecla(tecla: string): string {
  return tecla === ' ' ? 'espaço' : tecla.toUpperCase()
}

const porcentagem = new Intl.NumberFormat('pt-BR', { style: 'percent', maximumFractionDigits: 1 })
const numero = new Intl.NumberFormat('pt-BR', { maximumFractionDigits: 1 })

/** "1 teste" ou "2 testes" */
function testes(quantidade: number): string {
  return quantidade === 1 ? '1 teste' : `${quantidade} testes`
}

/** O que o módulo pede para avançar, montado só com os números que vieram da API. */
function regraDoModulo(etapa: Etapa): string {
  const quantos = testes(etapa.sessoesNecessarias)
  const partes = [
    etapa.diasNecessarios > 1
      ? `${quantos} em ${etapa.diasNecessarios} dias diferentes`
      : `${quantos} ${etapa.sessoesNecessarias === 1 ? 'aprovado' : 'aprovados'}`,
    `precisão ${porcentagem.format(etapa.precisaoMin)}`,
  ]
  if (etapa.metaPpm > 0) partes.push(`${numero.format(etapa.metaPpm)} ppm`)
  if (etapa.semAjuda) partes.push('sem ajuda')
  if (etapa.revisar) partes.push('com revisões')
  return partes.join(' · ')
}
</script>

<template>
  <section class="modulos" aria-labelledby="titulo-modulos">
    <h2 id="titulo-modulos">
      {{ TEXTOS.titulo }}
      <span v-if="situacao === 'pronto'" class="selo">· {{ TEXTOS.selo }}</span>
    </h2>

    <p v-if="situacao === 'carregando'" class="aviso" role="status">{{ TEXTOS.carregando }}</p>

    <!-- Mesmo estilo de aviso da tela "Opa, cadê o teclado?" dos mockups (DEC-072) -->
    <CaixaAviso v-else-if="situacao === 'erro'" :titulo="TEXTOS.erroTitulo" role="alert">
      <template #icone>
        <!-- Tomada desligada, cortada por um risco -->
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8">
          <path d="M9 2v4M15 2v4" stroke-linecap="round" />
          <path d="M6 6h12v4a6 6 0 0 1-12 0z" stroke-linejoin="round" />
          <path d="M12 16v6" stroke-linecap="round" />
          <path d="M3 3l18 18" stroke-linecap="round" />
        </svg>
      </template>
      {{ TEXTOS.dicaAntes }}<code>{{ TEXTOS.comandoBanco }}</code
      >{{ TEXTOS.dicaDepois }}
      <template #acoes>
        <BotaoAcao @click="carregar">
          <!-- Seta girando: buscar de novo -->
          <svg
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            stroke-width="2"
            aria-hidden="true"
          >
            <path d="M20 12a8 8 0 1 1-2.34-5.66" stroke-linecap="round" />
            <path d="M20 4v4h-4" stroke-linecap="round" stroke-linejoin="round" />
          </svg>
          {{ TEXTOS.tentarDeNovo }}
        </BotaoAcao>
      </template>
    </CaixaAviso>

    <ol v-else class="lista">
      <li v-for="etapa in etapas" :key="etapa.id" class="modulo">
        <span class="numero" aria-hidden="true">{{ etapa.modulo }}</span>
        <div class="conteudo">
          <p class="nome">{{ etapa.nome }}</p>
          <p v-if="etapa.teclasNovas.length > 0" class="teclas">
            <span class="so-leitor">Teclas novas:</span>
            <kbd v-for="tecla in etapa.teclasNovas" :key="tecla">{{ rotuloTecla(tecla) }}</kbd>
          </p>
          <p v-else class="sem-tecla">{{ SEM_TECLA_NOVA[etapa.foco] }}</p>
          <p class="regra">{{ regraDoModulo(etapa) }}</p>
        </div>
      </li>
    </ol>
  </section>
</template>

<style scoped>
/* Cores e fontes vêm das variáveis de assets/identidade.css (escuro e claro) */
.modulos {
  display: flex;
  flex-direction: column;
  gap: 16px;
}

h2 {
  margin: 0;
  font-size: 22px;
}

.selo {
  color: var(--texto2);
  font-size: 15px;
  font-weight: normal;
}

p {
  margin: 0;
}

.aviso {
  color: var(--texto2);
}

code {
  padding: 2px 6px;
  border: 1px solid var(--borda);
  border-radius: 6px;
  background: var(--painel2);
  color: var(--texto);
  font-family: var(--fonte-digitacao);
  font-size: 13px;
}

.lista {
  margin: 0;
  padding: 0;
  list-style: none;
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.modulo {
  display: flex;
  align-items: flex-start;
  gap: 16px;
  padding: 16px 20px;
  border: 1px solid var(--borda);
  border-radius: var(--raio-g);
  background: var(--painel);
}

.numero {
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

.conteudo {
  display: flex;
  flex-direction: column;
  gap: 8px;
  min-width: 0;
}

.nome {
  font-size: 16px;
  font-weight: 700;
}

.teclas {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}

kbd {
  padding: 5px 10px;
  border: 1px solid var(--borda);
  border-radius: var(--raio-p);
  background: var(--painel2);
  color: var(--texto);
  font-family: var(--fonte-digitacao);
  font-size: 14px;
  font-weight: 700;
}

.sem-tecla,
.regra {
  color: var(--texto2);
  font-size: 14px;
}
</style>
