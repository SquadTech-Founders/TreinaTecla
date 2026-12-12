package br.com.squadtech_founders.treinatecla;

import org.junit.jupiter.api.Test;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.context.annotation.Import;

/**
 * Teste de fumaça: sobe a aplicação inteira.
 * Se faltar uma configuração ou uma dependência quebrar, ele falha aqui.
 * Desde a H02 a aplicação precisa de banco para subir, então o teste usa o
 * MySQL descartável do Testcontainers (precisa do Docker aberto).
 */
@SpringBootTest
@Import(TestcontainersConfiguration.class)
class TreinaTeclaApplicationTests {

	@Test
	void contextLoads() {
	}

}
