package br.com.squadtech_founders.treinatecla.conta.controller;

import static br.com.squadtech_founders.treinatecla.conta.ApiComLogin.SENHA;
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
import java.util.concurrent.atomic.AtomicInteger;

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
 * Critério da H33, de ponta a ponta: quem esqueceu a senha pede o link, lê o
 * e-mail, cria outra e entra. O banco é o MySQL do Testcontainers, e o e-mail
 * cai na {@link CaixaDeEntrada}.
 *
 * Sem {@code @Transactional}, pelo mesmo motivo do AutenticacaoControllerTests.
 */
@SpringBootTest
@Import(TestcontainersConfiguration.class)
class SenhaControllerTests {

	private static final String SENHA_NOVA = "a gata bebeu o leite";

	private static final AtomicInteger PROXIMA_ANA = new AtomicInteger(1);

	/** Cada teste usa um e-mail só dele: o limite de pedidos conta por e-mail, e a API é a mesma. */
	private final String ana = "ana" + PROXIMA_ANA.getAndIncrement() + "@senha.teste";

	private final ApiComLogin api;

	private final JdbcTemplate jdbc;

	private final CaixaDeEntrada caixa;

	SenhaControllerTests(@Autowired WebApplicationContext contexto, @Autowired JdbcTemplate jdbc,
			@Autowired CaixaDeEntrada caixa) {
		this.api = ApiComLogin.montar(contexto);
		this.jdbc = jdbc;
		this.caixa = caixa;
	}

	@AfterEach
	void limpa() {
		jdbc.update("DELETE FROM usuario"); // os pedidos e os logins vão junto (ON DELETE CASCADE)
		caixa.esvaziar();
	}

	/** Pede o link e abre o e-mail que chegou. */
	private String codigoNovo() {
		assertThat(api.pedirLink(ana)).hasStatus(HttpStatus.ACCEPTED);
		return caixa.de(ana).getLast().codigoDoLink();
	}

	private static void naoVale(String motivo, MvcTestResult resposta) {
		assertThat(resposta).as(motivo).hasStatus(HttpStatus.BAD_REQUEST).bodyJson()
				.extractingPath("$.campos.codigo").asString().contains("30 minutos e funciona uma vez só");
	}

	@Nested
	@DisplayName("Pedir o link")
	class Pedir {

		@Test
		@DisplayName("Chega um e-mail com o link do app e o prazo, no endereço da conta")
		void chegaOEmail() {
			api.cadastrar("Ana", ana);

			assertThat(api.pedirLink("  " + ana.toUpperCase() + " ")).hasStatus(HttpStatus.ACCEPTED).bodyJson()
					.extractingPath("$.validadeEmMinutos").isEqualTo(30);

			assertThat(caixa.todas()).hasSize(1);
			Mensagem email = caixa.de(ana).getFirst();
			assertThat(email.assunto()).isEqualTo("Criar uma senha nova no TreinaTecla");
			assertThat(email.de()).contains("TreinaTecla");
			assertThat(email.texto()).contains("http://localhost:5173/nova-senha#codigo=", "Não foi você?");
			assertThat(email.html()).contains("http://localhost:5173/nova-senha#codigo=", "Não foi você?");
		}

		@Test
		@DisplayName("E-mail sem conta recebe exatamente a mesma resposta, e nenhum e-mail sai")
		void naoEntregaQuemTemConta() {
			api.cadastrar("Ana", ana);

			MvcTestResult comConta = api.pedirLink(ana);
			MvcTestResult semConta = api.pedirLink("ninguem-" + ana);

			assertThat(semConta).hasStatus(HttpStatus.ACCEPTED);
			assertThat(corpoDe(semConta)).isEqualTo(corpoDe(comConta));
			assertThat(caixa.todas()).extracting(Mensagem::para).containsExactly(ana);
		}

		@Test
		@DisplayName("E-mail torto ou em branco: 400 no campo, em português")
		void emailTorto() {
			assertThat(api.pedirLink("ana@")).hasStatus(HttpStatus.BAD_REQUEST).bodyJson()
					.extractingPath("$.campos").isEqualTo(Map.of("email", "Esse e-mail não parece certo. Confere aí."));
			assertThat(api.post("/api/auth/senha/pedir", "{}")).hasStatus(HttpStatus.BAD_REQUEST).bodyJson()
					.extractingPath("$.campos").isEqualTo(Map.of("email", "Faltou o e-mail."));
		}

		@Test
		@DisplayName("No banco fica só o hash do código")
		void noBancoSoOHash() {
			api.cadastrar("Ana", ana);
			String codigo = codigoNovo();

			assertThat(codigo).hasSize(43); // 256 bits em base64
			assertThat(jdbc.queryForObject("SELECT codigo_hash FROM pedido_senha", String.class))
					.hasSize(64).isNotEqualTo(codigo);
		}

