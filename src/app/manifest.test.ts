import { describe, expect, it } from 'vitest'
import manifest from './manifest'

describe('manifesto PWA', () => {
  const m = manifest()
  it('identifica o app em pt-BR e abre standalone', () => {
    expect(m.name).toBe('Controle de Veículo')
    expect(m.short_name).toBe('Veículo')
    expect(m.start_url).toBe('/')
    expect(m.display).toBe('standalone')
    expect(m.lang).toBe('pt-BR')
    expect(m.theme_color).toBeTruthy()
    expect(m.background_color).toBeTruthy()
  })
  it('declara os ícones 192 e 512', () => {
    expect(m.icons?.map((i) => i.sizes)).toEqual(['192x192', '512x512'])
  })
})
