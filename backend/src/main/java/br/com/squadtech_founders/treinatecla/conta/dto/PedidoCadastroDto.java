package br.com.squadtech_founders.treinatecla.conta.dto;

import java.util.Locale;

import jakarta.validation.constraints.AssertTrue;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

/**
 * O que a aba "Criar conta" manda (POST /api/auth/cadastro). O nome e a senha vêm
 * depois, pela tela que abre pelo link (PedidoContaNovaDto).
 *
 * As anotações são a primeira barreira (Bean Validation): o Spring confere
 * antes de chamar o controller.
 *
 * @param temIdadeMinima a caixinha "Tenho 13 anos ou mais" (DEC-036). Vem já aqui
 *                       para a gente não guardar nem o e-mail de quem tem menos
 */
public record PedidoCadastroDto(
		@NotBlank(message = "Faltou o e-mail.")
		@Email(regexp = FORMATO_EMAIL, message = "Esse e-mail não parece certo. Confere aí.")
		@Size(max = 254, message = "Esse e-mail não parece certo. Confere aí.")
		String email,

		@AssertTrue(message = "Pra criar conta, precisa ter 13 anos ou mais. Sem conta, o curso é o mesmo.")
		boolean temIdadeMinima) {

	/** nome@site.com, só com letras sem acento, números e sinais comuns. */
	static final String FORMATO_EMAIL = "[A-Za-z0-9.!#$%&'*+/=?^_`{|}~-]+@[A-Za-z0-9-]+(\\.[A-Za-z0-9-]+)+";

	/** Tira os espaços das pontas e deixa o e-mail em minúsculas, antes de validar. */
	public PedidoCadastroDto {
		email = arrumarEmail(email);
	}

	static String arrumarEmail(String email) {
		return email == null ? null : email.strip().toLowerCase(Locale.ROOT);
	}

}
