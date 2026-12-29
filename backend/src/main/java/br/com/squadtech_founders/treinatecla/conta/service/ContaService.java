package br.com.squadtech_founders.treinatecla.conta.service;

import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;

import br.com.squadtech_founders.treinatecla.compartilhado.DepoisDaResposta;
import br.com.squadtech_founders.treinatecla.compartilhado.email.EmailPropriedades;
import br.com.squadtech_founders.treinatecla.compartilhado.email.EnviadorDeEmail;
import br.com.squadtech_founders.treinatecla.compartilhado.erro.PedidoRecusadoException;
import br.com.squadtech_founders.treinatecla.conta.config.LoginPropriedades;
import br.com.squadtech_founders.treinatecla.conta.dto.UsuarioDto;
import br.com.squadtech_founders.treinatecla.conta.entity.Usuario;
import br.com.squadtech_founders.treinatecla.conta.mapper.UsuarioMapper;
import br.com.squadtech_founders.treinatecla.conta.repository.UsuarioRepository;

/**
 * A conta de quem está logado: ver, mudar o nome e excluir. Criar fica no
 * CadastroService; entrar e sair, no LoginService.
 */
@Service
public class ContaService {

	private final UsuarioRepository usuarios;

	private final PasswordEncoder codificador;

	private final LimiteDeTentativas limite;

	private final LoginPropriedades propriedades;

	private final EnviadorDeEmail enviador;

	private final DepoisDaResposta depois;

	private final String enderecoDoApp;

	public ContaService(UsuarioRepository usuarios, PasswordEncoder codificador, LimiteDeTentativas limite,
			LoginPropriedades propriedades, EnviadorDeEmail enviador, DepoisDaResposta depois,
			EmailPropriedades email) {
		this.usuarios = usuarios;
		this.codificador = codificador;
		this.limite = limite;
		this.propriedades = propriedades;
		this.enviador = enviador;
		this.depois = depois;
		this.enderecoDoApp = email.enderecoDoApp();
	}

	/** A conta do aluno logado. */
	public UsuarioDto buscar(long id) {
		return UsuarioMapper.paraDto(contaDe(id));
	}

	/** Muda como o app chama a pessoa, e devolve a conta já com o nome novo. */
	public UsuarioDto mudarNome(long id, String nome) {
		usuarios.trocarNome(id, nome);
		return buscar(id);
	}

	/**
	 * Exclui a conta e tudo o que é dela, na hora e sem volta. Todos os computadores
	 * saem, porque os logins abertos são apagados junto.
	 */
	public void excluir(long id, String senha) {
		// A mesma contagem de mudar a senha: quem senta num computador que ficou aberto não
		// ganha mais 5 chutes por trocar de botão
		String chave = LimiteDeTentativas.chaveDaSenhaAtual(id);
		limite.contar(chave, propriedades.tentativasPorContaEIp());

		Usuario usuario = contaDe(id);
		String hash = usuario.getSenhaHash();
		// 0 = trocaram a senha enquanto esta era conferida: vale a nova
		if (!codificador.matches(senha, hash) || usuarios.excluirSeSenhaForEsta(id, hash) != 1) {
			throw PedidoRecusadoException.campo("senha", "Essa não é a sua senha.");
		}
		limite.zerar(chave);
		depois.rodar("O e-mail da conta excluída não saiu",
				() -> enviador.mandar(usuario.getEmail(), EmailsDaConta.contaExcluida(enderecoDoApp)));
	}

	private Usuario contaDe(long id) {
		return usuarios.findById(id)
				// O token ainda vale, mas a conta já foi excluída
				.orElseThrow(() -> PedidoRecusadoException.com(HttpStatus.UNAUTHORIZED,
						"Entra na sua conta pra continuar."));
	}

}
