package br.com.squadtech_founders.treinatecla.conta.service;

import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;

import br.com.squadtech_founders.treinatecla.compartilhado.erro.PedidoRecusadoException;
import br.com.squadtech_founders.treinatecla.conta.dto.PedidoCadastroDto;
import br.com.squadtech_founders.treinatecla.conta.dto.UsuarioDto;
import br.com.squadtech_founders.treinatecla.conta.entity.Usuario;
import br.com.squadtech_founders.treinatecla.conta.mapper.UsuarioMapper;
import br.com.squadtech_founders.treinatecla.conta.repository.UsuarioRepository;

/** As regras da conta em si: criar e consultar. Entrar e sair ficam no LoginService. */
@Service
public class ContaService {

	private final UsuarioRepository usuarios;

	private final PasswordEncoder codificador;

	public ContaService(UsuarioRepository usuarios, PasswordEncoder codificador) {
		this.usuarios = usuarios;
		this.codificador = codificador;
	}

	/**
	 * Cria a conta, ou recusa com a frase neutra se o e-mail já tem uma.
	 *
	 * O e-mail é conferido duas vezes: aqui, para responder rápido, e pelo UNIQUE
	 * do banco, porque dois cadastros iguais podem chegar no mesmo instante.
	 */
	public Usuario criar(PedidoCadastroDto pedido) {
		if (usuarios.existsByEmail(pedido.email())) {
			throw emailRecusado();
		}
		String hash = codificador.encode(pedido.senha());
		try {
			return usuarios.save(new Usuario(pedido.nome(), pedido.email(), hash));
		}
		catch (DataIntegrityViolationException chegouOutroIgual) {
			throw emailRecusado();
		}
	}

	/** A conta do aluno logado. */
	public UsuarioDto buscar(long id) {
		return usuarios.findById(id)
				.map(UsuarioMapper::paraDto)
				// O token ainda vale, mas a conta já foi excluída
				.orElseThrow(() -> PedidoRecusadoException.com(HttpStatus.UNAUTHORIZED,
						"Entra na sua conta pra continuar."));
	}

	/** Não diz que o e-mail existe (escolha do dono). A H33b fecha isso de vez, confirmando por e-mail. */
	private static PedidoRecusadoException emailRecusado() {
		return PedidoRecusadoException.com(HttpStatus.CONFLICT,
				"Não deu pra criar a conta com esse e-mail. Já tem uma? Entra.");
	}

}
