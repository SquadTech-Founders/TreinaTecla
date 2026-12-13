package br.com.squadtech_founders.treinatecla.curso.controller;

import static org.assertj.core.api.Assertions.assertThat;

import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.context.annotation.Import;
import org.springframework.core.io.ClassPathResource;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.assertj.MockMvcTester;
import org.springframework.web.context.WebApplicationContext;

import br.com.squadtech_founders.treinatecla.TestcontainersConfiguration;

/**
 * Testa o GET /api/etapas de ponta a ponta: controller → service → mapper →
 * repository → Hibernate → MySQL 8.4 do Testcontainers, com a V1 e a V2.
 * Se a entidade não bater com a tabela, o ddl-auto=validate derruba o teste
 * já na subida.
 *
 * MockMvc: faz a requisição HTTP sem abrir porta de rede, mas o Spring trata
 * como se fosse de verdade (rota, conversão para JSON, código de status).
 * O MockMvcTester é montado a partir do contexto do Spring, e não com
 * {@code @AutoConfigureMockMvc}, para este teste dividir o mesmo contexto (e
 * o mesmo MySQL) com os outros testes. Ver TestcontainersConfiguration.
 */
@SpringBootTest
@Import(TestcontainersConfiguration.class)
class EtapaControllerTests {

	private final MockMvcTester mvc;

	EtapaControllerTests(@Autowired WebApplicationContext contexto) {
		this.mvc = MockMvcTester.from(contexto);
	}

	@Test
	@DisplayName("GET /api/etapas devolve os 5 módulos da V2, na ordem, exatamente no formato do contrato")
	void listaOsModulosNoFormatoDoContrato() {
		assertThat(mvc.get().uri("/api/etapas"))
				.hasStatusOk()
				.hasContentTypeCompatibleWith(MediaType.APPLICATION_JSON)
				.bodyJson()
				// STRICT: mesma ordem dos módulos, mesmos campos e nenhum campo a mais.
				// O contrato fica em src/test/resources/contratos/etapas.json.
				.isStrictlyEqualTo(new ClassPathResource("contratos/etapas.json"));
	}

}
