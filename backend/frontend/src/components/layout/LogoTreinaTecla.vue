<script setup lang="ts">
// Logo do TreinaTecla (DEC-041): a tecla roxa em 3D com o T e o risquinho que o
// F e o J têm, mais o nome "Treina" + "Tecla". O desenho é o mesmo do favicon;
// as cores vêm de identidade.css, então o logo acompanha o tema.
withDefaults(
  defineProps<{
    /** Mostra "SquadTech Founders" bem pequeno embaixo do nome (telas do app, DEC-081) */
    comAssinatura?: boolean
  }>(),
  { comAssinatura: false },
)
</script>

<template>
  <span class="logo">
    <svg class="tecla" viewBox="0 0 100 100" aria-hidden="true">
      <rect class="lado" x="8" y="14" width="84" height="80" rx="18" />
      <rect class="frente" x="8" y="6" width="84" height="78" rx="18" />
      <rect class="desenho" x="31" y="24" width="38" height="9" rx="1.5" />
      <rect class="desenho" x="45.5" y="24" width="9" height="36" rx="1.5" />
      <rect class="desenho" x="38" y="68" width="24" height="5" rx="2.5" />
    </svg>
    <span class="textos">
      <span class="nome">Treina<span class="destaque">Tecla</span></span>
      <span v-if="comAssinatura" class="assinatura">SquadTech Founders</span>
    </span>
  </span>
</template>

<style scoped>
.logo {
  display: inline-flex;
  align-items: center;
  gap: 10px;
}

.tecla {
  width: 38px;
  height: 38px;
  flex-shrink: 0;
}

.lado {
  fill: var(--roxo-sombra);
}

.frente {
  fill: var(--roxo);
}

.desenho {
  fill: var(--texto-no-roxo);
}

.textos {
  display: flex;
  flex-direction: column;
  gap: 1px;
}

.nome {
  font-family: var(--fonte-titulo);
  font-size: 19px;
  font-weight: 700;
  line-height: 1.1;
  color: var(--texto);
}

.destaque {
  color: var(--roxo);
}

.assinatura {
  font-family: var(--fonte-titulo);
  font-size: 10px;
  font-weight: 600;
  line-height: 1.1;
  letter-spacing: 0.3px;
  color: var(--texto2);
}
</style>
