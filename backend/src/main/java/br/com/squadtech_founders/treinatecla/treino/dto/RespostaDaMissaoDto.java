package br.com.squadtech_founders.treinatecla.treino.dto;

import java.time.Instant;
import java.time.LocalDate;

import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

/**
 * O que o aluno respondeu sobre a missão de uma semana: em quantos dias conseguiu.
 *
 * @param inicio       o primeiro dia da semana. Só há uma resposta por semana
 * @param missao       qual era a missão ("vida-real")
 * @param respondidaEm quando ele respondeu. Se dois computadores responderem a mesma
 *                     semana, vale a última
 */
public record RespostaDaMissaoDto(
		@NotNull LocalDate inicio,
		@NotNull @Size(max = 30) @Pattern(regexp = "[a-z]+(-[a-z]+)*") String missao,
		@NotNull @Pattern(regexp = "nenhum|um-ou-dois|tres-a-seis|todos") String resposta,
		@NotNull Instant respondidaEm) {
}
