package br.com.squadtech_founders.treinatecla.compartilhado.seguranca;

import org.springframework.security.authentication.AuthenticationCredentialsNotFoundException;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.oauth2.server.resource.authentication.JwtAuthenticationToken;
import org.springframework.stereotype.Component;

/**
 * Quem está fazendo este pedido.
 *
 * REGRA DO PROJETO: o id do aluno vem SEMPRE daqui, nunca do endereço, do
 * corpo ou de um parâmetro. O token é assinado pelo servidor: ninguém consegue
 * trocar o id que está dentro dele. Já um "/api/progresso?aluno=7" qualquer
 * pessoa muda para 8. O PortasFechadasTests confere essa regra.
 *
 * É também a única classe que o resto da API conhece do login. Se um dia o
 * login próprio for trocado por outro, os módulos de curso e treino não mudam.
 */
@Component
public class AlunoLogado {

	/** O id do aluno, tirado do token que o Spring Security já conferiu. */
	public long id() {
		Authentication login = SecurityContextHolder.getContext().getAuthentication();
		if (login instanceof JwtAuthenticationToken token) {
			return Long.parseLong(token.getToken().getSubject());
		}
		throw new AuthenticationCredentialsNotFoundException("Pedido sem login");
	}

}
