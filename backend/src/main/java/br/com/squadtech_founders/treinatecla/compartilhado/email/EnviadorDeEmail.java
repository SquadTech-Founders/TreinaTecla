package br.com.squadtech_founders.treinatecla.compartilhado.email;

import java.nio.charset.StandardCharsets;

import org.springframework.boot.context.properties.EnableConfigurationProperties;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.mail.javamail.MimeMessageHelper;
import org.springframework.stereotype.Component;

/**
 * Entrega um e-mail para o servidor de e-mail (spring.mail.* no
 * application.properties). No desenvolvimento é o Mailpit, uma caixa de entrada
 * de mentira; em produção, o serviço escolhido na H31. O código é o mesmo.
 *
 * Pode levar segundos: chame sempre fora do pedido HTTP.
 */
@Component
@EnableConfigurationProperties(EmailPropriedades.class)
public class EnviadorDeEmail {

	private final JavaMailSender correio;

	private final EmailPropriedades propriedades;

	public EnviadorDeEmail(JavaMailSender correio, EmailPropriedades propriedades) {
		this.correio = correio;
		this.propriedades = propriedades;
	}

	public void mandar(String para, Email email) {
		correio.send(mensagem -> {
			MimeMessageHelper ajudante = new MimeMessageHelper(mensagem, true, StandardCharsets.UTF_8.name());
			ajudante.setFrom(propriedades.remetente());
			ajudante.setTo(para);
			ajudante.setSubject(email.assunto());
			ajudante.setText(email.texto(), email.html());
		});
	}

}
