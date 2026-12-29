package br.com.squadtech_founders.treinatecla.conta.service;

import java.time.Clock;
import java.time.LocalDateTime;

import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.support.TransactionOperations;

import br.com.squadtech_founders.treinatecla.compartilhado.DepoisDaResposta;
import br.com.squadtech_founders.treinatecla.compartilhado.email.EmailPropriedades;
import br.com.squadtech_founders.treinatecla.compartilhado.email.EnviadorDeEmail;
import br.com.squadtech_founders.treinatecla.compartilhado.erro.PedidoRecusadoException;
import br.com.squadtech_founders.treinatecla.conta.config.LoginPropriedades;
import br.com.squadtech_founders.treinatecla.conta.config.SenhaPropriedades;
import br.com.squadtech_founders.treinatecla.conta.dto.DonoDoLinkDto;
import br.com.squadtech_founders.treinatecla.conta.dto.LinkPedidoDto;
import br.com.squadtech_founders.treinatecla.conta.dto.PedidoMudarSenhaDto;
import br.com.squadtech_founders.treinatecla.conta.dto.PedidoNovaSenhaDto;
import br.com.squadtech_founders.treinatecla.conta.entity.PedidoDeSenha;
import br.com.squadtech_founders.treinatecla.conta.entity.Usuario;
import br.com.squadtech_founders.treinatecla.conta.repository.LoginAbertoRepository;
import br.com.squadtech_founders.treinatecla.conta.repository.PedidoDeSenhaRepository;
import br.com.squadtech_founders.treinatecla.conta.repository.UsuarioRepository;

/**
 * Troca de senha, de dois jeitos: "Esqueci minha senha", com um link por e-mail,
 * e pelas Configurações, para quem está logado e sabe a atual.
 *
 * Ter o link é a prova de que a pessoa lê aquele e-mail. Por isso ele é tratado
 * como uma senha: sorteado, guardado só como hash, com prazo curto e de uso
 * único.
 */
@Service
public class SenhaService {

	/** Vai para o log. O README ensina a procurar por ela. */
	private static final String EMAIL_NAO_SAIU = "O e-mail da senha não saiu";

	private final UsuarioRepository usuarios;

	private final PedidoDeSenhaRepository pedidos;

	private final LoginAbertoRepository logins;

	private final LoginService loginService;

	private final PasswordEncoder codificador;

	private final LimiteDeTentativas limite;

	private final EnviadorDeEmail enviador;

	private final DepoisDaResposta depois;

	private final TransactionOperations transacao;

	private final SenhaPropriedades propriedades;

	private final LoginPropriedades loginPropriedades;

	private final String enderecoDoApp;

	private final Clock relogio;

	public SenhaService(UsuarioRepository usuarios, PedidoDeSenhaRepository pedidos, LoginAbertoRepository logins,
			LoginService loginService, PasswordEncoder codificador, LimiteDeTentativas limite,
			EnviadorDeEmail enviador, DepoisDaResposta depois, TransactionOperations transacao,
			SenhaPropriedades propriedades, LoginPropriedades loginPropriedades, EmailPropriedades email,
			Clock relogio) {
		this.usuarios = usuarios;
		this.pedidos = pedidos;
		this.logins = logins;
		this.loginService = loginService;
		this.codificador = codificador;
		this.limite = limite;
		this.enviador = enviador;
		this.depois = depois;
		this.transacao = transacao;
		this.propriedades = propriedades;
		this.loginPropriedades = loginPropriedades;
		this.enderecoDoApp = email.enderecoDoApp();
		this.relogio = relogio;
	}

	/**
	 * Pede o link. A resposta não diz se o e-mail tem conta, nem pelo tempo que
	 * leva: tudo o que depende disso roda depois, com a resposta já entregue.
	 */
	public LinkPedidoDto pedirLink(String email, String ip) {
		limite.contar("senha|" + email, propriedades.pedidosPorConta());
		limite.contar("senha|" + ip, propriedades.pedidosPorIp());
		depois.rodar(EMAIL_NAO_SAIU, () -> mandarLink(email));
		return new LinkPedidoDto(propriedades.validadeDoLink().toMinutes());
	}

	private void mandarLink(String email) {
		usuarios.findByEmail(email).ifPresent(usuario -> {
			String codigo = CodigoSecreto.sortear();
			pedidos.guardar(usuario.getId(), CodigoSecreto.hashDe(codigo),
					LocalDateTime.now(relogio).plus(propriedades.validadeDoLink()));
			// O que vem depois do # o navegador não manda para servidor nenhum: o código
			// não fica em log e não vaza para outro site
			String link = enderecoDoApp + "/nova-senha#codigo=" + codigo;
			enviador.mandar(usuario.getEmail(),
					EmailsDaConta.linkDeSenha(link, propriedades.validadeDoLink().toMinutes()));
		});
	}

	/** O link ainda vale? A tela pergunta ao abrir, antes de pedir a senha nova. */
	public DonoDoLinkDto conferirLink(String codigo) {
		return new DonoDoLinkDto(donoDoLink(CodigoSecreto.hashDe(codigo)).getEmail());
	}

