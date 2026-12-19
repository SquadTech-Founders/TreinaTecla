package br.com.squadtech_founders.treinatecla.curso.dto;

import java.util.List;

/**
 * O vocabulário validado inteiro, como ele sai no JSON do GET /api/vocabulario
 * (doc 02 §13). É o CONTRATO com o frontend.
 *
 * Vai a lista inteira de uma vez, e não só as palavras de um módulo: quem
 * filtra é o navegador, pela máscara de bits. Assim o treino e o teste nunca
 * fazem requisição no meio da digitação (DEC-004).
 *
 * @param versao   impressão digital do conteúdo (16 letras e números). Muda
 *                 sempre que alguma palavra muda; também vai no ETag da
 *                 resposta, para o navegador não baixar de novo o que já tem
 * @param total    quantas palavras vieram
 * @param palavras da mais comum para a menos comum; no empate, em ordem alfabética
 */
public record VocabularioDto(String versao, int total, List<PalavraDto> palavras) {
}
