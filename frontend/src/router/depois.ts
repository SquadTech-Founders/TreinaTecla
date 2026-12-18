// O "depois" do endereço (/checar-teclado?depois=treino): quando o router desvia a
// pessoa para o aviso ou para a checagem do teclado, ele guarda ali o nome da tela que
// ela queria abrir.
import type { RouteLocationNormalized, Router } from 'vue-router'

/**
 * O nome da rota guardada no "depois", ou o padrão. Só nome de rota que existe é aceito:
 * um endereço qualquer ali deixaria um link levar a pessoa para outro site.
 */
export function rotaDepois(router: Router, rota: RouteLocationNormalized, padrao: string): string {
  const { depois } = rota.query
  return typeof depois === 'string' && router.hasRoute(depois) ? depois : padrao
}