		@Test
		@DisplayName("O link nunca sai do cabeçalho Host: quem ataca não manda a pessoa para um site falso")
		void oLinkNaoSaiDoPedido() {
			api.cadastrar("Ana", ana);

			api.mvc().post().uri("http://site-falso.com/api/auth/senha/pedir")
					.header(HttpHeaders.HOST, "site-falso.com").header("X-Forwarded-Host", "site-falso.com")
					.contentType(MediaType.APPLICATION_JSON).content("{\"email\": \"" + ana + "\"}").exchange();

			Mensagem email = caixa.de(ana).getFirst();
			assertThat(email.texto() + email.html()).contains("http://localhost:5173/").doesNotContain("site-falso");
		}

		@Test
		@DisplayName("Depois de 5 pedidos para o mesmo e-mail, espera, até vindo de outra rede. Sem conta, igual")
		void limitaOsPedidos() {
			api.cadastrar("Ana", ana);
			String semConta = "ninguem-" + ana;
			for (int i = 0; i < 5; i++) {
				assertThat(api.pedirLink(ana)).hasStatus(HttpStatus.ACCEPTED);
				assertThat(api.pedirLink(semConta)).hasStatus(HttpStatus.ACCEPTED);
			}

			assertThat(api.deOutraRede().pedirLink(ana)).hasStatus(HttpStatus.TOO_MANY_REQUESTS)
					.containsHeader(HttpHeaders.RETRY_AFTER);
			assertThat(api.deOutraRede().pedirLink(semConta)).hasStatus(HttpStatus.TOO_MANY_REQUESTS);
			assertThat(caixa.de(ana)).hasSize(5);
		}

		@Test
		@DisplayName("Depois de 30 pedidos da mesma rede, para e-mails diferentes, a API pede para esperar")
		void limitaAMesmaRede() {
			for (int i = 0; i < 30; i++) {
				assertThat(api.pedirLink("aluno" + i + "-" + ana)).hasStatus(HttpStatus.ACCEPTED);
			}
			assertThat(api.pedirLink("mais-um-" + ana)).hasStatus(HttpStatus.TOO_MANY_REQUESTS);
		}

	}

	@Nested
	@DisplayName("Conferir o link")
	class Conferir {

		@Test
		@DisplayName("Link bom: diz de qual conta é. Conferir não gasta")
		void linkBom() {
			api.cadastrar("Ana", ana);
			String codigo = codigoNovo();

			for (int i = 0; i < 2; i++) {
				assertThat(api.conferirLink(codigo)).hasStatusOk().bodyJson()
						.extractingPath("$").isEqualTo(Map.of("email", ana));
			}
		}

		@Test
		@DisplayName("Vencido, inventado ou vazio: a mesma resposta para todos")
		void linkRuim() {
			api.cadastrar("Ana", ana);
			String codigo = codigoNovo();
			jdbc.update("UPDATE pedido_senha SET expira_em = expira_em - INTERVAL 30 MINUTE");

			naoVale("vencido", api.conferirLink(codigo));
			naoVale("inventado", api.conferirLink("inventado"));
			naoVale("vazio", api.conferirLink(""));
			assertThat(api.post("/api/auth/senha/conferir", "{}")).hasStatus(HttpStatus.BAD_REQUEST);
		}

		@Test
		@DisplayName("Pedir outro link mata o anterior")
		void soOUltimoVale() {
			api.cadastrar("Ana", ana);
			String primeiro = codigoNovo();
			String segundo = codigoNovo();

			naoVale("o primeiro", api.conferirLink(primeiro));
			assertThat(api.conferirLink(segundo)).hasStatusOk();
		}

	}

	@Nested
	@DisplayName("Trocar a senha")
	class Trocar {

		@Test
		@DisplayName("Critério da H33: a senha nova entra, a antiga não entra mais, e a pessoa já fica logada")
		void trocaEEntra() {
			api.cadastrar("Ana", ana);

			MvcTestResult resposta = api.trocarSenha(codigoNovo(), SENHA_NOVA);

			assertThat(resposta).hasStatusOk().bodyJson()
					.extractingPath("$.usuario.email").isEqualTo(ana);
			assertThat(api.eu(tokenDe(resposta))).hasStatusOk();
			assertThat(cookieDe(resposta).getMaxAge()).as("sai ao fechar o navegador").isEqualTo(-1);
			assertThat(api.renovar(cookieDe(resposta))).hasStatusOk();
			assertThat(api.entrar(ana, SENHA_NOVA)).hasStatusOk();
			assertThat(api.entrar(ana, SENHA)).hasStatus(HttpStatus.UNAUTHORIZED);
			assertThat(jdbc.queryForObject("SELECT senha_hash FROM usuario", String.class)).startsWith("{bcrypt}$2");
		}

