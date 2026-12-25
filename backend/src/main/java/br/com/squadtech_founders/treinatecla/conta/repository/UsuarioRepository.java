package br.com.squadtech_founders.treinatecla.conta.repository;

import java.util.Optional;

import org.springframework.data.repository.Repository;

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

}
