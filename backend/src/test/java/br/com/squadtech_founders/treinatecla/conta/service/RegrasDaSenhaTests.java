package br.com.squadtech_founders.treinatecla.conta.service;

import static org.assertj.core.api.Assertions.assertThat;

import java.util.Optional;

import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.ValueSource;

/** Que senha serve. Funções puras: sem Spring, sem banco e sem Docker. */
class RegrasDaSenhaTests {

	private static Optional<String> problema(String senha) {
		return RegrasDaSenha.problema(senha, "Lucas Araújo", "lucas.dev99@teste.com");
	}

	@ParameterizedTest
	@ValueSource(strings = { "o gato comeu a pipoca", "cafe-com-pao-na-chapa", "girassol amarelo", "x7#kQ9!mZp",
			"tenho 3 gatos pretos", "Corinthians perdeu de novo", "#!$%&*(+" })
	@DisplayName("Frase ou mistura de verdade serve, sem exigir maiúscula nem símbolo")
	void senhaBoaServe(String senha) {
		assertThat(problema(senha)).isEmpty();
	}

	@ParameterizedTest
	@ValueSource(strings = { "senha123", "Senha@123", "SENHA2026!", "flamengo10", "123flamengo", "Corinthians1910",
			"teclado1", "treinatecla", "deusefiel" })
	@DisplayName("Palavra manjada não serve, nem com maiúscula, número ou símbolo em volta")
	void palavraManjadaNaoServe(String senha) {
		assertThat(problema(senha)).get().asString().contains("primeiras que alguém tentaria");
	}

	@ParameterizedTest
	@ValueSource(strings = { "aaaaaaaa", "********", "abcabcabc", "casacasa", "asdfghjk", "asdfghjkl\u00e7", "qwertyuiop",
			"poiuytre", "abcdefgh1" })
	@DisplayName("Repetição e fileira do teclado não servem")
	void sequenciaNaoServe(String senha) {
		assertThat(problema(senha)).get().asString().contains("primeiras que alguém tentaria");
	}

	@ParameterizedTest
	@ValueSource(strings = { "lucas2026", "Lucas.Araujo", "LucasAraújo1", "lucas.dev99", "lucas.dev99@teste.com",
			"araujo!!99" })
	@DisplayName("O próprio nome ou o próprio e-mail não servem")
	void nomeEEmailNaoServem(String senha) {
		assertThat(problema(senha)).get().asString().contains("primeiras que alguém tentaria");
	}

	@ParameterizedTest
	@ValueSource(strings = { "12345678", "25121990", "11 98765-4321" })
	@DisplayName("Só número (data, telefone) não serve")
	void soNumeroNaoServe(String senha) {
		assertThat(problema(senha)).get().asString().contains("Só número");
	}

	@Test
	@DisplayName("Tamanho: de 8 caracteres até os 72 bytes que o bcrypt lê")
	void tamanho() {
		assertThat(problema("x7#kQ9!")).get().asString().contains("pelo menos 8");
		assertThat(problema("x7#kQ9!m")).isEmpty();
		assertThat(problema("ab c1".repeat(14) + "xy")).as("72 letras").isEmpty();
		assertThat(problema("ab c1".repeat(14) + "xyz")).as("73 letras").get().asString().contains("comprida demais");
		// é ocupa 2 bytes: 37 deles dão 74
		assertThat(problema("\u00e9".repeat(37))).get().asString().contains("comprida demais");
	}

}
