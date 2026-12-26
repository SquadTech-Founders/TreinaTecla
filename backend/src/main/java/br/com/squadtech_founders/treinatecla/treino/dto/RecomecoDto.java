package br.com.squadtech_founders.treinatecla.treino.dto;

/**
 * A resposta de quem apagou o progresso.
 *
 * @param recomecos o número novo da conta. O navegador guarda, e passa a mandar
 *                  ele junto com o progresso
 */
public record RecomecoDto(int recomecos) {
}
