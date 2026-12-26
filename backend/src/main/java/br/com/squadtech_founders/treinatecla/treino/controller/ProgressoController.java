package br.com.squadtech_founders.treinatecla.treino.controller;

import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

import br.com.squadtech_founders.treinatecla.compartilhado.seguranca.AlunoLogado;
import br.com.squadtech_founders.treinatecla.treino.dto.ProgressoDto;
import br.com.squadtech_founders.treinatecla.treino.dto.RecomecoDto;
import br.com.squadtech_founders.treinatecla.treino.service.ProgressoService;
import jakarta.validation.Valid;

/** O progresso de quem está logado. De quem é, só o token diz (AlunoLogado). */
@RestController
@RequestMapping("/api/progresso")
public class ProgressoController {

	private final ProgressoService progressoService;

	private final AlunoLogado alunoLogado;

	public ProgressoController(ProgressoService progressoService, AlunoLogado alunoLogado) {
		this.progressoService = progressoService;
		this.alunoLogado = alunoLogado;
	}

	/**
	 * GET /api/progresso → 200: tudo o que a conta tem. É com ele que outro computador
	 * continua de onde o aluno parou.
	 */
	@GetMapping
	public ProgressoDto buscar() {
		return progressoService.buscar(alunoLogado.id());
	}

	/**
	 * POST /api/progresso → 204: junta o que veio com o que a conta já tem. Mandar a
	 * mesma coisa de novo não muda nada, então na dúvida o navegador manda outra vez.
	 *
	 * 409 = a pessoa apagou o progresso em outro computador, e este ainda não sabe.
	 */
	@PostMapping
	@ResponseStatus(HttpStatus.NO_CONTENT)
	public void juntar(@Valid @RequestBody ProgressoDto progresso) {
		progressoService.juntar(alunoLogado.id(), progresso);
	}

	/**
	 * DELETE /api/progresso → 200: apaga todo o progresso. A conta continua. Não tem
	 * volta: quem confirma com a pessoa é a tela.
	 */
	@DeleteMapping
	public RecomecoDto apagar() {
		return progressoService.apagar(alunoLogado.id());
	}

}
