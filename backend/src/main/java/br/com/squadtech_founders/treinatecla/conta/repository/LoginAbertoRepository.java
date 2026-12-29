package br.com.squadtech_founders.treinatecla.conta.repository;

import java.time.LocalDateTime;
import java.util.Optional;

import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.Repository;
import org.springframework.data.repository.query.Param;
import org.springframework.transaction.annotation.Transactional;

import br.com.squadtech_founders.treinatecla.conta.entity.LoginAberto;

/** Acesso à tabela login_aberto. */
public interface LoginAbertoRepository extends Repository<LoginAberto, Long> {

	LoginAberto save(LoginAberto login);

	Optional<LoginAberto> findByCodigoHash(String codigoHash);

	Optional<LoginAberto> findByCodigoAnteriorHash(String codigoAnteriorHash);

	/**
	 * Troca o código por um novo, se o atual ainda vale. Devolve 1 se trocou e 0
	 * se não achou.
	 *
	 * É um UPDATE só, e não "busca, muda e salva", por causa das abas: se duas
	 * renovarem juntas com o mesmo código, o MySQL atende uma de cada vez, e só a
	 * primeira troca. Com "busca e salva", as duas achariam o código e uma
	 * apagaria a troca da outra.
	 *
	 * clearAutomatically: o UPDATE vai direto ao banco, sem passar pelos objetos
	 * que o Hibernate já tem na memória. Limpar evita ler um valor velho.
	 */
	@Modifying(clearAutomatically = true)
	@Transactional
	@Query("""
			UPDATE LoginAberto l
			SET l.codigoAnteriorHash = :atual, l.codigoHash = :novo, l.trocadoEm = :agora
			WHERE l.codigoHash = :atual AND l.expiraEm > :agora
			""")
	int trocarCodigo(@Param("atual") String atual, @Param("novo") String novo, @Param("agora") LocalDateTime agora);

	void delete(LoginAberto login);

	/** Sair: vale o código atual ou o anterior (outra aba pode ter acabado de trocar). */
	@Modifying
	@Transactional
	@Query("DELETE FROM LoginAberto l WHERE l.codigoHash = :codigo OR l.codigoAnteriorHash = :codigo")
	int encerrar(@Param("codigo") String codigoHash);

	/** Trocou a senha: todos os computadores saem da conta. */
	@Modifying
	@Transactional
	@Query("DELETE FROM LoginAberto l WHERE l.usuario.id = :usuarioId")
	int encerrarTodos(@Param("usuarioId") Long usuarioId);

	/** Faxina: tira os logins vencidos desta pessoa. */
	@Modifying
	@Transactional
	@Query("DELETE FROM LoginAberto l WHERE l.usuario.id = :usuarioId AND l.expiraEm <= :agora")
	int apagarVencidos(@Param("usuarioId") Long usuarioId, @Param("agora") LocalDateTime agora);

	/** A mesma faxina, para quem nunca mais entrou. */
	@Modifying
	@Transactional
	@Query("DELETE FROM LoginAberto l WHERE l.expiraEm <= :agora")
	int apagarVencidosDeTodos(@Param("agora") LocalDateTime agora);

}
