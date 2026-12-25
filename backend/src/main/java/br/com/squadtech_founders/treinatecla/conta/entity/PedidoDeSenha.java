package br.com.squadtech_founders.treinatecla.conta.entity;

import java.time.LocalDateTime;

import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

/**
 * Um link de "Esqueci minha senha" que ainda não foi usado: uma linha da tabela
 * pedido_senha (V4). No máximo um por conta. As datas são em UTC.
 */
@Entity
@Table(name = "pedido_senha")
public class PedidoDeSenha {

	/** A chave é a própria conta: pedir outro link troca este. */
	@Id
	private Long usuarioId;

	/** SHA-256 do código que está no link. */
	private String codigoHash;

	private LocalDateTime expiraEm;

	protected PedidoDeSenha() {
		// exigido pelo JPA
	}

	public Long getUsuarioId() {
		return usuarioId;
	}

	public String getCodigoHash() {
		return codigoHash;
	}

	public LocalDateTime getExpiraEm() {
		return expiraEm;
	}

}
