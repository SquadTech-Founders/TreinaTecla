package br.com.squadtech_founders.treinatecla.conta.repository;

import java.time.LocalDateTime;
import java.util.Optional;

import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.Repository;
import org.springframework.data.repository.query.Param;
import org.springframework.transaction.annotation.Transactional;

import br.com.squadtech_founders.treinatecla.conta.entity.CadastroPendente;

/** Acesso à tabela cadastro_pendente. Mesmo jeito do PedidoDeSenhaRepository. */
public interface CadastroPendenteRepository extends Repository<CadastroPendente, String> {

	/** Guarda o pedido novo no lugar do anterior, se houver um, num comando só. */
	@Modifying
	@Transactional
	@Query(nativeQuery = true, value = """
			INSERT INTO cadastro_pendente (email, codigo_hash, expira_em)
			VALUES (:email, :codigoHash, :expiraEm) AS novo
			ON DUPLICATE KEY UPDATE codigo_hash = novo.codigo_hash, expira_em = novo.expira_em
			""")
	void guardar(@Param("email") String email, @Param("codigoHash") String codigoHash,
			@Param("expiraEm") LocalDateTime expiraEm);

	/** O pedido deste código, se o link ainda vale. */
	Optional<CadastroPendente> findByCodigoHashAndExpiraEmAfter(String codigoHash, LocalDateTime agora);

	/**
	 * Gasta o link. Devolve 1 se ele valia e 0 se não valia mais. Se o mesmo link
	 * for usado duas vezes no mesmo instante, só o primeiro recebe 1.
	 *
	 * O e-mail entra na busca porque é a chave da tabela: assim o MySQL trava as
	 * coisas na mesma ordem do {@link #guardar}, e um não fica esperando o outro.
	 */
	@Modifying
	@Transactional
	@Query("""
			DELETE FROM CadastroPendente c
			WHERE c.email = :email AND c.codigoHash = :codigoHash AND c.expiraEm > :agora
			""")
	int gastar(@Param("email") String email, @Param("codigoHash") String codigoHash,
			@Param("agora") LocalDateTime agora);

	/** Faxina: esquece o e-mail de quem não abriu o link a tempo. */
	@Modifying
	@Transactional
	@Query("DELETE FROM CadastroPendente c WHERE c.expiraEm <= :agora")
	int apagarVencidos(@Param("agora") LocalDateTime agora);

}
