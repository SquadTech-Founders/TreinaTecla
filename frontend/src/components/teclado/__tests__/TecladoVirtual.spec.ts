import { describe, expect, it } from 'vitest'

import { mount } from '@vue/test-utils'
import TecladoVirtual from '../TecladoVirtual.vue'

type Props = InstanceType<typeof TecladoVirtual>['$props']

function montarTeclado(props: Partial<Props> = {}) {
  const wrapper = mount(TecladoVirtual, { props: { descricao: 'Teclado', ...props } })
  /** A tecla com este rótulo. */
  const tecla = (rotulo: string) => wrapper.findAll('.tecla').find((t) => t.text() === rotulo)!
  /** Os rótulos das teclas que têm esta classe. */
  const com = (classe: string) => wrapper.findAll(`.tecla.${classe}`).map((t) => t.text())
  return { wrapper, tecla, com }
}

describe('TecladoVirtual', () => {
  it('destaca só a tecla pedida', () => {
    const { wrapper, com } = montarTeclado({
      destaque: 'Semicolon',
      descricao: 'Teclado com o Ç em destaque',
    })
    expect(com('destaque')).toEqual(['Ç'])
    expect(wrapper.get('[role="img"]').attributes('aria-label')).toBe('Teclado com o Ç em destaque')
  })

  it('sem destaque nem cores, todas iguais; F e J têm o risquinho', () => {
    const { wrapper, com } = montarTeclado()
    expect(com('destaque')).toEqual([])
    expect(com('colorida')).toEqual([])
    expect(wrapper.findAll('.risquinho').map((rotulo) => rotulo.text())).toEqual(['F', 'J'])
  })
})

describe('cores por dedo', () => {
  it('cada tecla na cor do dedo dela, igual nas duas mãos; tecla de função fica neutra', () => {
    const { tecla } = montarTeclado({ cores: true })
    const cor = (rotulo: string) => tecla(rotulo).attributes('style')
    expect(cor('A')).toContain('--dedo-mindinho')
    expect(cor('Ç')).toContain('--dedo-mindinho')
    expect(cor('D')).toContain('--dedo-medio')
    expect(cor('K')).toContain('--dedo-medio')
    expect(cor('espaço')).toContain('--dedo-polegar')
    expect(tecla('Enter').classes()).not.toContain('colorida')
  })

  it('apaga as teclas que ainda não foram ensinadas', () => {
    const { tecla, com } = montarTeclado({ cores: true, liberadas: [...'asdf '] })
    const acesas = com('colorida').filter((rotulo) => !com('apagada').includes(rotulo))
    expect(acesas).toEqual(['A', 'S', 'D', 'F', 'espaço'])
    expect(tecla('Enter').classes()).not.toContain('apagada')
  })

  it('sem dizer quais foram ensinadas, nenhuma apaga', () => {
    expect(montarTeclado({ cores: true }).com('apagada')).toEqual([])
  })
})

describe('mãos em cima do teclado', () => {
  /** Em qual tecla está cada dedo, sem os polegares. */
  const casas = (wrapper: ReturnType<typeof montarTeclado>['wrapper'], seletor = '.dedo') =>
    wrapper
      .findAll('.tecla')
      .filter((tecla) => tecla.text() !== 'espaço' && tecla.find(seletor).exists())
      .map((tecla) => tecla.text())
      .join('')

  it('os oito dedos descansam em casa, e os polegares no espaço', () => {
    const { wrapper, tecla } = montarTeclado({ cores: true, maos: true })
    expect(casas(wrapper)).toBe('ASDFJKLÇ')
    expect(tecla('espaço').findAll('.dedo.polegar')).toHaveLength(2)
    expect(wrapper.find('.dedo.aceso').exists()).toBe(false)
  })

  it('acende só o dedo da tecla em destaque', () => {
    const { wrapper } = montarTeclado({ cores: true, maos: true, destaque: 'KeyD' })
    expect(casas(wrapper, '.dedo.aceso')).toBe('D')
    expect(wrapper.findAll('.dedo.aceso')).toHaveLength(1)
  })

  it('no G, o indicador sai do F e vai até ele', () => {
    const { wrapper } = montarTeclado({ cores: true, maos: true, destaque: 'KeyG' })
    expect(casas(wrapper)).toBe('ASDGJKLÇ')
    expect(casas(wrapper, '.dedo.aceso')).toBe('G')
  })

  it('no espaço, acendem os dois polegares e nenhum outro dedo sai de casa', () => {
    const { wrapper } = montarTeclado({ cores: true, maos: true, destaque: 'Space' })
    expect(wrapper.findAll('.dedo.aceso')).toHaveLength(2)
    expect(casas(wrapper)).toBe('ASDFJKLÇ')
  })
})

describe('mapa de calor', () => {
  const estados = { a: 'aquisicao', ç: 'consolidada', ' ': 'estavel' } as const

  it('cada tecla na cor e com o símbolo do estado dela; as outras ficam apagadas', () => {
    const { tecla, com } = montarTeclado({ estados })
    expect(com('colorida')).toEqual(['A', 'Ç', 'espaço'])
    expect(com('clicavel')).toEqual(['A', 'Ç', 'espaço'])
    expect(tecla('A').attributes('style')).toContain('--erro')
    expect(tecla('Ç').attributes('style')).toContain('--sucesso')
    expect(tecla('Ç').get('svg').attributes('data-estado')).toBe('consolidada')
    expect(tecla('S').classes()).toContain('apagada')
    expect(tecla('Enter').classes()).toContain('apagada')
    expect(tecla('S').find('svg').exists()).toBe(false)
  })

  it('clicar avisa qual foi; tecla apagada não responde', async () => {
    const { wrapper, tecla } = montarTeclado({ estados })
    await tecla('S').trigger('click')
    await tecla('Ç').trigger('click')
    await tecla('espaço').trigger('click')
    expect(wrapper.emitted('escolheu')).toEqual([['ç'], [' ']])
  })

  it('fora do mapa, nada disso aparece', async () => {
    const { wrapper, tecla, com } = montarTeclado({ cores: true })
    await tecla('A').trigger('click')
    expect(wrapper.emitted('escolheu')).toBeUndefined()
    expect(com('clicavel')).toEqual([])
    expect(wrapper.find('.com-estados, .simbolo').exists()).toBe(false)
  })
})
