package br.com.squadtech_founders.treinatecla.conta.service;

import java.time.Clock;
import java.time.LocalDateTime;

import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.support.TransactionOperations;

import br.com.squadtech_founders.treinatecla.compartilhado.DepoisDaResposta;
import br.com.squadtech_founders.treinatecla.compartilhado.email.EmailPropriedades;
import br.com.squadtech_founders.treinatecla.compartilhado.email.EnviadorDeEmail;
import br.com.squadtech_founders.treinatecla.compartilhado.erro.PedidoRecusadoException;
import br.com.squadtech_founders.treinatecla.conta.config.CadastroPropriedades;
import br.com.squadtech_founders.treinatecla.conta.config.TermosPropriedades;
import br.com.squadtech_founders.treinatecla.conta.dto.DonoDoLinkDto;
import br.com.squadtech_founders.treinatecla.conta.dto.LinkPedidoDto;
import br.com.squadtech_founders.treinatecla.conta.dto.PedidoContaNovaDto;
import br.com.squadtech_founders.treinatecla.conta.entity.CadastroPendente;
import br.com.squadtech_founders.treinatecla.conta.entity.Usuario;
import br.com.squadtech_founders.treinatecla.conta.repository.CadastroPendenteRepository;
import br.com.squadtech_founders.treinatecla.conta.repository.UsuarioRepository;

/**
 * Criar a conta, em dois passos: pedir o link com o e-mail e, por ele, escolher o
 * nome e a senha. A conta só nasce no segundo passo.
 *
 * Por que a senha não vem logo no primeiro? Porque qualquer um pode digitar o
 * e-mail de outra pessoa. Se a senha já estivesse escolhida, bastaria o dono do
 * e-mail clicar no link sem desconfiar, e a conta dele nasceria com uma senha que
 * o outro conhece.
 */
@Service
public class CadastroService {

	private final UsuarioRepository usuarios;

	private final CadastroPendenteRepository pendentes;

	private final LoginService loginService;

	private final PasswordEncoder codificador;

	private final LimiteDeTentativas limite;

	private final EnviadorDeEmail enviador;

	private final DepoisDaResposta depois;

	private final TransactionOperations transacao;

	private final CadastroPropriedades propriedades;

	private final TermosPropriedades termos;

	private final String enderecoDoApp;

	private final Clock relogio;

	public CadastroService(UsuarioRepository usuarios, CadastroPendenteRepository pendentes,
			LoginService loginService, PasswordEncoder codificador, LimiteDeTentativas limite,
			EnviadorDeEmail enviador, DepoisDaResposta depois, TransactionOperations transacao,
			CadastroPropriedades propriedades, TermosPropriedades termos, EmailPropriedades email, Clock relogio) {
		this.usuarios = usuarios;
		this.pendentes = pendentes;
		this.loginService = loginService;
		this.codificador = codificador;
		this.limite = limite;
		this.enviador = enviador;
		this.depois = depois;
		this.transacao = transacao;
		this.propriedades = propriedades;
		this.termos = termos;
		this.enderecoDoApp = email.enderecoDoApp();
		this.relogio = relogio;
	}

	/**
	 * Pede o link. A resposta é a mesma com ou sem conta naquele e-mail, e sai antes
	 * de alguém olhar o banco: nem o tempo dela entrega.
	 */
	public LinkPedidoDto pedirLink(String email, String ip) {
		limite.contar("cadastro|" + email, propriedades.pedidosPorEmail());
		limite.contar("cadastro|" + ip, propriedades.pedidosPorIp());
		depois.rodar("O e-mail do cadastro não saiu", () -> mandarEmail(email));
		depois.rodar("A faxina dos cadastros vencidos falhou",
				() -> pendentes.apagarVencidos(LocalDateTime.now(relogio)));
		return new LinkPedidoDto(propriedades.validadeDoLink().toMinutes());
	}

	/**
	 * Quem já tem conta também recebe um e-mail, dizendo isso. Sem ele, a pessoa
	 * ficaria esperando um link que nunca chega, e a tela não pode contar o motivo.
	 */
	private void mandarEmail(String email) {
		if (usuarios.existsByEmail(email)) {
			enviador.mandar(email, EmailsDaConta.jaTemConta(enderecoDoApp + "/entrar"));
			return;
		}
		String codigo = CodigoSecreto.sortear();
		pendentes.guardar(email, CodigoSecreto.hashDe(codigo),
				LocalDateTime.now(relogio).plus(propriedades.validadeDoLink()));
		// Depois do # pelo mesmo motivo do link da senha: o navegador não manda essa parte
		String link = enderecoDoApp + "/terminar-conta#codigo=" + codigo;
		enviador.mandar(email, EmailsDaConta.terminarConta(link, propriedades.validadeDoLink()));
	}

	/** O link ainda vale? A tela pergunta ao abrir, antes de pedir o nome e a senha. */
	public DonoDoLinkDto conferirLink(String codigo) {
		return new DonoDoLinkDto(emailDoLink(CodigoSecreto.hashDe(codigo)));
	}

	/** Cria a conta com o e-mail do link e já entra nela neste navegador. */
	public LoginFeito concluir(PedidoContaNovaDto pedido) {
		String codigoHash = CodigoSecreto.hashDe(pedido.codigo());
		String email = emailDoLink(codigoHash);
		// A página ficou aberta de um dia para o outro, e o texto mudou: o que a pessoa leu não
		// é o que vale
		if (!termos.versao().equals(pedido.termosVersao())) {
			throw PedidoRecusadoException.campo("termosVersao",
					"Os termos mudaram enquanto essa página estava aberta. Recarrega e lê de novo.");
		}
		// Senha fraca não gasta o link: a pessoa só está escolhendo a senha
		RegrasDaSenha.problema(pedido.senha(), pedido.nome(), email).ifPresent(problema -> {
			throw PedidoRecusadoException.campo("senha", problema);
		});

		// O bcrypt fica fora da transação, para não segurar uma conexão enquanto trabalha
		Usuario nova = new Usuario(pedido.nome(), email, codificador.encode(pedido.senha()));
		nova.aceitarTermos(termos.versao(), LocalDateTime.now(relogio));
		return loginService.abrir(criar(nova, codigoHash), pedido.continuarConectado());
	}

	/** Gastar o link e criar a conta é tudo ou nada. */
	private Usuario criar(Usuario nova, String codigoHash) {
		try {
			return transacao.execute(status -> {
				if (pendentes.gastar(nova.getEmail(), codigoHash, LocalDateTime.now(relogio)) != 1) {
					throw linkNaoVale(); // já usaram este link neste instante
				}
				return usuarios.save(nova);
			});
		}
		catch (DataIntegrityViolationException jaTemConta) {
			// Pediu outro link bem na hora em que terminava a conta pelo primeiro: o UNIQUE
			// do banco segura, e a conta que existe não muda
			throw linkNaoVale();
		}
	}

	private String emailDoLink(String codigoHash) {
		return pendentes.findByCodigoHashAndExpiraEmAfter(codigoHash, LocalDateTime.now(relogio))
				.map(CadastroPendente::getEmail)
				.orElseThrow(this::linkNaoVale);
	}

	/** Vencido, usado, trocado por outro ou inventado: a mesma resposta para todos. */
	private PedidoRecusadoException linkNaoVale() {
		return PedidoRecusadoException.campo("codigo",
				"Ele dura %s e funciona uma vez só. Já criou sua conta por ele? É só entrar."
						.formatted(Prazo.porExtenso(propriedades.validadeDoLink())));
	}

}
