package br.com.squadtech_founders.treinatecla.treino.dto;

import java.util.List;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.PositiveOrZero;
import jakarta.validation.constraints.Size;

/**
 * O progresso do aluno, com o mesmo formato na ida e na volta.
 *
 * Na ida (POST /api/progresso), a "foto" (começo, módulos, unidades e missões) vem
 * inteira, e as sessões, só as que a conta ainda não tem. Um número errado do tamanho certo
 * não dá para perceber aqui: enquanto não há ranking, o servidor confia no que o
 * navegador mediu (doc 02, seção 1.2).
 *
 * Na volta (GET /api/progresso), vai tudo o que a conta tem, menos o tecla por
 * tecla de cada sessão: o porUnidade volta vazio, porque o navegador não guarda
 * mais isso depois que a sessão chega na conta.
 *
 * Os limites de tamanho só valem na ida. São folga, e não regra do curso: impedem
 * alguém de mandar uma lista sem fim. O navegador manda as sessões de 50 em 50.
 *
 * @param recomecos quantas vezes o progresso da conta já foi apagado. Na ida, o
 *                  número que o navegador conhece: se não for o da conta, a cópia
 *                  dele é de antes de apagar, e nada entra
 * @param missoes   as respostas das missões da semana. Um app aberto desde antes da H28
 *                  não manda: vale a lista vazia, e nada se perde
 */
public record ProgressoDto(
		@NotNull @PositiveOrZero Integer recomecos,
		@NotNull @Valid ComecoDto comeco,
		@NotNull @Size(max = 100) List<@NotNull @Valid ModuloDoAlunoDto> modulos,
		@NotNull @Size(max = 2000) List<@NotNull @Valid UnidadeDto> unidades,
		@NotNull @Size(max = 100) List<@NotNull @Valid SessaoDto> sessoes,
		@Size(max = 2000) List<@NotNull @Valid RespostaDaMissaoDto> missoes) {

	public ProgressoDto {
		missoes = missoes == null ? List.of() : missoes;
	}

}
