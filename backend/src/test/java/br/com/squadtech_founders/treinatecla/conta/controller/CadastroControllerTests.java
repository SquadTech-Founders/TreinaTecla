package br.com.squadtech_founders.treinatecla.conta.controller;

import static br.com.squadtech_founders.treinatecla.conta.ApiComLogin.SENHA;
import static br.com.squadtech_founders.treinatecla.conta.ApiComLogin.TERMOS;
import static br.com.squadtech_founders.treinatecla.conta.ApiComLogin.cookieDe;
import static br.com.squadtech_founders.treinatecla.conta.ApiComLogin.corpoDe;
import static br.com.squadtech_founders.treinatecla.conta.ApiComLogin.tokenDe;
import static org.assertj.core.api.Assertions.assertThat;

import java.util.List;
import java.util.Map;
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
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.test.web.servlet.assertj.MvcTestResult;
import org.springframework.web.context.WebApplicationContext;

import br.com.squadtech_founders.treinatecla.CaixaDeEntrada;
import br.com.squadtech_founders.treinatecla.CaixaDeEntrada.Mensagem;
import br.com.squadtech_founders.treinatecla.TestcontainersConfiguration;
import br.com.squadtech_founders.treinatecla.conta.ApiComLogin;
import jakarta.servlet.http.Cookie;

/**
 * Critério da H33b, de ponta a ponta: o cadastro responde igual com ou sem conta
 * naquele e-mail, e sem o clique no link a conta não existe. O banco é o MySQL do
 * Testcontainers, e o e-mail cai na {@link CaixaDeEntrada}.
 *
 * Sem {@code @Transactional}, pelo mesmo motivo do AutenticacaoControllerTests.
 */
@SpringBootTest
@Import(TestcontainersConfiguration.class)
class CadastroControllerTests {

	private static final int TRINTA_DIAS = 30 * 24 * 60 * 60;

	private final String ana = ApiComLogin.emailNovo("ana");

	private final ApiComLogin api;

	private final JdbcTemplate jdbc;

	private final CaixaDeEntrada caixa;

	CadastroControllerTests(@Autowired WebApplicationContext contexto, @Autowired JdbcTemplate jdbc,
			@Autowired CaixaDeEntrada caixa) {
		this.api = ApiComLogin.montar(contexto);
		this.jdbc = jdbc;
		this.caixa = caixa;
	}

	@AfterEach
	void limpa() {
		jdbc.update("DELETE FROM usuario"); // os logins abertos vão junto (ON DELETE CASCADE)
		jdbc.update("DELETE FROM cadastro_pendente");
		caixa.esvaziar();
	}

	private int quantos(String tabela) {
		return jdbc.queryForObject("SELECT COUNT(*) FROM " + tabela, Integer.class);
	}

	/** Pede o link e abre o e-mail que chegou. */
	private String codigoNovo() {
		assertThat(api.pedirCadastro(ana)).hasStatus(HttpStatus.ACCEPTED);
		return caixa.de(ana).getLast().codigoDoLink();
	}

	private void vencerOLink() {
		jdbc.update("UPDATE cadastro_pendente SET expira_em = expira_em - INTERVAL 24 HOUR");
	}

	private static void naoVale(String motivo, MvcTestResult resposta) {
		assertThat(resposta).as(motivo).hasStatus(HttpStatus.BAD_REQUEST).bodyJson()
				.extractingPath("$.campos.codigo").asString().contains("24 horas e funciona uma vez só");
	}

	@Nested
	@DisplayName("Pedir o link")
	class Pedir {

		@Test
		@DisplayName("Critério da H33b: chega o e-mail com o link, e a conta ainda não existe")
		void chegaOEmailENadaDeConta() {
			assertThat(api.pedirCadastro("  " + ana.toUpperCase() + " ")).hasStatus(HttpStatus.ACCEPTED).bodyJson()
					.extractingPath("$").isEqualTo(Map.of("validadeEmMinutos", 24 * 60));

			assertThat(caixa.todas()).hasSize(1);
			Mensagem email = caixa.de(ana).getFirst();
			assertThat(email.assunto()).isEqualTo("Termina de criar sua conta no TreinaTecla");
			for (String versao : List.of(email.texto(), email.html())) {
				assertThat(versao).contains("http://localhost:5173/terminar-conta#codigo=", "vale por 24 horas");
			}
			assertThat(quantos("usuario")).isZero();
			assertThat(api.entrar(ana, SENHA)).hasStatus(HttpStatus.UNAUTHORIZED);
		}

