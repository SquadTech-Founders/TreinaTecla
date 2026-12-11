package br.com.squadtech_founders.treinatecla;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;

/**
 * Ponto de entrada da API do TreinaTecla.
 * O @SpringBootApplication liga a configuração automática do Spring e procura
 * os componentes (controllers, services...) neste pacote e nos de baixo.
 */
@SpringBootApplication
public class TreinaTeclaApplication {

	public static void main(String[] args) {
		SpringApplication.run(TreinaTeclaApplication.class, args);
	}

}
