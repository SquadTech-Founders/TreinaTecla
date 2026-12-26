package br.com.squadtech_founders.treinatecla.conta.service;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import java.time.Clock;
import java.time.Duration;
import java.util.ArrayList;
import java.util.List;
import java.util.Optional;

import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.core.task.SyncTaskExecutor;
import org.springframework.core.task.TaskExecutor;
import org.springframework.mail.MailSendException;
import org.springframework.mail.javamail.JavaMailSenderImpl;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.test.util.ReflectionTestUtils;
import org.springframework.transaction.support.TransactionOperations;

import br.com.squadtech_founders.treinatecla.compartilhado.DepoisDaResposta;
import br.com.squadtech_founders.treinatecla.compartilhado.email.EmailPropriedades;
import br.com.squadtech_founders.treinatecla.compartilhado.email.EnviadorDeEmail;
import br.com.squadtech_founders.treinatecla.compartilhado.erro.PedidoRecusadoException;
import br.com.squadtech_founders.treinatecla.conta.config.LoginPropriedades;
import br.com.squadtech_founders.treinatecla.conta.config.SenhaPropriedades;
import br.com.squadtech_founders.treinatecla.conta.dto.CodigoDoLinkDto;
import br.com.squadtech_founders.treinatecla.conta.dto.PedidoMudarSenhaDto;
import br.com.squadtech_founders.treinatecla.conta.dto.PedidoNovaSenhaDto;
import br.com.squadtech_founders.treinatecla.conta.entity.Usuario;
import br.com.squadtech_founders.treinatecla.conta.repository.LoginAbertoRepository;
import br.com.squadtech_founders.treinatecla.conta.repository.PedidoDeSenhaRepository;
import br.com.squadtech_founders.treinatecla.conta.repository.UsuarioRepository;
import jakarta.mail.internet.MimeMessage;

/**
 * O que não dá para ver de fora pelo HTTP. O caminho inteiro está no
 * SenhaControllerTests, com o banco de verdade.
 */
class SenhaServiceTests {

	/** O que foi feito no banco e no correio, na ordem. */
	private final List<String> feito = new ArrayList<>();

	private final UsuarioRepository usuarios = Duble.de(UsuarioRepository.class, (metodo, argumentos) -> {
		feito.add(metodo);
		return argumentos[0].equals("ana@teste.com") ? Optional.of(ana()) : Optional.empty();
	});

	private final PedidoDeSenhaRepository pedidos = Duble.de(PedidoDeSenhaRepository.class,
			(metodo, argumentos) -> {
				feito.add(metodo);
				return null;
			});

	private static Usuario ana() {
		Usuario ana = new Usuario("Ana", "ana@teste.com", "hash");
		ReflectionTestUtils.setField(ana, "id", 7L); // quem dá o id é o banco, e aqui não tem banco
		return ana;
	}

	private SenhaService service(TaskExecutor fila) {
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
		return new SenhaService(usuarios, pedidos, null, null, null, limite, new EnviadorDeEmail(foraDoAr, email),
				new DepoisDaResposta(fila), null, new SenhaPropriedades(Duration.ofMinutes(30), 5, 30), null, email, relogio);
	}

	@Test
	@DisplayName("A resposta sai antes de olhar se o e-mail tem conta: nem o tempo dela entrega")
	void aRespostaNaoEsperaNada() {
		List<Runnable> fila = new ArrayList<>(); // guarda as tarefas em vez de rodar
		SenhaService service = service(fila::add);

		var comConta = service.pedirLink("ana@teste.com", "10.0.0.1");
		var semConta = service.pedirLink("ninguem@teste.com", "10.0.0.1");

		assertThat(comConta).isEqualTo(semConta);
		assertThat(feito).as("nada de banco nem de e-mail antes da resposta").isEmpty();

		fila.forEach(Runnable::run);
		assertThat(feito).containsExactly("findByEmail", "guardar", "mandar", "findByEmail");
	}

	@Test
	@DisplayName("Servidor de e-mail fora do ar: fica no log, e a pessoa recebe a resposta de sempre")
	void emailForaDoArNaoQuebraAResposta() {
		assertThat(service(new SyncTaskExecutor()).pedirLink("ana@teste.com", "10.0.0.1").validadeEmMinutos())
				.isEqualTo(30);
		assertThat(feito).endsWith("mandar");
	}

	@Test
	@DisplayName("Trocaram a senha pelo link enquanto a atual era conferida: vale a do link, e nenhum login cai")
	void aSenhaMudouNoMeio() {
		PasswordEncoder codificador = new BCryptPasswordEncoder(4);
		Usuario ana = new Usuario("Ana", "ana@teste.com", codificador.encode("a senha antiga"));
		UsuarioRepository contas = Duble.de(UsuarioRepository.class, (metodo, argumentos) -> switch (metodo) {
			case "findById" -> Optional.of(ana);
			case "trocarSenhaSeForEsta" -> 0; // no banco já é outra
			default -> Duble.inesperado(metodo);
		});
		// Nenhum método combinado: mexer nos logins estoura
		LoginAbertoRepository logins = Duble.de(LoginAbertoRepository.class,
				(metodo, argumentos) -> Duble.inesperado(metodo));
		Clock relogio = Clock.systemUTC();
		LoginPropriedades login = new LoginPropriedades(null, null, null, null, 4, Duration.ofMinutes(15), 5, 50, 50);
		SenhaService service = new SenhaService(contas, null, logins, null, codificador,
				new LimiteDeTentativas(relogio, login), null, null, TransactionOperations.withoutTransaction(), null, login,
				new EmailPropriedades(null, null), relogio);

		assertThatThrownBy(() -> service.mudar(7, new PedidoMudarSenhaDto("a senha antiga", "a casa amarela caiu"),
				"10.0.0.1", true))
				.isInstanceOfSatisfying(PedidoRecusadoException.class,
						erro -> assertThat(erro.getCampos()).containsOnlyKeys("senhaAtual"));
	}

	@Test
	@DisplayName("O código do link e a senha nunca aparecem quando um pedido é escrito num log")
	void oCodigoNaoApareceNoLog() {
		assertThat(new CodigoDoLinkDto("segredo").toString()).doesNotContain("segredo");
		assertThat(new PedidoNovaSenhaDto("segredo", "senha secreta").toString())
				.doesNotContain("segredo").doesNotContain("secreta");
		assertThat(new PedidoMudarSenhaDto("senha antiga", "senha secreta").toString())
				.doesNotContain("antiga").doesNotContain("secreta");
	}

}
