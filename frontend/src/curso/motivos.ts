// O que faltou no teste, em português claro. O motor diz O QUÊ faltou, com os números
// (DEC-094); o texto e o tom são da tela.
import { formatarPpm, formatarPrecisaoExata, formatarTravadas } from '@/formatos'
import { nomeTecla, type ConfigMotor, type Motivo } from '@/motor'

export interface TextoDoMotivo {
  /** Em negrito: o que o aluno fez. */
  destaque: string
  /** O que o teste pede. */
  meta: string
}

export function textoDoMotivo(motivo: Motivo, config: ConfigMotor): TextoDoMotivo {
  switch (motivo.tipo) {
    case 'precisao':
      return {
        destaque: `Precisão ${formatarPrecisaoExata(motivo.precisao)}`,
        meta: `a meta é ${formatarPrecisaoExata(motivo.meta)}`,
      }
    case 'teclas_instaveis': {
      const teclas = motivo.teclas.map(nomeTecla).join(', ')
      return {
        destaque:
          motivo.teclas.length === 1
            ? `Tecla ainda instável: ${teclas}`
            : `Teclas ainda instáveis: ${teclas}`,
        meta: `cada tecla precisa de ${formatarPrecisaoExata(config.PRECISAO_POR_TECLA)}, contando os treinos`,
      }
    }
    case 'travadas':
      return {
        destaque: `Travadas em ${formatarTravadas(motivo.taxa)} das teclas`,
        meta: `o máximo é ${formatarPrecisaoExata(motivo.maximo)}. Vai mais devagar, no mesmo ritmo`,
      }
    case 'velocidade':
      return {
        // Para baixo: 14,6 não pode virar "15 PPM · a meta é 15 PPM"
        destaque: `Velocidade ${formatarPpm(Math.floor(motivo.ppm))}`,
        meta: `a meta é ${formatarPpm(motivo.meta)}`,
      }
    case 'teste_curto':
      return {
        destaque: `Teste curto: ${motivo.caracteres} caracteres`,
        meta: `o mínimo é ${motivo.minimo}`,
      }
    case 'usou_ajuda':
      return { destaque: 'Teste feito com ajuda', meta: 'neste módulo, ele só vale sem ajuda' }
  }
}
