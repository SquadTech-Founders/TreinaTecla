package br.com.squadtech_founders.treinatecla.conta.dto;

/**
 * A conta como a tela vê (GET /api/me e a resposta do login).
 *
 * Sem o id e sem o hash da senha: a tela não precisa, então a API não manda.
 */
public record UsuarioDto(String nome, String email) {
}
