package br.com.squadtech_founders.treinatecla.conta.service;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.security.SecureRandom;
import java.time.Clock;
import java.time.Duration;
import java.time.LocalDateTime;
import java.util.Base64;
import java.util.HexFormat;
import java.util.Optional;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import br.com.squadtech_founders.treinatecla.compartilhado.erro.PedidoRecusadoException;
import br.com.squadtech_founders.treinatecla.conta.config.LoginPropriedades;
import br.com.squadtech_founders.treinatecla.conta.dto.PedidoCadastroDto;
import br.com.squadtech_founders.treinatecla.conta.dto.PedidoLoginDto;
import br.com.squadtech_founders.treinatecla.conta.entity.LoginAberto;
import br.com.squadtech_founders.treinatecla.conta.entity.Usuario;
import br.com.squadtech_founders.treinatecla.conta.repository.LoginAbertoRepository;
import br.com.squadtech_founders.treinatecla.conta.repository.UsuarioRepository;

/**
 * Entrar, continuar conectado e sair.
 *
 * São duas chaves, como num prédio:
 * - o TOKEN é o crachá do dia: vai em cada pedido e vence em minutos;
 * - o CÓDIGO é a chave de casa: fica num cookie que o JavaScript não lê e só
 *   serve para pegar outro crachá. Troca a cada uso.
 */
@Service
public class LoginService {

	private static final Logger log = LoggerFactory.getLogger(LoginService.class);

	private final UsuarioRepository usuarios;

	private final LoginAbertoRepository logins;

	private final ContaService contaService;

	private final PasswordEncoder codificador;

	private final GeradorDeToken geradorDeToken;

	private final LimiteDeTentativas limite;

	private final LoginPropriedades propriedades;

	private final Clock relogio;

	private final SecureRandom sorteio = new SecureRandom();

	/** Hash de uma senha que não existe. Ver {@link #entrar}. */
	private final String hashDeMentira;

	public LoginService(UsuarioRepository usuarios, LoginAbertoRepository logins, ContaService contaService,
			PasswordEncoder codificador, GeradorDeToken geradorDeToken, LimiteDeTentativas limite,
			LoginPropriedades propriedades, Clock relogio) {
		this.usuarios = usuarios;
		this.logins = logins;
		this.contaService = contaService;
		this.codificador = codificador;
		this.geradorDeToken = geradorDeToken;
		this.limite = limite;
		this.propriedades = propriedades;
		this.relogio = relogio;
		this.hashDeMentira = codificador.encode(sortearCodigo());
	}

	/** Cria a conta e já entra nela. */
	public LoginFeito cadastrar(PedidoCadastroDto pedido, String ip) {
		// Senha fraca não gasta tentativa: a pessoa só está escolhendo a senha
		RegrasDaSenha.problema(pedido.senha(), pedido.nome(), pedido.email()).ifPresent(problema -> {
			throw PedidoRecusadoException.campo("senha", problema);
		});
		limite.contar("cadastro|" + ip, propriedades.cadastrosPorIp());
		return abrir(contaService.criar(pedido), pedido.continuarConectado());
	}

	/**
	 * Confere e-mail e senha.
	 *
	 * Quem não tem conta recebe a mesma mensagem E no mesmo tempo: conferir uma
	 * senha leva uns 0,2 s, então responder na hora entregaria que o e-mail não
	 * existe. Por isso, sem conta, confere contra um hash de mentira.
	 *
	 * Sem {@code @Transactional} de propósito: não faz sentido segurar uma conexão
	 * com o banco enquanto o bcrypt trabalha.
	 */
	public LoginFeito entrar(PedidoLoginDto pedido, String ip) {
		String chaveContaEIp = "login|" + ip + "|" + pedido.email();
		String chaveConta = "login|" + pedido.email();
		String chaveIp = "login|" + ip;
		// Do mais específico para o mais geral: quem errou a própria senha trava só
		// a si mesmo, e não a sala de aula inteira que usa a mesma rede
		limite.contar(chaveContaEIp, propriedades.tentativasPorContaEIp());
		limite.contar(chaveConta, propriedades.tentativasPorConta());
		limite.contar(chaveIp, propriedades.tentativasPorIp());

		Optional<Usuario> usuario = usuarios.findByEmail(pedido.email());
		String hash = usuario.map(Usuario::getSenhaHash).orElse(hashDeMentira);
		boolean senhaCerta = codificador.matches(pedido.senha(), hash);
		if (usuario.isEmpty() || !senhaCerta) {
			throw PedidoRecusadoException.com(HttpStatus.UNAUTHORIZED, "E-mail ou senha não batem.");
		}

		limite.zerar(chaveContaEIp);
		limite.devolver(chaveConta);
		limite.devolver(chaveIp);
		return abrir(usuario.get(), pedido.continuarConectado());
	}

