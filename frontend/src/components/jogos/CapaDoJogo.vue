<script setup lang="ts">
// O desenho de cada jogo no cartão da tela Jogos (mockup). É só enfeite: o leitor de tela pula.
import type { IdDoJogo } from '@/jogos/tipos'

defineProps<{ jogo: IdDoJogo }>()

const ANDARES = [150, 130, 112, 96]
</script>

<template>
  <div class="capa" aria-hidden="true">
    <template v-if="jogo === 'caca-letras'">
      <span class="tecla l">L</span>
      <span class="tecla k">K</span>
      <span class="tecla j">J</span>
      <span class="tecla c">Ç</span>
    </template>
    <template v-else-if="jogo === 'chuva-palavras'">
      <span class="gota sala">sala</span>
      <span class="gota falsa">fal<i>sa</i></span>
      <span class="gota asa">asa</span>
      <span class="chao"></span>
    </template>
    <div v-else-if="jogo === 'torre-precisao'" class="torre">
      <span class="proximo"></span>
      <span
        v-for="(largura, i) in [...ANDARES].reverse()"
        :key="largura"
        :style="{ width: `${largura}px`, opacity: 0.55 + i * 0.15 }"
      ></span>
    </div>
  </div>
</template>

<style scoped>
.capa {
  position: relative;
  height: 170px;
  overflow: hidden;
  background: var(--painel2);
  font-family: var(--fonte-digitacao);
  font-weight: 700;
}

.tecla,
.gota {
  position: absolute;
  border: 1px solid var(--borda);
}

.tecla {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 46px;
  height: 46px;
  border-radius: 10px;
  color: var(--texto2);
}

.l {
  top: 30px;
  left: 28px;
}

.k {
  top: calc(50% - 42px);
  left: calc(50% - 42px);
  width: 84px;
  height: 84px;
  border: 3px solid var(--roxo);
  border-radius: 20px;
  background: var(--roxo-fundo);
  color: var(--texto);
  font-size: 40px;
}

.j {
  top: 26px;
  right: 34px;
}

.c {
  right: 60px;
  bottom: 22px;
}

.gota {
  padding: 6px 10px;
  border-radius: var(--raio-p);
  background: var(--painel);
}

.sala {
  top: 18px;
  left: 30px;
}

.falsa {
  top: 78px;
  left: 42%;
  border-color: var(--roxo);
  color: var(--roxo-texto);
}

.falsa i {
  color: var(--texto2);
  font-style: normal;
}

.asa {
  top: 30px;
  right: 30px;
}

.chao {
  position: absolute;
  inset: auto 0 0;
  height: 22px;
  border-top: 2px solid var(--roxo);
  background: var(--roxo-fundo);
}

.torre {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: flex-end;
  gap: 4px;
  height: 100%;
}

.torre span {
  height: 22px;
  border-radius: 5px;
  background: var(--roxo);
}

.torre .proximo {
  width: 80px;
  border: 2px dashed var(--roxo);
  background: none;
}
</style>
