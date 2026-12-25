package br.com.squadtech_founders.treinatecla.conta.dto;

/**
 * A resposta de quem pediu o link. É sempre a mesma, com ou sem conta naquele
 * e-mail.
 *
 * @param validadeEmMinutos quanto tempo o link funciona, para a tela avisar
 */
public record LinkPedidoDto(long validadeEmMinutos) {
}
