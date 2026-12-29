package br.com.squadtech_founders.treinatecla.treino.dto;

import java.time.Instant;
import java.time.LocalDate;
import java.util.List;
import java.util.UUID;

import jakarta.validation.Valid;
import jakarta.validation.constraints.DecimalMax;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

/**
 * O resumo de uma sessão terminada: só os números dela, nada tecla por tecla
 * (RN20). Vira uma linha da tabela sessao.
 *
 * @param tipo       "foco" é o treino de uma tecla só, escolhida no mapa de calor. "aula" é a
 *                   prática de uma aula, que não tem nota. "jogo" é uma partida
 * @param codigo     sorteado pelo navegador. A mesma sessão mandada de novo traz o mesmo
 * @param etapaId    o módulo, ou null se o curso já tinha acabado
 * @param dia        o dia do aluno (RN16), que vira às 4h: só o navegador sabe o fuso dele
 * @param duracaoMs  sem as pausas longas
 * @param metaMin    a meta do dia dela, em minutos. null nas de antes da H36
 * @param teclaFraca sobrou alguma letra abaixo do que o teste cobra
 * @param dedoCerto  a resposta de "usou o dedo certo?", ou null se não respondeu
 * @param jogo       qual jogo foi ("caca-letras"), ou null se não é uma partida
 * @param pontos     quantos pontos fez na partida, ou null
 * @param formato    em qual formato foi o treino ("ritmo"), ou null se não é um treino
 * @param porUnidade como foi cada tecla e cada transição nesta sessão
 */
public record SessaoDto(
		@NotNull UUID codigo,
		@NotNull @Pattern(regexp = "treino|teste|revisao|recuperacao|foco|aula|jogo") String tipo,
		@Size(max = 20) String etapaId,
		@NotNull Instant iniciadaEm,
		@NotNull LocalDate dia,
		@Min(1) @Max(5) int nivelAjuda,
		boolean usouAjuda,
		@Min(0) @Max(65_535) int caracteres,
		@Min(0) @Max(65_535) int acertos,
		@Min(0) @Max(65_535) int erros,
		@DecimalMin("0") double ppm,
		@DecimalMin("0") @DecimalMax("1") double precisao,
		@DecimalMin("0") @DecimalMax("1") double taxaHesitacao,
		@Min(0) @Max(1_000_000_000) long duracaoMs,
		@Min(1) @Max(255) Integer metaMin,
		boolean qualificou,
		boolean teclaFraca,
		@Pattern(regexp = "sim|as-vezes|nao-reparei") String dedoCerto,
		@Size(max = 30) @Pattern(regexp = "[a-z]+(-[a-z]+)*") String jogo,
		@Min(0) @Max(1_000_000_000) Integer pontos,
		@Size(max = 30) @Pattern(regexp = "[a-z]+(-[a-z]+)*") String formato,
		@NotNull @Size(max = 2000) List<@NotNull @Valid MetricaDto> porUnidade) {

	/** Uma tecla ("f") ou uma transição ("fj"), só nesta sessão. */
	public record MetricaDto(
			@NotNull @Size(min = 1, max = 2) String unidade,
			@Min(0) @Max(65_535) int tentativas,
			@Min(0) @Max(65_535) int erros,
			@DecimalMin("0") @DecimalMax("999999") Double tempoMedioMs) {
	}

}
