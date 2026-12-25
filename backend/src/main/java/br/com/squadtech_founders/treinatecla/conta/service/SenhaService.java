package br.com.squadtech_founders.treinatecla.conta.service;

import java.time.Clock;
import java.time.LocalDateTime;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.core.task.TaskExecutor;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.support.TransactionOperations;

import br.com.squadtech_founders.treinatecla.compartilhado.email.EmailPropriedades;
import br.com.squadtech_founders.treinatecla.compartilhado.email.EnviadorDeEmail;
import br.com.squadtech_founders.treinatecla.compartilhado.erro.PedidoRecusadoException;
import br.com.squadtech_founders.treinatecla.conta.config.SenhaPropriedades;
import br.com.squadtech_founders.treinatecla.conta.dto.DonoDoLinkDto;
import br.com.squadtech_founders.treinatecla.conta.dto.LinkPedidoDto;
import br.com.squadtech_founders.treinatecla.conta.dto.PedidoNovaSenhaDto;
import br.com.squadtech_founders.treinatecla.conta.entity.PedidoDeSenha;
import br.com.squadtech_founders.treinatecla.conta.entity.Usuario;
import br.com.squadtech_founders.treinatecla.conta.repository.LoginAbertoRepository;
import br.com.squadtech_founders.treinatecla.conta.repository.PedidoDeSenhaRepository;
import br.com.squadtech_founders.treinatecla.conta.repository.UsuarioRepository;

/**
 * "Esqueci minha senha": manda um link por e-mail e troca a senha de quem abre
 * o link.
 *
 * Ter o link é a prova de que a pessoa lê aquele e-mail. Por isso ele é tratado
 * como uma senha: sorteado, guardado só como hash, com prazo curto e de uso
 * único.
 */
@Service
public class SenhaService {

	private static final Logger log = LoggerFactory.getLogger(SenhaService.class);

	private final UsuarioRepository usuarios;

	private final PedidoDeSenhaRepository pedidos;

	private final LoginAbertoRepository logins;

	private final LoginService loginService;

	private final PasswordEncoder codificador;

	private final LimiteDeTentativas limite;

	private final EnviadorDeEmail enviador;

	private final TaskExecutor fila;

	private final TransactionOperations transacao;

	private final SenhaPropriedades propriedades;

	private final String enderecoDoApp;

	private final Clock relogio;

	public SenhaService(UsuarioRepository usuarios, PedidoDeSenhaRepository pedidos, LoginAbertoRepository logins,
			LoginService loginService, PasswordEncoder codificador, LimiteDeTentativas limite,
			EnviadorDeEmail enviador, TaskExecutor fila, TransactionOperations transacao,
			SenhaPropriedades propriedades, EmailPropriedades email, Clock relogio) {
		this.usuarios = usuarios;
		this.pedidos = pedidos;
		this.logins = logins;
		this.loginService = loginService;
		this.codificador = codificador;
		this.limite = limite;
		this.enviador = enviador;
		this.fila = fila;
		this.transacao = transacao;
		this.propriedades = propriedades;
		this.enderecoDoApp = email.enderecoDoApp();
		this.relogio = relogio;
	}

	/**
	 * Pede o link. A resposta não diz se o e-mail tem conta, nem pelo tempo que
	 * leva: tudo o que depende disso roda depois, na fila, com a resposta já
	 * entregue.
	 */
	public LinkPedidoDto pedirLink(String email, String ip) {
		limite.contar("senha|" + email, propriedades.pedidosPorConta());
		limite.contar("senha|" + ip, propriedades.pedidosPorIp());
		naFila(() -> mandarLink(email));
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

		naFila(() -> enviador.mandar(usuario.getEmail(),
				EmailsDaConta.senhaMudou(enderecoDoApp + "/esqueci-senha")));
		return loginService.entrarDepoisDaTroca(usuario, ip);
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

	/** Roda depois da resposta. Se der errado, não há para quem responder: fica no log. */
	private void naFila(Runnable tarefa) {
		fila.execute(() -> {
			try {
				tarefa.run();
			}
			catch (RuntimeException erro) {
				log.error("O e-mail da senha não saiu", erro);
			}
		});
	}

}
