package br.com.squadtech_founders.treinatecla.treino.dto;

import java.time.LocalDate;

import jakarta.validation.constraints.DecimalMax;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

/**
 * A foto atual de uma tecla ("f") ou de uma transição ("fj").
 *
 * @param precisao      a média móvel, de 0 a 1
 * @param tempoMs       a média móvel do tempo, ou null se ainda não mediu
 * @param consolidadaEm o dia em que virou consolidada, ou null
 */
public record UnidadeDto(
		@NotNull @Size(min = 1, max = 2) String unidade,
		@Min(0) @Max(1_000_000_000) long tentativas,
		@Min(0) @Max(1_000_000_000) long acertos,
		@DecimalMin("0") @DecimalMax("1") double precisao,
		@DecimalMin("0") @DecimalMax("999999") Double tempoMs,
		LocalDate consolidadaEm) {
}
