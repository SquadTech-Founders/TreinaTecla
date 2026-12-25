package br.com.squadtech_founders.treinatecla.conta.controller;

import static br.com.squadtech_founders.treinatecla.conta.ApiComLogin.SENHA;
import static br.com.squadtech_founders.treinatecla.conta.ApiComLogin.cookieDe;
import static br.com.squadtech_founders.treinatecla.conta.ApiComLogin.corpoDe;
import static br.com.squadtech_founders.treinatecla.conta.ApiComLogin.tokenDe;
import static org.assertj.core.api.Assertions.assertThat;

import java.util.List;
import java.util.Map;
import java.util.concurrent.Callable;
import java.util.concurrent.CountDownLatch;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.Future;

import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Nested;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.context.annotation.Import;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.test.web.servlet.assertj.MvcTestResult;
import org.springframework.web.context.WebApplicationContext;

import br.com.squadtech_founders.treinatecla.TestcontainersConfiguration;
import br.com.squadtech_founders.treinatecla.conta.ApiComLogin;
import jakarta.servlet.http.Cookie;

/**
 * O login de ponta a ponta: filtros de segurança → controller →
 * service → MySQL 8.4 do Testcontainers.
 *
 * Sem {@code @Transactional}: aqui importa o que cada pedido grava de verdade
 * (e o que ele desfaz), e dois pedidos ao mesmo tempo precisam se enxergar. Em
 * vez do rollback, cada teste apaga as contas que criou. Criar a conta está no
 * CadastroControllerTests.
 */
@SpringBootTest
@Import(TestcontainersConfiguration.class)
class AutenticacaoControllerTests {

	private static final int TRINTA_DIAS = 30 * 24 * 60 * 60;

	private final String ana = ApiComLogin.emailNovo("ana");

	private final ApiComLogin api;

	private final JdbcTemplate jdbc;

	AutenticacaoControllerTests(@Autowired WebApplicationContext contexto, @Autowired JdbcTemplate jdbc) {
		this.api = ApiComLogin.montar(contexto);
		this.jdbc = jdbc;
	}

	@AfterEach
	void apagaAsContas() {
		jdbc.update("DELETE FROM usuario"); // os logins abertos vão junto (ON DELETE CASCADE)
	}

	private int quantos(String tabela) {
		return jdbc.queryForObject("SELECT COUNT(*) FROM " + tabela, Integer.class);
	}

	/** Roda a mesma tarefa em duas threads, soltando as duas no mesmo instante. */
	private static <T> List<T> duasVezesJuntas(Callable<T> tarefa) throws Exception {
		CountDownLatch largada = new CountDownLatch(1);
		Callable<T> esperaELarga = () -> {
			largada.await();
			return tarefa.call();
		};
		try (ExecutorService threads = Executors.newFixedThreadPool(2)) {
			Future<T> uma = threads.submit(esperaELarga);
			Future<T> outra = threads.submit(esperaELarga);
			largada.countDown();
			return List.of(uma.get(), outra.get());
		}
	}

	@Nested
	@DisplayName("Entrar")
	class Entrar {

		@Test
		@DisplayName("E-mail e senha certos: entra")
		void entraComASenhaCerta() {
			api.cadastrar("Ana", ana);

			assertThat(api.entrar(ana, SENHA)).hasStatusOk().bodyJson()
					.extractingPath("$.usuario.nome").isEqualTo("Ana");
		}

		@Test
		@DisplayName("Senha errada e e-mail sem conta recebem exatamente a mesma resposta")
		void naoEntregaSeOEmailTemConta() {
			api.cadastrar("Ana", ana);

			MvcTestResult senhaErrada = api.entrar(ana, "essa nao e a senha");
			MvcTestResult semConta = api.entrar("ninguem@teste.com", "essa nao e a senha");

			assertThat(senhaErrada).hasStatus(HttpStatus.UNAUTHORIZED).bodyJson()
					.extractingPath("$.detail").isEqualTo("E-mail ou senha não batem.");
			assertThat(semConta).hasStatus(HttpStatus.UNAUTHORIZED);
			assertThat(corpoDe(semConta)).isEqualTo(corpoDe(senhaErrada));
			assertThat(cookieDe(senhaErrada)).isNull();
		}