	/**
	 * Troca a senha, derruba todos os logins abertos e já entra neste navegador.
	 *
	 * Trocar a senha, gastar o link e derrubar os logins é tudo ou nada: numa
	 * transação só. O bcrypt fica antes dela, para não segurar uma conexão com o
	 * banco enquanto trabalha.
	 */
	public LoginFeito trocar(PedidoNovaSenhaDto pedido, String ip) {
		String codigoHash = CodigoSecreto.hashDe(pedido.codigo());
		Usuario usuario = donoDoLink(codigoHash);
		// Senha fraca não gasta o link: a pessoa só está escolhendo a senha
		RegrasDaSenha.problema(pedido.senha(), usuario.getNome(), usuario.getEmail()).ifPresent(problema -> {
			throw PedidoRecusadoException.campo("senha", problema);
		});

		String senhaHash = codificador.encode(pedido.senha());
		transacao.executeWithoutResult(status -> {
			// A senha vem primeiro porque quem mexe na conta ao mesmo tempo (outro pedido de
			// link, alguém entrando) também passa pela linha dela, e aí forma fila. Na outra
			// ordem, um esperaria pelo outro para sempre (deadlock).
			usuarios.trocarSenha(usuario.getId(), senhaHash);
			if (pedidos.gastar(codigoHash, LocalDateTime.now(relogio)) != 1) {
				throw linkNaoVale(); // já usaram este link neste instante: desfaz a troca
			}
			logins.encerrarTodos(usuario.getId());
		});

		avisarQueMudou(usuario);
		return loginService.entrarDepoisDaTroca(usuario, ip, false);
	}

	/**
	 * Quem está logado muda a senha, provando que sabe a atual. O resto é igual ao
	 * link: os outros computadores saem, o aviso vai por e-mail, e este navegador
	 * continua dentro, com um login novo.
	 *
	 * @param continuarConectado o que a pessoa tinha escolhido ao entrar aqui
	 */
	public LoginFeito mudar(long alunoId, PedidoMudarSenhaDto pedido, String ip, boolean continuarConectado) {
		// Conta antes de conferir, como no login: um computador que ficou aberto não vira
		// um lugar para adivinhar a senha
		String chave = LimiteDeTentativas.chaveDaSenhaAtual(alunoId);
		limite.contar(chave, loginPropriedades.tentativasPorContaEIp());

		Usuario usuario = usuarios.findById(alunoId)
				// O token ainda vale, mas a conta já foi excluída
				.orElseThrow(() -> PedidoRecusadoException.com(HttpStatus.UNAUTHORIZED,
						"Entra na sua conta pra continuar."));
		String hashAtual = usuario.getSenhaHash();
		if (!codificador.matches(pedido.senhaAtual(), hashAtual)) {
			throw senhaAtualNaoBate();
		}
		limite.zerar(chave);
		if (pedido.senha().equals(pedido.senhaAtual())) {
			throw PedidoRecusadoException.campo("senha", "Essa é a mesma de agora. Escolhe outra.");
		}
		RegrasDaSenha.problema(pedido.senha(), usuario.getNome(), usuario.getEmail()).ifPresent(problema -> {
			throw PedidoRecusadoException.campo("senha", problema);
		});

		String hashNovo = codificador.encode(pedido.senha());
		transacao.executeWithoutResult(status -> {
			// A senha primeiro, como no trocar(): é a linha da conta que faz a fila
			if (usuarios.trocarSenhaSeForEsta(alunoId, hashAtual, hashNovo) != 1) {
				throw senhaAtualNaoBate(); // trocaram pelo link neste instante: vale a de lá
			}
			logins.encerrarTodos(alunoId);
		});

		avisarQueMudou(usuario);
		return loginService.entrarDepoisDaTroca(usuario, ip, continuarConectado);
	}

	private void avisarQueMudou(Usuario usuario) {
		depois.rodar(EMAIL_NAO_SAIU, () -> enviador.mandar(usuario.getEmail(),
				EmailsDaConta.senhaMudou(enderecoDoApp + "/esqueci-senha")));
	}

	private static PedidoRecusadoException senhaAtualNaoBate() {
		return PedidoRecusadoException.campo("senhaAtual", "Essa não é a sua senha atual.");
	}

	private Usuario donoDoLink(String codigoHash) {
		return pedidos.findByCodigoHashAndExpiraEmAfter(codigoHash, LocalDateTime.now(relogio))
				.map(PedidoDeSenha::getUsuarioId)
				.flatMap(usuarios::findById)
				.orElseThrow(this::linkNaoVale);
	}

	/** Vencido, usado, trocado por outro ou inventado: a mesma resposta para todos. */
	private PedidoRecusadoException linkNaoVale() {
		return PedidoRecusadoException.campo("codigo",
				"Ele dura %d minutos e funciona uma vez só. Pede outro, que chega rapidinho."
						.formatted(propriedades.validadeDoLink().toMinutes()));
	}

}
