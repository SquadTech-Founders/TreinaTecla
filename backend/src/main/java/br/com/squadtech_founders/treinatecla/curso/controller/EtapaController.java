package br.com.squadtech_founders.treinatecla.curso.controller;

import java.util.List;

import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import br.com.squadtech_founders.treinatecla.curso.dto.EtapaDto;
import br.com.squadtech_founders.treinatecla.curso.service.EtapaService;

/**
 * Endereços HTTP do catálogo de módulos.
 *
 * O controller só traduz HTTP ↔ Java: recebe o pedido, chama o service e
 * devolve o resultado. O Spring transforma a lista de EtapaDto em JSON.
 */
@RestController
@RequestMapping("/api/etapas")
public class EtapaController {

	private final EtapaService etapaService;

	public EtapaController(EtapaService etapaService) {
		this.etapaService = etapaService;
	}

	/** GET /api/etapas → 200 com os módulos do curso, na ordem. */
	@GetMapping
	public List<EtapaDto> listar() {
		return etapaService.listar();
	}

}
