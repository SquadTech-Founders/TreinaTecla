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
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.security.oauth2.jwt.JwtEncoder;
import org.springframework.test.util.ReflectionTestUtils;

import br.com.squadtech_founders.treinatecla.compartilhado.erro.PedidoRecusadoException;
import br.com.squadtech_founders.treinatecla.conta.config.LoginPropriedades;
import br.com.squadtech_founders.treinatecla.conta.dto.PedidoCadastroDto;
import br.com.squadtech_founders.treinatecla.conta.dto.PedidoLoginDto;
import br.com.squadtech_founders.treinatecla.conta.entity.Usuario;
import br.com.squadtech_founders.treinatecla.conta.repository.LoginAbertoRepository;
import br.com.squadtech_founders.treinatecla.conta.repository.UsuarioRepository;

/**
 * O que não dá para ver de fora pelo HTTP. O resto do login está no
 * AutenticacaoControllerTests, com o banco de verdade.
 */
class LoginServiceTests {

	private static final LoginPropriedades PROPRIEDADES = new LoginPropriedades(Duration.ofMinutes(15),
			Duration.ofDays(30), Duration.ofHours(12), Duration.ofSeconds(30), 4, Duration.ofMinutes(15), 5, 50, 50, 40);

	private static final Clock RELOGIO = Clock.systemUTC();

	/** Um banco de mentira, sem nenhuma conta. */
	private static final UsuarioRepository SEM_CONTAS = Duble.de(UsuarioRepository.class,
			(metodo, argumentos) -> metodo.equals("findByEmail") ? Optional.empty() : Duble.inesperado(metodo));

	private static LoginService service(UsuarioRepository usuarios, LoginAbertoRepository logins,
			PasswordEncoder codificador) {
		JwtEncoder tokens = pedido -> Jwt.withTokenValue("token").header("alg", "teste").subject("7").build();
		return new LoginService(usuarios, logins, null, codificador,
				new GeradorDeToken(tokens, RELOGIO, PROPRIEDADES), new LimiteDeTentativas(RELOGIO, PROPRIEDADES),
				PROPRIEDADES, RELOGIO);
	}

	@Test
	@DisplayName("E-mail sem conta: confere uma senha do mesmo jeito, para levar o mesmo tempo")
	void semContaTambemConfereUmaSenha() {
		List<String> conferidos = new ArrayList<>();
		PasswordEncoder espiao = new PasswordEncoder() {

			@Override
			public String encode(CharSequence senha) {
				return "hash de mentira";
			}

			@Override
			public boolean matches(CharSequence senha, String hash) {
				conferidos.add(hash);
				return true; // nem acertando a senha de mentira dá para entrar
			}

		};
		LoginService service = service(SEM_CONTAS, null, espiao);

		assertThatThrownBy(() -> service.entrar(new PedidoLoginDto("ninguem@teste.com", "qualquer", true), "10.0.0.1"))
				.isInstanceOf(PedidoRecusadoException.class).hasMessage("E-mail ou senha não batem.");
		assertThat(conferidos).containsExactly("hash de mentira");
	}

	@Test
	@DisplayName("Trocaram a senha enquanto a antiga era conferida: o login que acabou de abrir cai")
	void aSenhaMudouNoMeioDoLogin() {
		PasswordEncoder codificador = new BCryptPasswordEncoder(4);
		Usuario antes = new Usuario("Ana", "ana@teste.com", codificador.encode("a senha antiga"));
		ReflectionTestUtils.setField(antes, "id", 7L); // quem dá o id é o banco, e aqui não tem banco
		Usuario depois = new Usuario("Ana", "ana@teste.com", codificador.encode("a senha nova"));
		UsuarioRepository usuarios = Duble.de(UsuarioRepository.class, (metodo, argumentos) -> switch (metodo) {
			case "findByEmail" -> Optional.of(antes);
			case "findById" -> Optional.of(depois);
			default -> Duble.inesperado(metodo);
		});
		List<String> abertos = new ArrayList<>();
		LoginAbertoRepository logins = Duble.de(LoginAbertoRepository.class, (metodo, argumentos) -> switch (metodo) {
			case "apagarVencidos" -> 0;
			case "save" -> {
				abertos.add((String) ReflectionTestUtils.getField(argumentos[0], "codigoHash"));
				yield argumentos[0];
			}
			case "encerrar" -> abertos.remove(argumentos[0]) ? 1 : 0;
			default -> Duble.inesperado(metodo);
		});
		LoginService service = service(usuarios, logins, codificador);

		assertThatThrownBy(() -> service.entrar(new PedidoLoginDto("ana@teste.com", "a senha antiga", true), "10.0.0.1"))
				.isInstanceOf(PedidoRecusadoException.class).hasMessage("E-mail ou senha não batem.");
		assertThat(abertos).isEmpty();
	}

	@Test
	@DisplayName("A senha nunca aparece quando um pedido é escrito num log")
	void aSenhaNaoApareceNoLog() {
		assertThat(new PedidoLoginDto("ana@teste.com", "segredo", true).toString()).doesNotContain("segredo");
		assertThat(new PedidoCadastroDto("Ana", "ana@teste.com", "segredo", true, true).toString())
				.doesNotContain("segredo");
	}

}
