package br.com.squadtech_founders.treinatecla.conta.controller;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.CookieValue;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

import br.com.squadtech_founders.treinatecla.conta.dto.AcessoDto;
import br.com.squadtech_founders.treinatecla.conta.dto.CodigoDoLinkDto;
import br.com.squadtech_founders.treinatecla.conta.dto.DonoDoLinkDto;
import br.com.squadtech_founders.treinatecla.conta.dto.LinkPedidoDto;
import br.com.squadtech_founders.treinatecla.conta.dto.PedidoCadastroDto;
import br.com.squadtech_founders.treinatecla.conta.dto.PedidoContaNovaDto;
import br.com.squadtech_founders.treinatecla.conta.service.CadastroService;
import br.com.squadtech_founders.treinatecla.conta.service.LoginFeito;
import br.com.squadtech_founders.treinatecla.conta.service.LoginService;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;

/** Endereços HTTP de criar a conta, na ordem em que a pessoa passa por eles. */
@RestController
@RequestMapping("/api/auth/cadastro")
public class CadastroController {

	private final CadastroService cadastroService;

	private final LoginService loginService;

	public CadastroController(CadastroService cadastroService, LoginService loginService) {
		this.cadastroService = cadastroService;
		this.loginService = loginService;
	}

	/** POST /api/auth/cadastro → 202 ("anotado") sempre, com ou sem conta naquele e-mail. */
	@PostMapping
	@ResponseStatus(HttpStatus.ACCEPTED)
	public LinkPedidoDto pedir(@Valid @RequestBody PedidoCadastroDto pedido, HttpServletRequest http) {
		return cadastroService.pedirLink(pedido.email(), http.getRemoteAddr());
	}

	/** POST /api/auth/cadastro/conferir → 200 se o link ainda vale, ou 400 no campo "codigo". */
	@PostMapping("/conferir")
	public DonoDoLinkDto conferir(@Valid @RequestBody CodigoDoLinkDto pedido) {
		return cadastroService.conferirLink(pedido.codigo());
	}

	/** POST /api/auth/cadastro/concluir → 201: a conta nasce aqui, e a pessoa já entra. */
	@PostMapping("/concluir")
	public ResponseEntity<AcessoDto> concluir(@Valid @RequestBody PedidoContaNovaDto pedido,
			@CookieValue(name = CookieDoLogin.NOME, required = false) String codigoAntigo) {
		LoginFeito feito = cadastroService.concluir(pedido);
		if (codigoAntigo != null) {
			loginService.sair(codigoAntigo); // outra pessoa podia estar logada neste navegador
		}
		return CookieDoLogin.resposta(HttpStatus.CREATED, feito);
	}

}