		@Test
		@DisplayName("Todos os logins abertos caem, menos o que acabou de nascer")
		void derrubaOsOutrosLogins() {
			Cookie escola = cookieDe(api.cadastrar("Ana", ana));
			Cookie casa = cookieDe(api.deOutraRede().entrar(ana, SENHA));

			Cookie novo = cookieDe(api.trocarSenha(codigoNovo(), SENHA_NOVA, escola));

			assertThat(api.renovar(escola)).hasStatus(HttpStatus.UNAUTHORIZED);
			assertThat(api.renovar(casa)).hasStatus(HttpStatus.UNAUTHORIZED);
			assertThat(api.renovar(novo)).hasStatusOk();
		}

		@Test
		@DisplayName("Só a conta do link muda. Se outra pessoa estava neste navegador, ela sai dele")
		void soMexeNaContaDoLink() {
			api.cadastrar("Ana", ana);
			Cookie biaAqui = cookieDe(api.cadastrar("Bia", "bia-" + ana));
			Cookie biaEmCasa = cookieDe(api.deOutraRede().entrar("bia-" + ana, SENHA));

			api.trocarSenha(codigoNovo(), SENHA_NOVA, biaAqui);

			assertThat(api.renovar(biaAqui)).hasStatus(HttpStatus.UNAUTHORIZED);
			assertThat(api.renovar(biaEmCasa)).hasStatusOk();
			assertThat(api.entrar("bia-" + ana, SENHA)).hasStatusOk();
		}

		@Test
		@DisplayName("O link funciona uma vez só, e um vencido não troca nada")
		void usoUnico() {
			api.cadastrar("Ana", ana);
			String usado = codigoNovo();
			api.trocarSenha(usado, SENHA_NOVA);
			naoVale("usado", api.trocarSenha(usado, "outra senha qualquer"));

			String vencido = codigoNovo();
			jdbc.update("UPDATE pedido_senha SET expira_em = expira_em - INTERVAL 30 MINUTE");
			naoVale("vencido", api.trocarSenha(vencido, "outra senha qualquer"));

			assertThat(api.entrar(ana, SENHA_NOVA)).hasStatusOk();
		}

		@Test
		@DisplayName("O mesmo link usado duas vezes no mesmo instante: só um troca a senha")
		void doisJuntos() throws Exception {
			api.cadastrar("Ana", ana);
			String codigo = codigoNovo();
			List<String> senhas = List.of(SENHA_NOVA, "o pato nadou no lago");
			CountDownLatch largada = new CountDownLatch(1);

			List<Integer> respostas;
			try (ExecutorService threads = Executors.newFixedThreadPool(2)) {
				List<Future<MvcTestResult>> juntos = senhas.stream().map(senha -> threads.submit(() -> {
					largada.await();
					return api.trocarSenha(codigo, senha);
				})).toList();
				largada.countDown();
				respostas = List.of(juntos.get(0).get().getResponse().getStatus(),
						juntos.get(1).get().getResponse().getStatus());
			}

			assertThat(respostas).containsExactlyInAnyOrder(200, 400);
			assertThat(api.entrar(ana, senhas.get(respostas.indexOf(200)))).hasStatusOk();
			assertThat(api.entrar(ana, senhas.get(respostas.indexOf(400)))).hasStatus(HttpStatus.UNAUTHORIZED);
		}

		@Test
		@DisplayName("Senha óbvia, com o próprio nome ou em branco: 400 no campo, e o link continua valendo")
		void senhaObviaNaoGastaOLink() {
			api.cadastrar("Lucas Moreira", ana);
			String codigo = codigoNovo();

			for (String ruim : List.of("flamengo10", "Moreira2026", "curta")) {
				assertThat(api.trocarSenha(codigo, ruim)).as(ruim).hasStatus(HttpStatus.BAD_REQUEST).bodyJson()
						.extractingPath("$.campos.senha").asString().isNotBlank();
			}
			assertThat(api.trocarSenha(codigo, "")).hasStatus(HttpStatus.BAD_REQUEST).bodyJson()
					.extractingPath("$.campos").isEqualTo(Map.of("senha", "Faltou a senha."));
			assertThat(api.trocarSenha(codigo, SENHA_NOVA)).hasStatusOk();
		}

		@Test
		@DisplayName("Avisa por e-mail que a senha mudou, com o caminho para quem não reconhece a troca")
		void avisaQueMudou() {
			api.cadastrar("Ana", ana);
			api.trocarSenha(codigoNovo(), SENHA_NOVA);

			Mensagem aviso = caixa.de(ana).getLast();
			assertThat(aviso.assunto()).isEqualTo("Sua senha do TreinaTecla mudou");
			assertThat(aviso.texto()).contains("http://localhost:5173/esqueci-senha").doesNotContain("#codigo=");
		}

