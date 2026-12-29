package br.com.squadtech_founders.treinatecla.conta.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

/**
 * O que a tela que abre pelo link manda (POST /api/auth/cadastro/concluir).
 *
 * O e-mail não vem aqui de propósito: ele sai do link. Senão, alguém confirmaria
 * um e-mail e criaria a conta com outro. O que faz uma senha servir está no
 * RegrasDaSenha.
 *
 * @param continuarConectado false = sai ao fechar o navegador
 * @param termosVersao       a caixinha dos termos: qual texto a pessoa tinha na tela
 *                           quando marcou. Sem marcar, vem null
 */
public record PedidoContaNovaDto(
		@NotNull(message = "Faltou o código do link.")
		String codigo,

		@NotBlank(message = "Como a gente te chama?")
		@Size(max = 60, message = "Usa até 60 letras.")
		String nome,

		@NotBlank(message = "Faltou a senha.")
		String senha,

		boolean continuarConectado,

		@NotBlank(message = "Pra criar a conta, precisa concordar com os termos.")
		String termosVersao) {

	/** Tira os espaços das pontas do nome, antes de validar. */
	public PedidoContaNovaDto {
		nome = nome == null ? null : nome.strip();
	}

	/** O toString de um record mostra tudo. Sem isto, os dois poderiam parar num log. */
	@Override
	public String toString() {
		return "PedidoContaNovaDto[codigo=***, senha=***]";
	}

}
