package br.com.squadtech_founders.treinatecla.conta.service;

import java.time.Clock;
import java.time.LocalDateTime;

import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;

import br.com.squadtech_founders.treinatecla.compartilhado.DepoisDaResposta;
import br.com.squadtech_founders.treinatecla.conta.repository.CadastroPendenteRepository;
import br.com.squadtech_founders.treinatecla.conta.repository.LoginAbertoRepository;
import br.com.squadtech_founders.treinatecla.conta.repository.PedidoDeSenhaRepository;

/**
 * De tempos em tempos, apaga o que venceu e não serve para mais nada.
 *
 * O mais importante é o e-mail de quem pediu para criar conta e nunca clicou no
 * link. Antes, ele só saía quando outra pessoa pedia uma conta; agora tem prazo
 * garantido, que é o que a política de privacidade promete (LGPD).
 *
 * Passa pelo DepoisDaResposta porque ele insiste quando o banco trava e escreve
 * no log se falhar. Cada tabela é uma tarefa: uma que falhe não segura as outras.
 */
@Component
public class FaxinaDeDados {

	private final CadastroPendenteRepository pendentes;

	private final PedidoDeSenhaRepository pedidosDeSenha;

	private final LoginAbertoRepository logins;

	private final LimiteDeTentativas limite;

	private final DepoisDaResposta depois;

	private final Clock relogio;

	public FaxinaDeDados(CadastroPendenteRepository pendentes, PedidoDeSenhaRepository pedidosDeSenha,
			LoginAbertoRepository logins, LimiteDeTentativas limite, DepoisDaResposta depois, Clock relogio) {
		this.pendentes = pendentes;
		this.pedidosDeSenha = pedidosDeSenha;
		this.logins = logins;
		this.limite = limite;
		this.depois = depois;
		this.relogio = relogio;
	}

	@Scheduled(initialDelayString = "${treinatecla.faxina.espera-ao-subir}",
			fixedDelayString = "${treinatecla.faxina.intervalo}")
	public void limpar() {
		LocalDateTime agora = LocalDateTime.now(relogio);
		limite.esquecerVencidas();
		depois.rodar("A faxina dos cadastros vencidos falhou", () -> pendentes.apagarVencidos(agora));
		depois.rodar("A faxina dos pedidos de senha falhou", () -> pedidosDeSenha.apagarVencidos(agora));
		depois.rodar("A faxina dos logins vencidos falhou", () -> logins.apagarVencidosDeTodos(agora));
	}

}
