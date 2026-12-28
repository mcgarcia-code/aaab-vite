import { describe, it, expect } from 'vitest'
import { destinoNotificacion } from '@/utils/notificaciones'

describe('destinoNotificacion', () => {
  it('devuelve la sección del panel que corresponde al aviso', () => {
    expect(destinoNotificacion({ url: '/panel-arbitro/aportes' })).toBe('/panel-arbitro/aportes')
    expect(destinoNotificacion({ url: '/panel-arbitro?ver=avisos' })).toBe('/panel-arbitro?ver=avisos')
    expect(destinoNotificacion({ url: '/panel-curso/agenda?pestana=mini' })).toBe('/panel-curso/agenda?pestana=mini')
  })

  it('sin sección, o con una dirección que no es de los paneles, no lleva a ningún lado', () => {
    expect(destinoNotificacion({ url: null })).toBe(null)
    expect(destinoNotificacion(undefined)).toBe(null)
    expect(destinoNotificacion({ url: 'https://otro-sitio.com/panel-arbitro' })).toBe(null)
    expect(destinoNotificacion({ url: '//otro-sitio.com' })).toBe(null)
  })
})
