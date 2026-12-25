package br.com.squadtech_founders.treinatecla.compartilhado.email;

/**
 * Um e-mail pronto para sair, em duas versões. Quem recebe vê a versão HTML; o
 * texto puro é para programa que não mostra HTML e ajuda a não cair no spam.
 */
public record Email(String assunto, String texto, String html) {
}