		@Test
		@DisplayName("Critério da H33b: com conta, a resposta é exatamente a mesma. Quem conta é o e-mail")
		void naoEntregaQuemTemConta() {
			api.cadastrar("Ana", ana);
			String antes = jdbc.queryForObject("SELECT senha_hash FROM usuario", String.class);

			MvcTestResult comConta = api.pedirCadastro(ana);
			MvcTestResult semConta = api.pedirCadastro("ninguem-" + ana);

			assertThat(comConta).hasStatus(HttpStatus.ACCEPTED);
			assertThat(semConta).hasStatus(HttpStatus.ACCEPTED);
			assertThat(corpoDe(comConta)).isEqualTo(corpoDe(semConta));
			assertThat(comConta.getResponse().getHeaderNames())
					.containsExactlyInAnyOrderElementsOf(semConta.getResponse().getHeaderNames());

			Mensagem aviso = caixa.de(ana).getLast();
			assertThat(aviso.assunto()).isEqualTo("Você já tem conta no TreinaTecla");
			assertThat(aviso.texto()).contains("http://localhost:5173/entrar").doesNotContain("#codigo=");
			assertThat(jdbc.queryForObject("SELECT senha_hash FROM usuario", String.class)).isEqualTo(antes);
			assertThat(jdbc.queryForList("SELECT email FROM cadastro_pendente", String.class))
					.containsExactly("ninguem-" + ana);
		}

		@Test
		@DisplayName("Sem confirmar os 13 anos, nem o e-mail fica guardado (DEC-036)")
		void semTrezeAnosNaoGuardaNada() {
			assertThat(api.post("/api/auth/cadastro", "{\"email\": \"" + ana + "\", \"temIdadeMinima\": false}"))
					.hasStatus(HttpStatus.BAD_REQUEST).bodyJson()
					.extractingPath("$.campos.temIdadeMinima").asString().contains("13 anos");

			assertThat(quantos("cadastro_pendente")).isZero();
			assertThat(caixa.todas()).isEmpty();
		}

		@Test
		@DisplayName("E-mail torto ou em branco: 400 no campo, em português")
		void emailTorto() {
			assertThat(api.pedirCadastro("ana@")).hasStatus(HttpStatus.BAD_REQUEST)
					.hasContentTypeCompatibleWith(MediaType.APPLICATION_PROBLEM_JSON).bodyJson()
					.extractingPath("$.campos").isEqualTo(Map.of("email", "Esse e-mail não parece certo. Confere aí."));
			assertThat(api.post("/api/auth/cadastro", "{\"temIdadeMinima\": true}")).hasStatus(HttpStatus.BAD_REQUEST)
					.bodyJson().extractingPath("$.campos").isEqualTo(Map.of("email", "Faltou o e-mail."));
		}

		@Test
		@DisplayName("No banco fica só o hash do código")
		void noBancoSoOHash() {
			String codigo = codigoNovo();

			assertThat(codigo).hasSize(43); // 256 bits em base64
			assertThat(jdbc.queryForObject("SELECT codigo_hash FROM cadastro_pendente", String.class))
					.hasSize(64).isNotEqualTo(codigo);
		}

		@Test
		@DisplayName("O link nunca sai do cabeçalho Host: quem ataca não manda a pessoa para um site falso")
		void oLinkNaoSaiDoPedido() {
			api.mvc().post().uri("http://site-falso.com/api/auth/cadastro")
					.header(HttpHeaders.HOST, "site-falso.com").header("X-Forwarded-Host", "site-falso.com")
					.contentType(MediaType.APPLICATION_JSON)
					.content("{\"email\": \"" + ana + "\", \"temIdadeMinima\": true}").exchange();

			Mensagem email = caixa.de(ana).getFirst();
			assertThat(email.texto() + email.html()).contains("http://localhost:5173/").doesNotContain("site-falso");
		}

