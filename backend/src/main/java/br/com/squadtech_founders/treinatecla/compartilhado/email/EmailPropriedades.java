package br.com.squadtech_founders.treinatecla.compartilhado.email;

import org.springframework.boot.context.properties.ConfigurationProperties;

/**
 * Os valores e a explicação de cada um ficam no application.properties
 * (treinatecla.email.*). O servidor que entrega os e-mails é o spring.mail.*.
 *
 * @param remetente     quem aparece como remetente: "Nome <endereco>"
 * @param enderecoDoApp o começo dos links que vão nos e-mails, sem barra no fim
 */
@ConfigurationProperties("treinatecla.email")
public record EmailPropriedades(String remetente, String enderecoDoApp) {
}
