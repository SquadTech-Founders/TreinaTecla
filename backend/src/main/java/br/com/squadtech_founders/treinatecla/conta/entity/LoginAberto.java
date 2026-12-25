package br.com.squadtech_founders.treinatecla.conta.entity;

import java.time.LocalDateTime;

import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;

/**
 * Um navegador em que a pessoa está conectada: uma linha da tabela
 * login_aberto (V3). As datas são em UTC.
 */
@Entity
@Table(name = "login_aberto")
public class LoginAberto {

	@Id
	@GeneratedValue(strategy = GenerationType.IDENTITY)
	private Long id;

	/** LAZY: o usuário só é buscado no banco se alguém pedir. */
	@ManyToOne(fetch = FetchType.LAZY, optional = false)
	@JoinColumn(name = "usuario_id")
	private Usuario usuario;

	/** SHA-256 do código que está no cookie agora. */
	private String codigoHash;

	/** SHA-256 do código de antes da última troca, ou null se nunca trocou. */
	private String codigoAnteriorHash;

	private LocalDateTime trocadoEm;

	private LocalDateTime expiraEm;

	private boolean continuarConectado;

	protected LoginAberto() {
		// exigido pelo JPA
	}

	public LoginAberto(Usuario usuario, String codigoHash, LocalDateTime agora, LocalDateTime expiraEm,
			boolean continuarConectado) {
		this.usuario = usuario;
		this.codigoHash = codigoHash;
		this.trocadoEm = agora;
		this.expiraEm = expiraEm;
		this.continuarConectado = continuarConectado;
	}

	public Long getId() {
		return id;
	}

	public Usuario getUsuario() {
		return usuario;
	}

	public LocalDateTime getTrocadoEm() {
		return trocadoEm;
	}

	public LocalDateTime getExpiraEm() {
		return expiraEm;
	}

	public boolean isContinuarConectado() {
		return continuarConectado;
	}

}
