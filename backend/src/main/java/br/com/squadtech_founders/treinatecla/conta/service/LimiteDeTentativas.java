package br.com.squadtech_founders.treinatecla.conta.service;

import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;

import org.springframework.stereotype.Component;

import br.com.squadtech_founders.treinatecla.compartilhado.erro.PedidoRecusadoException;
import br.com.squadtech_founders.treinatecla.conta.config.LoginPropriedades;

/**
 * Freio contra quem tenta adivinhar senha: conta as tentativas de cada chave
 * (ex.: um e-mail num endereço de rede) dentro de uma janela de tempo.
 *
 * A tentativa é contada ANTES de conferir a senha, e devolvida se der certo. Se
 * fosse contada depois, mil pedidos mandados ao mesmo tempo passariam todos
 * juntos, antes de o primeiro erro ser anotado.
 *
 * Fica na memória: some quando a API reinicia e vale para um servidor só. Para
 * o tamanho do app, basta, e não precisa de outra tabela nem de outro serviço.
 */
@Component
public class LimiteDeTentativas {

	/** Passou deste tamanho, joga fora as janelas que já acabaram. */
	private static final int TAMANHO_PARA_FAXINA = 10_000;

	private record Janela(Instant fim, int tentativas) {
	}

	private final Map<String, Janela> janelas = new ConcurrentHashMap<>();

	private final Clock relogio;

	private final Duration duracao;

	public LimiteDeTentativas(Clock relogio, LoginPropriedades propriedades) {
		this.relogio = relogio;
		this.duracao = propriedades.janelaDeTentativas();
	}

	/** A chave de quem está logado e digita a senha atual, para mudar ela ou para excluir a conta. */
	static String chaveDaSenhaAtual(long alunoId) {
		return "senha-atual|" + alunoId;
	}

	/** Conta uma tentativa. Se a chave já chegou no máximo, recusa o pedido (429). */
	public void contar(String chave, int maximo) {
		Instant agora = relogio.instant();
		faxina(agora);

		// compute é atômico: dois pedidos juntos nunca leem o mesmo número
		Janela janela = janelas.compute(chave, (igual, atual) -> {
			if (atual == null || !agora.isBefore(atual.fim())) {
				return new Janela(agora.plus(duracao), 1);
			}
			// Não passa de maximo + 1: continuar tentando não estica a espera
			return new Janela(atual.fim(), Math.min(atual.tentativas() + 1, maximo + 1));
		});
		if (janela.tentativas() > maximo) {
			throw PedidoRecusadoException.tentativasDemais(Duration.between(agora, janela.fim()));
		}
	}

	/** A tentativa deu certo: não conta. */
	public void devolver(String chave) {
		janelas.computeIfPresent(chave, (igual, atual) -> atual.tentativas() <= 1 ? null
				: new Janela(atual.fim(), atual.tentativas() - 1));
	}

	/** Esquece os erros desta chave. */
	public void zerar(String chave) {
		janelas.remove(chave);
	}

	/** Esquece as janelas que já acabaram. A chave delas tem o e-mail ou o endereço de rede de alguém. */
	public void esquecerVencidas() {
		tirarVencidas(relogio.instant());
	}

	private void faxina(Instant agora) {
		if (janelas.size() > TAMANHO_PARA_FAXINA) {
			tirarVencidas(agora);
		}
	}

	private void tirarVencidas(Instant agora) {
		janelas.values().removeIf(janela -> !agora.isBefore(janela.fim()));
	}

}
