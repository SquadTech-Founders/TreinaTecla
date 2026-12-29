package br.com.squadtech_founders.treinatecla.conta;

import static org.springframework.security.test.web.servlet.setup.SecurityMockMvcConfigurers.springSecurity;

import java.nio.charset.StandardCharsets;
import java.util.concurrent.atomic.AtomicInteger;

import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.assertj.MockMvcTester;
import org.springframework.test.web.servlet.assertj.MvcTestResult;
import org.springframework.web.context.WebApplicationContext;

import br.com.squadtech_founders.treinatecla.CaixaDeEntrada;
import jakarta.servlet.http.Cookie;

/**
 * Ajudante dos testes: a API com os filtros do Spring Security ligados, e os
 * pedidos de login já prontos.
 *
 * O MockMvc puro não passa pelos filtros de segurança; quem liga é o
 * springSecurity(). Sem isso, todo endereço pareceria aberto.
 */
public final class ApiComLogin {

	/** O cookie que guarda o código de renovação. */
	public static final String COOKIE = "treinatecla_login";

	public static final String SENHA = "o gato comeu a pipoca";

	/** A versão dos termos que está valendo (treinatecla.termos.versao). */
	public static final String TERMOS = "2026-12-29";

	/**
	 * Cada teste usa um endereço de rede só dele: o limite de tentativas conta por
	 * IP, e os testes dividem a mesma API.
	 */
	private static final AtomicInteger PROXIMO_IP = new AtomicInteger(1);

	private static final AtomicInteger PROXIMO_EMAIL = new AtomicInteger(1);

	private final MockMvcTester mvc;

	private final CaixaDeEntrada caixa;

	private final String ip;

	private ApiComLogin(MockMvcTester mvc, CaixaDeEntrada caixa, String ip) {
		this.mvc = mvc;
		this.caixa = caixa;
		this.ip = ip;
	}

	public static ApiComLogin montar(WebApplicationContext contexto) {
		return new ApiComLogin(MockMvcTester.from(contexto, api -> api.apply(springSecurity()).build()),
				contexto.getBean(CaixaDeEntrada.class), ipNovo());
	}

	/** A mesma API, vista de outra rede. */
	public ApiComLogin deOutraRede() {
		return new ApiComLogin(mvc, caixa, ipNovo());
	}

	private static String ipNovo() {
		int n = PROXIMO_IP.getAndIncrement();
		return "10.0." + (n / 250) + "." + (n % 250 + 1);
	}

	/**
	 * Um e-mail que nenhum outro teste usa ("ana" vira "ana17@teste.com"): o limite
	 * de pedidos também conta por e-mail.
	 */
	public static String emailNovo(String nome) {
		return nome + PROXIMO_EMAIL.getAndIncrement() + "@teste.com";
	}

	public MockMvcTester mvc() {
		return mvc;
	}

	/** Manda um JSON por POST, com ou sem o cookie do login. */
	public MvcTestResult post(String endereco, String json, Cookie... cookies) {
		var pedido = mvc.post().uri(endereco).remoteAddress(ip);
		if (json != null) {
			pedido = pedido.contentType(MediaType.APPLICATION_JSON).content(json);
		}
		return cookies.length == 0 ? pedido.exchange() : pedido.cookie(cookies).exchange();
	}

	/** Passo 1 de criar a conta: pede o link para este e-mail. */
	public MvcTestResult pedirCadastro(String email) {
		return post("/api/auth/cadastro", """
				{"email": "%s", "temIdadeMinima": true}
				""".formatted(email));
	}

	public MvcTestResult conferirCadastro(String codigo) {
		return post("/api/auth/cadastro/conferir", """
				{"codigo": "%s"}
				""".formatted(codigo));
	}

	/** Passo 2: escolhe o nome e a senha pelo link. */
	public MvcTestResult concluirCadastro(String codigo, String nome, String senha, boolean continuar,
			Cookie... cookies) {
		return post("/api/auth/cadastro/concluir", """
				{"codigo": "%s", "nome": "%s", "senha": "%s", "continuarConectado": %s, "termosVersao": "%s"}
				""".formatted(codigo, nome, senha, continuar, TERMOS), cookies);
	}

	/**
	 * Para o teste que só precisa de uma conta pronta: os dois passos, com a senha
	 * padrão, conectada por 30 dias. O e-mail do link sai da caixa, para não se
	 * misturar com os que o teste vai ler.
	 */
	public MvcTestResult cadastrar(String nome, String email) {
		pedirCadastro(email);
		return concluirCadastro(caixa.abrirETirar(email).codigoDoLink(), nome, SENHA, true);
	}

