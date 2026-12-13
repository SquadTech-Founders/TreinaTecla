package br.com.squadtech_founders.treinatecla.curso.entity;

import java.math.BigDecimal;

import org.hibernate.annotations.Immutable;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

/**
 * Um módulo do curso: uma linha da tabela etapa (criada na V1 e preenchida
 * na V2). Os números de cada módulo são hipóteses [H] e por isso moram no
 * banco, não no código (RN21).
 *
 * Nomes das colunas: o Spring Boot troca camelCase por snake_case sozinho
 * (teclasNovas → teclas_novas). Por isso quase nenhum campo precisa de
 * {@code @Column}.
 *
 * {@code @Immutable}: o catálogo só muda por migração do Flyway. A API apenas
 * lê; o Hibernate nunca manda UPDATE para esta tabela.
 *
 * Não tem setter: ninguém muda uma etapa pelo Java. O construtor sem
 * argumentos é exigido pelo JPA (ele cria o objeto e preenche os campos).
 */
@Entity
@Table(name = "etapa")
@Immutable
public class Etapa {

	/** Ex.: "asdf", "linha_central". */
	@Id
	private String id;

	/*
	 * columnDefinition nos campos TINYINT UNSIGNED: a coluna guarda de 0 a 255
	 * e o int do Java cabe tudo isso. Sem essa dica, o ddl-auto=validate
	 * esperaria uma coluna INTEGER e a API não subiria.
	 */
	@Column(columnDefinition = "tinyint unsigned")
	private int modulo;

	private String nome;

	/** Teclas novas juntas num texto: "asdf " (o espaço é tecla), "jklç", "". */
	private String teclasNovas;

	@Enumerated(EnumType.STRING)
	private Foco foco;

	/** 0 = velocidade não é eliminatória (RN09). DECIMAL(4,1) no banco. */
	private BigDecimal metaPpm;

	/** 0.960 = 96%. DECIMAL(4,3) no banco. */
	private BigDecimal precisaoMin;

	/** Quantos TESTES aprovados o módulo pede para avançar (RN15). */
	@Column(columnDefinition = "tinyint unsigned")
	private int sessoesNecessarias;

	/** Em quantos dias diferentes esses testes precisam estar (RN15). */
	@Column(columnDefinition = "tinyint unsigned")
	private int diasNecessarios;

	/** true = depois de dominado, entra na escada de revisões espaçadas. */
	private boolean revisar;

	/** true = teste feito com ajuda solicitada não vale (RN17). */
	private boolean semAjuda;

	protected Etapa() {
		// exigido pelo JPA
	}

	public String getId() {
		return id;
	}

	public int getModulo() {
		return modulo;
	}

	public String getNome() {
		return nome;
	}

	public String getTeclasNovas() {
		return teclasNovas;
	}

	public Foco getFoco() {
		return foco;
	}

	public BigDecimal getMetaPpm() {
		return metaPpm;
	}

	public BigDecimal getPrecisaoMin() {
		return precisaoMin;
	}

	public int getSessoesNecessarias() {
		return sessoesNecessarias;
	}

	public int getDiasNecessarios() {
		return diasNecessarios;
	}

	public boolean isRevisar() {
		return revisar;
	}

	public boolean isSemAjuda() {
		return semAjuda;
	}

}