		@Test
		@DisplayName("Depois de 5 pedidos para o mesmo e-mail, espera, até vindo de outra rede. Com conta, igual")
		void limitaOsPedidos() {
			String comConta = ApiComLogin.emailNovo("bia");
			api.cadastrar("Bia", comConta); // já conta 1
			api.pedirCadastro(ana);
			for (int i = 0; i < 4; i++) {
				assertThat(api.pedirCadastro(ana)).hasStatus(HttpStatus.ACCEPTED);
				assertThat(api.pedirCadastro(comConta)).hasStatus(HttpStatus.ACCEPTED);
			}

			MvcTestResult sexto = api.deOutraRede().pedirCadastro(ana);
			assertThat(sexto).hasStatus(HttpStatus.TOO_MANY_REQUESTS).containsHeader(HttpHeaders.RETRY_AFTER);
			assertThat(corpoDe(api.deOutraRede().pedirCadastro(comConta))).isEqualTo(corpoDe(sexto));
			assertThat(caixa.de(ana)).hasSize(5);
		}

		@Test
		@DisplayName("Depois de 40 pedidos da mesma rede, para e-mails diferentes, a API pede para esperar")
		void limitaAMesmaRede() {
			for (int i = 0; i < 40; i++) {
				assertThat(api.pedirCadastro("aluno" + i + "-" + ana)).hasStatus(HttpStatus.ACCEPTED);
			}
			assertThat(api.pedirCadastro("mais-um-" + ana)).hasStatus(HttpStatus.TOO_MANY_REQUESTS);
			assertThat(api.deOutraRede().pedirCadastro("mais-um-" + ana)).hasStatus(HttpStatus.ACCEPTED);
		}

		@Test
		@DisplayName("O e-mail de quem não abriu o link a tempo é apagado no próximo pedido de alguém")
		void esqueceQuemNaoClicou() {
			codigoNovo();
			vencerOLink();

			api.pedirCadastro("outra-" + ana);

			assertThat(jdbc.queryForList("SELECT email FROM cadastro_pendente", String.class))
					.containsExactly("outra-" + ana);
		}

	}

	@Nested
	@DisplayName("Conferir o link")
	class Conferir {

		@Test
		@DisplayName("Link bom: diz de qual e-mail é. Conferir não gasta nem cria a conta")
		void linkBom() {
			String codigo = codigoNovo();

			for (int i = 0; i < 2; i++) {
				assertThat(api.conferirCadastro(codigo)).hasStatusOk().bodyJson()
						.extractingPath("$").isEqualTo(Map.of("email", ana));
			}
			assertThat(quantos("usuario")).isZero();
		}

		@Test
		@DisplayName("Vencido, inventado ou vazio: a mesma resposta para todos")
		void linkRuim() {
			String codigo = codigoNovo();
			vencerOLink();

			naoVale("vencido", api.conferirCadastro(codigo));
			naoVale("inventado", api.conferirCadastro("inventado"));
			naoVale("vazio", api.conferirCadastro(""));
			assertThat(api.post("/api/auth/cadastro/conferir", "{}")).hasStatus(HttpStatus.BAD_REQUEST);
		}

		@Test
		@DisplayName("Pedir outro link mata o anterior")
		void soOUltimoVale() {
			String primeiro = codigoNovo();
			String segundo = codigoNovo();

			naoVale("o primeiro", api.conferirCadastro(primeiro));
			assertThat(api.conferirCadastro(segundo)).hasStatusOk();
		}

		@Test
		@DisplayName("O link da senha não termina uma conta, e o da conta não troca uma senha")
		void cadaLinkAbreUmaCoisaSo() {
			String daConta = codigoNovo();
			String bia = ApiComLogin.emailNovo("bia");
			api.cadastrar("Bia", bia);
			api.pedirLink(bia);
			String daSenha = caixa.de(bia).getLast().codigoDoLink();

			assertThat(api.conferirCadastro(daSenha)).hasStatus(HttpStatus.BAD_REQUEST);
			assertThat(api.conferirLink(daConta)).hasStatus(HttpStatus.BAD_REQUEST);
		}

	}

	@Nested
	@DisplayName("Terminar a conta")
	class Concluir {

		@Test
		@DisplayName("Critério da H33b: a conta nasce aqui, com o e-mail do link, e a pessoa já entra")
		void aContaNasceEEntra() {
			MvcTestResult resposta = api.concluirCadastro(codigoNovo(), "  Ana ", SENHA, true);

			var json = assertThat(resposta).hasStatus(HttpStatus.CREATED).bodyJson();
			json.extractingPath("$.usuario.nome").isEqualTo("Ana");
			json.extractingPath("$.usuario.email").isEqualTo(ana);
			json.extractingPath("$.usuario.id")
					.isEqualTo(jdbc.queryForObject("SELECT id FROM usuario", Integer.class));
			json.extractingPath("$.expiraEmSegundos").isEqualTo(900);
			assertThat(api.eu(tokenDe(resposta))).hasStatusOk().bodyJson().extractingPath("$.nome").isEqualTo("Ana");
			assertThat(api.entrar(ana.toUpperCase(), SENHA)).as("ANA@ e ana@ são a mesma conta").hasStatusOk();
			assertThat(quantos("cadastro_pendente")).isZero();
		}

