package br.com.squadtech_founders.treinatecla.compartilhado.erro;

import java.util.LinkedHashMap;
import java.util.Map;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.HttpStatusCode;
import org.springframework.http.ProblemDetail;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.AuthenticationException;
import org.springframework.validation.FieldError;
import org.springframework.web.bind.MethodArgumentNotValidException;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;
import org.springframework.web.context.request.WebRequest;
import org.springframework.web.servlet.mvc.method.annotation.ResponseEntityExceptionHandler;

/**
 * Um lugar só para todos os erros da API.
 *
 * Toda resposta de erro sai no formato Problem Details (RFC 9457), que é um
 * padrão da internet para erros em JSON:
 *
 * <pre>
 * {
 *   "title": "Pedido inválido",
 *   "status": 400,
 *   "detail": "Confere os campos marcados.",
 *   "campos": { "email": "Esse e-mail não parece certo. Confere aí." }
 * }
 * </pre>
 *
 * "detail" é a frase que a tela mostra. "campos" só aparece quando o erro é de
 * um campo do formulário.
 *
 * A classe mãe (do Spring) já conhece os erros do próprio Spring: JSON
 * quebrado, método errado, endereço que não existe. Aqui a gente só troca as
 * frases em inglês pelas nossas.
 */
@RestControllerAdvice
public class TratadorDeErros extends ResponseEntityExceptionHandler {

	static final String CONFERE_OS_CAMPOS = "Confere os campos marcados.";

	private static final Logger log = LoggerFactory.getLogger(TratadorDeErros.class);

	/** Uma regra do app disse "não". */
	@ExceptionHandler(PedidoRecusadoException.class)
	ResponseEntity<Object> pedidoRecusado(PedidoRecusadoException erro) {
		HttpHeaders cabecalhos = new HttpHeaders();
		if (erro.getEspera() != null) {
			cabecalhos.set(HttpHeaders.RETRY_AFTER, String.valueOf(Math.max(1, erro.getEspera().toSeconds())));
		}
		return resposta(erro.getStatus(), erro.getMessage(), erro.getCampos(), cabecalhos);
	}

	/** O endereço pede login, e o token não veio, venceu ou é falso. */
	@ExceptionHandler(AuthenticationException.class)
	ResponseEntity<Object> semLogin(AuthenticationException erro) {
		HttpHeaders cabecalhos = new HttpHeaders();
		// O padrão HTTP pede este cabeçalho em todo 401: diz que o login é por token
		cabecalhos.set(HttpHeaders.WWW_AUTHENTICATE, "Bearer");
		return resposta(HttpStatus.UNAUTHORIZED, "Entra na sua conta pra continuar.", Map.of(), cabecalhos);
	}

	/**
	 * Qualquer erro que ninguém previu. O detalhe vai só para o log: contar
	 * para quem está de fora como o servidor quebrou ajuda quem ataca.
	 */
	@ExceptionHandler(Exception.class)
	ResponseEntity<Object> erroInesperado(Exception erro) {
		log.error("Erro inesperado", erro);
		return resposta(HttpStatus.INTERNAL_SERVER_ERROR, fraseDo(500), Map.of(), new HttpHeaders());
	}

	/** Bean Validation (@NotBlank, @Email...) reprovou um ou mais campos do DTO. */
	@Override
	protected ResponseEntity<Object> handleMethodArgumentNotValid(MethodArgumentNotValidException erro,
			HttpHeaders cabecalhos, HttpStatusCode status, WebRequest pedido) {
		Map<String, String> campos = new LinkedHashMap<>();
		for (FieldError campo : erro.getBindingResult().getFieldErrors()) {
			campos.putIfAbsent(campo.getField(), campo.getDefaultMessage());
		}
		return resposta(status, CONFERE_OS_CAMPOS, campos, cabecalhos);
	}

	/** Todos os outros erros do Spring passam por aqui. */
	@Override
	protected ResponseEntity<Object> handleExceptionInternal(Exception erro, Object corpo, HttpHeaders cabecalhos,
			HttpStatusCode status, WebRequest pedido) {
		return resposta(status, fraseDo(status.value()), Map.of(), cabecalhos);
	}

	private static ResponseEntity<Object> resposta(HttpStatusCode status, String mensagem, Map<String, String> campos,
			HttpHeaders cabecalhos) {
		ProblemDetail corpo = ProblemDetail.forStatusAndDetail(status, mensagem);
		corpo.setTitle(tituloDo(status.value()));
		if (!campos.isEmpty()) {
			corpo.setProperty("campos", campos);
		}
		return new ResponseEntity<>(corpo, cabecalhos, status);
	}

	private static String tituloDo(int status) {
		return switch (status) {
			case 400 -> "Pedido inválido";
			case 401 -> "Precisa entrar";
			case 404 -> "Não encontrado";
			case 409 -> "Não deu pra concluir";
			case 429 -> "Calma aí";
			default -> status >= 500 ? "Erro no servidor" : "Pedido recusado";
		};
	}

	private static String fraseDo(int status) {
		return switch (status) {
			case 400 -> "Não deu pra entender o pedido.";
			case 404 -> "Esse endereço não existe.";
			case 405 -> "Esse endereço não aceita esse tipo de pedido.";
			case 415 -> "A API só entende JSON.";
			default -> status >= 500 ? "Deu ruim do nosso lado. Tenta de novo daqui a pouco."
					: "Não deu pra atender esse pedido.";
		};
	}

}
