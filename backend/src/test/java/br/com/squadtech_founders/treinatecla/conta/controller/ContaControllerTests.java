package br.com.squadtech_founders.treinatecla.conta.controller;

import static br.com.squadtech_founders.treinatecla.conta.ApiComLogin.cookieDe;
import static br.com.squadtech_founders.treinatecla.conta.ApiComLogin.tokenDe;
import static org.assertj.core.api.Assertions.assertThat;

import java.nio.charset.StandardCharsets;
import java.time.Instant;
import java.util.Base64;
import java.util.List;

import javax.crypto.spec.SecretKeySpec;

import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.context.annotation.Import;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.oauth2.jose.jws.MacAlgorithm;
import org.springframework.security.oauth2.jwt.JwsHeader;
import org.springframework.security.oauth2.jwt.JwtClaimsSet;
import org.springframework.security.oauth2.jwt.JwtEncoder;
import org.springframework.security.oauth2.jwt.JwtEncoderParameters;
import org.springframework.security.oauth2.jwt.NimbusJwtEncoder;
import org.springframework.test.web.servlet.assertj.MvcTestResult;
import org.springframework.web.context.WebApplicationContext;

import br.com.squadtech_founders.treinatecla.TestcontainersConfiguration;
import br.com.squadtech_founders.treinatecla.conta.ApiComLogin;

/**
 * Critério de segurança da H18 (DEC-205): um aluno nunca acessa os dados de
 * outro. Aqui a Ana tenta, de vários jeitos, ver a conta da Bia.
 */
@SpringBootTest
@Import(TestcontainersConfiguration.class)
class ContaControllerTests {

	private final ApiComLogin api;

	private final JdbcTemplate jdbc;

	/** O mesmo codificador da API, com a chave de verdade. */
	private final JwtEncoder codificadorDaApi;

	private final String emailDaAna = ApiComLogin.emailNovo("ana");

	private final String emailDaBia = ApiComLogin.emailNovo("bia");

	private MvcTestResult ana;

	private MvcTestResult bia;

	private String idDaBia;

	ContaControllerTests(@Autowired WebApplicationContext contexto, @Autowired JdbcTemplate jdbc,
			@Autowired JwtEncoder codificadorDaApi) {
		this.api = ApiComLogin.montar(contexto);
		this.jdbc = jdbc;
		this.codificadorDaApi = codificadorDaApi;
	}

	@BeforeEach
	void criaAsDuasContas() {
		ana = api.cadastrar("Ana", emailDaAna);
		bia = api.cadastrar("Bia", emailDaBia);
		idDaBia = jdbc.queryForObject("SELECT id FROM usuario WHERE email = ?", String.class, emailDaBia);
	}

	@AfterEach
	void apagaAsContas() {
		jdbc.update("DELETE FROM usuario");
	}

	private static String token(JwtEncoder codificador, String emissor, String idDoAluno, Instant vence) {
		JwtClaimsSet conteudo = JwtClaimsSet.builder().issuer(emissor).subject(idDoAluno)
				.issuedAt(vence.minusSeconds(900)).expiresAt(vence).build();
		return codificador.encode(JwtEncoderParameters.from(JwsHeader.with(MacAlgorithm.HS256).build(), conteudo))
				.getTokenValue();
	}

	private void recusa(String motivo, String token) {
		assertThat(api.eu(token)).as(motivo).hasStatus(HttpStatus.UNAUTHORIZED);
	}

	@Test
	@DisplayName("Cada token abre só a conta do próprio dono")
	void cadaUmVeASua() {
		assertThat(api.eu(tokenDe(ana))).hasStatusOk().bodyJson().extractingPath("$.email").isEqualTo(emailDaAna);
		assertThat(api.eu(tokenDe(bia))).hasStatusOk().bodyJson().extractingPath("$.email").isEqualTo(emailDaBia);
	}

	@Test
	@DisplayName("Mandar o id ou o cookie da Bia junto com o token da Ana não muda nada")
	void oIdSoVemDoToken() {
		assertThat(api.mvc().get().uri("/api/me?id={id}&usuarioId={id}&sub={id}", idDaBia, idDaBia, idDaBia)
				.header(HttpHeaders.AUTHORIZATION, "Bearer " + tokenDe(ana))
				.cookie(cookieDe(bia)))
				.hasStatusOk().bodyJson().extractingPath("$.email").isEqualTo(emailDaAna);
	}

