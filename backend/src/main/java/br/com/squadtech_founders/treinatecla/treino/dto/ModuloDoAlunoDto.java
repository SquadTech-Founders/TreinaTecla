package br.com.squadtech_founders.treinatecla.treino.dto;

import java.time.LocalDate;

import jakarta.validation.Valid;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

/**
 * Até onde o aluno foi num módulo.
 *
 * Os testes aprovados não vêm aqui de propósito: eles saem da tabela sessao. O
 * mesmo dado em dois lugares uma hora discorda.
 *
 * @param aulaPartes quantas partes da aula já fechou
 * @param dominadaEm o dia em que dominou o módulo, ou null se ainda está treinando
 * @param revisao    onde ele está na escada de revisões, ou null se não entrou nela
 */
public record ModuloDoAlunoDto(
		@NotNull @Size(max = 20) String etapaId,
		@Min(0) @Max(255) int aulaPartes,
		boolean aulaConcluida,
		LocalDate dominadaEm,
		@Valid RevisaoDto revisao) {

	/**
	 * @param nivel   quantos degraus já venceu
	 * @param falhas  quantas vezes não passou desde a última aprovada
	 * @param proxima o dia da próxima revisão
	 */
	public record RevisaoDto(
			@Min(0) @Max(255) int nivel,
			@Min(0) @Max(65_535) int falhas,
			@NotNull LocalDate proxima) {
	}

}
