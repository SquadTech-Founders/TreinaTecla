package br.com.squadtech_founders.treinatecla.curso.controller;

import org.springframework.http.CacheControl;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import br.com.squadtech_founders.treinatecla.curso.dto.VocabularioDto;
import br.com.squadtech_founders.treinatecla.curso.service.VocabularioService;

/**
 * Endereço HTTP do vocabulário validado (doc 02 §13).
 *
 * A resposta tem uns 1,3 MB, então ela é "cacheável" de dois jeitos:
 * <ul>
 * <li><b>ETag</b>: a resposta leva a versão do vocabulário. Na próxima vez,
 * o navegador manda essa versão no If-None-Match; se ela não mudou, o Spring
 * responde 304 (Not Modified), sem corpo, e o navegador usa a cópia que já
 * tem. Quem faz essa conferência é o próprio Spring, ao ver o ETag na
 * ResponseEntity.</li>
 * <li><b>gzip</b>: o Tomcat comprime a resposta (server.compression no
 * application.properties) para uns 250 KB.</li>
 * </ul>
 * O ETag é FRACO (W/"..."): diz "mesmo conteúdo", e não "mesmos bytes". O
 * Tomcat não comprime resposta com ETag forte, porque comprimida ela teria
 * outros bytes.
 *
 * Cache-Control: no-cache não quer dizer "não guarde": quer dizer "guarde, mas
 * pergunte antes de usar". Depois de um deploy com vocabulário novo, ninguém
 * fica com a lista velha.
 */
@RestController
@RequestMapping("/api/vocabulario")
public class VocabularioController {

	private final VocabularioService vocabularioService;

	public VocabularioController(VocabularioService vocabularioService) {
		this.vocabularioService = vocabularioService;
	}

	/** GET /api/vocabulario → 200 com o vocabulário inteiro, ou 304 se o navegador já tem esta versão. */
	@GetMapping
	public ResponseEntity<VocabularioDto> vocabulario() {
		VocabularioDto vocabulario = vocabularioService.vocabulario();
		return ResponseEntity.ok()
				.cacheControl(CacheControl.noCache())
				.eTag("W/\"" + vocabulario.versao() + "\"")
				.body(vocabulario);
	}

}
