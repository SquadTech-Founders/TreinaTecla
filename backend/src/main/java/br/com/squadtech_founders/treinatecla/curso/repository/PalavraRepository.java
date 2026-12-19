package br.com.squadtech_founders.treinatecla.curso.repository;

import java.util.List;

import org.springframework.data.repository.Repository;

import br.com.squadtech_founders.treinatecla.curso.entity.Palavra;

/**
 * Acesso à tabela palavra.
 *
 * Mesmo jeito do EtapaRepository: estende o {@link Repository} "vazio", então
 * só existem os métodos declarados aqui (nada de save ou delete).
 *
 * O nome do método vira a consulta:
 * findBy Ativa True + OrderBy Zipf Desc + Texto Asc =
 * SELECT ... FROM palavra WHERE ativa = true ORDER BY zipf DESC, texto ASC.
 * O desempate pelo texto deixa a ordem sempre igual, e a versão do
 * vocabulário (VocabularioMapper) também.
 */
public interface PalavraRepository extends Repository<Palavra, Integer> {

	List<Palavra> findByAtivaTrueOrderByZipfDescTextoAsc();

}
