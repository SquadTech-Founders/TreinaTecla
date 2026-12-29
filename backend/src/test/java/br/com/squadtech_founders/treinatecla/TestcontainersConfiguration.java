package br.com.squadtech_founders.treinatecla;

import org.springframework.boot.test.context.TestConfiguration;
import org.springframework.boot.testcontainers.service.connection.ServiceConnection;
import org.springframework.context.annotation.Bean;
import org.springframework.core.task.SyncTaskExecutor;
import org.springframework.core.task.TaskExecutor;
import org.testcontainers.mysql.MySQLContainer;

/**
 * O que os testes trocam na API: o banco, o servidor de e-mail e a fila.
 *
 * O banco é um MySQL 8.4 de verdade, num container descartável que o
 * Testcontainers sobe e derruba sozinho.
 *
 * Por que não um banco em memória (H2)? Porque o H2 não tem o collation
 * utf8mb4_0900_bin, que separa o "c" do "ç". Testar no mesmo banco da
 * produção evita teste que passa aqui e quebra lá.
 *
 * O @ServiceConnection faz o Spring Boot ligar a API nesse container (URL,
 * usuário e senha) no lugar do que está no application.properties. O Flyway
 * roda as migrações nele, igualzinho ao banco do docker-compose.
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

	/** Nenhum teste manda e-mail de verdade: tudo cai aqui, para o teste ler. */
	@Bean
	CaixaDeEntrada caixaDeEntrada() {
		return new CaixaDeEntrada();
	}

	/**
	 * Na API, os e-mails saem numa fila, depois da resposta. Nos testes, a fila roda
	 * na hora: quando a resposta volta, o e-mail já está na caixa, sem precisar
	 * esperar. Que a resposta não depende da fila, quem prova é o SenhaServiceTests.
	 *
	 * O nome é o da fila padrão do Spring Boot, que o DepoisDaResposta pede.
	 */
	@Bean
	TaskExecutor applicationTaskExecutor() {
		return new SyncTaskExecutor();
	}

}
