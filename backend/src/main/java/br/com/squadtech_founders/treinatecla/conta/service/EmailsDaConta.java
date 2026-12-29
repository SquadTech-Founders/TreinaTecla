package br.com.squadtech_founders.treinatecla.conta.service;

import java.time.Duration;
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

	/** Para quem pediu para criar a conta: o caminho para terminar. */
	static Email terminarConta(String link, Duration validade) {
		return ModeloDeEmail.montar("Termina de criar sua conta no TreinaTecla",
				List.of("Oi! Falta só um passo: escolher seu nome e sua senha."),
				new Botao("Terminar minha conta", link),
				List.of("O link vale por %s e funciona uma vez só.".formatted(Prazo.porExtenso(validade))),
				"Não foi você? Ignora este e-mail: nenhuma conta foi criada.");
	}

	/** Para quem pediu para criar a conta com um e-mail que já tem uma. */
	static Email jaTemConta(String linkParaEntrar) {
		return ModeloDeEmail.montar("Você já tem conta no TreinaTecla",
				List.of("Oi! Alguém tentou criar uma conta com este e-mail, mas ele já tem uma. Se foi você, é só entrar:"),
				new Botao("Entrar", linkParaEntrar),
				List.of("Esqueceu a senha? Na tela Entrar tem o \"Recuperar senha\"."),
				"Não foi você? Ignora: nada mudou na sua conta.");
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

	/** O último e-mail que a pessoa recebe: depois dele, o endereço dela não está mais no banco. */
	static Email contaExcluida(String linkDoApp) {
		return ModeloDeEmail.montar("Sua conta do TreinaTecla foi excluída",
				List.of("Oi! Sua conta e todo o progresso dela foram apagados do nosso servidor. Não tem como desfazer.",
						"Se bater saudade, o curso continua aberto, com ou sem conta:"),
				new Botao("Ir pro TreinaTecla", linkDoApp),
				List.of(),
				"Não foi você? Então alguém sabia a sua senha: troca ela nos outros sites em que você usa a mesma.");
	}

}
