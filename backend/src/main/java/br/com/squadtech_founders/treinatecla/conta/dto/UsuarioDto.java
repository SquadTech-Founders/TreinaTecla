package br.com.squadtech_founders.treinatecla.conta.dto;

/**
 * A conta como a tela vê (GET /api/me e a resposta do login).
 *
 * Sem o hash da senha: a tela não precisa, então a API não manda.
 *
 * @param id o navegador usa para não misturar o progresso de duas contas no mesmo
 *           computador (H19). Não é segredo, já está dentro do token, e não abre nada:
 *           a API nunca aceita receber ele de volta (AlunoLogado)
 */
public record UsuarioDto(long id, String nome, String email) {
}
