package br.com.squadtech_founders.treinatecla.conta.config;

import org.springframework.boot.context.properties.ConfigurationProperties;

/**
 * Os termos de uso. O valor fica no application.properties
 * (treinatecla.termos.versao), e o texto, no frontend (TermosView.vue).
 *
 * @param versao a data em que o texto atual passou a valer, igual à VERSAO_TERMOS do
 *               frontend (src/legal.ts). Um teste do frontend confere as duas
 */
@ConfigurationProperties("treinatecla.termos")
public record TermosPropriedades(String versao) {
}
