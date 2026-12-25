package br.com.squadtech_founders.treinatecla.conta.controller;

import java.time.Duration;

import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseCookie;
import org.springframework.http.ResponseEntity;

import br.com.squadtech_founders.treinatecla.conta.dto.AcessoDto;
import br.com.squadtech_founders.treinatecla.conta.service.LoginFeito;

/**
 * O cookie que guarda o código de renovação, e a resposta que leva ele.
 *
 * - HttpOnly: o JavaScript da página não consegue ler. Se um dia entrar um
 *   script malicioso no site, ele não leva a chave embora.
 * - Secure: só viaja em HTTPS. Chrome, Edge e Firefox abrem exceção para o
 *   localhost, então no desenvolvimento funciona igual.
 * - SameSite=Strict: não vai em pedido que nasceu em outro site.
 * - Path=/api/auth: só vai para os endereços do login, não em cada pedido.
 */
final class CookieDoLogin {

	static final String NOME = "treinatecla_login";

	private CookieDoLogin() {
	}

	/** @param guardarPor null = cookie de sessão: some ao fechar o navegador */
	static ResponseCookie com(String codigo, Duration guardarPor) {
		return base(codigo).maxAge(guardarPor == null ? Duration.ofSeconds(-1) : guardarPor).build();
	}

	/** Prazo zero: o navegador apaga o cookie na hora. */
	static ResponseCookie apagado() {
		return base("").maxAge(Duration.ZERO).build();
	}

	/** A resposta de quem entrou: o acesso no corpo e, se o código é novo, o cookie. */
	static ResponseEntity<AcessoDto> resposta(HttpStatus status, LoginFeito feito) {
		ResponseEntity.BodyBuilder resposta = ResponseEntity.status(status);
		if (feito.codigo() != null) {
			resposta.header(HttpHeaders.SET_COOKIE, com(feito.codigo(), feito.guardarPor()).toString());
		}
		return resposta.body(feito.acesso());
	}

	private static ResponseCookie.ResponseCookieBuilder base(String valor) {
		return ResponseCookie.from(NOME, valor)
				.httpOnly(true)
				.secure(true)
				.sameSite("Strict")
				.path("/api/auth");
	}

}
