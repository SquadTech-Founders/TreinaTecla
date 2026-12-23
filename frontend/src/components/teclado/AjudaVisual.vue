<script setup lang="ts">
// A ajuda visual que vai sumindo (doc 01, seção 11). Quem decide o nível é o motor
// (nivelDeAjuda); aqui é só o que cada nível mostra:
//
//   1 completa      teclado, mãos, a frase com o dedo e a próxima tecla acesa
//   2 parcial       teclado colorido, sem dizer qual é a próxima
//   3 sob demanda   sem teclado; um botão traz ele de volta, igual ao nível 2
//   4 mínima        sem teclado; a dica do dedo só depois de errar seguido a mesma tecla
//   5 independência só o texto
import { computed, ref } from 'vue'

import BotaoAcao from '@/components/base/BotaoAcao.vue'
import MaoDesenhada from '@/components/teclado/MaoDesenhada.vue'
import TecladoVirtual from '@/components/teclado/TecladoVirtual.vue'
import { nomeTecla, type NivelAjuda } from '@/motor'
import { useMaosStore } from '@/stores/maos'
import { codigoDoCaractere } from '@/teclado/abnt2'
import { COR_DO_DEDO, dedoDaTecla, descreverDedo, type Mao } from '@/teclado/dedos'

const props = defineProps<{
  nivel: NivelAjuda
  /** O próximo caractere a digitar. Sem ele (texto terminado), nada acende. */
  proxima?: string
  /** As teclas já ensinadas: as outras ficam apagadas no desenho. */
  liberadas: readonly string[]
  /** Há um recado de erro no slot "recado": ele toma o lugar da dica. */
  temRecado: boolean
  /** Errou seguido a mesma tecla: no nível 4, é a hora da dica. */
  travou?: boolean
  /** É um teste: os textos mudam, e pedir o teclado fica marcado. */
  teste?: boolean
}>()

/** No nível 3, a pessoa pediu o teclado de volta. */
const emit = defineEmits<{ pediu: [] }>()

const TEXTOS = {
  proxima: 'Próxima:',
  dica: 'Dica:',
  parcial: 'A próxima tecla não acende mais: agora é com os seus dedos.',
  sobDemanda: 'Você tá mandando bem, então o teclado saiu de cena.',
  mostrar: 'Mostrar o teclado',
  voltou: 'Tá na mão: ele fica aqui até o fim da rodada.',
  testeSemTeclado: 'Sem teclado na tela agora. Confia nos dedos.',
  testePedir: 'Preciso de ajuda',
  testeVoltou: 'Tá na mão: ele fica aqui até o fim do teste.',
  minima: 'Sem teclado agora. Se travar numa tecla, a dica aparece aqui.',
}

const maos = useMaosStore()

/** No nível 3, o aluno pediu o teclado de volta. Vale até o fim da rodada. */
const pediuTeclado = ref(false)
const nivelNaTela = computed(() => (props.nivel === 3 && pediuTeclado.value ? 2 : props.nivel))
const completa = computed(() => nivelNaTela.value === 1)
const comDica = computed(() => props.nivel === 4 && props.travou)

function pedir() {
  pediuTeclado.value = true
  emit('pediu')
}

const daVez = computed(() => {
  const mostra = completa.value || comDica.value
  const codigo = mostra && props.proxima ? codigoDoCaractere(props.proxima) : null
  const dono = codigo && dedoDaTecla(codigo)
  if (!props.proxima || !codigo || !dono) return null
  return { ...dono, codigo, tecla: nomeTecla(props.proxima) }
})

/** O dedo que acende nesta mão. O polegar do espaço acende nas duas. */
function aceso(mao: Mao) {
  if (!daVez.value) return null
  return daVez.value.mao === mao || daVez.value.mao === null ? daVez.value.dedo : null
}

/** A frase dos níveis que não dizem qual é a próxima tecla. */
const frase = computed(() => {
  if (props.nivel === 2) return TEXTOS.parcial
  if (props.nivel === 3 && pediuTeclado.value) {
    return props.teste ? TEXTOS.testeVoltou : TEXTOS.voltou
  }
  if (props.nivel === 3) return props.teste ? TEXTOS.testeSemTeclado : TEXTOS.sobDemanda
  if (props.nivel === 4) return TEXTOS.minima
  return null
})

const descricao = computed(() =>
  daVez.value
    ? `Teclado ABNT2 com uma cor por dedo e a próxima tecla em destaque: ${daVez.value.tecla}.`
    : 'Teclado ABNT2 com uma cor por dedo.',
)
</script>

<template>
  <div class="ajuda">
    <div class="faixa" :class="{ 'entre-maos': completa && maos.posicao === 'lado' }">
      <MaoDesenhada
        v-if="completa && maos.posicao === 'lado'"
        mao="esquerda"
        :aceso="aceso('esquerda')"
      />
      <div class="textos">
        <div class="frase">
          <slot name="recado" />
          <!-- No nível 4, a dica aparece junto com o recado: ela só existe quando há erro -->
          <template v-if="!temRecado || comDica">
            <p v-if="daVez" class="dica">
              {{ comDica ? TEXTOS.dica : TEXTOS.proxima }}
              <strong :style="{ color: COR_DO_DEDO[daVez.dedo] }">{{ daVez.tecla }}</strong>
              · {{ descreverDedo(daVez) }}
            </p>
            <p v-else-if="frase" class="dica fraca">{{ frase }}</p>
          </template>
        </div>
        <BotaoAcao v-if="nivelNaTela === 3" variante="secundario" @click="pedir">
          {{ teste ? TEXTOS.testePedir : TEXTOS.mostrar }}
        </BotaoAcao>
        <slot name="legenda" />
      </div>
      <MaoDesenhada
        v-if="completa && maos.posicao === 'lado'"
        mao="direita"
        :aceso="aceso('direita')"
      />
    </div>

    <TecladoVirtual
      v-if="nivelNaTela <= 2"
      cores
      :destaque="daVez?.codigo"
      :liberadas="liberadas"
      :maos="completa && maos.posicao === 'cima'"
      :descricao="descricao"
    />

    <div v-if="completa && maos.posicao === 'baixo'" class="embaixo">
      <MaoDesenhada mao="esquerda" :aceso="aceso('esquerda')" />
      <MaoDesenhada mao="direita" :aceso="aceso('direita')" />
    </div>
  </div>
</template>

<style scoped>
.ajuda {
  display: flex;
  flex-direction: column;
  gap: 18px;
}

.textos {
  flex: 1 1 auto;
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 8px 12px;
}

/* O recado do erro e a dica dividem o mesmo lugar: a tela não pula quando um troca o outro */
.frase {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 4px 20px;
  min-height: 34px;
}

.dica {
  margin: 0;
  font-size: 16px;
}

.dica strong {
  font-family: var(--fonte-digitacao);
}

.fraca {
  color: var(--texto2);
}

/* Mãos do lado da dica: tudo centralizado, com a frase maior */
.entre-maos {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 36px;
}

.entre-maos .textos {
  flex: 0 1 460px; /* largura fixa: as mãos não andam quando a frase muda de tamanho */
  flex-direction: column;
  justify-content: center;
  text-align: center;
}

.entre-maos .dica {
  font-size: 19px;
}

.embaixo {
  display: flex;
  justify-content: center;
  gap: 150px;
}

/* Tela baixa (notebook) */
@media (max-height: 840px) {
  .ajuda {
    gap: 12px;
  }

  .embaixo .mao {
    height: 72px; /* cabe inteira numa tela de 1366 x 768 */
  }
}
</style>
