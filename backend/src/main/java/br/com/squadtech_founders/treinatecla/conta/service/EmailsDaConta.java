package br.com.squadtech_founders.treinatecla.conta.service;

import java.util.List;

import br.com.squadtech_founders.treinatecla.compartilhado.email.Email;
import br.com.squadtech_founders.treinatecla.compartilhado.email.ModeloDeEmail;
import br.com.squadtech_founders.treinatecla.compartilhado.email.ModeloDeEmail.Botao;

/**
 * Os textos dos e-mails da conta. Funções puras.
 *
 * Nenhum leva o nome da pessoa: o nome é um texto livre, e alguém poderia criar
 * uma conta com o e-mail de outro só para mandar um recado por aqui.
 */
final class EmailsDaConta {

	private EmailsDaConta() {
	}

	static Email linkDeSenha(String link, long minutos) {
		return ModeloDeEmail.montar("Criar uma senha nova no TreinaTecla",
				List.of("Oi! Alguém pediu pra trocar a senha da sua conta. Se foi você, é só clicar:"),
				new Botao("Criar senha nova", link),
				List.of("O link vale por %d minutos e funciona uma vez só.".formatted(minutos)),
				"Não foi você? Ignora este e-mail: sua senha continua a mesma.");
	}

	static Email senhaMudou(String linkParaPedirOutra) {
		return ModeloDeEmail.montar("Sua senha do TreinaTecla mudou",
				List.of("Oi! A senha da sua conta acabou de mudar, e os outros computadores saíram dela.",
						"Foi você? Então tá tudo certo, não precisa fazer nada. Se não foi, cria outra agora:"),
				new Botao("Criar outra senha", linkParaPedirOutra),
				List.of(),
				"Este aviso sai toda vez que a senha muda.");
	}

}
