package br.com.squadtech_founders.treinatecla.compartilhado.erro;

import java.time.Duration;
import java.util.Map;

import org.springframework.http.HttpStatus;

/**
 * Uma regra do app disse "não": senha fraca, e-mail ou senha errados,
 * tentativas demais. O service lança, e o {@link TratadorDeErros} transforma
 * na resposta HTTP. Assim o service não precisa montar JSON nem saber de HTTP
 * além do código de status.
 *
 * A mensagem vai para a tela do aluno: escreva para ele, e nunca coloque aqui
 * dado de outra pessoa.
 */
public class PedidoRecusadoException extends RuntimeException {

	private final HttpStatus status;

	/** Campo do formulário → o que está errado nele. Vazio se o erro não é de um campo. */
	private final Map<String, String> campos;

	/** Quanto esperar antes de tentar de novo, ou null. Só no 429. */
	private final Duration espera;

	private PedidoRecusadoException(HttpStatus status, String mensagem, Map<String, String> campos, Duration espera) {
		super(mensagem);
		this.status = status;
		this.campos = campos;
		this.espera = espera;
	}

	public static PedidoRecusadoException com(HttpStatus status, String mensagem) {
		return new PedidoRecusadoException(status, mensagem, Map.of(), null);
	}

	/** Erro num campo só: a tela mostra a mensagem embaixo dele. */
	public static PedidoRecusadoException campo(String campo, String mensagem) {
		return new PedidoRecusadoException(HttpStatus.BAD_REQUEST, TratadorDeErros.CONFERE_OS_CAMPOS,
				Map.of(campo, mensagem), null);
	}

	/** Tentativas demais: diz em quantos minutos dá para tentar de novo. */
	public static PedidoRecusadoException tentativasDemais(Duration espera) {
		long minutos = Math.max(1, espera.plusSeconds(59).toMinutes());
		String mensagem = "Muitas tentativas seguidas. Espera %d %s e tenta de novo."
				.formatted(minutos, minutos == 1 ? "minuto" : "minutos");
		return new PedidoRecusadoException(HttpStatus.TOO_MANY_REQUESTS, mensagem, Map.of(), espera);
	}

	public HttpStatus getStatus() {
		return status;
	}

	public Map<String, String> getCampos() {
		return campos;
	}

	public Duration getEspera() {
		return espera;
	}

}
