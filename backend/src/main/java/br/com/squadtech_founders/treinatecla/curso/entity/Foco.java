package br.com.squadtech_founders.treinatecla.curso.entity;

/**
 * O que conta como "conteúdo novo" no teste de um módulo (coluna etapa.foco).
 *
 * As constantes ficam em minúsculas DE PROPÓSITO: são exatamente os valores
 * do ENUM da coluna no MySQL ('novas', 'alternancia', 'tudo') e o texto que
 * o frontend recebe no JSON. Com {@code @Enumerated(EnumType.STRING)}, o
 * Hibernate lê o texto do banco e procura a constante com o mesmo nome, sem
 * precisar de conversor.
 */
public enum Foco {

	/** Palavras com as teclas novas do módulo (módulos 1, 2 e 4). */
	novas,

	/** Módulo sem tecla nova: palavras que usam as duas mãos (módulo 3). */
	alternancia,

	/** Módulo sem tecla nova: tudo o que já foi ensinado (módulo 5). */
	tudo

}
