package br.com.squadtech_founders.treinatecla;

import java.io.ByteArrayInputStream;
import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.util.List;
import java.util.concurrent.CopyOnWriteArrayList;

import org.springframework.mail.MailPreparationException;
import org.springframework.mail.javamail.JavaMailSenderImpl;

import jakarta.mail.Message;
import jakarta.mail.MessagingException;
import jakarta.mail.Multipart;
import jakarta.mail.Part;
import jakarta.mail.Session;
import jakarta.mail.internet.MimeMessage;

/**
 * O servidor de e-mail dos testes: em vez de mandar, guarda. Assim os testes
 * leem o que a pessoa receberia, sem rede e sem outro container.
 *
 * Só a entrega é de mentira. A mensagem é montada pelo código de verdade, vira
 * bytes e é lida de volta, então um acento quebrado aparece aqui.
 */
public class CaixaDeEntrada extends JavaMailSenderImpl {

	public record Mensagem(String de, String para, String assunto, String texto, String html) {

		/** O código que está no link do e-mail. */
		public String codigoDoLink() {
			return texto.replaceAll("(?s).*#codigo=([\\w-]+).*", "$1");
		}

	}

	private final List<Mensagem> mensagens = new CopyOnWriteArrayList<>();

	/** Tudo o que chegou neste endereço, do mais antigo para o mais novo. */
	public List<Mensagem> de(String endereco) {
		return mensagens.stream().filter(mensagem -> mensagem.para().equals(endereco)).toList();
	}

	public List<Mensagem> todas() {
		return List.copyOf(mensagens);
	}

	/** Abre a última mensagem deste endereço e tira ela da caixa. */
	public Mensagem abrirETirar(String endereco) {
		Mensagem ultima = de(endereco).getLast();
		mensagens.remove(ultima);
		return ultima;
	}

	public void esvaziar() {
		mensagens.clear();
	}

	@Override
	protected void doSend(MimeMessage[] novas, Object[] originais) {
		for (MimeMessage nova : novas) {
			try {
				mensagens.add(ler(nova));
			}
			catch (MessagingException | IOException erro) {
				throw new MailPreparationException(erro);
			}
		}
	}

	private static Mensagem ler(MimeMessage nova) throws MessagingException, IOException {
		ByteArrayOutputStream bytes = new ByteArrayOutputStream();
		nova.saveChanges();
		nova.writeTo(bytes);
		MimeMessage recebida = new MimeMessage((Session) null, new ByteArrayInputStream(bytes.toByteArray()));

		StringBuilder texto = new StringBuilder();
		StringBuilder html = new StringBuilder();
		separar(recebida, texto, html);
		return new Mensagem(recebida.getFrom()[0].toString(),
				recebida.getRecipients(Message.RecipientType.TO)[0].toString(), recebida.getSubject(),
				texto.toString(), html.toString());
	}

	/** Um e-mail é uma caixa dentro da outra: abre todas e separa o texto puro do HTML. */
	private static void separar(Part parte, StringBuilder texto, StringBuilder html)
			throws MessagingException, IOException {
		if (parte.getContent() instanceof Multipart caixa) {
			for (int i = 0; i < caixa.getCount(); i++) {
				separar(caixa.getBodyPart(i), texto, html);
			}
		}
		else {
			(parte.isMimeType("text/html") ? html : texto).append(parte.getContent());
		}
	}

}
