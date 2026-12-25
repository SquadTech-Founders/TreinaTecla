package br.com.squadtech_founders.treinatecla.conta.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;

/**
 * O que a tela "Criar a senha nova" manda (POST /api/auth/senha/trocar). O que
 * faz uma senha servir está no RegrasDaSenha, igual ao cadastro.
 */
public record PedidoNovaSenhaDto(
		@NotNull(message = "Faltou o código do link.")
		String codigo,

		@NotBlank(message = "Faltou a senha.")
		String senha) {

	/** O toString de um record mostra tudo. Sem isto, os dois poderiam parar num log. */
	@Override
	public String toString() {
		return "PedidoNovaSenhaDto[codigo=***, senha=***]";
	}

}
