package br.com.squadtech_founders.treinatecla.conta.service;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.time.ZoneId;
import java.time.ZoneOffset;
import java.util.concurrent.atomic.AtomicInteger;
import java.util.stream.IntStream;

import org.assertj.core.api.InstanceOfAssertFactories;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.test.util.ReflectionTestUtils;

import br.com.squadtech_founders.treinatecla.compartilhado.erro.PedidoRecusadoException;
import br.com.squadtech_founders.treinatecla.conta.config.LoginPropriedades;

/** O freio das tentativas, com um relógio de mentira: ninguém espera 15 minutos. */
class LimiteDeTentativasTests {

	/** Relógio que só anda quando o teste manda. */
	private static class RelogioDeMentira extends Clock {

		private Instant agora = Instant.parse("2026-12-25T12:00:00Z");

		void anda(Duration quanto) {
			agora = agora.plus(quanto);
		}

		@Override
		public Instant instant() {
			return agora;
		}

		@Override
		public ZoneId getZone() {
			return ZoneOffset.UTC;
		}

		@Override
		public Clock withZone(ZoneId zona) {
			return this;
		}

	}

	private final RelogioDeMentira relogio = new RelogioDeMentira();

	private final LimiteDeTentativas limite = new LimiteDeTentativas(relogio, new LoginPropriedades(
			null, null, null, null, 4, Duration.ofMinutes(15), 0, 0, 0));

	private void contar(String chave, int vezes) {
		for (int i = 0; i < vezes; i++) {
			limite.contar(chave, 3);
		}
	}

	@Test
	@DisplayName("Deixa passar até o máximo e recusa a próxima, dizendo quanto falta")
	void recusaDepoisDoMaximo() {
		contar("ana", 3);
		relogio.anda(Duration.ofMinutes(5));

		assertThatThrownBy(() -> limite.contar("ana", 3))
				.isInstanceOfSatisfying(PedidoRecusadoException.class,
						erro -> assertThat(erro.getEspera()).isEqualTo(Duration.ofMinutes(10)))
				.hasMessage("Muitas tentativas seguidas. Espera 10 minutos e tenta de novo.");
	}

	@Test
	@DisplayName("A faxina esquece quem já pode tentar de novo, e só quem já pode")
	void esqueceAsVencidas() {
		contar("ana", 3);
		relogio.anda(Duration.ofMinutes(10));
		contar("bia", 3);
		relogio.anda(Duration.ofMinutes(5));

		limite.esquecerVencidas();

		assertThat(ReflectionTestUtils.getField(limite, "janelas"))
				.asInstanceOf(InstanceOfAssertFactories.map(String.class, Object.class)).containsOnlyKeys("bia");
	}

	@Test
	@DisplayName("Uma chave não atrapalha a outra")
	void chavesSeparadas() {
		contar("ana", 3);
		contar("bia", 3);
		assertThatThrownBy(() -> limite.contar("bia", 3)).isInstanceOf(PedidoRecusadoException.class);
	}

	@Test
	@DisplayName("Passou a janela, começa do zero. Insistir enquanto espera não aumenta a espera")
	void aJanelaAcaba() {
		contar("ana", 3);
		relogio.anda(Duration.ofMinutes(14));
		assertThatThrownBy(() -> limite.contar("ana", 3)).hasMessageContaining("Espera 1 minuto e");
		relogio.anda(Duration.ofMinutes(1));
		contar("ana", 3);
	}

	@Test
	@DisplayName("Tentativa devolvida não conta, e zerar esquece todas")
	void devolverEZerar() {
		contar("ana", 3);
		limite.devolver("ana");
		contar("ana", 1);
		limite.zerar("ana");
		contar("ana", 3);
		limite.devolver("ninguém"); // chave que não existe: não quebra
	}

	@Test
	@DisplayName("Mil tentativas ao mesmo tempo: só o máximo passa")
	void tentativasJuntas() {
		AtomicInteger passaram = new AtomicInteger();
		IntStream.range(0, 1000).parallel().forEach(i -> {
			try {
				limite.contar("ana", 50);
				passaram.incrementAndGet();
			}
			catch (PedidoRecusadoException esperado) {
				// é o que se espera da tentativa 51 em diante
			}
		});
		assertThat(passaram).hasValue(50);
	}

}
