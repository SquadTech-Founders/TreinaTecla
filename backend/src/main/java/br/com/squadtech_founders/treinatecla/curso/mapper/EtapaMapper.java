package br.com.squadtech_founders.treinatecla.curso.mapper;

import java.util.List;

import br.com.squadtech_founders.treinatecla.curso.dto.EtapaDto;
import br.com.squadtech_founders.treinatecla.curso.entity.Etapa;

/**
 * Converte a entidade {@link Etapa} (formato do banco) no {@link EtapaDto}
 * (formato da API).
 *
 * Funções puras e estáticas: a mesma entrada dá sempre a mesma saída, sem
 * banco e sem Spring. Por isso dá para testar com um teste unitário simples.
 */
public final class EtapaMapper {

	private EtapaMapper() {
		// só tem métodos estáticos: ninguém precisa criar um EtapaMapper
	}

	public static EtapaDto paraDto(Etapa etapa) {
		return new EtapaDto(
				etapa.getId(),
				etapa.getModulo(),
				etapa.getNome(),
				separarTeclas(etapa.getTeclasNovas()),
				etapa.getFoco().name(),
				etapa.getMetaPpm().doubleValue(),
				etapa.getPrecisaoMin().doubleValue(),
				etapa.getSessoesNecessarias(),
				etapa.getDiasNecessarios(),
				etapa.isRevisar(),
				etapa.isSemAjuda());
	}

	/**
	 * "asdf " → ["a", "s", "d", "f", " "]; "" → [].
	 *
	 * Separa por caractere Unicode (code point), não por char do Java: assim
	 * qualquer caractere vira uma tecla só, mesmo os que o Java guarda em dois
	 * chars. No banco, cada tecla de etapa.teclas_novas é um caractere.
	 */
	public static List<String> separarTeclas(String teclas) {
		return teclas.codePoints()
				.mapToObj(Character::toString)
				.toList();
	}

}
