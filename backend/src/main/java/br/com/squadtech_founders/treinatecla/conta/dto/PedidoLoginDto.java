package br.com.squadtech_founders.treinatecla.conta.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

/**
 * O que a tela "Entrar" manda (POST /api/auth/login).
 *
 * Aqui não se confere o formato do e-mail: errado ou inexistente, a resposta é
 * a mesma "E-mail ou senha não batem". Os tamanhos máximos só evitam que alguém
 * mande um texto gigante de propósito.
 *
 * @param continuarConectado false = sai ao fechar o navegador
 */
public record PedidoLoginDto(
		@NotBlank(message = "Faltou o e-mail.")
		@Size(max = 254, message = "Esse e-mail não parece certo. Confere aí.")
		String email,

		@NotBlank(message = "Faltou a senha.")
		@Size(max = 200, message = "Essa senha é grande demais.")
		String senha,

		boolean continuarConectado) {

	public PedidoLoginDto {
		email = PedidoCadastroDto.arrumarEmail(email);
	}

	/** O toString de um record mostra tudo. Sem isto, a senha poderia parar num log. */
	@Override
	public String toString() {
		return "PedidoLoginDto[senha=***]";
	}

}