	/**
	 * Troca o código do cookie por um token novo e um código novo. Vazio = precisa
	 * entrar com a senha.
	 *
	 * Devolve vazio em vez de lançar exceção porque um dos caminhos APAGA o login:
	 * uma exceção aqui desfaria a transação, e o login roubado continuaria aberto.
	 */
	@Transactional
	public Optional<LoginFeito> renovar(String codigo) {
		LocalDateTime agora = LocalDateTime.now(relogio);
		String hash = hashDo(codigo);
		String codigoNovo = sortearCodigo();
		String hashNovo = hashDo(codigoNovo);

		if (logins.trocarCodigo(hash, hashNovo, agora) == 1) {
			LoginAberto login = logins.findByCodigoHash(hashNovo).orElseThrow();
			return Optional.of(feito(login, codigoNovo, agora));
		}

		Optional<LoginAberto> jaTrocado = logins.findByCodigoAnteriorHash(hash);
		if (jaTrocado.isEmpty() || !agora.isBefore(jaTrocado.get().getExpiraEm())) {
			return Optional.empty();
		}
		LoginAberto login = jaTrocado.get();
		if (agora.isBefore(login.getTrocadoEm().plus(propriedades.folgaDaTroca()))) {
			// Outra aba renovou no mesmo instante. O cookie novo já está no navegador.
			return Optional.of(new LoginFeito(geradorDeToken.acessoPara(login.getUsuario()), null, null));
		}

		// Um código velho só reaparece se alguém guardou uma cópia. Não dá para saber
		// quem é o dono e quem é o ladrão, então o login cai para os dois.
		log.warn("Código de renovação repetido: login {} encerrado", login.getId());
		logins.delete(login);
		return Optional.empty();
	}

	/** Encerra o login deste navegador. Os outros computadores continuam conectados. */
	public void sair(String codigo) {
		logins.encerrar(hashDo(codigo));
	}

	private LoginFeito abrir(Usuario usuario, boolean continuarConectado) {
		LocalDateTime agora = LocalDateTime.now(relogio);
		logins.apagarVencidos(usuario.getId(), agora);

		Duration validade = continuarConectado ? propriedades.validadeConectado() : propriedades.validadeSemConectar();
		String codigo = sortearCodigo();
		LoginAberto login = logins.save(
				new LoginAberto(usuario, hashDo(codigo), agora, agora.plus(validade), continuarConectado));
		return feito(login, codigo, agora);
	}

	private LoginFeito feito(LoginAberto login, String codigo, LocalDateTime agora) {
		// Os 30 dias contam a partir da senha: renovar não estica o prazo
		Duration guardarPor = login.isContinuarConectado() ? Duration.between(agora, login.getExpiraEm()) : null;
		return new LoginFeito(geradorDeToken.acessoPara(login.getUsuario()), codigo, guardarPor);
	}

	/** 32 bytes sorteados (256 bits): impossível de adivinhar. */
	private String sortearCodigo() {
		byte[] bytes = new byte[32];
		sorteio.nextBytes(bytes);
		return Base64.getUrlEncoder().withoutPadding().encodeToString(bytes);
	}

	/**
	 * SHA-256, e não bcrypt: o bcrypt é lento para proteger senha, que gente
	 * escolhe mal. O código já é um sorteio enorme, então não há o que adivinhar.
	 */
	private static String hashDo(String codigo) {
		try {
			byte[] resumo = MessageDigest.getInstance("SHA-256").digest(codigo.getBytes(StandardCharsets.UTF_8));
			return HexFormat.of().formatHex(resumo);
		}
		catch (NoSuchAlgorithmException erro) {
			throw new IllegalStateException("Todo Java tem o SHA-256", erro);
		}
	}

}
