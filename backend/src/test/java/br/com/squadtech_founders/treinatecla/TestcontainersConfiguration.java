package br.com.squadtech_founders.treinatecla;

import org.springframework.boot.test.context.TestConfiguration;
import org.springframework.boot.testcontainers.service.connection.ServiceConnection;
import org.springframework.context.annotation.Bean;
import org.testcontainers.mysql.MySQLContainer;

/**
 * Banco de dados dos testes: um MySQL 8.4 de verdade, num container
 * descartável que o Testcontainers sobe e derruba sozinho.
 *
 * Por que não um banco em memória (H2)? Porque o H2 não tem o collation
 * utf8mb4_0900_bin, que separa o "c" do "ç". Testar no mesmo banco da
 * produção evita teste que passa aqui e quebra lá.
 *
 * O @ServiceConnection faz o Spring Boot ligar a API nesse container (URL,
 * usuário e senha) no lugar do que está no application.properties. O Flyway
 * roda a V1 e a V2 nele, igualzinho ao banco do docker-compose.
 *
 * Para usar num teste: @SpringBootTest + @Import(TestcontainersConfiguration.class).
 * Os testes configurados só com essas duas anotações dividem o mesmo contexto
 * do Spring e, por isso, o mesmo container: o MySQL sobe uma vez só. Uma
 * anotação de configuração a mais (ex.: @AutoConfigureMockMvc) cria outro
 * contexto e sobe outro container.
 *
 * É public porque os testes de cada módulo (curso, conta, treino) ficam em
 * pacotes próprios e também usam esta configuração.
 */
@TestConfiguration(proxyBeanMethods = false)
public class TestcontainersConfiguration {

	/** Mesma imagem do docker-compose.yml. Mudou lá, muda aqui. */
	private static final String IMAGEM_MYSQL = "mysql:8.4";

	@Bean
	@ServiceConnection
	MySQLContainer mysqlContainer() {
		return new MySQLContainer(IMAGEM_MYSQL);
	}

}
