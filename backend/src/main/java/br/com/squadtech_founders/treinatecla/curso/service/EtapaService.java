package br.com.squadtech_founders.treinatecla.curso.service;

import java.util.List;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import br.com.squadtech_founders.treinatecla.curso.dto.EtapaDto;
import br.com.squadtech_founders.treinatecla.curso.mapper.EtapaMapper;
import br.com.squadtech_founders.treinatecla.curso.repository.EtapaRepository;

/**
 * Regras de negócio do catálogo de módulos.
 *
 * Hoje só lista, mas é aqui que as regras entram quando aparecerem: o
 * controller só cuida de HTTP, e o repository só cuida do banco.
 */
@Service
public class EtapaService {

	private final EtapaRepository etapaRepository;

	/** O Spring entrega o repository pelo construtor (injeção de dependência). */
	public EtapaService(EtapaRepository etapaRepository) {
		this.etapaRepository = etapaRepository;
	}

	/**
	 * Todos os módulos, na ordem do curso (1 a 5).
	 *
	 * readOnly: só leitura. O Hibernate não precisa vigiar mudanças nos
	 * objetos, e o banco sabe que nada vai ser gravado.
	 */
	@Transactional(readOnly = true)
	public List<EtapaDto> listar() {
		return etapaRepository.findAllByOrderByModuloAsc()
				.stream()
				.map(EtapaMapper::paraDto)
				.toList();
	}

}
