<script setup lang="ts">
// Lista provisória dos módulos (H02b): prova que o frontend conversa com o
// backend. Mostra o que vem do GET /api/etapas, no estilo da tela Jornada dos
// mockups. A Jornada de verdade, com o progresso do aluno, chega na H12.
import { onMounted, ref } from 'vue'

import { listarEtapas, type Etapa, type Foco } from '@/api/etapas'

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
    <div v-else-if="situacao === 'erro'" class="erro" role="alert">
      <span class="erro-icone" aria-hidden="true">
        <!-- Tomada desligada, cortada por um risco -->
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8">
          <path d="M9 2v4M15 2v4" stroke-linecap="round" />
          <path d="M6 6h12v4a6 6 0 0 1-12 0z" stroke-linejoin="round" />
          <path d="M12 16v6" stroke-linecap="round" />
          <path d="M3 3l18 18" stroke-linecap="round" />
        </svg>
      </span>
      <div class="erro-conteudo">
        <p class="erro-titulo">{{ TEXTOS.erroTitulo }}</p>
        <p class="erro-dica">
          {{ TEXTOS.dicaAntes }}<code>{{ TEXTOS.comandoBanco }}</code
          >{{ TEXTOS.dicaDepois }}
        </p>
        <button type="button" class="botao" @click="carregar">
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
        </button>
      </div>
    </div>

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
/* Cores do tema escuro (DEC-026) escritas direto: o tema com variáveis CSS chega na H03 */
.modulos {
  display: flex;
  flex-direction: column;
  gap: 16px;
}

h2 {
  margin: 0;
  font-family: 'Chakra Petch', Arial, sans-serif;
  font-size: 22px;
}

.selo {
  color: #9ca3af;
  font-size: 15px;
  font-weight: normal;
}

p {
  margin: 0;
}

.aviso {
  color: #9ca3af;
}

.erro {
  display: flex;
  align-items: flex-start;
  gap: 16px;
  padding: 18px 20px;
  border: 1px solid #2a2a35;
  border-radius: 16px;
  background: #0a0a0f;
}

/* Quadrado de aviso: amarelo (--aviso dos mockups), como na tela sem teclado */
.erro-icone {
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
  width: 56px;
  height: 56px;
  border-radius: 16px;
  background: #1a1608;
  color: #facc15;
}

.erro-icone svg {
  width: 30px;
  height: 30px;
}

.erro-conteudo {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 8px;
  min-width: 0;
}

.erro-titulo {
  font-family: 'Chakra Petch', Arial, sans-serif;
  font-size: 19px;
  font-weight: 700;
}

.erro-dica {
  color: #9ca3af;
  font-size: 14px;
  line-height: 1.6;
}

code {
  padding: 2px 6px;
  border: 1px solid #2a2a35;
  border-radius: 6px;
  background: #1a1a22;
  color: #fff;
  font-family: 'JetBrains Mono', monospace;
  font-size: 13px;
}

.botao {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  min-height: 44px;
  margin-top: 4px;
  padding: 0 18px;
  border: 0;
  border-radius: 12px;
  background: #b829f7;
  color: #fff;
  font-family: Arial, sans-serif;
  font-size: 15px;
  font-weight: 700;
  cursor: pointer;
}

.botao:hover {
  background: #a020e0;
}

.botao:focus-visible {
  outline: 2px solid #fff;
  outline-offset: 2px;
}

.botao svg {
  width: 18px;
  height: 18px;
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
  border: 1px solid #2a2a35;
  border-radius: 16px;
  background: #0a0a0f;
}

.numero {
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
  width: 44px;
  height: 44px;
  border-radius: 12px;
  background: #b829f7;
  color: #fff;
  font-family: 'Chakra Petch', Arial, sans-serif;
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
  border: 1px solid #2a2a35;
  border-radius: 8px;
  background: #1a1a22;
  color: #fff;
  font-family: 'JetBrains Mono', monospace;
  font-size: 14px;
  font-weight: 700;
}

.sem-tecla,
.regra {
  color: #9ca3af;
  font-size: 14px;
}

/* Some da tela, mas o leitor de tela lê (acessibilidade) */
.so-leitor {
  position: absolute;
  width: 1px;
  height: 1px;
  overflow: hidden;
  clip-path: inset(50%);
  white-space: nowrap;
}
</style>
