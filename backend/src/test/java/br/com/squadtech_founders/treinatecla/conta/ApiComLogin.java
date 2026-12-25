package br.com.squadtech_founders.treinatecla.conta;

import static org.springframework.security.test.web.servlet.setup.SecurityMockMvcConfigurers.springSecurity;

import java.nio.charset.StandardCharsets;
import java.util.concurrent.atomic.AtomicInteger;

import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.assertj.MockMvcTester;
import org.springframework.test.web.servlet.assertj.MvcTestResult;
import org.springframework.web.context.WebApplicationContext;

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

	/**
	 * Cada teste usa um endereço de rede só dele: o limite de tentativas conta por
	 * IP, e os testes dividem a mesma API.
	 */
	private static final AtomicInteger PROXIMO_IP = new AtomicInteger(1);

	private final MockMvcTester mvc;

	private final String ip;

	private ApiComLogin(MockMvcTester mvc, String ip) {
		this.mvc = mvc;
		this.ip = ip;
	}

	public static ApiComLogin montar(WebApplicationContext contexto) {
		return new ApiComLogin(MockMvcTester.from(contexto, api -> api.apply(springSecurity()).build()), ipNovo());
	}

	/** A mesma API, vista de outra rede. */
	public ApiComLogin deOutraRede() {
		return new ApiComLogin(mvc, ipNovo());
	}

	private static String ipNovo() {
		int n = PROXIMO_IP.getAndIncrement();
		return "10.0." + (n / 250) + "." + (n % 250 + 1);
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

	public MvcTestResult cadastrar(String nome, String email, String senha, boolean continuar) {
		return post("/api/auth/cadastro", """
				{"nome": "%s", "email": "%s", "senha": "%s", "temIdadeMinima": true, "continuarConectado": %s}
				""".formatted(nome, email, senha, continuar));
	}

	/** Cria uma conta com a senha padrão, conectada por 30 dias. */
	public MvcTestResult cadastrar(String nome, String email) {
		return cadastrar(nome, email, SENHA, true);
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

	/** GET /api/me com este token. */
	public MvcTestResult eu(String token) {
		return mvc.get().uri("/api/me").header(HttpHeaders.AUTHORIZATION, "Bearer " + token).exchange();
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
