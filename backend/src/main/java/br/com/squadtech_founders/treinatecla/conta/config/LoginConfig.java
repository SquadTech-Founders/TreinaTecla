package br.com.squadtech_founders.treinatecla.conta.config;

import java.security.NoSuchAlgorithmException;
import java.time.Clock;
import java.util.Map;

import javax.crypto.KeyGenerator;
import javax.crypto.SecretKey;

import org.springframework.boot.context.properties.EnableConfigurationProperties;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.DelegatingPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.oauth2.jose.jws.MacAlgorithm;
import org.springframework.security.oauth2.jwt.JwtDecoder;
import org.springframework.security.oauth2.jwt.JwtEncoder;
import org.springframework.security.oauth2.jwt.JwtValidators;
import org.springframework.security.oauth2.jwt.NimbusJwtDecoder;
import org.springframework.security.oauth2.jwt.NimbusJwtEncoder;

/**
 * As peças do login: como a senha é embaralhada e como o token é assinado.
 *
 * A CHAVE QUE ASSINA OS TOKENS é sorteada quando a API sobe e só existe na
 * memória. Não há segredo no repositório, nem num arquivo, para alguém copiar.
 * Quando a API reinicia, os tokens antigos deixam de valer, e ninguém percebe:
 * o navegador pega outro com o cookie. Se um dia a API rodar em mais de um
 * servidor ao mesmo tempo, a chave vai precisar ser a mesma em todos.
 */
@Configuration(proxyBeanMethods = false)
@EnableConfigurationProperties({ LoginPropriedades.class, CadastroPropriedades.class, SenhaPropriedades.class,
		TermosPropriedades.class })
public class LoginConfig {

	/** Quem emitiu o token. Token de outro sistema não serve aqui. */
	public static final String EMISSOR = "treinatecla";

	private final SecretKey chave = sortearChave();

	/** Assina os tokens novos. */
	@Bean
	JwtEncoder jwtEncoder() {
		return NimbusJwtEncoder.withSecretKey(chave).algorithm(MacAlgorithm.HS256).build();
	}

	/** Confere os tokens que chegam: a assinatura, a validade e quem emitiu. */
	@Bean
	JwtDecoder jwtDecoder() {
		NimbusJwtDecoder decodificador = NimbusJwtDecoder.withSecretKey(chave).macAlgorithm(MacAlgorithm.HS256).build();
		decodificador.setJwtValidator(JwtValidators.createDefaultWithIssuer(EMISSOR));
		return decodificador;
	}

	/**
	 * Senha nunca é guardada: só o bcrypt dela, que não tem volta. O custo deixa
	 * cada conferência lenta de propósito (uns 0,2 s): não atrapalha quem entra,
	 * e atrapalha muito quem tenta milhões de senhas.
	 *
	 * O texto gravado começa com "{bcrypt}". Se um dia o algoritmo mudar, as
	 * senhas antigas continuam funcionando, porque cada uma diz como foi feita.
	 */
	@Bean
	PasswordEncoder passwordEncoder(LoginPropriedades propriedades) {
		return new DelegatingPasswordEncoder("bcrypt",
				Map.of("bcrypt", new BCryptPasswordEncoder(propriedades.custoDaSenha())));
	}

	/** O relógio da API, em UTC. É um bean para os testes poderem mudar a hora. */
	@Bean
	Clock relogio() {
		return Clock.systemUTC();
	}

	private static SecretKey sortearChave() {
		try {
			KeyGenerator gerador = KeyGenerator.getInstance("HmacSHA256");
			gerador.init(256);
			return gerador.generateKey();
		}
		catch (NoSuchAlgorithmException erro) {
			throw new IllegalStateException("Todo Java tem o HmacSHA256", erro);
		}
	}

}
