package br.com.squadtech_founders.treinatecla.compartilhado;

import static org.assertj.core.api.Assertions.assertThat;

import java.util.concurrent.atomic.AtomicInteger;

import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.core.task.SyncTaskExecutor;
import org.springframework.dao.CannotAcquireLockException;

/** A fila do que roda depois da resposta. Sem Spring, sem banco e sem Docker. */
class DepoisDaRespostaTests {

	private final DepoisDaResposta depois = new DepoisDaResposta(new SyncTaskExecutor());

	private final AtomicInteger vezes = new AtomicInteger();

	@Test
	@DisplayName("O banco desfez a tarefa por causa de outro pedido (deadlock): tenta de novo")
	void insisteQuandoOBancoTrava() {
		depois.rodar("falhou", () -> {
			if (vezes.incrementAndGet() < 3) {
				throw new CannotAcquireLockException("Deadlock found when trying to get lock");
			}
		});

		assertThat(vezes).hasValue(3);
	}

	@Test
	@DisplayName("Travou três vezes: desiste e anota no log, sem quebrar nada")
	void desisteDepoisDeTres() {
		depois.rodar("falhou", () -> {
			vezes.incrementAndGet();
			throw new CannotAcquireLockException("Deadlock found when trying to get lock");
		});

		assertThat(vezes).hasValue(3);
	}

	@Test
	@DisplayName("Outro erro não se repete: o mesmo e-mail não sai duas vezes")
	void outroErroNaoSeRepete() {
		depois.rodar("falhou", () -> {
			vezes.incrementAndGet();
			throw new IllegalStateException("servidor de e-mail fora do ar");
		});

		assertThat(vezes).hasValue(1);
	}

}
