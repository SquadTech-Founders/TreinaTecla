package br.com.squadtech_founders.treinatecla.conta.dto;

/**
 * De quem é o link. Só chega aqui quem recebeu o e-mail nesse endereço, então
 * mostrar não entrega nada. Serve para o gerenciador de senhas do navegador
 * saber de qual conta é a senha nova.
 */
public record DonoDoLinkDto(String email) {
}
