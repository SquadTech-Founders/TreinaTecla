// Privacidade e Termos de uso (H29). O texto é do dono; aqui se confere o que ele promete.
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'

import { montarNaRota } from '@/__tests__/montar'
import * as legal from '@/legal'
import PrivacidadeView from '../PrivacidadeView.vue'
import TermosView from '../TermosView.vue'

const propriedades = readFileSync(
  join(import.meta.dirname, '../../../../backend/src/main/resources/application.properties'),
  'utf-8',
)
const propriedade = (nome: string) =>
  propriedades
    .split(/\r?\n/)
    .find((linha) => linha.startsWith(`${nome}=`))
    ?.split('=')[1]

const textoDe = (wrapper: { text(): string }) => wrapper.text().replace(/\s+/g, ' ')

describe('a versão dos termos', () => {
  it('é a mesma no frontend e no backend: senão, ninguém consegue criar conta', () => {
    expect(propriedade('treinatecla.termos.versao')).toBe(legal.VERSAO_TERMOS)
  })

  it('é a data que aparece nas duas páginas', async () => {
    const [ano, mes, dia] = legal.VERSAO_TERMOS.split('-')
    for (const [tela, rota] of [
      [PrivacidadeView, '/privacidade'],
      [TermosView, '/termos'],
    ] as const) {
      const { wrapper } = await montarNaRota(tela, rota)
      expect(textoDe(wrapper)).toContain(`Vale desde ${dia}/${mes}/${ano}`)
    }
  })
})

describe('PrivacidadeView', () => {
  it('diz quem responde pelos dados, e o que guarda e o que não guarda', async () => {
    const { wrapper } = await montarNaRota(PrivacidadeView, '/privacidade')
    const texto = textoDe(wrapper)
    expect(wrapper.get('h1').text()).toBe('Privacidade, sem juridiquês')
    expect(texto).toContain('Quem responde pelos dados é a SquadTech Founders')
    expect(texto).toContain('Cada tecla que você aperta, uma por uma')
    expect(texto).toContain('as missões')
  })

  it('os prazos prometidos são os da configuração', async () => {
    const texto = textoDe((await montarNaRota(PrivacidadeView, '/privacidade')).wrapper)
    expect(propriedade('treinatecla.cadastro.validade-do-link')).toBe('24h')
    expect(propriedade('treinatecla.faxina.intervalo')).toBe('1h')
    expect(propriedade('treinatecla.login.janela-de-tentativas')).toBe('15m')
    expect(texto).toContain('24 horas, mais 1 hora no máximo')
    expect(texto).toContain('menos de 2 horas')
  })

  it('leva para as configurações e para os termos', async () => {
    const { wrapper } = await montarNaRota(PrivacidadeView, '/privacidade')
    expect(wrapper.findAll('a').map((link) => link.attributes('href'))).toEqual([
      '/configuracoes',
      '/termos',
    ])
  })
})

describe('TermosView', () => {
  it('diz a idade, como sair, e leva para a política', async () => {
    const { wrapper } = await montarNaRota(TermosView, '/termos')
    expect(wrapper.get('h1').text()).toBe('Termos de uso, sem enrolação')
    expect(textoDe(wrapper)).toContain('Precisa ter 13 anos ou mais')
    expect(textoDe(wrapper)).toContain('"Excluir minha conta" apaga tudo na hora')
    expect(wrapper.findAll('a').map((link) => link.attributes('href'))).toEqual([
      '/privacidade',
      '/configuracoes',
    ])
  })
})
