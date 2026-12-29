package br.com.squadtech_founders.treinatecla.treino.service;

import java.util.List;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.context.properties.EnableConfigurationProperties;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Isolation;
import org.springframework.transaction.annotation.Transactional;

import br.com.squadtech_founders.treinatecla.compartilhado.erro.PedidoRecusadoException;
import br.com.squadtech_founders.treinatecla.treino.config.TreinoPropriedades;
import br.com.squadtech_founders.treinatecla.treino.dto.ProgressoDto;
import br.com.squadtech_founders.treinatecla.treino.dto.RecomecoDto;
import br.com.squadtech_founders.treinatecla.treino.dto.SessaoDto;
import br.com.squadtech_founders.treinatecla.treino.repository.ProgressoRepository;

/**
 * Guarda na conta o que o aluno fez no navegador, e devolve tudo para outro
 * computador.
 *
 * A regra é "junta, e nada anda para trás" (DEC-266): o que chega nunca apaga o
 * que a conta já tem. Vale para o convidado que criou a conta, para o segundo
 * computador e para o pedido repetido, sem precisar saber qual dos três é.
 *
 * A única saída é a pessoa mandar apagar. Aí a conta muda de número (recomecos),
 * e uma cópia com o número antigo não entra mais.
 */
@Service
@EnableConfigurationProperties(TreinoPropriedades.class)
public class ProgressoService {

	private static final Logger log = LoggerFactory.getLogger(ProgressoService.class);

	private final ProgressoRepository repository;

	private final TreinoPropriedades propriedades;

	public ProgressoService(ProgressoRepository repository, TreinoPropriedades propriedades) {
		this.repository = repository;
		this.propriedades = propriedades;
	}

	/**
	 * Tudo o que a conta tem.
	 *
	 * REPEATABLE_READ: são sete consultas, e todas veem o banco no instante da
	 * primeira. Sem isso, um treino que chegasse no meio delas poderia aparecer nas
	 * sessões e faltar nas teclas. É o padrão do MySQL, mas aqui o código depende
	 * dele, então fica escrito.
	 */
	@Transactional(readOnly = true, isolation = Isolation.REPEATABLE_READ)
	public ProgressoDto buscar(long alunoId) {
		if (!repository.contaExiste(alunoId)) {
			throw contaExcluida();
		}
		return new ProgressoDto(repository.buscarRecomecos(alunoId), repository.buscarComeco(alunoId),
				repository.buscarModulos(alunoId), repository.buscarUnidades(alunoId),
				repository.buscarSessoes(alunoId), repository.buscarMissoes(alunoId));
	}

	/**
	 * Junta o que chegou com o que a conta já tem. É tudo ou nada: se uma parte
	 * falhar, nenhuma fica pela metade.
	 *
	 * READ_COMMITTED: no padrão do MySQL, cada INSERT também trava os espaços vazios
	 * da tabela, e alunos DIFERENTES mandando ao mesmo tempo travavam entre si
	 * (deadlock). Aqui não precisa: quem protege o aluno dele mesmo é o reservar().
	 */
	@Transactional(isolation = Isolation.READ_COMMITTED)
	public void juntar(long alunoId, ProgressoDto progresso) {
		if (!repository.reservar(alunoId)) {
			throw contaExcluida();
		}
		if (progresso.recomecos() != repository.buscarRecomecos(alunoId)) {
			throw PedidoRecusadoException.com(HttpStatus.CONFLICT, "Esse progresso foi apagado em outro computador.");
		}
		repository.juntarComeco(alunoId, progresso.comeco());
		repository.juntarModulos(alunoId, progresso.modulos());
		repository.juntarUnidades(alunoId, progresso.unidades());
		repository.juntarSessoes(alunoId, plausiveis(alunoId, progresso.sessoes()));
		repository.juntarMissoes(alunoId, progresso.missoes());
	}

	/**
	 * Apaga tudo o que a pessoa fez no curso, e a conta ganha outro número.
	 *
	 * O reservar() faz fila com o juntar(): um treino que chega no mesmo instante ou
	 * entra antes, e é apagado junto, ou vem depois, com o número velho, e é recusado.
	 */
	@Transactional(isolation = Isolation.READ_COMMITTED)
	public RecomecoDto apagar(long alunoId) {
		if (!repository.reservar(alunoId)) {
			throw contaExcluida();
		}
		repository.apagarTudo(alunoId);
		return new RecomecoDto(repository.buscarRecomecos(alunoId));
	}

	/** O token ainda vale por alguns minutos depois que a conta é excluída. */
	private static PedidoRecusadoException contaExcluida() {
		return PedidoRecusadoException.com(HttpStatus.UNAUTHORIZED, "Entra na sua conta pra continuar.");
	}

	/**
	 * Uma sessão impossível fica de fora, e o resto entra. Recusar o pedido inteiro
	 * seria pior: o navegador mandaria a mesma sessão para sempre, e nada mais
	 * daquele aluno chegaria na conta.
	 */
	private List<SessaoDto> plausiveis(long alunoId, List<SessaoDto> sessoes) {
		List<SessaoDto> boas = sessoes.stream().filter(this::ehPlausivel).toList();
		if (boas.size() < sessoes.size()) {
			log.warn("Aluno {}: {} sessões impossíveis ficaram de fora", alunoId, sessoes.size() - boas.size());
		}
		return boas;
	}

	private boolean ehPlausivel(SessaoDto sessao) {
		return sessao.ppm() <= propriedades.ppmMaximo() && sessao.acertos() <= sessao.caracteres();
	}

}
