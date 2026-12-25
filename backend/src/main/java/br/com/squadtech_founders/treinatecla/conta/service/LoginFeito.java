package br.com.squadtech_founders.treinatecla.conta.service;

import java.time.Duration;

import br.com.squadtech_founders.treinatecla.conta.dto.AcessoDto;

/**
 * O que o LoginService entrega para o controller: o acesso, que vai no corpo da
 * resposta, e o código, que vai no cookie.
 *
 * @param acesso token e dados da conta
 * @param codigo código novo para o cookie, ou null se o cookie atual continua valendo
 * @param guardarPor por quanto tempo o navegador guarda o cookie, ou null para
 *                   ele sumir ao fechar o navegador
 */
public record LoginFeito(AcessoDto acesso, String codigo, Duration guardarPor) {
}