	public MvcTestResult entrar(String email, String senha, boolean continuar) {
		return post("/api/auth/login", """
				{"email": "%s", "senha": "%s", "continuarConectado": %s}
				""".formatted(email, senha, continuar));
	}

	public MvcTestResult entrar(String email, String senha) {
		return entrar(email, senha, true);
	}

	public MvcTestResult renovar(Cookie cookie) {
		return post("/api/auth/refresh", null, cookie);
	}

	public MvcTestResult sair(Cookie cookie) {
		return post("/api/auth/logout", null, cookie);
	}

	/** "Esqueci minha senha": pede o link para este e-mail. */
	public MvcTestResult pedirLink(String email) {
		return post("/api/auth/senha/pedir", """
				{"email": "%s"}
				""".formatted(email));
	}

	public MvcTestResult conferirLink(String codigo) {
		return post("/api/auth/senha/conferir", """
				{"codigo": "%s"}
				""".formatted(codigo));
	}

	public MvcTestResult trocarSenha(String codigo, String senha, Cookie... cookies) {
		return post("/api/auth/senha/trocar", """
				{"codigo": "%s", "senha": "%s"}
				""".formatted(codigo, senha), cookies);
	}

	/** Muda a senha pelas Configurações, com o token e o cookie de quem está logado. */
	public MvcTestResult mudarSenha(MvcTestResult login, String atual, String nova) {
		return mvc.post().uri("/api/auth/senha/mudar").remoteAddress(ip)
				.header(HttpHeaders.AUTHORIZATION, "Bearer " + tokenDe(login)).cookie(cookieDe(login))
				.contentType(MediaType.APPLICATION_JSON).content("""
						{"senhaAtual": "%s", "senha": "%s"}
						""".formatted(atual, nova)).exchange();
	}

	/** PATCH /api/me com este token. */
	public MvcTestResult mudarNome(String token, String nome) {
		return mvc.patch().uri("/api/me").header(HttpHeaders.AUTHORIZATION, "Bearer " + token)
				.contentType(MediaType.APPLICATION_JSON).content("""
						{"nome": "%s"}
						""".formatted(nome)).exchange();
	}

	/** POST /api/me/excluir com este token. */
	public MvcTestResult excluirConta(String token, String senha) {
		return mvc.post().uri("/api/me/excluir").header(HttpHeaders.AUTHORIZATION, "Bearer " + token)
				.contentType(MediaType.APPLICATION_JSON).content("""
						{"senha": "%s"}
						""".formatted(senha)).exchange();
	}

	/** GET /api/me com este token. */
	public MvcTestResult eu(String token) {
		return mvc.get().uri("/api/me").header(HttpHeaders.AUTHORIZATION, "Bearer " + token).exchange();
	}

	/** POST /api/progresso com este token. */
	public MvcTestResult mandarProgresso(String token, String json) {
		return mvc.post().uri("/api/progresso").header(HttpHeaders.AUTHORIZATION, "Bearer " + token)
				.contentType(MediaType.APPLICATION_JSON).content(json).exchange();
	}

	/** GET /api/progresso com este token. */
	public MvcTestResult buscarProgresso(String token) {
		return mvc.get().uri("/api/progresso").header(HttpHeaders.AUTHORIZATION, "Bearer " + token).exchange();
	}

	/** DELETE /api/progresso com este token. */
	public MvcTestResult apagarProgresso(String token) {
		return mvc.delete().uri("/api/progresso").header(HttpHeaders.AUTHORIZATION, "Bearer " + token).exchange();
	}

	/** O cookie do login que veio na resposta, ou null se não veio nenhum. */
	public static Cookie cookieDe(MvcTestResult resposta) {
		return resposta.getResponse().getCookie(COOKIE);
	}

	/** O corpo da resposta, em texto. */
	public static String corpoDe(MvcTestResult resposta) {
		return new String(resposta.getResponse().getContentAsByteArray(), StandardCharsets.UTF_8);
	}

	/** O token que veio no corpo da resposta. */
	public static String tokenDe(MvcTestResult resposta) {
		return corpoDe(resposta).replaceAll("(?s).*\"token\"\\s*:\\s*\"([^\"]+)\".*", "$1");
	}

}
