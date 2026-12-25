package br.com.squadtech_founders.treinatecla.conta.dto;

/**
 * A resposta de quem pediu um link, para criar a conta ou para trocar a senha. É
 * sempre a mesma, com ou sem conta naquele e-mail.
 *
 * @param validadeEmMinutos quanto tempo o link funciona, para a tela avisar
 */
public record LinkPedidoDto(long validadeEmMinutos) {
}
