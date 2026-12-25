package br.com.squadtech_founders.treinatecla.conta.service;

import java.lang.reflect.Proxy;

/**
 * Um repository de mentira para os testes sem banco: responde só os métodos que o
 * teste combinou. Qualquer outro estoura, e o teste mostra que o código foi ao
 * banco sem precisar.
 */
final class Duble {

	interface Respostas {

		/** O que o método deste nome devolve. */
		Object responder(String metodo, Object[] argumentos);

	}

	private Duble() {
	}

	static <T> T de(Class<T> tipo, Respostas respostas) {
		return tipo.cast(Proxy.newProxyInstance(tipo.getClassLoader(), new Class<?>[] { tipo },
				(duble, metodo, argumentos) -> respostas.responder(metodo.getName(), argumentos)));
	}

	/** Para o "default" do switch: este método não estava combinado. */
	static Object inesperado(String metodo) {
		throw new AssertionError("Ninguém esperava o " + metodo);
	}

}
