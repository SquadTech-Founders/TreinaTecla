package br.com.squadtech_founders.treinatecla.treino.config;

import org.springframework.boot.context.properties.ConfigurationProperties;

/**
 * Os números do módulo treino (application.properties, treinatecla.treino.*).
 *
 * @param ppmMaximo acima disto, a velocidade não é de gente: a sessão não entra
 */
@ConfigurationProperties("treinatecla.treino")
public record TreinoPropriedades(int ppmMaximo) {
}
