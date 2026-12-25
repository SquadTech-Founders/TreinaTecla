package br.com.squadtech_founders.treinatecla.compartilhado.erro;

import static org.assertj.core.api.Assertions.assertThat;

import java.nio.charset.StandardCharsets;
import java.util.List;

import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.assertj.MockMvcTester;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RestController;

/**
 * Os erros que não dependem de conta nem de banco. Monta só um controller de
 * mentira mais o TratadorDeErros: não sobe a API nem precisa do Docker.
 */
class TratadorDeErrosTests {

	@RestController
	static class ControllerDeMentira {

		@GetMapping("/quebra")
		String quebra() {
			throw new IllegalStateException("senha do banco: treinatecla");
		}

	}

	private final MockMvcTester mvc = MockMvcTester.of(List.of(new ControllerDeMentira()),
			api -> api.setControllerAdvice(new TratadorDeErros()).build());

	@Test
	@DisplayName("Erro inesperado: 500 com uma frase simples, sem vazar o que quebrou")
	void erroInesperadoNaoVazaDetalhe() {
		var resposta = mvc.get().uri("/quebra").exchange();

		assertThat(resposta).hasStatus(HttpStatus.INTERNAL_SERVER_ERROR)
				.hasContentTypeCompatibleWith(MediaType.APPLICATION_PROBLEM_JSON);
		assertThat(new String(resposta.getResponse().getContentAsByteArray(), StandardCharsets.UTF_8))
				.contains("Deu ruim do nosso lado")
				.doesNotContain("treinatecla").doesNotContain("IllegalState");
	}

	@Test
	@DisplayName("Método errado: 405 em português")
	void metodoErrado() {
		assertThat(mvc.post().uri("/quebra")).hasStatus(HttpStatus.METHOD_NOT_ALLOWED).bodyJson()
				.extractingPath("$.detail").isEqualTo("Esse endereço não aceita esse tipo de pedido.");
	}

}
