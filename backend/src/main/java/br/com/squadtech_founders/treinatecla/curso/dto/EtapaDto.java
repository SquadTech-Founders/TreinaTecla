package br.com.squadtech_founders.treinatecla.curso.dto;

import java.util.List;

/**
 * Um módulo do curso como ele sai no JSON do GET /api/etapas.
 *
 * É o CONTRATO com o frontend: mudar um campo aqui quebra o motor e as telas.
 * Por isso a API nunca devolve a entidade direto: a entidade segue o banco,
 * o DTO segue o que o frontend precisa (ex.: as teclas viram uma lista).
 *
 * Os nomes dos campos viram os nomes no JSON (record + Jackson).
 *
 * @param id                 identificador estável do módulo ("asdf")
 * @param modulo             número do módulo, na ordem do curso (1 a 5)
 * @param nome               nome para mostrar na tela
 * @param teclasNovas        uma tecla por item; o espaço é " " e o ç é "ç"
 * @param foco               "novas", "alternancia" ou "tudo"
 * @param metaPpm            meta de velocidade; 0 = não é eliminatória (RN09)
 * @param precisaoMin        precisão mínima do teste (0.96 = 96%)
 * @param sessoesNecessarias testes aprovados para avançar (RN15)
 * @param diasNecessarios    dias diferentes em que esses testes acontecem (RN15)
 * @param revisar            entra na escada de revisões depois de dominado
 * @param semAjuda           teste com ajuda solicitada não vale (RN17)
 */
public record EtapaDto(
		String id,
		int modulo,
		String nome,
		List<String> teclasNovas,
		String foco,
		double metaPpm,
		double precisaoMin,
		int sessoesNecessarias,
		int diasNecessarios,
		boolean revisar,
		boolean semAjuda) {
}
