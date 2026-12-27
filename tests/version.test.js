import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'

const ruta = (path, seccion = path) => ({ fullPath: path, matched: [{ path: seccion }] })
const INICIO = { fullPath: '/', matched: [] }

describe('versión nueva del sitio', () => {
  let version, oyentes, registro, ventana, resolver
  const esperando = () => {
    const sw = { state: 'installed', addEventListener: (_, f) => { sw.avisar = f }, postMessage: vi.fn(() => { sw.state = 'activated'; sw.avisar() }) }
    return sw
  }
  const ir = (to, from) => Promise.race([resolver(to, from), new Promise(r => setTimeout(() => r('recarga'), 0))])

  beforeEach(async () => {
    vi.resetModules()
    vi.useFakeTimers({ toFake: ['Date'], now: 1e12 })
    oyentes = {}
    vi.stubGlobal('navigator', { serviceWorker: { controller: {}, addEventListener: (e, f) => { oyentes[e] = f } } })
    version = await import('@/utils/version')
    registro = { waiting: null }
    version.usarRegistro(registro)
    ventana = { addEventListener: vi.fn(), location: { pathname: '/a', search: '', hash: '', assign: vi.fn(), reload: vi.fn() } }
    version.actualizarAlCambiarDeSeccion({ beforeResolve: (f) => { resolver = f } }, ventana)
  })
  afterEach(() => {
    vi.useRealTimers()
    vi.unstubAllGlobals()
  })

  it('sin versión nueva se navega como siempre', async () => {
    expect(await ir(ruta('/b'), ruta('/a'))).toBe(true)
  })

  it('al cambiar de sección abre la sección nueva con la versión nueva', async () => {
    registro.waiting = esperando()
    expect(await ir(ruta('/b'), ruta('/a'))).toBe('recarga')
    expect(registro.waiting.postMessage).toHaveBeenCalledWith({ type: 'SKIP_WAITING' })
    expect(ventana.location.assign).toHaveBeenCalledWith('/b')
  })

  it('con "atrás" recarga en el lugar', async () => {
    registro.waiting = esperando()
    ventana.location.pathname = '/b'
    await ir(ruta('/b'), ruta('/a'))
    expect(ventana.location.reload).toHaveBeenCalled()
    expect(ventana.location.assign).not.toHaveBeenCalled()
  })

  it('no recarga al abrir el sitio ni dentro de la misma sección', async () => {
    registro.waiting = esperando()
    expect(await ir(ruta('/b'), INICIO)).toBe(true)
    expect(await ir(ruta('/duelo/7', '/duelo/:id?'), ruta('/duelo', '/duelo/:id?'))).toBe(true)
    expect(registro.waiting.postMessage).not.toHaveBeenCalled()
  })

  it('espera si hay algo ocupado, un envío en camino o recién guardado', async () => {
    registro.waiting = esperando()
    version.marcarOcupado('video', true)
    expect(version.sePuedeActualizar()).toBe(false)
    version.marcarOcupado('video', false)
    version.empiezaEnvio()
    expect(version.sePuedeActualizar()).toBe(false)
    version.terminaEnvio()
    expect(version.sePuedeActualizar()).toBe(false)
    vi.setSystemTime(Date.now() + 5000)
    expect(version.sePuedeActualizar()).toBe(true)
  })

  it('si la actualizó otra pestaña, esta espera a cambiar de sección', async () => {
    oyentes.controllerchange()
    expect(ventana.location.reload).not.toHaveBeenCalled()
    expect(await ir(ruta('/b'), ruta('/a'))).toBe('recarga')
    expect(ventana.location.assign).toHaveBeenCalledWith('/b')
  })
})
