// Preparação que roda antes de cada arquivo de teste (setupFiles no vitest.config.ts).

// O jsdom (navegador de mentira dos testes) não sabe rolar a página. Sem isto,
// cada troca de rota (scrollBehavior do router) escreveria "Not implemented:
// Window's scrollTo()" no console.
window.scrollTo = () => {}

// O jsdom também não tem matchMedia. O padrão dos testes é o computador (nenhuma regra
// bate); para virar celular, veja aparelho.ts.
window.matchMedia = (regra) =>
  Object.assign(new EventTarget(), {
    matches: false,
    media: regra,
    onchange: null,
    addListener: () => {},
    removeListener: () => {},
  })
