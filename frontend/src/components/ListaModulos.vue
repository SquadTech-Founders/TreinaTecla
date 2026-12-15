<script setup lang="ts">
// Lista provisória dos módulos (H02b): prova que o frontend conversa com o
// backend. Mostra o que vem do GET /api/etapas, no estilo da tela Jornada dos
// mockups. A Jornada de verdade, com o progresso do aluno, chega na H12.
import { onMounted, ref } from 'vue'

import { listarEtapas, type Etapa, type Foco } from '@/api/etapas'
import AvisoApi from '@/components/AvisoApi.vue'

// Textos (tom descontraído: DEC-027 e DEC-031). Os emoji estão escritos como
// código (\u...) para o arquivo ter só caracteres comuns.
const TEXTOS = {
  titulo: 'Os módulos do curso',
  selo: 'direto da API \u2705',
  carregando: 'Buscando os módulos… \u23F3',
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

    <AvisoApi v-else-if="situacao === 'erro'" @tentar="carregar" />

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
