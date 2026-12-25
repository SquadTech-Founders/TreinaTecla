package br.com.squadtech_founders.treinatecla.conta.config;

import java.time.Duration;

import org.springframework.boot.context.properties.ConfigurationProperties;

/**
 * Os números [H] do "Esqueci minha senha". Os valores ficam no
 * application.properties (treinatecla.senha.*).
 *
 * @param validadeDoLink  quanto tempo o link do e-mail funciona
 * @param pedidosPorConta links pedidos para o mesmo e-mail, de qualquer lugar
 * @param pedidosPorIp    links pedidos do mesmo endereço de rede, para qualquer e-mail
 */
@ConfigurationProperties("treinatecla.senha")
public record SenhaPropriedades(Duration validadeDoLink, int pedidosPorConta, int pedidosPorIp) {
}
