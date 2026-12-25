package br.com.squadtech_founders.treinatecla.conta.config;

import java.time.Duration;

import org.springframework.boot.context.properties.ConfigurationProperties;

/**
 * Os números [H] do cadastro. Os valores ficam no application.properties
 * (treinatecla.cadastro.*).
 *
 * @param validadeDoLink  quanto tempo o link do e-mail funciona
 * @param pedidosPorEmail links pedidos para o mesmo e-mail, de qualquer lugar
 * @param pedidosPorIp    links pedidos do mesmo endereço de rede, para qualquer e-mail
 */
@ConfigurationProperties("treinatecla.cadastro")
public record CadastroPropriedades(Duration validadeDoLink, int pedidosPorEmail, int pedidosPorIp) {
}
