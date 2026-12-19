package br.com.squadtech_founders.treinatecla.curso.dto;

/**
 * Uma palavra como ela sai no JSON do GET /api/vocabulario.
 *
 * @param texto   a palavra, em minúsculas: "não"
 * @param mascara as teclas que ela exige, em bits (ver Palavra.mascaraTeclas).
 *                O navegador confere a RN01 com uma conta só:
 *                (mascara & ~liberadas) == 0
 * @param zipf    frequência na escala Zipf (3.00 a uns 8; maior = mais comum)
 */
public record PalavraDto(String texto, long mascara, double zipf) {
}
