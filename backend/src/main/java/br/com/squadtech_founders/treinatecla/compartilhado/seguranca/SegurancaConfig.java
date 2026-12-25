package br.com.squadtech_founders.treinatecla.compartilhado.seguranca;

import org.springframework.beans.factory.annotation.Qualifier;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.HttpMethod;
import org.springframework.security.config.Customizer;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.annotation.web.configurers.AbstractHttpConfigurer;
import org.springframework.security.config.http.SessionCreationPolicy;
import org.springframework.security.web.AuthenticationEntryPoint;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.web.servlet.HandlerExceptionResolver;

/**
 * Quem pode abrir cada endereço da API.
 *
 * A regra é "tudo fechado, menos esta lista": um endereço novo já nasce
 * pedindo login, mesmo se alguém esquecer de pensar nisso.
 */
@Configuration(proxyBeanMethods = false)
public class SegurancaConfig {

	@Bean
	SecurityFilterChain filtros(HttpSecurity http, AuthenticationEntryPoint semLogin) {
		return http
				.authorizeHttpRequests(pedidos -> pedidos
						// Entrar, renovar e sair: quem usa ainda não tem token
						.requestMatchers(HttpMethod.POST, "/api/auth/login", "/api/auth/refresh",
								"/api/auth/logout").permitAll()
						// Criar conta: a conta só nasce com o código do link do e-mail
						.requestMatchers(HttpMethod.POST, "/api/auth/cadastro", "/api/auth/cadastro/conferir",
								"/api/auth/cadastro/concluir").permitAll()
						// Esqueci minha senha: a prova de quem é a pessoa é o código do link do e-mail
						.requestMatchers(HttpMethod.POST, "/api/auth/senha/pedir", "/api/auth/senha/conferir",
								"/api/auth/senha/trocar").permitAll()
						// O curso é aberto: o convidado treina sem conta (DEC-006)
						.requestMatchers(HttpMethod.GET, "/api/etapas", "/api/vocabulario").permitAll()
						// "A API está de pé?"
						.requestMatchers(HttpMethod.GET, "/actuator/health").permitAll()
						.anyRequest().authenticated())

				// Cada pedido traz um token (JWT) no cabeçalho Authorization. O Spring confere
				// a assinatura e a validade antes de o pedido chegar num controller.
				.oauth2ResourceServer(token -> token
						.jwt(Customizer.withDefaults())
						.authenticationEntryPoint(semLogin))
				.exceptionHandling(erros -> erros.authenticationEntryPoint(semLogin))

				// Nada de sessão guardada na memória do servidor: o token já diz quem é
				.sessionManagement(sessao -> sessao.sessionCreationPolicy(SessionCreationPolicy.STATELESS))

				// CSRF é um site malicioso usando o cookie de quem está logado. Aqui o cookie só
				// serve para renovar e sair, e vai com SameSite=Strict: o navegador não manda ele
				// em pedido que nasceu em outro site. O resto da API usa o cabeçalho, que outro
				// site não consegue preencher.
				.csrf(AbstractHttpConfigurer::disable)

				// O "sair" é nosso (/api/auth/logout). Este é o /logout que o Spring cria sozinho.
				.logout(AbstractHttpConfigurer::disable)
				.build();
	}

	/**
	 * Pedido sem login: em vez de o Spring Security responder do jeito dele,
	 * passa para o TratadorDeErros, e o 401 sai no mesmo formato dos outros erros.
	 */
	@Bean
	AuthenticationEntryPoint semLogin(@Qualifier("handlerExceptionResolver") HandlerExceptionResolver tratador) {
		return (pedido, resposta, erro) -> tratador.resolveException(pedido, resposta, null, erro);
	}

}
