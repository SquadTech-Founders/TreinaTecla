package br.com.squadtech_founders.treinatecla.conta.controller;

import org.springframework.http.HttpHeaders;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import br.com.squadtech_founders.treinatecla.compartilhado.seguranca.AlunoLogado;
import br.com.squadtech_founders.treinatecla.conta.dto.PedidoExcluirContaDto;
import br.com.squadtech_founders.treinatecla.conta.dto.PedidoNomeDto;
import br.com.squadtech_founders.treinatecla.conta.dto.UsuarioDto;
import br.com.squadtech_founders.treinatecla.conta.service.ContaService;
import jakarta.validation.Valid;

/**
 * A conta de quem está logado. O endereço é "/me" ("eu"), sem número nenhum: não
 * existe jeito de pedir a conta de outra pessoa.
 */
@RestController
@RequestMapping("/api/me")
public class ContaController {

	private final ContaService contaService;

	private final AlunoLogado alunoLogado;

	public ContaController(ContaService contaService, AlunoLogado alunoLogado) {
		this.contaService = contaService;
		this.alunoLogado = alunoLogado;
	}

	/** GET /api/me → 200 com o nome e o e-mail, ou 401 sem login. */
	@GetMapping
	public UsuarioDto eu() {
		return contaService.buscar(alunoLogado.id());
	}

	/** PATCH /api/me → 200 com a conta já com o nome novo, ou 400 no campo "nome". */
	@PatchMapping
	public UsuarioDto mudarNome(@Valid @RequestBody PedidoNomeDto pedido) {
		return contaService.mudarNome(alunoLogado.id(), pedido.nome());
	}

	/**
	 * POST /api/me/excluir → 204: a conta e tudo o que é dela somem, e o cookie do login
	 * também. Senha errada: 400 no campo "senha".
	 *
	 * É POST, e não DELETE, porque leva a senha no corpo, e DELETE com corpo pode ser
	 * cortado no caminho.
	 */
	@PostMapping("/excluir")
	public ResponseEntity<Void> excluir(@Valid @RequestBody PedidoExcluirContaDto pedido) {
		contaService.excluir(alunoLogado.id(), pedido.senha());
		return ResponseEntity.noContent()
				.header(HttpHeaders.SET_COOKIE, CookieDoLogin.apagado().toString())
				.build();
	}

}
