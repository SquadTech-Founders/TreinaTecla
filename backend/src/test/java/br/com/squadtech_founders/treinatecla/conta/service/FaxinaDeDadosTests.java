package br.com.squadtech_founders.treinatecla.conta.service;

import static org.assertj.core.api.Assertions.assertThat;

import java.time.LocalDateTime;
import java.time.ZoneOffset;
import java.util.List;

import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.context.annotation.Import;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.scheduling.config.FixedDelayTask;
import org.springframework.scheduling.config.ScheduledTaskHolder;

import br.com.squadtech_founders.treinatecla.TestcontainersConfiguration;

/**
 * A política de privacidade promete que o e-mail de quem não terminou o cadastro
 * some sozinho. Aqui ninguém pede conta nenhuma: só a faxina roda.
 */
@SpringBootTest
@Import(TestcontainersConfiguration.class)
class FaxinaDeDadosTests {

	private final LocalDateTime agora = LocalDateTime.now(ZoneOffset.UTC);

	@Autowired
	private FaxinaDeDados faxina;

	@Autowired
	private JdbcTemplate jdbc;

	@Autowired
	private ScheduledTaskHolder agenda;

	@AfterEach
	void limpa() {
		jdbc.update("DELETE FROM usuario");
		jdbc.update("DELETE FROM cadastro_pendente");
	}

	private long contaDe(String nome) {
		String email = nome + "@faxina.com";
		jdbc.update("INSERT INTO usuario (nome, email, senha_hash) VALUES (?, ?, 'hash-de-teste')", nome, email);
		return jdbc.queryForObject("SELECT id FROM usuario WHERE email = ?", Long.class, email);
	}

	@Test
	@DisplayName("Apaga o que venceu e deixa o que ainda vale, nas três tabelas. As contas continuam")
	void apagaSoOQueVenceu() {
		for (String nome : List.of("venceu", "vale")) {
			LocalDateTime expira = nome.equals("vale") ? agora.plusHours(1) : agora.minusMinutes(1);
			long conta = contaDe(nome);
			jdbc.update("INSERT INTO cadastro_pendente (email, codigo_hash, expira_em) VALUES (?, ?, ?)",
					nome + "@pendente.com", "cadastro-" + nome, expira);
			jdbc.update("INSERT INTO pedido_senha (usuario_id, codigo_hash, expira_em) VALUES (?, ?, ?)",
					conta, "senha-" + nome, expira);
			jdbc.update("""
					INSERT INTO login_aberto (usuario_id, codigo_hash, trocado_em, expira_em, continuar_conectado)
					VALUES (?, ?, ?, ?, TRUE)
					""", conta, "login-" + nome, agora.minusDays(1), expira);
		}

		faxina.limpar();

		assertThat(jdbc.queryForList("""
				SELECT codigo_hash FROM cadastro_pendente
				UNION ALL SELECT codigo_hash FROM pedido_senha
				UNION ALL SELECT codigo_hash FROM login_aberto
				""", String.class)).containsExactlyInAnyOrder("cadastro-vale", "senha-vale", "login-vale");
		assertThat(jdbc.queryForObject("SELECT COUNT(*) FROM usuario", Integer.class)).isEqualTo(2);
	}

	@Test
	@DisplayName("Ela está agendada, e de hora em hora: é o prazo que a política de privacidade promete")
	void estaAgendada() {
		assertThat(agenda.getScheduledTasks()).extracting(tarefa -> tarefa.getTask())
				.filteredOn(FixedDelayTask.class::isInstance)
				.extracting(tarefa -> ((FixedDelayTask) tarefa).getIntervalDuration().toHours())
				.containsExactly(1L);
	}

}