	@Test
	@DisplayName("Trocar o id dentro do token quebra a assinatura")
	void tokenMexidoNaoServe() {
		String[] partes = tokenDe(ana).split("\\.");
		String conteudo = new String(Base64.getUrlDecoder().decode(partes[1]), StandardCharsets.UTF_8);
		String mexido = conteudo.replaceAll("\"sub\":\"\\d+\"", "\"sub\":\"" + idDaBia + "\"");
		assertThat(mexido).isNotEqualTo(conteudo);

		recusa("conteúdo trocado, assinatura velha", partes[0] + "." + base64(mexido) + "." + partes[2]);
		recusa("token \"sem assinatura\" (alg none)", base64("{\"alg\":\"none\"}") + "." + base64(mexido) + ".");
	}

	private static String base64(String texto) {
		return Base64.getUrlEncoder().withoutPadding().encodeToString(texto.getBytes(StandardCharsets.UTF_8));
	}

	@Test
	@DisplayName("Token assinado com outra chave, vencido ou de outro emissor não abre a conta")
	void tokenFalsoOuVencidoNaoServe() {
		JwtEncoder outraChave = NimbusJwtEncoder
				.withSecretKey(new SecretKeySpec("uma chave que nao e a da API 123".getBytes(StandardCharsets.UTF_8),
						"HmacSHA256"))
				.algorithm(MacAlgorithm.HS256).build();
		Instant daquiAPouco = Instant.now().plusSeconds(600);

		assertThat(api.eu(token(codificadorDaApi, "treinatecla", idDaBia, daquiAPouco)))
				.as("feito pela própria API, este vale: os de baixo só mudam um detalhe").hasStatusOk();
		recusa("outra chave", token(outraChave, "treinatecla", idDaBia, daquiAPouco));
		recusa("outro emissor", token(codificadorDaApi, "outro-sistema", idDaBia, daquiAPouco));
		recusa("vencido", token(codificadorDaApi, "treinatecla", idDaBia, Instant.now().minusSeconds(120)));
	}

	@Test
	@DisplayName("Sem token: 401 no mesmo formato dos outros erros, em português")
	void semTokenPedeLogin() {
		assertThat(api.mvc().get().uri("/api/me"))
				.hasStatus(HttpStatus.UNAUTHORIZED)
				.hasHeader(HttpHeaders.WWW_AUTHENTICATE, "Bearer")
				.hasContentTypeCompatibleWith(MediaType.APPLICATION_PROBLEM_JSON)
				.bodyJson().extractingPath("$.detail").isEqualTo("Entra na sua conta pra continuar.");
	}

	@Test
	@DisplayName("A Ana muda o nome dela: sem os espaços das pontas, e só o dela")
	void mudarONome() {
		assertThat(api.mudarNome(tokenDe(ana), "  Ana Clara ")).hasStatusOk()
				.bodyJson().extractingPath("$.nome").isEqualTo("Ana Clara");

		assertThat(jdbc.queryForList("SELECT nome FROM usuario ORDER BY nome", String.class))
				.containsExactly("Ana Clara", "Bia");
	}

	@Test
	@DisplayName("Nome vazio ou comprido demais: o recado vem no campo, e nada muda")
	void nomeQueNaoServe() {
		for (String nome : List.of("   ", "a".repeat(61))) {
			assertThat(api.mudarNome(tokenDe(ana), nome)).hasStatus(HttpStatus.BAD_REQUEST)
					.bodyJson().extractingPath("$.campos.nome").asString().isNotBlank();
		}
		assertThat(jdbc.queryForObject("SELECT nome FROM usuario WHERE email = ?", String.class, emailDaAna))
				.isEqualTo("Ana");
	}

	@Test
	@DisplayName("Conta que não existe mais: o token que sobrou não abre nada")
	void contaExcluida() {
		jdbc.update("DELETE FROM usuario WHERE email = ?", emailDaAna);

		assertThat(api.eu(tokenDe(ana))).hasStatus(HttpStatus.UNAUTHORIZED);
		assertThat(api.mudarNome(tokenDe(ana), "Outra")).hasStatus(HttpStatus.UNAUTHORIZED);
		assertThat(api.renovar(cookieDe(ana))).hasStatus(HttpStatus.UNAUTHORIZED);
	}

}
