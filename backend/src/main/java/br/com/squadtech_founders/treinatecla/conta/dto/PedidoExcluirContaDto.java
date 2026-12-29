package br.com.squadtech_founders.treinatecla.conta.dto;

import jakarta.validation.constraints.NotBlank;

/**
 * O que a tela Configurações manda para excluir a conta (POST /api/me/excluir).
 *
 * A senha vai junto mesmo com a pessoa logada: quem senta num computador que
 * ficou aberto não consegue excluir a conta dela.
 */
public record PedidoExcluirContaDto(
		@NotBlank(message = "Faltou a senha.")
		String senha) {

	/** O toString de um record mostra tudo. Sem isto, a senha poderia parar num log. */
	@Override
	public String toString() {
		return "PedidoExcluirContaDto[senha=***]";
	}

}
