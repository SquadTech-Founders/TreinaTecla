package br.com.squadtech_founders.treinatecla.conta.service;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;

import br.com.squadtech_founders.treinatecla.compartilhado.erro.PedidoRecusadoException;
import br.com.squadtech_founders.treinatecla.conta.dto.UsuarioDto;
import br.com.squadtech_founders.treinatecla.conta.mapper.UsuarioMapper;
import br.com.squadtech_founders.treinatecla.conta.repository.UsuarioRepository;

/** A conta de quem está logado. Criar fica no CadastroService; entrar e sair, no LoginService. */
@Service
public class ContaService {

	private final UsuarioRepository usuarios;

	public ContaService(UsuarioRepository usuarios) {
		this.usuarios = usuarios;
	}

	/** A conta do aluno logado. */
	public UsuarioDto buscar(long id) {
		return usuarios.findById(id)
				.map(UsuarioMapper::paraDto)
				// O token ainda vale, mas a conta já foi excluída
				.orElseThrow(() -> PedidoRecusadoException.com(HttpStatus.UNAUTHORIZED,
						"Entra na sua conta pra continuar."));
	}

	/** Muda como o app chama a pessoa, e devolve a conta já com o nome novo. */
	public UsuarioDto mudarNome(long id, String nome) {
		usuarios.trocarNome(id, nome);
		return buscar(id);
	}

}
