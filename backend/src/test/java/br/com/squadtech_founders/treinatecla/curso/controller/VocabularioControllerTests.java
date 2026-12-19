package br.com.squadtech_founders.treinatecla.curso.controller;

import static org.assertj.core.api.Assertions.assertThat;

import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.context.annotation.Import;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.test.web.servlet.assertj.MockMvcTester;
import org.springframework.web.context.WebApplicationContext;

import br.com.squadtech_founders.treinatecla.TestcontainersConfiguration;
import br.com.squadtech_founders.treinatecla.curso.dto.PalavraDto;
import br.com.squadtech_founders.treinatecla.curso.dto.VocabularioDto;
import br.com.squadtech_founders.treinatecla.curso.service.VocabularioService;

/**
 * Testa o GET /api/vocabulario de ponta a ponta, no MySQL 8.4 do
 * Testcontainers, com o vocabulário de verdade (a R__vocabulario.sql).
 *
 * Mesmo jeito do EtapaControllerTests: o MockMvcTester sai do contexto do
 * Spring, para dividir o mesmo MySQL com os outros testes.
 *
 * A compressão gzip não aparece aqui: quem comprime é o Tomcat, e o MockMvc
 * não passa por ele. Ela é conferida à mão no README ("Como testar").
 */
@SpringBootTest
@Import(TestcontainersConfiguration.class)
class VocabularioControllerTests {

	private final MockMvcTester mvc;

	@Autowired
	private VocabularioService vocabularioService;

	@Autowired
	private JdbcTemplate jdbc;

	VocabularioControllerTests(@Autowired WebApplicationContext contexto) {
		this.mvc = MockMvcTester.from(contexto);
	}

	@Test
	@DisplayName("GET /api/vocabulario devolve todas as palavras ativas, com versão, máscara e Zipf, da mais comum para a menos comum")
	void devolveOVocabularioInteiro() {
		Integer ativas = jdbc.queryForObject("SELECT COUNT(*) FROM palavra WHERE ativa", Integer.class);
		VocabularioDto vocabulario = vocabularioService.vocabulario();
		PalavraDto primeira = vocabulario.palavras().get(0);

		var json = assertThat(mvc.get().uri("/api/vocabulario"))
				.hasStatusOk()
				.hasContentTypeCompatibleWith(MediaType.APPLICATION_JSON)
				.bodyJson();

		json.extractingPath("$.versao").isEqualTo(vocabulario.versao());
		json.extractingPath("$.total").isEqualTo(ativas);
		json.extractingPath("$.palavras").asArray().hasSize(ativas);
		// "de" é a palavra mais comum do português (as de uma letra só ficam de fora)
		json.extractingPath("$.palavras[0].texto").isEqualTo("de");
		// d (bit 3) + e (bit 4) = 8 + 16
		json.extractingPath("$.palavras[0].mascara").isEqualTo(24);
		json.extractingPath("$.palavras[0].zipf").isEqualTo(primeira.zipf());
		assertThat(primeira.zipf()).as("Zipf da palavra mais comum").isGreaterThan(7.0);
	}

	@Test
	@DisplayName("A resposta leva a versão no ETag (fraco) e pede para o navegador conferir antes de usar a cópia")
	void mandaOEtagEOCacheControl() {
		String versao = vocabularioService.vocabulario().versao();

		assertThat(mvc.get().uri("/api/vocabulario"))
				.hasStatusOk()
				.hasHeader("ETag", "W/\"" + versao + "\"")
				.hasHeader("Cache-Control", "no-cache");
	}

	@Test
	@DisplayName("Navegador que já tem esta versão recebe 304, sem corpo: nada de baixar 1,3 MB de novo")
	void mesmaVersaoRecebe304() {
		String etag = "W/\"" + vocabularioService.vocabulario().versao() + "\"";

		assertThat(mvc.get().uri("/api/vocabulario").header("If-None-Match", etag))
				.hasStatus(HttpStatus.NOT_MODIFIED)
				.hasHeader("ETag", etag)
				.body().isEmpty();
	}

	@Test
	@DisplayName("Navegador com uma versão velha recebe o vocabulário novo inteiro")
	void versaoVelhaRecebeOVocabularioNovo() {
		VocabularioDto vocabulario = vocabularioService.vocabulario();

		assertThat(mvc.get().uri("/api/vocabulario").header("If-None-Match", "W/\"versao-velha\""))
				.hasStatusOk()
				.bodyJson()
				.extractingPath("$.total").isEqualTo(vocabulario.total());
	}

}
