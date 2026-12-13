package br.com.squadtech_founders.treinatecla.curso.mapper;

import static org.assertj.core.api.Assertions.assertThat;

import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;

/**
 * Teste unitário do mapper: só Java, sem Spring e sem banco (roda em
 * milissegundos e não precisa do Docker). O mapeamento completo, campo a
 * campo, é conferido no EtapaControllerTests.
 */
class EtapaMapperTests {

	@Test
	@DisplayName("Separa as teclas novas uma por uma, e o espaço também é tecla")
	void separaAsTeclasEOEspaco() {
		assertThat(EtapaMapper.separarTeclas("asdf ")).containsExactly("a", "s", "d", "f", " ");
	}

	@Test
	@DisplayName("O ç é uma tecla só, diferente do c")
	void cedilhaEUmaTeclaSo() {
		assertThat(EtapaMapper.separarTeclas("jklç")).containsExactly("j", "k", "l", "ç");
	}

	@Test
	@DisplayName("Módulo sem tecla nova (integração e consolidação) vira lista vazia")
	void semTeclaNovaViraListaVazia() {
		assertThat(EtapaMapper.separarTeclas("")).isEmpty();
	}

	@Test
	@DisplayName("Caractere que o Java guarda em dois chars continua sendo uma tecla só")
	void caractereDeDoisCharsEUmaTeclaSo() {
		// U+1D4B6 (letra "a" cursiva matemática): 2 chars no Java, 1 caractere de verdade
		String aCursivo = "\uD835\uDCB6";

		assertThat(aCursivo).hasSize(2);
		assertThat(EtapaMapper.separarTeclas("a" + aCursivo)).containsExactly("a", aCursivo);
	}

}
