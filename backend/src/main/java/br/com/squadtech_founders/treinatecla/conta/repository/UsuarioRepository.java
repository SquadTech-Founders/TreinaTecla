package br.com.squadtech_founders.treinatecla.conta.repository;

import java.util.Optional;

import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.Repository;
import org.springframework.data.repository.query.Param;
import org.springframework.transaction.annotation.Transactional;

import br.com.squadtech_founders.treinatecla.conta.entity.Usuario;

/**
 * Acesso à tabela usuario.
 *
 * Mesmo jeito do EtapaRepository: só existem os métodos declarados aqui. Não há
 * um "listar todos", porque nenhuma tela do aluno pode ver as contas dos outros.
 */
public interface UsuarioRepository extends Repository<Usuario, Long> {

	Usuario save(Usuario usuario);

	Optional<Usuario> findById(Long id);

	Optional<Usuario> findByEmail(String email);

	boolean existsByEmail(String email);

	/** Muda só a senha: o resto da conta fica como está no banco. */
	@Modifying
	@Transactional
	@Query("UPDATE Usuario u SET u.senhaHash = :senhaHash WHERE u.id = :id")
	int trocarSenha(@Param("id") Long id, @Param("senhaHash") String senhaHash);

	/**
	 * Muda a senha só se ela ainda for a que a pessoa acabou de provar que sabe.
	 * Devolve 0 se alguém trocou nesse meio-tempo, por exemplo pelo link do e-mail.
	 */
	@Modifying
	@Transactional
	@Query("UPDATE Usuario u SET u.senhaHash = :nova WHERE u.id = :id AND u.senhaHash = :atual")
	int trocarSenhaSeForEsta(@Param("id") Long id, @Param("atual") String hashAtual, @Param("nova") String hashNovo);

	@Modifying
	@Transactional
	@Query("UPDATE Usuario u SET u.nome = :nome WHERE u.id = :id")
	int trocarNome(@Param("id") Long id, @Param("nome") String nome);

	/**
	 * Exclui a conta só se a senha ainda for a que a pessoa acabou de provar que sabe.
	 * Devolve 0 se ela mudou nesse meio-tempo.
	 *
	 * O progresso, os logins e os pedidos de senha vão junto: quem apaga é o banco (ON
	 * DELETE CASCADE), então uma tabela nova não depende de alguém lembrar dela aqui.
	 */
	@Modifying
	@Transactional
	@Query("DELETE FROM Usuario u WHERE u.id = :id AND u.senhaHash = :atual")
	int excluirSeSenhaForEsta(@Param("id") Long id, @Param("atual") String hashAtual);

}
