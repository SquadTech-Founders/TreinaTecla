package br.com.squadtech_founders.treinatecla.conta.service;

import java.time.Duration;

/** Um prazo escrito do jeito que a gente fala: "30 minutos", "1 hora", "24 horas". */
final class Prazo {

	private Prazo() {
	}

	static String porExtenso(Duration prazo) {
		long minutos = prazo.toMinutes();
		if (minutos >= 60 && minutos % 60 == 0) {
			long horas = minutos / 60;
			return horas + (horas == 1 ? " hora" : " horas");
		}
		return minutos + (minutos == 1 ? " minuto" : " minutos");
	}

}
