package br.com.squadtech_founders.treinatecla.treino.dto;

import java.util.List;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

/**
 * O que o navegador manda para guardar na conta (POST /api/progresso).
 *
 * As quatro partes vêm sempre. A "foto" (começo, módulos e unidades) vem
 * inteira, e as sessões, só as que a conta ainda não tem. Um número errado do
 * tamanho certo não dá para perceber aqui: enquanto não há ranking, o servidor
 * confia no que o navegador mediu (doc 02, seção 1.2).
 *
 * Os limites de tamanho são folga, e não regra do curso: só impedem alguém de
 * mandar uma lista sem fim. O navegador manda as sessões de 50 em 50.
 */
public record ProgressoDto(
		@NotNull @Valid ComecoDto comeco,
		@NotNull @Size(max = 100) List<@NotNull @Valid ModuloDoAlunoDto> modulos,
		@NotNull @Size(max = 2000) List<@NotNull @Valid UnidadeDto> unidades,
		@NotNull @Size(max = 100) List<@NotNull @Valid SessaoDto> sessoes) {
}