		@Test
		@DisplayName("O código que renova vai só num cookie que o JavaScript não lê")
		void oCodigoVaiSoNoCookieFechado() {
			MvcTestResult resposta = api.concluirCadastro(codigoNovo(), "Ana", SENHA, true);

			Cookie cookie = cookieDe(resposta);
			assertThat(cookie.isHttpOnly()).as("HttpOnly").isTrue();
			assertThat(cookie.getSecure()).as("Secure").isTrue();
			assertThat(cookie.getAttribute("SameSite")).isEqualTo("Strict");
			assertThat(cookie.getPath()).isEqualTo("/api/auth");
			assertThat(corpoDe(resposta)).doesNotContain(cookie.getValue());
		}

		@Test
		@DisplayName("\"Continuar conectado\" marcado: cookie de 30 dias. Desmarcado: some ao fechar o navegador")
		void continuarConectadoMudaOCookie() {
			Cookie marcado = cookieDe(api.concluirCadastro(codigoNovo(), "Ana", SENHA, true));
			jdbc.update("DELETE FROM usuario");
			Cookie desmarcado = cookieDe(api.concluirCadastro(codigoNovo(), "Ana", SENHA, false));

			assertThat(marcado.getMaxAge()).isEqualTo(TRINTA_DIAS);
			assertThat(desmarcado.getMaxAge()).isEqualTo(-1);
		}

		@Test
		@DisplayName("No banco, nem a senha nem o código do cookie: só o hash de cada um")
		void noBancoSoFicaOHash() {
			MvcTestResult resposta = api.concluirCadastro(codigoNovo(), "Ana", SENHA, true);

			String senhaHash = jdbc.queryForObject("SELECT senha_hash FROM usuario", String.class);
			String codigoHash = jdbc.queryForObject("SELECT codigo_hash FROM login_aberto", String.class);
			assertThat(senhaHash).startsWith("{bcrypt}$2").doesNotContain(SENHA);
			assertThat(codigoHash).hasSize(64).isNotEqualTo(cookieDe(resposta).getValue());
		}

		@Test
		@DisplayName("Mandar outro e-mail junto não adianta: a conta nasce com o do link")
		void oEmailSaiDoLink() {
			MvcTestResult resposta = api.post("/api/auth/cadastro/concluir", """
					{"codigo": "%s", "nome": "Ana", "senha": "%s", "continuarConectado": true, "termosVersao": "%s",
					 "email": "outra@teste.com"}
					""".formatted(codigoNovo(), SENHA, TERMOS));

			assertThat(resposta).hasStatus(HttpStatus.CREATED);
			assertThat(jdbc.queryForList("SELECT email FROM usuario", String.class)).containsExactly(ana);
		}

		@Test
		@DisplayName("H29: fica anotado com qual texto dos termos a pessoa concordou, e quando")
		void guardaOAceiteDosTermos() {
			api.concluirCadastro(codigoNovo(), "Ana", SENHA, true);

			assertThat(jdbc.queryForObject("""
					SELECT CONCAT(termos_versao, ' ', ABS(TIMESTAMPDIFF(MINUTE, termos_aceitos_em, UTC_TIMESTAMP())) < 5)
					FROM usuario
					""", String.class)).isEqualTo(TERMOS + " 1");
		}

		@Test
		@DisplayName("H29: sem concordar com os termos, ou com um texto antigo na tela, a conta não nasce, e o link continua valendo")
		void semOsTermosNaoNasce() {
			String codigo = codigoNovo();
			String pedido = "{\"codigo\": \"%s\", \"nome\": \"Ana\", \"senha\": \"%s\", \"continuarConectado\": true%s}";

			assertThat(api.post("/api/auth/cadastro/concluir", pedido.formatted(codigo, SENHA, "")))
					.hasStatus(HttpStatus.BAD_REQUEST).bodyJson().extractingPath("$.campos")
					.isEqualTo(Map.of("termosVersao", "Pra criar a conta, precisa concordar com os termos."));
			assertThat(api.post("/api/auth/cadastro/concluir",
					pedido.formatted(codigo, SENHA, ", \"termosVersao\": \"2020-01-01\"")))
					.hasStatus(HttpStatus.BAD_REQUEST).bodyJson()
					.extractingPath("$.campos.termosVersao").asString().contains("Os termos mudaram");
			assertThat(quantos("usuario")).isZero();
			assertThat(api.concluirCadastro(codigo, "Ana", SENHA, true)).hasStatus(HttpStatus.CREATED);
		}

