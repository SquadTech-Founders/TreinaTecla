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
import org.springframework.mail.MailSendException;
import org.springframework.mail.javamail.JavaMailSenderImpl;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;

import br.com.squadtech_founders.treinatecla.compartilhado.DepoisDaResposta;
import br.com.squadtech_founders.treinatecla.compartilhado.email.EmailPropriedades;
import br.com.squadtech_founders.treinatecla.compartilhado.email.EnviadorDeEmail;
import br.com.squadtech_founders.treinatecla.compartilhado.erro.PedidoRecusadoException;
import br.com.squadtech_founders.treinatecla.conta.config.LoginPropriedades;
import br.com.squadtech_founders.treinatecla.conta.dto.PedidoExcluirContaDto;
import br.com.squadtech_founders.treinatecla.conta.entity.Usuario;
import br.com.squadtech_founders.treinatecla.conta.repository.UsuarioRepository;
import jakarta.mail.internet.MimeMessage;

/**
 * O que não dá para ver de fora pelo HTTP. Excluir de verdade está no
 * ContaControllerTests, com o banco.
 */
class ContaServiceTests {

	private static final String SENHA = "o gato comeu a pipoca";

	/** O que foi feito no banco e no correio, na ordem. */
	private final List<String> feito = new ArrayList<>();

	private ContaService service(int contasExcluidas) {
		PasswordEncoder codificador = new BCryptPasswordEncoder(4);
		Usuario ana = new Usuario("Ana", "ana@teste.com", codificador.encode(SENHA));
		UsuarioRepository usuarios = Duble.de(UsuarioRepository.class, (metodo, argumentos) -> {
			feito.add(metodo);
			return switch (metodo) {
				case "findById" -> Optional.of(ana);
				case "excluirSeSenhaForEsta" -> contasExcluidas;
				default -> Duble.inesperado(metodo);
			};
		});
		EmailPropriedades email = new EmailPropriedades("TreinaTecla <nao-responda@teste.com>", "http://app.teste");
		JavaMailSenderImpl foraDoAr = new JavaMailSenderImpl() {

			@Override
			protected void doSend(MimeMessage[] mensagens, Object[] originais) {
				feito.add("mandar");
				throw new MailSendException("servidor de e-mail fora do ar");
			}

		};
		LoginPropriedades login = new LoginPropriedades(null, null, null, null, 4, Duration.ofMinutes(15), 5, 50, 50);
		return new ContaService(usuarios, codificador, new LimiteDeTentativas(Clock.systemUTC(), login), login,
				new EnviadorDeEmail(foraDoAr, email), new DepoisDaResposta(new SyncTaskExecutor()), email);
	}

	@Test
	@DisplayName("Exclui primeiro e avisa depois. Servidor de e-mail fora do ar não atrapalha")
	void excluiEDepoisAvisa() {
		service(1).excluir(7, SENHA);

		assertThat(feito).containsExactly("findById", "excluirSeSenhaForEsta", "mandar");
	}

	@Test
	@DisplayName("Trocaram a senha enquanto esta era conferida: a conta fica, e ninguém recebe aviso")
	void aSenhaMudouNoMeio() {
		ContaService service = service(0);

		assertThatThrownBy(() -> service.excluir(7, SENHA)).isInstanceOfSatisfying(PedidoRecusadoException.class,
				erro -> assertThat(erro.getCampos()).containsOnlyKeys("senha"));
		assertThat(feito).doesNotContain("mandar");
	}

	@Test
	@DisplayName("A senha nunca aparece quando o pedido é escrito num log")
	void aSenhaNaoApareceNoLog() {
		assertThat(new PedidoExcluirContaDto("senha secreta").toString()).doesNotContain("secreta");
	}

}
