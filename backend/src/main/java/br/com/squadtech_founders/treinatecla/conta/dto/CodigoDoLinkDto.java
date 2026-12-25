package br.com.squadtech_founders.treinatecla.conta.dto;

import jakarta.validation.constraints.NotNull;

/**
 * O código que veio no link do e-mail (POST /api/auth/senha/conferir).
 *
 * Vai no corpo de um POST, e não no endereço de um GET, porque endereço costuma
 * ficar anotado em log de servidor.
 */
public record CodigoDoLinkDto(@NotNull(message = "Faltou o código do link.") String codigo) {

	/** Quem tem o código troca a senha: ele não pode parar num log. */
	@Override
	public String toString() {
		return "CodigoDoLinkDto[codigo=***]";
	}

}
