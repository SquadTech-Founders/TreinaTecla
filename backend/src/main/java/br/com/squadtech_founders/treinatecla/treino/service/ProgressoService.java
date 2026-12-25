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
import br.com.squadtech_founders.treinatecla.treino.dto.SessaoDto;
import br.com.squadtech_founders.treinatecla.treino.repository.ProgressoRepository;

/**
 * Guarda na conta o que o aluno fez no navegador.
 *
 * A regra é "junta, e nada anda para trás" (DEC-266): o que chega nunca apaga o
 * que a conta já tem. Vale para o convidado que criou a conta, para o segundo
 * computador e para o pedido repetido, sem precisar saber qual dos três é.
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
	 * É tudo ou nada: se uma parte falhar, nenhuma fica pela metade.
	 *
	 * READ_COMMITTED: no padrão do MySQL, cada INSERT também trava os espaços vazios
	 * da tabela, e alunos DIFERENTES mandando ao mesmo tempo travavam entre si
	 * (deadlock). Aqui não precisa: quem protege o aluno dele mesmo é o reservar().
	 */
	@Transactional(isolation = Isolation.READ_COMMITTED)
	public void juntar(long alunoId, ProgressoDto progresso) {
		if (!repository.reservar(alunoId)) {
			// O token ainda vale, mas a conta já foi excluída
			throw PedidoRecusadoException.com(HttpStatus.UNAUTHORIZED, "Entra na sua conta pra continuar.");
		}
		repository.juntarComeco(alunoId, progresso.comeco());
		repository.juntarModulos(alunoId, progresso.modulos());
		repository.juntarUnidades(alunoId, progresso.unidades());
		repository.juntarSessoes(alunoId, plausiveis(alunoId, progresso.sessoes()));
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
