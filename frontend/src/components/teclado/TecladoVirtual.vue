<script setup lang="ts">
// Desenho do teclado ABNT2, em cor neutra, com uma tecla em destaque.
// É só um desenho: não recebe clique nem captura nada. As cores por dedo, as mãos
// e os níveis de ajuda entram aqui na H08.
import { LINHAS_ABNT2 } from '@/teclado/abnt2'

defineProps<{
  /** event.code da tecla que fica brilhando. */
  destaque?: string
  /** O que o leitor de tela diz no lugar do desenho. */
  descricao: string
}>()

/** O F e o J têm um risquinho para achar a posição das mãos sem olhar. */
const COM_RISQUINHO = new Set(['KeyF', 'KeyJ'])
</script>

<template>
  <div class="teclado" role="img" :aria-label="descricao">
    <div v-for="(linha, i) in LINHAS_ABNT2" :key="i" class="linha">
      <span
        v-for="{ codigo, rotulo, largura } in linha"
        :key="codigo"
        class="tecla"
        :class="{
          destaque: codigo === destaque,
          risquinho: COM_RISQUINHO.has(codigo),
          miuda: rotulo.length > 1,
        }"
        :style="{ flexGrow: largura }"
        >{{ rotulo }}</span
      >
    </div>
  </div>
</template>

<style scoped>
.teclado {
  display: flex;
  flex-direction: column;
  gap: 6px;
  font-family: var(--fonte-digitacao);
}

.linha {
  display: flex;
  gap: 6px;
}

.tecla {
  position: relative;
  flex: 1 1 0; /* a largura de cada tecla vem do flex-grow, no template */
  min-width: 0;
  height: 46px;
  display: flex;
  align-items: center;
  justify-content: center;
  border: 1px solid var(--borda);
  border-radius: var(--raio-p);
  background: var(--painel2);
  color: var(--texto2);
  font-size: 15px;
  font-weight: 700;
}

.miuda {
  font-size: 11px;
}

.risquinho::after {
  content: '';
  position: absolute;
  bottom: 5px;
  left: calc(50% - 7px);
  width: 14px;
  height: 2px;
  border-radius: 2px;
  background: currentColor;
}

.destaque {
  color: var(--texto);
  box-shadow:
    0 0 0 3px var(--roxo),
    0 0 22px var(--roxo-borda);
  transform: translateY(-2px);
}
</style>