		@Test
		@DisplayName("Quem travou de tanto errar a senha não continua travado depois de trocar")
		void trocarDestravaOLogin() {
			api.cadastrar("Ana", ana);
			for (int i = 0; i < 5; i++) {
				api.entrar(ana, "chute numero " + i);
			}
			assertThat(api.entrar(ana, SENHA)).hasStatus(HttpStatus.TOO_MANY_REQUESTS);

			api.trocarSenha(codigoNovo(), SENHA_NOVA);

			assertThat(api.entrar(ana, SENHA_NOVA)).hasStatusOk();
		}

	}

	@Nested
	@DisplayName("Mudar a senha pelas Configurações (H34)")
	class Mudar {

		private static void recusa(MvcTestResult resposta, String campo, String recado) {
			assertThat(resposta).hasStatus(HttpStatus.BAD_REQUEST).bodyJson()
					.extractingPath("$.campos").isEqualTo(Map.of(campo, recado));
		}

		@Test
		@DisplayName("A nova entra, a antiga não, os outros computadores saem, e este continua dentro")
		void mudaEContinuaDentro() {
			Cookie casa = cookieDe(api.cadastrar("Ana", ana));
			MvcTestResult aqui = api.entrar(ana, SENHA);

			MvcTestResult resposta = api.mudarSenha(aqui, SENHA, SENHA_NOVA);

			assertThat(resposta).hasStatusOk();
			assertThat(api.eu(tokenDe(resposta))).hasStatusOk();
			assertThat(api.renovar(cookieDe(resposta))).hasStatusOk();
			assertThat(api.renovar(casa)).hasStatus(HttpStatus.UNAUTHORIZED);
			assertThat(api.renovar(cookieDe(aqui))).hasStatus(HttpStatus.UNAUTHORIZED);
			assertThat(api.entrar(ana, SENHA_NOVA)).hasStatusOk();
			assertThat(api.entrar(ana, SENHA)).hasStatus(HttpStatus.UNAUTHORIZED);
			assertThat(caixa.de(ana).getLast().assunto()).isEqualTo("Sua senha do TreinaTecla mudou");
		}

		@Test
		@DisplayName("\"Continuar conectado\" fica como a pessoa tinha escolhido ao entrar")
		void respeitaOContinuarConectado() {
			api.cadastrar("Ana", ana);

			MvcTestResult semContinuar = api.mudarSenha(api.entrar(ana, SENHA, false), SENHA, SENHA_NOVA);
			assertThat(cookieDe(semContinuar).getMaxAge()).as("sai ao fechar o navegador").isEqualTo(-1);

			MvcTestResult comContinuar = api.mudarSenha(api.entrar(ana, SENHA_NOVA, true), SENHA_NOVA, SENHA);
			assertThat(cookieDe(comContinuar).getMaxAge()).isPositive();
		}

		@Test
		@DisplayName("Senha atual errada, nova igual ou óbvia: o recado vem no campo certo, e nada muda")
		void oQueNaoServe() {
			MvcTestResult login = api.cadastrar("Lucas Moreira", ana);

			recusa(api.mudarSenha(login, "um chute qualquer", SENHA_NOVA), "senhaAtual", "Essa não é a sua senha atual.");
			recusa(api.mudarSenha(login, "", SENHA_NOVA), "senhaAtual", "Faltou a senha atual.");
			recusa(api.mudarSenha(login, SENHA, ""), "senha", "Faltou a senha nova.");
			recusa(api.mudarSenha(login, SENHA, SENHA), "senha", "Essa é a mesma de agora. Escolhe outra.");
			assertThat(api.mudarSenha(login, SENHA, "Moreira2026")).hasStatus(HttpStatus.BAD_REQUEST).bodyJson()
					.extractingPath("$.campos.senha").asString().isNotBlank();

			assertThat(api.renovar(cookieDe(login))).as("ninguém saiu").hasStatusOk();
			assertThat(api.entrar(ana, SENHA)).hasStatusOk();
			assertThat(caixa.de(ana)).as("nenhum aviso de troca").isEmpty();
		}

		@Test
		@DisplayName("Computador que ficou aberto não vira lugar para adivinhar a senha: 5 erros e espera")
		void limitaOsChutes() {
			MvcTestResult login = api.cadastrar("Ana", ana);
			for (int i = 0; i < 5; i++) {
				assertThat(api.mudarSenha(login, "chute numero " + i, SENHA_NOVA)).hasStatus(HttpStatus.BAD_REQUEST);
			}
			assertThat(api.deOutraRede().mudarSenha(login, SENHA, SENHA_NOVA)).hasStatus(HttpStatus.TOO_MANY_REQUESTS);
		}

	}

}