		@Test
		@DisplayName("5 erros na mesma conta: a sexta tentativa espera, até com a senha certa")
		void travaDepoisDeCincoErros() {
			api.cadastrar("Ana", ana);
			String bia = ApiComLogin.emailNovo("bia");
			api.cadastrar("Bia", bia);
			for (int i = 0; i < 5; i++) {
				assertThat(api.entrar(ana, "chute numero " + i)).hasStatus(HttpStatus.UNAUTHORIZED);
			}

			MvcTestResult sexta = api.entrar(ana, SENHA);
			assertThat(sexta).hasStatus(HttpStatus.TOO_MANY_REQUESTS).containsHeader("Retry-After").bodyJson()
					.extractingPath("$.detail").isEqualTo("Muitas tentativas seguidas. Espera 15 minutos e tenta de novo.");

			// Só ela, e só nesta rede: a colega do lado e o celular em casa continuam entrando
			assertThat(api.entrar(bia, SENHA)).hasStatusOk();
			assertThat(api.deOutraRede().entrar(ana, SENHA)).hasStatusOk();
		}

		@Test
		@DisplayName("O limite também vale para e-mail sem conta: travar não entrega nada")
		void travaIgualSemConta() {
			for (int i = 0; i < 5; i++) {
				api.entrar("ninguem@teste.com", "chute numero " + i);
			}
			assertThat(api.entrar("ninguem@teste.com", "mais um chute")).hasStatus(HttpStatus.TOO_MANY_REQUESTS);
		}

		@Test
		@DisplayName("Quem acerta zera a conta dos próprios erros")
		void acertarZeraOsErros() {
			api.cadastrar("Ana", ana);
			for (int rodada = 0; rodada < 3; rodada++) {
				for (int i = 0; i < 4; i++) {
					api.entrar(ana, "chute numero " + i);
				}
				assertThat(api.entrar(ana, SENHA)).hasStatusOk();
			}
		}

		@Test
		@DisplayName("\"Continuar conectado\" marcado: cookie de 30 dias. Desmarcado: some ao fechar o navegador")
		void continuarConectadoMudaOCookie() {
			api.cadastrar("Ana", ana);

			Cookie marcado = cookieDe(api.entrar(ana, SENHA, true));
			Cookie desmarcado = cookieDe(api.entrar(ana, SENHA, false));

			assertThat(marcado.getMaxAge()).isEqualTo(TRINTA_DIAS);
			assertThat(desmarcado.getMaxAge()).as("sem prazo = cookie de sessão").isEqualTo(-1);
			// O servidor também tem um prazo, para o navegador que reabre as abas de ontem
			Integer horas = jdbc.queryForObject("""
					SELECT TIMESTAMPDIFF(HOUR, trocado_em, expira_em) FROM login_aberto WHERE NOT continuar_conectado
					""", Integer.class);
			assertThat(horas).isEqualTo(12);
		}

		@Test
		@DisplayName("Entrar de novo no mesmo navegador encerra o login que estava aberto nele")
		void entrarDeNovoEncerraOAnterior() {
			Cookie antigo = cookieDe(api.cadastrar("Ana", ana));

			api.post("/api/auth/login", """
					{"email": "%s", "senha": "%s", "continuarConectado": true}
					""".formatted(ana, SENHA), antigo);

			assertThat(quantos("login_aberto")).isEqualTo(1);
			assertThat(api.renovar(antigo)).hasStatus(HttpStatus.UNAUTHORIZED);
		}

		@Test
		@DisplayName("JSON quebrado: 400 em português, sem contar como o servidor é por dentro")
		void jsonQuebrado() {
			MvcTestResult resposta = api.post("/api/auth/login", "{isso nao e json");

			assertThat(resposta).hasStatus(HttpStatus.BAD_REQUEST).bodyJson()
					.extractingPath("$.detail").isEqualTo("Não deu pra entender o pedido.");
			assertThat(corpoDe(resposta)).doesNotContain("jackson").doesNotContain("squadtech");
		}

	}

	@Nested
	@DisplayName("Renovar o acesso")
	class Renovar {

