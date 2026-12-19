package br.com.squadtech_founders.treinatecla.curso.mapper;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import java.util.ArrayList;
import java.util.List;

import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;

import br.com.squadtech_founders.treinatecla.curso.dto.PalavraDto;
import br.com.squadtech_founders.treinatecla.curso.dto.VocabularioDto;

/**
 * Teste unitário do VocabularioMapper: só Java, sem Spring e sem banco. O
 * vocabulário de verdade, vindo do MySQL, é conferido no
 * VocabularioControllerTests e no VocabularioRegrasTests.
 */
class VocabularioMapperTests {

	private static final List<PalavraDto> PALAVRAS = List.of(
			new PalavraDto("de", 24, 7.68),
			new PalavraDto("não", 268460033, 7.06),
			new PalavraDto("asa", 262145, 3.0));

	@Test
	@DisplayName("Monta a resposta com as palavras na mesma ordem, o total e uma versão de 16 caracteres")
	void montaComTotalEVersao() {
		VocabularioDto vocabulario = VocabularioMapper.montar(PALAVRAS);

		assertThat(vocabulario.palavras()).containsExactlyElementsOf(PALAVRAS);
		assertThat(vocabulario.total()).isEqualTo(3);
		assertThat(vocabulario.versao()).hasSize(16).matches("[0-9a-f]+");
	}

	@Test
	@DisplayName("O mesmo vocabulário dá sempre a mesma versão")
	void mesmoConteudoMesmaVersao() {
		List<PalavraDto> copia = new ArrayList<>(PALAVRAS);

		assertThat(VocabularioMapper.versao(copia)).isEqualTo(VocabularioMapper.versao(PALAVRAS));
	}

	@Test
	@DisplayName("Qualquer mudança (máscara, Zipf, palavra a mais ou ordem) dá outra versão")
	void qualquerMudancaDaOutraVersao() {
		String original = VocabularioMapper.versao(PALAVRAS);

		List<PalavraDto> outraMascara = List.of(PALAVRAS.get(0), new PalavraDto("não", 1, 7.06), PALAVRAS.get(2));
		List<PalavraDto> outroZipf = List.of(PALAVRAS.get(0), PALAVRAS.get(1), new PalavraDto("asa", 262145, 3.01));
		List<PalavraDto> umaAMais = new ArrayList<>(PALAVRAS);
		umaAMais.add(new PalavraDto("sala", 264193, 5.19));
		List<PalavraDto> outraOrdem = List.of(PALAVRAS.get(1), PALAVRAS.get(0), PALAVRAS.get(2));

		assertThat(List.of(outraMascara, outroZipf, umaAMais, outraOrdem))
				.extracting(VocabularioMapper::versao)
				.doesNotContain(original)
				.doesNotHaveDuplicates();
	}

	@Test
	@DisplayName("A lista da resposta não pode ser mudada depois de pronta (ela fica guardada na memória)")
	void listaDaRespostaNaoMuda() {
		List<PalavraDto> lista = new ArrayList<>(PALAVRAS);
		VocabularioDto vocabulario = VocabularioMapper.montar(lista);
		lista.clear(); // mexer na lista original não muda a resposta

		assertThat(vocabulario.palavras()).hasSize(3);
		assertThatThrownBy(() -> vocabulario.palavras().add(new PalavraDto("x", 0, 0)))
				.isInstanceOf(UnsupportedOperationException.class);
	}

}
