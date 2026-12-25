package br.com.squadtech_founders.treinatecla.conta.dto;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

/**
 * O que a tela "Esqueceu a senha?" manda (POST /api/auth/senha/pedir).
 *
 * Aqui o formato do e-mail é conferido: avisar "faltou o @" ajuda quem errou e
 * não conta nada sobre quem tem conta.
 */
public record PedidoLinkDto(
		@NotBlank(message = "Faltou o e-mail.")
		@Email(regexp = PedidoCadastroDto.FORMATO_EMAIL, message = "Esse e-mail não parece certo. Confere aí.")
		@Size(max = 254, message = "Esse e-mail não parece certo. Confere aí.")
		String email) {

	public PedidoLinkDto {
		email = PedidoCadastroDto.arrumarEmail(email);
	}

}
