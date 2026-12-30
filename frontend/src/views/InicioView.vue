<script setup lang="ts">
// Página inicial (tela 01 dos mockups): apresenta o curso e chama para começar.
// A caixa de demonstração mostra a linha de digitação e o teclado com as cores dos
// dedos. "Bora começar" passa pelo onboarding na primeira vez (checagem do teclado e
// papo reto); depois, vai direto para a Jornada.
import { computed } from 'vue'

import BotaoAcao from '@/components/base/BotaoAcao.vue'
import TecladoVirtual from '@/components/teclado/TecladoVirtual.vue'
import { useProgressoStore } from '@/stores/progresso'
import { useTecladoStore } from '@/stores/teclado'
import { COR_DO_DEDO } from '@/teclado/dedos'

const teclado = useTecladoStore()
const progresso = useProgressoStore()

/** O passo do onboarding que falta, ou a Jornada. Quem já tinha feito a checagem vê o papo reto. */
const comecar = computed(() => {
  if (!teclado.layout) return 'checar-teclado'
  return progresso.papoRetoVisto ? 'jornada' : 'papo-reto'
})

/** A demonstração: as teclas da posição de descanso acesas, e o S como a próxima. */
const LIBERADAS = [...'asdfjklç ']

/** Legenda das cores dos dedos (DEC-028). */
const DEDOS = [
  { nome: 'Mindinho', cor: COR_DO_DEDO.mindinho },
  { nome: 'Anelar', cor: COR_DO_DEDO.anelar },
  { nome: 'Médio', cor: COR_DO_DEDO.medio },
  { nome: 'Indicador', cor: COR_DO_DEDO.indicador },
  { nome: 'Polegar', cor: COR_DO_DEDO.polegar },
]
</script>

<template>
  <div class="inicio">
    <section class="destaque">
      <div class="chamada">
        <span class="selo">Curso em português · feito pro teclado ABNT2</span>
        <h1>Aprenda a digitar com os dez dedos. Sem olhar pro teclado.</h1>
        <p class="descricao">
          Do zero absoluto até digitar no automático. Com Ç, com acento, do jeitinho do nosso
          teclado. E você só passa de módulo quando dominar de verdade — nada de avançar no chute.
        </p>
        <div class="botoes">
          <BotaoAcao :to="{ name: comecar }" grande> Bora começar — sem cadastro </BotaoAcao>
          <BotaoAcao :to="{ name: 'entrar' }" variante="secundario" grande>
            Já tenho conta
          </BotaoAcao>
        </div>
        <p class="nota">
          Seu progresso fica salvo neste navegador. Quer continuar em outro computador? Cria uma
          conta quando quiser.
        </p>
      </div>

      <!-- Demonstração estática da área de treino (só ilustração, não captura teclas) -->
      <div
        class="demonstracao"
        role="img"
        aria-label="Exemplo de treino: a frase asa fada sala falsa, com a próxima tecla, o S, destacada"
      >
        <div class="demo-topo">
          <span>Módulo 1 · ASDF</span>
          <span>próxima: <strong>S</strong> · anelar esquerdo</span>
        </div>
        <p class="demo-linha" aria-hidden="true">
          <span class="feito">asa fada </span><span class="atual">s</span
          ><span class="falta">ala falsa</span>
        </p>
        <TecladoVirtual
          cores
          compacto
          destaque="KeyS"
          :liberadas="LIBERADAS"
          descricao="Teclado ABNT2 com uma cor por dedo e a tecla S em destaque"
          aria-hidden="true"
        />
        <ul class="legenda" aria-hidden="true">
          <li v-for="dedo in DEDOS" :key="dedo.nome">
            <span class="cor" :style="{ background: dedo.cor }"></span>{{ dedo.nome }}
          </li>
        </ul>
      </div>
    </section>

    <section class="cartoes" aria-label="Como o curso funciona">
      <article class="cartao">
        <!-- Alvo -->
        <svg
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          stroke-width="2"
          aria-hidden="true"
        >
          <circle cx="12" cy="12" r="9" />
          <circle cx="12" cy="12" r="5" />
          <circle cx="12" cy="12" r="1" />
        </svg>
        <h2>Precisão antes da velocidade</h2>
        <p>Acertar primeiro, correr depois. A velocidade vem sozinha, pode confiar.</p>
      </article>
      <article class="cartao">
        <!-- Calendário -->
        <svg
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          stroke-width="2"
          aria-hidden="true"
        >
          <rect x="3" y="5" width="18" height="16" rx="2" />
          <path d="M3 10h18M8 3v4M16 3v4" />
        </svg>
        <h2>Revisão pra não enferrujar</h2>
        <p>
          A gente te chama de volta depois de 1, 3, 7 dias e por aí vai, pra técnica grudar de vez.
        </p>
      </article>
      <article class="cartao">
        <!-- Controle de videogame -->
        <svg
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          stroke-width="2"
          aria-hidden="true"
        >
          <rect x="2" y="7" width="20" height="11" rx="5" />
          <path d="M7 11v3M5.5 12.5h3" />
          <circle cx="16" cy="11.5" r="1" />
          <circle cx="18" cy="13.5" r="1" />
        </svg>
        <h2>Nada de treino repetitivo</h2>
        <p>
          O formato muda toda rodada e tem jogo no meio. Mas jogo não vale nota, hein: quem aprova é
          o teste.
        </p>
      </article>
    </section>

    <p class="aviso-teclado">Funciona em computador ou notebook com teclado físico.</p>
  </div>