		@Test
		@DisplayName("Campo vazio: 400 dizendo o que falta em cada um, em português")
		void dizOQueFaltaEmCadaCampo() {
			assertThat(api.concluirCadastro(codigoNovo(), "  ", "", true)).hasStatus(HttpStatus.BAD_REQUEST).bodyJson()
					.extractingPath("$.campos")
					.isEqualTo(Map.of("nome", "Como a gente te chama?", "senha", "Faltou a senha."));
			assertThat(quantos("usuario")).isZero();
		}

		@Test
		@DisplayName("Senha óbvia, com o próprio nome ou e-mail: 400 no campo, e o link continua valendo")
		void senhaObviaNaoGastaOLink() {
			String codigo = codigoNovo();

			for (String ruim : List.of("Senha@123", "Moreira2026", ana, "curta")) {
				assertThat(api.concluirCadastro(codigo, "Lucas Moreira", ruim, true)).as(ruim)
						.hasStatus(HttpStatus.BAD_REQUEST).bodyJson()
						.extractingPath("$.campos.senha").asString().isNotBlank();
			}
			assertThat(quantos("usuario")).isZero();
			assertThat(api.concluirCadastro(codigo, "Lucas Moreira", SENHA, true)).hasStatus(HttpStatus.CREATED);
		}

		@Test
		@DisplayName("O link funciona uma vez só, e um vencido não cria nada")
		void usoUnico() {
			String vencido = codigoNovo();
			vencerOLink();
			naoVale("vencido", api.concluirCadastro(vencido, "Ana", SENHA, true));
			assertThat(quantos("usuario")).isZero();

			String usado = codigoNovo();
			api.concluirCadastro(usado, "Ana", SENHA, true);
			naoVale("usado", api.concluirCadastro(usado, "Outra", "outra senha qualquer", true));
			assertThat(jdbc.queryForObject("SELECT nome FROM usuario", String.class)).isEqualTo("Ana");
		}

		@Test
		@DisplayName("O mesmo link usado duas vezes no mesmo instante: só uma conta nasce")
		void doisJuntos() throws Exception {
			String codigo = codigoNovo();
			CountDownLatch largada = new CountDownLatch(1);

			List<Integer> respostas;
			try (ExecutorService threads = Executors.newFixedThreadPool(2)) {
				List<Future<MvcTestResult>> juntos = List.of("Ana", "Bia").stream().map(nome -> threads.submit(() -> {
					largada.await();
					return api.concluirCadastro(codigo, nome, SENHA, true);
				})).toList();
				largada.countDown();
				respostas = List.of(juntos.get(0).get().getResponse().getStatus(),
						juntos.get(1).get().getResponse().getStatus());
			}

			assertThat(respostas).containsExactlyInAnyOrder(201, 400);
			assertThat(quantos("usuario")).isEqualTo(1);
		}

		@Test
		@DisplayName("A conta nasceu entre o pedido e o clique: a que existe não muda, e o link não vale")
		void aContaJaExiste() {
			String codigo = codigoNovo();
			jdbc.update("INSERT INTO usuario (nome, email, senha_hash) VALUES ('Ana', ?, 'hash-de-teste')", ana);

			naoVale("já tem conta", api.concluirCadastro(codigo, "Outra", SENHA, true));

			assertThat(jdbc.queryForMap("SELECT nome, senha_hash FROM usuario"))
					.isEqualTo(Map.of("nome", "Ana", "senha_hash", "hash-de-teste"));
		}

		@Test
		@DisplayName("Se outra pessoa estava logada neste navegador, ela sai dele")
		void encerraOLoginQueEstavaAqui() {
			Cookie biaAqui = cookieDe(api.cadastrar("Bia", ApiComLogin.emailNovo("bia")));

			Cookie novo = cookieDe(api.concluirCadastro(codigoNovo(), "Ana", SENHA, true, biaAqui));

			assertThat(api.renovar(biaAqui)).hasStatus(HttpStatus.UNAUTHORIZED);
			assertThat(api.renovar(novo)).hasStatusOk();
		}

	}

}
