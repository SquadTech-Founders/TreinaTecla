// Preparação que roda antes de cada arquivo de teste (setupFiles no vitest.config.ts).

// O jsdom (navegador de mentira dos testes) não sabe rolar a página. Sem isto,
// cada troca de rota (scrollBehavior do router) escreveria "Not implemented:
// Window's scrollTo()" no console.
window.scrollTo = () => {}
