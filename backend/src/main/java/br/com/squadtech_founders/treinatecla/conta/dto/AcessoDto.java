package br.com.squadtech_founders.treinatecla.conta.dto;

/**
 * A resposta de quem entrou, criou a conta ou renovou o acesso.
 *
 * O código que renova o acesso NÃO aparece aqui: ele vai só no cookie.
 *
 * @param token            vai no cabeçalho "Authorization: Bearer ..." dos próximos pedidos
 * @param expiraEmSegundos quanto o token ainda vale
 * @param usuario          de quem é a conta
 */
public record AcessoDto(String token, long expiraEmSegundos, UsuarioDto usuario) {
}
