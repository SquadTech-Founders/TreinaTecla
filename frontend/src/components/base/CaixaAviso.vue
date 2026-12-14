<script setup lang="ts">
// Caixa de aviso no estilo da tela "Opa, cadê o teclado?" dos mockups (DEC-072):
// painel com um quadrado amarelo de ícone, título, texto e, se houver, botões.
// Usada no erro da API, nas telas em construção e na página não encontrada.
withDefaults(
  defineProps<{
    titulo: string
    /** Tag do título. Use "h1" quando a caixa for o assunto principal da tela. */
    tagTitulo?: 'p' | 'h1' | 'h2'
  }>(),
  { tagTitulo: 'p' },
)
</script>

<template>
  <div class="caixa-aviso">
    <span class="icone" aria-hidden="true">
      <slot name="icone" />
    </span>
    <div class="conteudo">
      <component :is="tagTitulo" class="titulo">{{ titulo }}</component>
      <p class="texto"><slot /></p>
      <div v-if="$slots.acoes" class="acoes">
        <slot name="acoes" />
      </div>
    </div>
  </div>
</template>

<style scoped>
.caixa-aviso {
  display: flex;
  align-items: flex-start;
  gap: 16px;
  padding: 18px 20px;
  border: 1px solid var(--borda);
  border-radius: var(--raio-g);
  background: var(--painel);
}

.icone {
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
  width: 56px;
  height: 56px;
  border-radius: var(--raio-g);
  background: var(--aviso-fundo);
  color: var(--aviso);
}

.icone :deep(svg) {
  width: 30px;
  height: 30px;
}

.conteudo {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 8px;
  min-width: 0;
}

.titulo {
  margin: 0;
  font-family: var(--fonte-titulo);
  font-size: 19px;
  font-weight: 700;
}

.texto {
  margin: 0;
  color: var(--texto2);
  font-size: 14px;
  line-height: 1.6;
}

.acoes {
  display: flex;
  flex-wrap: wrap;
  gap: 10px;
  margin-top: 4px;
}
</style>
