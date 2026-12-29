package br.com.squadtech_founders.treinatecla.conta.repository;

import java.time.LocalDateTime;
import java.util.Optional;

import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.Repository;
import org.springframework.data.repository.query.Param;
import org.springframework.transaction.annotation.Transactional;

import br.com.squadtech_founders.treinatecla.conta.entity.PedidoDeSenha;

/** Acesso à tabela pedido_senha. */
public interface PedidoDeSenhaRepository extends Repository<PedidoDeSenha, Long> {

	/**
	 * Guarda o pedido novo no lugar do anterior, se houver um.
	 *
	 * É SQL do MySQL (nativeQuery) por causa do ON DUPLICATE KEY UPDATE: criar ou
	 * trocar num comando só. Com "procura e depois salva", dois pedidos no mesmo
	 * instante tentariam criar a mesma linha, e um deles daria erro.
	 */
	@Modifying
	@Transactional
	@Query(nativeQuery = true, value = """
			INSERT INTO pedido_senha (usuario_id, codigo_hash, expira_em)
			VALUES (:usuarioId, :codigoHash, :expiraEm) AS novo
			ON DUPLICATE KEY UPDATE codigo_hash = novo.codigo_hash, expira_em = novo.expira_em
			""")
	void guardar(@Param("usuarioId") Long usuarioId, @Param("codigoHash") String codigoHash,
			@Param("expiraEm") LocalDateTime expiraEm);

	/** O pedido deste código, se o link ainda vale. */
	Optional<PedidoDeSenha> findByCodigoHashAndExpiraEmAfter(String codigoHash, LocalDateTime agora);

	/**
	 * Gasta o link. Devolve 1 se ele valia e 0 se não valia mais.
	 *
	 * Apagar e contar é um comando só: se o mesmo link for usado duas vezes no
	 * mesmo instante, o MySQL atende um de cada vez, e só o primeiro recebe 1.
	 */
	@Modifying
	@Transactional
	@Query("DELETE FROM PedidoDeSenha p WHERE p.codigoHash = :codigoHash AND p.expiraEm > :agora")
	int gastar(@Param("codigoHash") String codigoHash, @Param("agora") LocalDateTime agora);

	/** Faxina: tira os pedidos que ninguém usou a tempo. */
	@Modifying
	@Transactional
	@Query("DELETE FROM PedidoDeSenha p WHERE p.expiraEm <= :agora")
	int apagarVencidos(@Param("agora") LocalDateTime agora);

}
