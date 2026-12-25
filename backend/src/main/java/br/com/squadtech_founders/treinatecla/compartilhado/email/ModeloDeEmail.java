package br.com.squadtech_founders.treinatecla.compartilhado.email;

import java.io.IOException;
import java.io.UncheckedIOException;
import java.nio.charset.StandardCharsets;
import java.util.List;
import java.util.stream.Collectors;
import java.util.stream.Stream;

import org.springframework.core.io.ClassPathResource;
import org.springframework.web.util.HtmlUtils;

/**
 * A cara dos e-mails do TreinaTecla: logo, texto e um botão. O desenho está em
 * resources/email/modelo.html, com a versão clara e a escura no mesmo arquivo;
 * aqui só entram as frases.
 */
public final class ModeloDeEmail {

	private static final String MODELO = ler("email/modelo.html");

	/** O botão roxo. */
	public record Botao(String texto, String link) {
	}

	private ModeloDeEmail() {
	}

	/**
	 * @param antes      parágrafos antes do botão
	 * @param depois     parágrafos depois do botão
	 * @param observacao a última frase, menor e apagada
	 */
	public static Email montar(String assunto, List<String> antes, Botao botao, List<String> depois,
			String observacao) {
		String html = MODELO
				.replace("{{assunto}}", escapar(assunto))
				.replace("{{antes}}", paragrafos(antes))
				.replace("{{link}}", escapar(botao.link()))
				.replace("{{botao}}", escapar(botao.texto()))
				.replace("{{depois}}", paragrafos(depois))
				.replace("{{observacao}}", escapar(observacao));

		String texto = Stream.of(antes, List.of(botao.texto() + ":\n" + botao.link()), depois,
				List.of(observacao, "TreinaTecla · um produto SquadTech Founders"))
				.flatMap(List::stream)
				.collect(Collectors.joining("\n\n"));
		return new Email(assunto, texto, html);
	}

	private static String paragrafos(List<String> frases) {
		return frases.stream()
				.map(frase -> "<p class=\"texto\" style=\"margin:0 0 16px;color:#24202d\">" + escapar(frase) + "</p>")
				.collect(Collectors.joining("\n"));
	}

	/** Se um dia entrar aqui um texto que a pessoa digitou, ele não vira HTML. */
	private static String escapar(String texto) {
		return HtmlUtils.htmlEscape(texto, StandardCharsets.UTF_8.name());
	}

	private static String ler(String arquivo) {
		try {
			String modelo = new ClassPathResource(arquivo).getContentAsString(StandardCharsets.UTF_8);
			return modelo.replaceAll("(?s)\\s*<!--.*?-->", ""); // os comentários são para nós, não vão no e-mail
		}
		catch (IOException erro) {
			throw new UncheckedIOException(erro);
		}
	}

}
