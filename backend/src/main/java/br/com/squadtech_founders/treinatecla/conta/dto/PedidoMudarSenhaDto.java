package br.com.squadtech_founders.treinatecla.conta.dto;

import jakarta.validation.constraints.NotBlank;

/**
 * O que a tela Configurações manda para mudar a senha (POST /api/auth/senha/mudar).
 *
 * A senha atual vai junto mesmo com a pessoa logada: quem senta num computador
 * que ficou aberto não consegue tomar a conta. O que faz a nova servir está no
 * RegrasDaSenha, igual ao cadastro.
 */
public record PedidoMudarSenhaDto(
		@NotBlank(message = "Faltou a senha atual.")
		String senhaAtual,

		@NotBlank(message = "Faltou a senha nova.")
		String senha) {

	/** O toString de um record mostra tudo. Sem isto, as duas poderiam parar num log. */
	@Override
	public String toString() {
		return "PedidoMudarSenhaDto[senhaAtual=***, senha=***]";
	}

}
