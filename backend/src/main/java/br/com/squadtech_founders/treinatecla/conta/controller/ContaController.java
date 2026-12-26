package br.com.squadtech_founders.treinatecla.conta.controller;

import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import br.com.squadtech_founders.treinatecla.compartilhado.seguranca.AlunoLogado;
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

}
