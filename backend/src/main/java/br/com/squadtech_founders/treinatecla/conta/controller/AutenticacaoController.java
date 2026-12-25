package br.com.squadtech_founders.treinatecla.conta.controller;

import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.CookieValue;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import br.com.squadtech_founders.treinatecla.conta.dto.AcessoDto;
import br.com.squadtech_founders.treinatecla.conta.dto.PedidoCadastroDto;
import br.com.squadtech_founders.treinatecla.conta.dto.PedidoLoginDto;
import br.com.squadtech_founders.treinatecla.conta.service.LoginFeito;
import br.com.squadtech_founders.treinatecla.conta.service.LoginService;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;

/**
 * Endereços HTTP do login. O token vai no corpo da resposta; o código que renova
 * vai só no cookie ({@link CookieDoLogin}).
 */
@RestController
@RequestMapping("/api/auth")
public class AutenticacaoController {

	private final LoginService loginService;

	public AutenticacaoController(LoginService loginService) {
		this.loginService = loginService;
	}

	/** POST /api/auth/cadastro → 201: cria a conta e já entra. */
	@PostMapping("/cadastro")
	public ResponseEntity<AcessoDto> cadastrar(@Valid @RequestBody PedidoCadastroDto pedido,
			@CookieValue(name = CookieDoLogin.NOME, required = false) String codigoAntigo,
			HttpServletRequest http) {
		LoginFeito feito = loginService.cadastrar(pedido, http.getRemoteAddr());
		encerrarAntigo(codigoAntigo);
		return resposta(HttpStatus.CREATED, feito);
	}

	/** POST /api/auth/login → 200 com o token, ou 401. */
	@PostMapping("/login")
	public ResponseEntity<AcessoDto> entrar(@Valid @RequestBody PedidoLoginDto pedido,
			@CookieValue(name = CookieDoLogin.NOME, required = false) String codigoAntigo,
			HttpServletRequest http) {
		LoginFeito feito = loginService.entrar(pedido, http.getRemoteAddr());
		encerrarAntigo(codigoAntigo);
		return resposta(HttpStatus.OK, feito);
	}

	/** POST /api/auth/refresh → 200 com outro token, ou 401 se precisa entrar de novo. */
	@PostMapping("/refresh")
	public ResponseEntity<AcessoDto> renovar(
			@CookieValue(name = CookieDoLogin.NOME, required = false) String codigo) {
		if (codigo == null) {
			return precisaEntrar();
		}
		return loginService.renovar(codigo)
				.map(feito -> resposta(HttpStatus.OK, feito))
				.orElseGet(AutenticacaoController::precisaEntrar);
	}

	/** POST /api/auth/logout → 204 sempre, mesmo se já tinha saído. */
	@PostMapping("/logout")
	public ResponseEntity<Void> sair(@CookieValue(name = CookieDoLogin.NOME, required = false) String codigo) {
		encerrarAntigo(codigo);
		return ResponseEntity.noContent()
				.header(HttpHeaders.SET_COOKIE, CookieDoLogin.apagado().toString())
				.build();
	}

	/** Entrou de novo no mesmo navegador: o login que estava aberto nele acabou. */
	private void encerrarAntigo(String codigo) {
		if (codigo != null) {
			loginService.sair(codigo);
		}
	}

	private static ResponseEntity<AcessoDto> resposta(HttpStatus status, LoginFeito feito) {
		ResponseEntity.BodyBuilder resposta = ResponseEntity.status(status);
		if (feito.codigo() != null) {
			resposta.header(HttpHeaders.SET_COOKIE, CookieDoLogin.com(feito.codigo(), feito.guardarPor()).toString());
		}
		return resposta.body(feito.acesso());
	}

	/** 401 sem corpo: não é um erro para mostrar na tela, só "não tem login aberto". */
	private static ResponseEntity<AcessoDto> precisaEntrar() {
		return ResponseEntity.status(HttpStatus.UNAUTHORIZED)
				.header(HttpHeaders.WWW_AUTHENTICATE, "Bearer")
				.header(HttpHeaders.SET_COOKIE, CookieDoLogin.apagado().toString())
				.build();
	}

}