</template>

<style scoped>
.inicio {
  max-width: 1240px;
  margin: 0 auto;
  padding: 56px 40px 40px;
  display: flex;
  flex-direction: column;
  gap: 56px;
}

.destaque {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 48px;
}

.chamada {
  flex: 1 1 440px;
  min-width: 0;
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 20px;
}

.selo {
  padding: 6px 12px;
  border-radius: 20px;
  background: var(--roxo-fundo);
  color: var(--roxo-texto);
  font-size: 13px;
  font-weight: 700;
}

h1 {
  margin: 0;
  font-size: 50px;
  line-height: 1.1;
}

.descricao {
  margin: 0;
  max-width: 560px;
  color: var(--texto2);
  font-size: 18px;
  line-height: 1.6;
}

.botoes {
  display: flex;
  flex-wrap: wrap;
  gap: 12px;
}

.nota {
  margin: 0;
  color: var(--texto2);
  font-size: 13px;
  line-height: 1.6;
}

.demonstracao {
  flex: 1 1 540px;
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: 18px;
  padding: 26px;
  border: 1px solid var(--borda);
  border-radius: 18px;
  background: var(--painel);
}

.demo-topo {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 12px;
  color: var(--texto2);
  font-size: 13px;
}

.demo-topo strong {
  color: var(--texto);
}

.demo-linha {
  margin: 0;
  font-family: var(--fonte-digitacao);
  font-size: 30px;
  letter-spacing: 1px;
}

.feito {
  color: var(--sucesso);
}

.atual {
  border-bottom: 3px solid var(--roxo);
  background: var(--roxo-fundo);
}

.falta {
  color: var(--texto2);
}

.legenda {
  margin: 0;
  padding: 0;
  list-style: none;
  display: flex;
  flex-wrap: wrap;
  gap: 14px;
  color: var(--texto2);
  font-size: 13px;
}

.legenda li {
  display: flex;
  align-items: center;
  gap: 6px;
}

.cor {
  width: 12px;
  height: 12px;
  border-radius: 4px;
}

.cartoes {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(260px, 1fr));
  gap: 18px;
}

.cartao {
  display: flex;
  flex-direction: column;
  gap: 10px;
  padding: 24px;
  border: 1px solid var(--borda);
  border-radius: var(--raio-g);
  background: var(--painel);
}

.cartao svg {
  width: 28px;
  height: 28px;
  color: var(--roxo-texto);
}

.cartao h2 {
  margin: 0;
  font-size: 21px;
}

.cartao p {
  margin: 0;
  color: var(--texto2);
  font-size: 15px;
  line-height: 1.6;
}

.aviso-teclado {
  margin: 0;
  color: var(--texto2);
  font-size: 13px;
  text-align: center;
}
</style>
