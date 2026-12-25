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
import org.springframework.security.crypto.password.PasswordEncoder;

import br.com.squadtech_founders.treinatecla.compartilhado.erro.PedidoRecusadoException;
import br.com.squadtech_founders.treinatecla.conta.config.LoginPropriedades;
import br.com.squadtech_founders.treinatecla.conta.dto.PedidoCadastroDto;
import br.com.squadtech_founders.treinatecla.conta.dto.PedidoLoginDto;
import br.com.squadtech_founders.treinatecla.conta.entity.Usuario;
import br.com.squadtech_founders.treinatecla.conta.repository.UsuarioRepository;

/**
 * O que não dá para ver de fora pelo HTTP. O resto do login está no
 * AutenticacaoControllerTests, com o banco de verdade.
 */
class LoginServiceTests {

	/** Um banco de mentira, sem nenhuma conta. */
	private static final UsuarioRepository SEM_CONTAS = new UsuarioRepository() {

		@Override
		public Usuario save(Usuario usuario) {
			throw new UnsupportedOperationException();
		}

		@Override
		public Optional<Usuario> findById(Long id) {
			return Optional.empty();
		}

		@Override
		public Optional<Usuario> findByEmail(String email) {
			return Optional.empty();
		}

		@Override
		public boolean existsByEmail(String email) {
			return false;
		}

	};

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
		LoginPropriedades propriedades = new LoginPropriedades(null, null, null, null, 4, Duration.ofMinutes(15), 5, 50,
				50, 40);
		Clock relogio = Clock.systemUTC();
		LoginService service = new LoginService(SEM_CONTAS, null, null, espiao, null,
				new LimiteDeTentativas(relogio, propriedades), propriedades, relogio);

		assertThatThrownBy(() -> service.entrar(new PedidoLoginDto("ninguem@teste.com", "qualquer", true), "10.0.0.1"))
				.isInstanceOf(PedidoRecusadoException.class).hasMessage("E-mail ou senha não batem.");
		assertThat(conferidos).containsExactly("hash de mentira");
	}

	@Test
	@DisplayName("A senha nunca aparece quando um pedido é escrito num log")
	void aSenhaNaoApareceNoLog() {
		assertThat(new PedidoLoginDto("ana@teste.com", "segredo", true).toString()).doesNotContain("segredo");
		assertThat(new PedidoCadastroDto("Ana", "ana@teste.com", "segredo", true, true).toString())
				.doesNotContain("segredo");
	}

}
