// O que as páginas de Privacidade e de Termos de uso têm em comum, e o que muda antes do beta.

/**
 * A data em que os textos de hoje passaram a valer. É também a versão que fica guardada na conta de
 * quem concorda com eles. Mudou um dos textos? Troque aqui e no treinatecla.termos.versao do
 * backend (application.properties), juntos: o legal.spec.ts confere.
 */
export const VERSAO_TERMOS = '2026-12-29'

/** Quem responde pelos dados. A LGPD pede que a página diga. */
export const RESPONSAVEL = 'SquadTech Founders'

/**
 * O e-mail de quem tem dúvida sobre os próprios dados. Falta escolher: precisa estar aqui antes do
 * beta público (H31). Enquanto for null, as duas páginas mostram o selo de rascunho.
 */
export const CONTATO: string | null = null

/** "2026-12-29" → "29/12/2026" */
export const VALE_DESDE = VERSAO_TERMOS.split('-').reverse().join('/')
