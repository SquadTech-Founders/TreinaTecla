package br.com.squadtech_founders.treinatecla.compartilhado;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Qualifier;
import org.springframework.core.task.TaskExecutor;
import org.springframework.dao.PessimisticLockingFailureException;
import org.springframework.stereotype.Component;

/**
 * Uma fila para o que pode rodar depois de a pessoa receber a resposta, como
 * mandar um e-mail.
 *
 * Serve para duas coisas: ninguém espera o servidor de e-mail, e o tempo da
 * resposta não entrega o que a API achou no banco (por exemplo, se aquele e-mail
 * tem conta).
 */
@Component
public class DepoisDaResposta {

	/** Quantas vezes insistir quando o banco trava. No teste de estresse, a segunda já bastou. */
	private static final int TENTATIVAS = 3;

	private static final Logger log = LoggerFactory.getLogger(DepoisDaResposta.class);

	private final TaskExecutor fila;

	/**
	 * A fila é a padrão do Spring Boot. O nome dela vai escrito porque o relógio das
	 * tarefas agendadas também é uma fila: sem o nome, o Spring não saberia qual das duas
	 * é, e a API não subiria.
	 */
	public DepoisDaResposta(@Qualifier("applicationTaskExecutor") TaskExecutor fila) {
		this.fila = fila;
	}

	/**
	 * Quando dois pedidos mexem no mesmo pedaço da tabela no mesmo instante, um pode
	 * ficar esperando o outro (deadlock). O MySQL percebe, desfaz um dos dois e
	 * espera que ele tente de novo. Por isso a tarefa pode rodar mais de uma vez: o
	 * que ela faz no banco tem que vir ANTES de mandar o e-mail.
	 *
	 * @param seFalhar o que escrever no log: não há mais para quem responder
	 */
	public void rodar(String seFalhar, Runnable tarefa) {
		fila.execute(() -> {
			try {
				insistir(tarefa);
			}
			catch (RuntimeException erro) {
				log.error(seFalhar, erro);
			}
		});
	}

	private static void insistir(Runnable tarefa) {
		for (int tentativa = 1; true; tentativa++) {
			try {
				tarefa.run();
				return;
			}
			catch (PessimisticLockingFailureException travou) {
				if (tentativa == TENTATIVAS) {
					throw travou;
				}
			}
		}
	}

}
