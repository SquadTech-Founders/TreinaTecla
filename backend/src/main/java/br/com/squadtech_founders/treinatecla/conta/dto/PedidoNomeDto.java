package br.com.squadtech_founders.treinatecla.conta.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

/** O que a tela Configurações manda para mudar o nome (PATCH /api/me). As regras são as do cadastro. */
public record PedidoNomeDto(
		@NotBlank(message = "Como a gente te chama?")
		@Size(max = 60, message = "Usa até 60 letras.")
		String nome) {

	/** Tira os espaços das pontas do nome, antes de validar. */
	public PedidoNomeDto {
		nome = nome == null ? null : nome.strip();
	}

}
