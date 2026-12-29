package br.com.squadtech_founders.treinatecla.conta.service;

import static org.assertj.core.api.Assertions.assertThat;

import java.time.Clock;
import java.time.Duration;
import java.util.ArrayList;
import java.util.List;

import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvSource;
import org.springframework.core.task.SyncTaskExecutor;
import org.springframework.core.task.TaskExecutor;
import org.springframework.mail.MailSendException;
import org.springframework.mail.javamail.JavaMailSenderImpl;

import br.com.squadtech_founders.treinatecla.compartilhado.DepoisDaResposta;
import br.com.squadtech_founders.treinatecla.compartilhado.email.EmailPropriedades;
import br.com.squadtech_founders.treinatecla.compartilhado.email.EnviadorDeEmail;
import br.com.squadtech_founders.treinatecla.conta.config.CadastroPropriedades;
import br.com.squadtech_founders.treinatecla.conta.config.LoginPropriedades;
import br.com.squadtech_founders.treinatecla.conta.config.TermosPropriedades;
import br.com.squadtech_founders.treinatecla.conta.dto.PedidoContaNovaDto;
import br.com.squadtech_founders.treinatecla.conta.repository.CadastroPendenteRepository;
import br.com.squadtech_founders.treinatecla.conta.repository.UsuarioRepository;
import jakarta.mail.internet.MimeMessage;

/**
 * O que não dá para ver de fora pelo HTTP. O caminho inteiro está no
 * CadastroControllerTests, com o banco de verdade.
 */
class CadastroServiceTests {

	/** O que foi feito no banco e no correio, na ordem. */
	private final List<String> feito = new ArrayList<>();

	/** Só a Ana tem conta. */
	private final UsuarioRepository usuarios = Duble.de(UsuarioRepository.class, (metodo, argumentos) -> {
		feito.add(metodo);
		return argumentos[0].equals("ana@teste.com");
	});

	private final CadastroPendenteRepository pendentes = Duble.de(CadastroPendenteRepository.class,
			(metodo, argumentos) -> {
				feito.add(metodo);
				return metodo.equals("apagarVencidos") ? 0 : null;
			});

	private CadastroService service(TaskExecutor fila) {
		Clock relogio = Clock.systemUTC();
		EmailPropriedades email = new EmailPropriedades("TreinaTecla <nao-responda@teste.com>", "http://app.teste");
		JavaMailSenderImpl foraDoAr = new JavaMailSenderImpl() {

			@Override
			protected void doSend(MimeMessage[] mensagens, Object[] originais) {
				feito.add("mandar");
				throw new MailSendException("servidor de e-mail fora do ar");
			}

		};
		LimiteDeTentativas limite = new LimiteDeTentativas(relogio, new LoginPropriedades(
				null, null, null, null, 4, Duration.ofMinutes(15), 0, 0, 0));
		return new CadastroService(usuarios, pendentes, null, null, limite, new EnviadorDeEmail(foraDoAr, email),
				new DepoisDaResposta(fila), null, new CadastroPropriedades(Duration.ofHours(24), 5, 40),
				new TermosPropriedades("2026-12-29"), email, relogio);
	}

	@Test
	@DisplayName("A resposta sai antes de olhar se o e-mail tem conta: nem o tempo dela entrega")
	void aRespostaNaoEsperaNada() {
		List<Runnable> fila = new ArrayList<>(); // guarda as tarefas em vez de rodar
		CadastroService service = service(fila::add);

		var comConta = service.pedirLink("ana@teste.com", "10.0.0.1");
		var semConta = service.pedirLink("ninguem@teste.com", "10.0.0.1");

		assertThat(comConta).isEqualTo(semConta);
		assertThat(feito).as("nada de banco nem de e-mail antes da resposta").isEmpty();

		fila.forEach(Runnable::run);
		assertThat(feito).containsExactly(
				"existsByEmail", "mandar", "apagarVencidos",
				"existsByEmail", "guardar", "mandar", "apagarVencidos");
	}

	@Test
	@DisplayName("Servidor de e-mail fora do ar: fica no log, e a pessoa recebe a resposta de sempre")
	void emailForaDoArNaoQuebraAResposta() {
		assertThat(service(new SyncTaskExecutor()).pedirLink("ninguem@teste.com", "10.0.0.1").validadeEmMinutos())
				.isEqualTo(24 * 60);
		assertThat(feito).as("a faxina roda mesmo assim").endsWith("mandar", "apagarVencidos");
	}

	@Test
	@DisplayName("O código do link e a senha nunca aparecem quando um pedido é escrito num log")
	void oCodigoNaoApareceNoLog() {
		assertThat(new PedidoContaNovaDto("segredo", "Ana", "senha secreta", true, "2026-12-29").toString())
				.doesNotContain("segredo").doesNotContain("secreta");
	}

	@ParameterizedTest
	@CsvSource({ "PT24H, 24 horas", "PT1H, 1 hora", "PT30M, 30 minutos", "PT1M, 1 minuto", "PT90M, 90 minutos" })
	@DisplayName("O prazo sai escrito como a gente fala")
	void prazoPorExtenso(Duration prazo, String texto) {
		assertThat(Prazo.porExtenso(prazo)).isEqualTo(texto);
	}

}