		@Test
		@DisplayName("Troca o código do cookie e entrega outro token, sem esticar os 30 dias")
		void trocaOCodigoSemEsticarOPrazo() {
			Cookie primeiro = cookieDe(api.cadastrar("Ana", ana));
			jdbc.update("UPDATE login_aberto SET expira_em = expira_em - INTERVAL 10 DAY");

			MvcTestResult resposta = api.renovar(primeiro);

			assertThat(resposta).hasStatusOk().bodyJson().extractingPath("$.usuario.nome").isEqualTo("Ana");
			assertThat(api.eu(tokenDe(resposta))).hasStatusOk();
			Cookie segundo = cookieDe(resposta);
			assertThat(segundo.getValue()).isNotEqualTo(primeiro.getValue());
			assertThat(segundo.getMaxAge()).as("faltavam 20 dias, e continuam faltando")
					.isBetween(TRINTA_DIAS * 2 / 3 - 60, TRINTA_DIAS * 2 / 3);
			assertThat(api.renovar(segundo)).hasStatusOk();
		}

		@Test
		@DisplayName("Quem não marcou \"Continuar conectado\" continua com o cookie que some")
		void renovarNaoTransformaOCookie() {
			api.cadastrar("Ana", ana);
			Cookie cookie = cookieDe(api.entrar(ana, SENHA, false));

			assertThat(cookieDe(api.renovar(cookie)).getMaxAge()).isEqualTo(-1);
		}

		@Test
		@DisplayName("Duas abas renovando no mesmo instante: as duas continuam logadas")
		void duasAbasJuntas() throws Exception {
			Cookie cookie = cookieDe(api.cadastrar("Ana", ana));

			List<MvcTestResult> respostas = duasVezesJuntas(() -> api.renovar(cookie));

			assertThat(respostas).allSatisfy(resposta -> assertThat(resposta).hasStatusOk());
			List<Cookie> novos = respostas.stream().map(ApiComLogin::cookieDe).filter(novo -> novo != null).toList();
			assertThat(novos).as("só uma das duas troca o código").hasSize(1);
			assertThat(api.renovar(novos.get(0))).hasStatusOk();
		}

		@Test
		@DisplayName("Código velho reaparecendo é sinal de cópia: o login cai, até para o código novo")
		void codigoVelhoDerrubaOLogin() {
			Cookie copiado = cookieDe(api.cadastrar("Ana", ana));
			Cookie novo = cookieDe(api.renovar(copiado));
			jdbc.update("UPDATE login_aberto SET trocado_em = trocado_em - INTERVAL 31 SECOND");

			assertThat(api.renovar(copiado)).hasStatus(HttpStatus.UNAUTHORIZED);

			assertThat(quantos("login_aberto")).isZero();
			assertThat(api.renovar(novo)).hasStatus(HttpStatus.UNAUTHORIZED);
		}

		@Test
		@DisplayName("Login vencido, código inventado ou nenhum cookie: 401, e o cookie é apagado")
		void semLoginAbertoPrecisaEntrar() {
			Cookie vencido = cookieDe(api.cadastrar("Ana", ana));
			jdbc.update("UPDATE login_aberto SET expira_em = UTC_TIMESTAMP(6) - INTERVAL 1 SECOND");

			for (MvcTestResult resposta : List.of(api.renovar(vencido),
					api.renovar(new Cookie(ApiComLogin.COOKIE, "inventado")),
					api.post("/api/auth/refresh", null))) {
				assertThat(resposta).hasStatus(HttpStatus.UNAUTHORIZED);
				assertThat(cookieDe(resposta).getMaxAge()).isZero();
			}
		}

	}

	@Nested
	@DisplayName("Sair")
	class Sair {

		@Test
		@DisplayName("Encerra o login no servidor e apaga o cookie: a cópia dele não serve mais")
		void sairEncerraNoServidor() {
			Cookie cookie = cookieDe(api.cadastrar("Ana", ana));

			MvcTestResult resposta = api.sair(cookie);

			assertThat(resposta).hasStatus(HttpStatus.NO_CONTENT);
			assertThat(cookieDe(resposta).getMaxAge()).isZero();
			assertThat(api.renovar(cookie)).hasStatus(HttpStatus.UNAUTHORIZED);
		}

		@Test
		@DisplayName("Sair num computador não derruba o outro")
		void sairSoDesteNavegador() {
			Cookie escola = cookieDe(api.cadastrar("Ana", ana));
			Cookie casa = cookieDe(api.deOutraRede().entrar(ana, SENHA));

			api.sair(escola);

			assertThat(api.renovar(casa)).hasStatusOk();
		}

		@Test
		@DisplayName("Sair sem estar logado também dá certo")
		void sairSemLogin() {
			assertThat(api.post("/api/auth/logout", null)).hasStatus(HttpStatus.NO_CONTENT);
		}

	}

}
