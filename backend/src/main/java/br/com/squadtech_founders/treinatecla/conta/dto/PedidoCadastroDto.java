package br.com.squadtech_founders.treinatecla.conta.dto;

import java.util.Locale;

import jakarta.validation.constraints.AssertTrue;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

/**
 * O que a tela "Criar conta" manda (POST /api/auth/cadastro).
 *
 * As anotações são a primeira barreira (Bean Validation): o Spring confere
 * antes de chamar o controller. As regras da senha são mais espertas do que uma
 * anotação dá conta e ficam no RegrasDaSenha.
 *
 * @param temIdadeMinima     a caixinha "Tenho 13 anos ou mais" (DEC-036)
 * @param continuarConectado false = sai ao fechar o navegador
 */
public record PedidoCadastroDto(
		@NotBlank(message = "Como a gente te chama?")
		@Size(max = 60, message = "Usa até 60 letras.")
		String nome,

		@NotBlank(message = "Faltou o e-mail.")
		@Email(regexp = FORMATO_EMAIL, message = "Esse e-mail não parece certo. Confere aí.")
		@Size(max = 254, message = "Esse e-mail não parece certo. Confere aí.")
		String email,

		@NotBlank(message = "Faltou a senha.")
		String senha,

		@AssertTrue(message = "Pra criar conta, precisa ter 13 anos ou mais. Sem conta, o curso é o mesmo.")
		boolean temIdadeMinima,

		boolean continuarConectado) {

	/** nome@site.com, só com letras sem acento, números e sinais comuns. */
	static final String FORMATO_EMAIL = "[A-Za-z0-9.!#$%&'*+/=?^_`{|}~-]+@[A-Za-z0-9-]+(\\.[A-Za-z0-9-]+)+";

	/** Tira os espaços das pontas e deixa o e-mail em minúsculas, antes de validar. */
	public PedidoCadastroDto {
		nome = nome == null ? null : nome.strip();
		email = arrumarEmail(email);
	}

	static String arrumarEmail(String email) {
		return email == null ? null : email.strip().toLowerCase(Locale.ROOT);
	}

	/** O toString de um record mostra tudo. Sem isto, a senha poderia parar num log. */
	@Override
	public String toString() {
		return "PedidoCadastroDto[senha=***]";
	}

}
