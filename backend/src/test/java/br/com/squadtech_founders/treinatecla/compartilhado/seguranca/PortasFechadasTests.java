package br.com.squadtech_founders.treinatecla.compartilhado.seguranca;

import static org.assertj.core.api.Assertions.assertThat;

import java.lang.reflect.RecordComponent;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.TreeSet;

import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Qualifier;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.context.annotation.Import;
import org.springframework.http.HttpMethod;
import org.springframework.web.bind.annotation.RequestMethod;
import org.springframework.web.context.WebApplicationContext;
import org.springframework.web.method.HandlerMethod;
import org.springframework.web.servlet.mvc.method.RequestMappingInfo;
import org.springframework.web.servlet.mvc.method.annotation.RequestMappingHandlerMapping;

import br.com.squadtech_founders.treinatecla.TestcontainersConfiguration;
import br.com.squadtech_founders.treinatecla.conta.ApiComLogin;

/**
 * Vigia da API inteira, inclusive do que ainda vai ser escrito: percorre todos
 * os endereços que existem e bate em cada um sem login.
 *
 * Quem criar um endereço novo e esquecer de proteger, ou abrir um sem querer,
 * vê este teste ficar vermelho.
 */
@SpringBootTest
@Import(TestcontainersConfiguration.class)
class PortasFechadasTests {

	/** Os únicos que abrem sem login. Aumentar esta lista é uma decisão, não um detalhe. */
	private static final List<String> ABERTOS = List.of(
			"GET /api/etapas",
			"GET /api/vocabulario",
			"POST /api/auth/cadastro",
			"POST /api/auth/cadastro/concluir",
			"POST /api/auth/cadastro/conferir",
			"POST /api/auth/login",
			"POST /api/auth/logout",
			"POST /api/auth/refresh",
			"POST /api/auth/senha/conferir",
			"POST /api/auth/senha/pedir",
			"POST /api/auth/senha/trocar");

	private final ApiComLogin api;

	/** Endereço → método do controller, só dos nossos controllers. */
	private final Map<RequestMappingInfo, HandlerMethod> enderecos;

	PortasFechadasTests(@Autowired WebApplicationContext contexto,
			@Autowired @Qualifier("requestMappingHandlerMapping") RequestMappingHandlerMapping mapa) {
		this.api = ApiComLogin.montar(contexto);
		this.enderecos = new HashMap<>(mapa.getHandlerMethods());
		this.enderecos.values().removeIf(metodo -> !ehNosso(metodo.getBeanType()));
	}

	private static boolean ehNosso(Class<?> tipo) {
		return tipo.getName().startsWith("br.com.squadtech_founders");
	}

	/** O filtro barra antes do controller, sempre com esta frase. */
	private boolean pedeLogin(RequestMethod metodo, String endereco) {
		var resposta = api.mvc().method(HttpMethod.valueOf(metodo.name())).uri(endereco).exchange();
		return resposta.getResponse().getStatus() == 401
				&& ApiComLogin.corpoDe(resposta).contains("Entra na sua conta pra continuar.");
	}

	@Test
	@DisplayName("Só os endereços da lista abrem sem login")
	void soAListaAbreSemLogin() {
		TreeSet<String> abertos = new TreeSet<>();
		int fechados = 0;
		for (RequestMappingInfo endereco : enderecos.keySet()) {
			for (RequestMethod metodo : endereco.getMethodsCondition().getMethods()) {
				for (String caminho : endereco.getPatternValues()) {
					// "/api/sessoes/{id}" vira "/api/sessoes/1"
					if (pedeLogin(metodo, caminho.replaceAll("\\{[^}]+}", "1"))) {
						fechados++;
					}
					else {
						abertos.add(metodo + " " + caminho);
					}
				}
			}
		}

		assertThat(abertos).containsExactlyElementsOf(ABERTOS);
		assertThat(fechados).as("pelo menos o /api/me").isPositive();
	}

	@Test
	@DisplayName("Nenhum endereço recebe o id do aluno: ele só sai do token (AlunoLogado)")
	void nenhumEnderecoRecebeOIdDoAluno() {
		List<String> suspeitos = new ArrayList<>();
		enderecos.forEach((endereco, metodo) -> {
			List<String> entradas = new ArrayList<>(endereco.getPatternValues());
			Arrays.stream(metodo.getMethod().getParameters()).forEach(parametro -> {
				entradas.add(parametro.getName());
				if (parametro.getType().isRecord()) {
					Arrays.stream(parametro.getType().getRecordComponents()).map(RecordComponent::getName)
							.forEach(entradas::add);
				}
			});
			entradas.stream()
					.filter(nome -> nome.matches("(?i).*(usuario|aluno|conta)[_-]?id.*|.*id(Do)?(Usuario|Aluno|Conta).*"))
					.forEach(nome -> suspeitos.add(metodo.getMethod() + ": " + nome));
		});

		assertThat(enderecos).isNotEmpty();
		assertThat(suspeitos).isEmpty();
	}

	@Test
	@DisplayName("Endereço que não existe também pede login: quem está de fora não descobre quais existem")
	void enderecoInexistentePedeLogin() {
		assertThat(pedeLogin(RequestMethod.GET, "/api/nao-existe")).isTrue();
		assertThat(pedeLogin(RequestMethod.GET, "/actuator/env")).isTrue();
	}

	@Test
	@DisplayName("O curso continua aberto para o convidado, e o vocabulário mantém o cache dele")
	void oCursoContinuaAberto() {
		assertThat(api.mvc().get().uri("/api/etapas")).hasStatusOk();
		// O Spring Security proíbe cache em tudo que não disser o contrário
		assertThat(api.mvc().get().uri("/api/vocabulario")).hasStatusOk()
				.containsHeader("ETag").hasHeader("Cache-Control", "no-cache");
		assertThat(api.mvc().get().uri("/actuator/health")).hasStatusOk();
	}

}
