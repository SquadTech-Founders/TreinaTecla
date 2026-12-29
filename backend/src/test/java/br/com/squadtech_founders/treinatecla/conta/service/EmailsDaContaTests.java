package br.com.squadtech_founders.treinatecla.conta.service;

import static org.assertj.core.api.Assertions.assertThat;

import java.time.Duration;
import java.util.List;
import java.util.stream.Stream;

import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.MethodSource;

import br.com.squadtech_founders.treinatecla.compartilhado.email.Email;
import br.com.squadtech_founders.treinatecla.compartilhado.email.ModeloDeEmail;
import br.com.squadtech_founders.treinatecla.compartilhado.email.ModeloDeEmail.Botao;

/** Os e-mails da conta. Funções puras: sem Spring, sem banco e sem Docker. */
class EmailsDaContaTests {

	private static final String LINK = "http://localhost:5173/nova-senha#codigo=abc-123_X";

	static Stream<Email> todos() {
		return Stream.of(EmailsDaConta.terminarConta(LINK, Duration.ofHours(24)), EmailsDaConta.jaTemConta(LINK),
				EmailsDaConta.linkDeSenha(LINK, 30), EmailsDaConta.senhaMudou(LINK),
				EmailsDaConta.contaExcluida(LINK));
	}

	@Test
	@DisplayName("O e-mail de terminar a conta diz o prazo, que é de uso único e o que fazer se não foi a pessoa")
	void oEmailDaConta() {
		Email email = EmailsDaConta.terminarConta(LINK, Duration.ofHours(24));

		assertThat(email.assunto()).isEqualTo("Termina de criar sua conta no TreinaTecla");
		for (String versao : List.of(email.texto(), email.html())) {
			assertThat(versao).contains("vale por 24 horas e funciona uma vez só", "nenhuma conta foi criada", LINK);
		}
	}

	@Test
	@DisplayName("O e-mail do link diz o prazo, que é de uso único e o que fazer se não foi a pessoa")
	void oEmailDoLink() {
		Email email = EmailsDaConta.linkDeSenha(LINK, 30);

		assertThat(email.assunto()).isEqualTo("Criar uma senha nova no TreinaTecla");
		for (String versao : List.of(email.texto(), email.html())) {
			assertThat(versao).contains("vale por 30 minutos e funciona uma vez só", "Não foi você?", LINK);
		}
	}

	@ParameterizedTest
	@MethodSource("todos")
	@DisplayName("Todo e-mail tem a versão clara, a escura e a de texto puro, e nenhuma sobra do modelo")
	void claroEscuroETextoPuro(Email email) {
		assertThat(email.html())
				.contains("<a href=\"" + LINK + "\"")
				.contains("@media (prefers-color-scheme: dark)")
				.contains("background-color:#8520bd").contains("background-color: #b829f7 !important")
				.doesNotContain("{{").doesNotContain("<!--");
		assertThat(email.texto()).contains(LINK).doesNotContain("<");
	}

	@Test
	@DisplayName("Um texto com HTML dentro aparece como texto: ninguém coloca um link falso no e-mail")
	void htmlNoTextoNaoViraHtml() {
		Email email = ModeloDeEmail.montar("Oi", List.of("<a href='http://site-falso.com'>clica</a>"),
				new Botao("Ok", LINK), List.of(), "Fim");

		assertThat(email.html()).doesNotContain("<a href='http").contains("&lt;a href=");
	}

}
