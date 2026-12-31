<script setup lang="ts">
// O topo das Configurações: quem está usando o app. Sem conta, o convite para criar uma. Com
// conta, o nome, o e-mail e o que dá para mudar.
import { computed, nextTick, ref, useTemplateRef } from 'vue'

import BotaoAcao from '@/components/base/BotaoAcao.vue'
import { inicialDoNome } from '@/formatos'
import { useContaStore } from '@/stores/conta'
import { useProgressoStore } from '@/stores/progresso'
import MudarNome from './MudarNome.vue'
import MudarSenha from './MudarSenha.vue'

const TEXTOS = {
  convidado: 'Você tá como convidado',
  convite: 'O progresso tá só neste navegador. Cria uma conta pra não perder nada.',
  criar: 'Criar conta',
  conferindo: 'Conferindo sua conta...',
  semServidor: 'Sem falar com o servidor agora',
  semServidorDica: 'Seu nome e sua senha aparecem aqui quando ele responder.',
  venceu: 'Seu login venceu',
  venceuDica: 'Entra de novo pra ver e mudar os dados da sua conta.',
  entrar: 'Entrar',
  mudarNome: 'Mudar nome',
  mudarSenha: 'Mudar senha',
  nomeMudou: 'Pronto, nome mudado.',
  senhaMudou: 'Pronto, senha mudada. Os outros computadores saíram da conta.',
}

const conta = useContaStore()
const progresso = useProgressoStore()

/** Sem ninguém logado: o porquê, e o que dá para fazer. */
const semLogin = computed(() => {
  if (conta.conferindo) return { titulo: TEXTOS.conferindo }
  if (conta.semResposta) return { titulo: TEXTOS.semServidor, dica: TEXTOS.semServidorDica }
  if (progresso.dono !== null) {
    return { titulo: TEXTOS.venceu, dica: TEXTOS.venceuDica, botao: TEXTOS.entrar, query: {} }
  }
  return {
    titulo: TEXTOS.convidado,
    dica: TEXTOS.convite,
    botao: TEXTOS.criar,
    query: { aba: 'criar' },
  }
})

const aberto = ref<'nome' | 'senha' | null>(null)
const recado = ref('')
const raiz = useTemplateRef('raiz')

function abrir(qual: 'nome' | 'senha') {
  recado.value = ''
  aberto.value = aberto.value === qual ? null : qual
}

/** O formulário some, e o foco estava nele: volta para o botão que abriu. */
async function fechar(texto = '') {
  const qual = aberto.value
  aberto.value = null
  recado.value = texto
  await nextTick()
  raiz.value?.querySelector<HTMLElement>(`[data-abre="${qual}"]`)?.focus()
}
</script>

<template>
  <section ref="raiz" class="perfil" aria-label="Sua conta">
    <div class="topo">
      <span class="circulo" aria-hidden="true">
        <template v-if="conta.usuario">{{ inicialDoNome(conta.usuario.nome) }}</template>
        <svg v-else viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
          <circle cx="12" cy="8" r="4" />
          <path d="M4 21c1.5-4 4.5-6 8-6s6.5 2 8 6" />
        </svg>
      </span>

      <template v-if="conta.usuario">
        <div class="quem">
          <p class="nome">{{ conta.usuario.nome }}</p>
          <p class="dica">{{ conta.usuario.email }}</p>
        </div>
        <div class="acoes">
          <BotaoAcao
            variante="secundario"
            data-abre="nome"
            :aria-expanded="aberto === 'nome'"
            @click="abrir('nome')"
            >{{ TEXTOS.mudarNome }}</BotaoAcao
          >
          <BotaoAcao
            variante="secundario"
            data-abre="senha"
            :aria-expanded="aberto === 'senha'"
            @click="abrir('senha')"
            >{{ TEXTOS.mudarSenha }}</BotaoAcao
          >
        </div>
      </template>
      <template v-else>
        <div class="quem">
          <p class="nome">{{ semLogin.titulo }}</p>
          <p v-if="semLogin.dica" class="dica">{{ semLogin.dica }}</p>
        </div>
        <BotaoAcao v-if="semLogin.botao" :to="{ name: 'entrar', query: semLogin.query }">
          {{ semLogin.botao }}
        </BotaoAcao>
      </template>
    </div>

    <div v-if="conta.usuario && aberto" class="formulario">
      <MudarNome
        v-if="aberto === 'nome'"
        :nome="conta.usuario.nome"
        @mudou="fechar(TEXTOS.nomeMudou)"
        @cancelou="fechar()"
      />
      <MudarSenha
        v-else
        :email="conta.usuario.email"
        @mudou="fechar(TEXTOS.senhaMudou)"
        @cancelou="fechar()"
      />
    </div>
    <div role="status">
      <p v-if="recado" class="recado">{{ recado }}</p>
    </div>
  </section>
</template>

<style scoped>
.perfil {
  padding: 22px;
  border: 1px solid var(--borda);
  border-radius: var(--raio-g);
  background: var(--painel);
}

.topo {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 18px;
}

.circulo {
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
  width: 64px;
  height: 64px;
  border-radius: 50%;
  background: var(--roxo-fundo);
  color: var(--roxo-texto);
  font-family: var(--fonte-titulo);
  font-size: 28px;
  font-weight: 700;
}

.circulo svg {
  width: 30px;
  height: 30px;
}

.quem {
  flex: 1 1 220px;
  min-width: 0;
}

p {
  margin: 0;
  overflow-wrap: anywhere;
}

.nome {
  font-size: 18px;
  font-weight: 700;
}

.dica {
  margin-top: 4px;
  color: var(--texto2);
  font-size: 14px;
  line-height: 1.5;
}

.acoes {
  display: flex;
  flex-wrap: wrap;
  gap: 10px;
}

.formulario {
  max-width: 440px;
  margin-top: 20px;
  padding-top: 20px;
  border-top: 1px solid var(--borda);
}

.recado {
  margin-top: 16px;
  padding: 12px 14px;
  border-radius: var(--raio-p);
  background: var(--sucesso-fundo);
  color: var(--sucesso);
  font-size: 14px;
  font-weight: 700;
  line-height: 1.5;
}
</style>
