package br.com.squadtech_founders.treinatecla.curso.entity;

import java.math.BigDecimal;

import org.hibernate.annotations.Immutable;

import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

/**
 * Uma palavra do vocabulário validado: uma linha da tabela palavra (criada
 * na V1). Quem preenche a tabela é a migração R__vocabulario.sql, gerada pelo
 * importador de ferramentas/vocabulario (H10). A API só lê.
 *
 * {@code @Immutable} e sem setter, pelo mesmo motivo da {@link Etapa}: o
 * vocabulário só muda por migração, nunca pelo Java.
 *
 * Só estão mapeadas as colunas que a API usa. Ficam de fora tamanho (coluna
 * gerada pelo banco), dificuldade (chega na H41) e origem (o registro da
 * licença, conferido pelo VocabularioRegrasTests). O ddl-auto=validate confere
 * só o que está mapeado aqui.
 */
@Entity
@Table(name = "palavra")
@Immutable
public class Palavra {

	/** INT UNSIGNED no banco: o driver do MySQL entrega como INTEGER, que o int do Java aceita. */
	@Id
	private int id;

	/** A palavra, em minúsculas: "não", "faça". */
	private String texto;

	/**
	 * Soma de (1 << bit) das teclas que a palavra exige, com os bits da tabela
	 * tecla. Acento conta a tecla morta; ^ e ` contam o Shift. BIGINT UNSIGNED
	 * no banco; hoje são 31 teclas, então cabe folgado no long.
	 */
	private long mascaraTeclas;

	/** Frequência na escala Zipf, de 3.00 (corte, DEC-146) até uns 8. DECIMAL(3,2) no banco. */
	private BigDecimal zipf;

	/** false = palavra tirada do ar sem nova migração (painel da H65). Hoje todas são true. */
	private boolean ativa;

	protected Palavra() {
		// exigido pelo JPA
	}

	public int getId() {
		return id;
	}

	public String getTexto() {
		return texto;
	}

	public long getMascaraTeclas() {
		return mascaraTeclas;
	}

	public BigDecimal getZipf() {
		return zipf;
	}

	public boolean isAtiva() {
		return ativa;
	}

}
