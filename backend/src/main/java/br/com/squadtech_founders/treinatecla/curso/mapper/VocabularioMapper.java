package br.com.squadtech_founders.treinatecla.curso.mapper;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.util.HexFormat;
import java.util.List;

import br.com.squadtech_founders.treinatecla.curso.dto.PalavraDto;
import br.com.squadtech_founders.treinatecla.curso.dto.VocabularioDto;
import br.com.squadtech_founders.treinatecla.curso.entity.Palavra;

/**
 * Converte as entidades {@link Palavra} no {@link VocabularioDto} da API e
 * calcula a versão do vocabulário.
 *
 * Funções puras e estáticas, como o EtapaMapper: dá para testar sem banco e
 * sem Spring.
 */
public final class VocabularioMapper {

	/** Letras da versão: 16 caracteres hexadecimais = 64 bits, folga de sobra para não repetir. */
	private static final int TAMANHO_DA_VERSAO = 16;

	private VocabularioMapper() {
		// só tem métodos estáticos
	}

	public static PalavraDto paraDto(Palavra palavra) {
		return new PalavraDto(
				palavra.getTexto(),
				palavra.getMascaraTeclas(),
				palavra.getZipf().doubleValue());
	}

	/** Monta a resposta inteira: a lista, o total e a versão calculada sobre ela. */
	public static VocabularioDto montar(List<PalavraDto> palavras) {
		return new VocabularioDto(versao(palavras), palavras.size(), List.copyOf(palavras));
	}

	/**
	 * A impressão digital do conteúdo: o SHA-256 das palavras, na ordem, cortado
	 * em 16 caracteres. Mesmo vocabulário = mesma versão, em qualquer servidor;
	 * qualquer mudança (uma palavra a mais, uma máscara diferente) = outra versão.
	 */
	public static String versao(List<PalavraDto> palavras) {
		MessageDigest sha256 = novoSha256();
		for (PalavraDto palavra : palavras) {
			String linha = palavra.texto() + '\t' + palavra.mascara() + '\t' + palavra.zipf() + '\n';
			sha256.update(linha.getBytes(StandardCharsets.UTF_8));
		}
		return HexFormat.of().formatHex(sha256.digest()).substring(0, TAMANHO_DA_VERSAO);
	}

	private static MessageDigest novoSha256() {
		try {
			return MessageDigest.getInstance("SHA-256");
		}
		catch (NoSuchAlgorithmException e) {
			// todo Java tem SHA-256 (é obrigatório pela especificação da plataforma)
			throw new IllegalStateException("SHA-256 não disponível nesta JVM", e);
		}
	}

}
