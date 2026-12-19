package br.com.squadtech_founders.treinatecla.curso.service;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.util.function.SingletonSupplier;

import br.com.squadtech_founders.treinatecla.curso.dto.VocabularioDto;
import br.com.squadtech_founders.treinatecla.curso.mapper.VocabularioMapper;
import br.com.squadtech_founders.treinatecla.curso.repository.PalavraRepository;

/**
 * O vocabulário validado, lido do banco UMA vez e guardado na memória.
 *
 * Por que guardar: o vocabulário só muda por migração do Flyway, e migração
 * só roda quando a API sobe. Enquanto a API está de pé, a lista é sempre a
 * mesma; ler as ~26 mil palavras a cada requisição seria trabalho jogado fora.
 *
 * {@link SingletonSupplier}: calcula na primeira vez que alguém pede e devolve
 * o mesmo objeto nas próximas. Se duas requisições chegarem juntas na primeira
 * vez, só uma faz a consulta (ele é seguro com várias threads).
 */
@Service
public class VocabularioService {

	private final SingletonSupplier<VocabularioDto> vocabulario;

	public VocabularioService(PalavraRepository palavraRepository) {
		this.vocabulario = SingletonSupplier.of(() -> VocabularioMapper.montar(
				palavraRepository.findByAtivaTrueOrderByZipfDescTextoAsc()
						.stream()
						.map(VocabularioMapper::paraDto)
						.toList()));
	}

	/** O vocabulário ativo inteiro, da palavra mais comum para a menos comum. */
	@Transactional(readOnly = true)
	public VocabularioDto vocabulario() {
		return vocabulario.obtain();
	}

}
