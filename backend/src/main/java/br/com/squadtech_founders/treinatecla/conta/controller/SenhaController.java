package br.com.squadtech_founders.treinatecla.conta.controller;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.CookieValue;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

import br.com.squadtech_founders.treinatecla.compartilhado.seguranca.AlunoLogado;
import br.com.squadtech_founders.treinatecla.conta.dto.AcessoDto;
import br.com.squadtech_founders.treinatecla.conta.dto.CodigoDoLinkDto;
import br.com.squadtech_founders.treinatecla.conta.dto.DonoDoLinkDto;
import br.com.squadtech_founders.treinatecla.conta.dto.LinkPedidoDto;
import br.com.squadtech_founders.treinatecla.conta.dto.PedidoLinkDto;
import br.com.squadtech_founders.treinatecla.conta.dto.PedidoMudarSenhaDto;
import br.com.squadtech_founders.treinatecla.conta.dto.PedidoNovaSenhaDto;
import br.com.squadtech_founders.treinatecla.conta.service.LoginFeito;
import br.com.squadtech_founders.treinatecla.conta.service.LoginService;
import br.com.squadtech_founders.treinatecla.conta.service.SenhaService;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;

/**
 * Endereços HTTP da senha: os três do "Esqueci minha senha", na ordem em que a
 * pessoa passa por eles, e o de quem está logado.
 */
@RestController
@RequestMapping("/api/auth/senha")
public class SenhaController {

	private final SenhaService senhaService;

	private final LoginService loginService;

	private final AlunoLogado alunoLogado;

	public SenhaController(SenhaService senhaService, LoginService loginService, AlunoLogado alunoLogado) {
		this.senhaService = senhaService;
		this.loginService = loginService;
		this.alunoLogado = alunoLogado;
	}

	/** POST /api/auth/senha/pedir → 202 ("anotado") sempre, com ou sem conta. */
	@PostMapping("/pedir")
	@ResponseStatus(HttpStatus.ACCEPTED)
	public LinkPedidoDto pedir(@Valid @RequestBody PedidoLinkDto pedido, HttpServletRequest http) {
		return senhaService.pedirLink(pedido.email(), http.getRemoteAddr());
	}

	/** POST /api/auth/senha/conferir → 200 se o link ainda vale, ou 400 no campo "codigo". */
	@PostMapping("/conferir")
	public DonoDoLinkDto conferir(@Valid @RequestBody CodigoDoLinkDto pedido) {
		return senhaService.conferirLink(pedido.codigo());
	}

	/** POST /api/auth/senha/trocar → 200: troca a senha e já entra, igual ao login. */
	@PostMapping("/trocar")
	public ResponseEntity<AcessoDto> trocar(@Valid @RequestBody PedidoNovaSenhaDto pedido,
			@CookieValue(name = CookieDoLogin.NOME, required = false) String codigoAntigo,
			HttpServletRequest http) {
		LoginFeito feito = senhaService.trocar(pedido, http.getRemoteAddr());
		if (codigoAntigo != null) {
			loginService.sair(codigoAntigo); // outra pessoa podia estar logada neste navegador
		}
		return CookieDoLogin.resposta(HttpStatus.OK, feito);
	}

	/**
	 * POST /api/auth/senha/mudar → 200: muda a senha de quem está logado, com um token
	 * e um cookie novos. Este pede o token, ao contrário dos outros três.
	 *
	 * Mora em /api/auth, e não em /api/me, por causa do cookie: ele só vai para cá, e é
	 * ele que diz se a pessoa tinha marcado "Continuar conectado".
	 */
	@PostMapping("/mudar")
	public ResponseEntity<AcessoDto> mudar(@Valid @RequestBody PedidoMudarSenhaDto pedido,
			@CookieValue(name = CookieDoLogin.NOME, required = false) String codigo,
			HttpServletRequest http) {
		boolean continuar = codigo != null && loginService.continuaConectado(codigo);
		return CookieDoLogin.resposta(HttpStatus.OK,
				senhaService.mudar(alunoLogado.id(), pedido, http.getRemoteAddr(), continuar));
	}

}
