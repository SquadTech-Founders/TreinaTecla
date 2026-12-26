<script setup lang="ts">
// Confete caindo, uma vez só, por cima do cartão em que está. O cartão precisa de position: relative
// e overflow: hidden. Quem pediu menos movimento no sistema não vê.
</script>

<template>
  <div class="confete" aria-hidden="true">
    <i
      v-for="n in 24"
      :key="n"
      :style="{ left: `${4 * n}%`, animationDelay: `${((n * 7) % 12) * 0.12}s` }"
    ></i>
  </div>
</template>

<style scoped>
.confete {
  position: absolute;
  inset: 0;
  pointer-events: none;
}

.confete i {
  position: absolute;
  top: -14px;
  width: 8px;
  height: 14px;
  border-radius: 2px;
  background: var(--roxo);
  animation: cair 2.4s ease-in both;
}

.confete i:nth-child(3n) {
  background: var(--sucesso);
}

.confete i:nth-child(3n + 1) {
  background: var(--aviso);
}

@keyframes cair {
  to {
    transform: translateY(320px) rotate(540deg);
  }
}

@media (prefers-reduced-motion: reduce) {
  .confete {
    display: none;
  }
}
</style>
