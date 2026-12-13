package br.com.squadtech_founders.treinatecla.curso.repository;

import java.util.List;

import org.springframework.data.repository.Repository;

import br.com.squadtech_founders.treinatecla.curso.entity.Etapa;

/**
 * Acesso à tabela etapa.
 *
 * Estende o {@link Repository} "vazio" (e não o JpaRepository) de propósito:
 * só existem os métodos declarados aqui. Como o catálogo só muda por
 * migração, a API nem tem um save() ou delete() para chamar sem querer.
 *
 * O Spring Data cria a consulta pelo nome do método:
 * findAll + OrderBy Modulo Asc = SELECT ... FROM etapa ORDER BY modulo.
 */
public interface EtapaRepository extends Repository<Etapa, String> {

	List<Etapa> findAllByOrderByModuloAsc();

}
