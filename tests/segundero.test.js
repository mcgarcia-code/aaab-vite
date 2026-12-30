import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { crearSegundero } from '@/utils/segundero'

describe('segundero del delegado técnico', () => {
  let total
  let segundero
  beforeEach(() => {
    vi.useFakeTimers()
    vi.stubGlobal('document', { visibilityState: 'visible', addEventListener: vi.fn(), removeEventListener: vi.fn() })
    total = 0
    segundero = crearSegundero(s => { total += s })
  })
  afterEach(() => {
    segundero.reiniciar()
    vi.useRealTimers()
    vi.unstubAllGlobals()
  })

  it('cuenta un segundo por segundo', () => {
    segundero.iniciar()
    vi.advanceTimersByTime(5000)
    expect(total).toBe(5)
  })

  it('al volver suma lo que pasó con el celular bloqueado', () => {
    segundero.iniciar()
    vi.advanceTimersByTime(3000)
    vi.setSystemTime(Date.now() + 90000) // los avisos se frenan, la hora sigue
    vi.advanceTimersByTime(250)
    expect(total).toBe(93)
  })

  it('no pierde fracciones entre pausas', () => {
    for (let i = 0; i < 10; i++) {
      segundero.iniciar()
      vi.advanceTimersByTime(1500)
      segundero.detener()
      vi.advanceTimersByTime(4000)
    }
    expect(total).toBe(15)
  })

  it('en pausa no cuenta y al reiniciar arranca de cero', () => {
    segundero.iniciar()
    vi.advanceTimersByTime(900)
    segundero.reiniciar()
    segundero.iniciar()
    vi.advanceTimersByTime(900)
    expect(total).toBe(0)
  })

  it('si se atrasa la hora del teléfono sigue contando', () => {
    segundero.iniciar()
    vi.advanceTimersByTime(10000)
    vi.setSystemTime(Date.now() - 3600000)
    vi.advanceTimersByTime(5250)
    expect(total).toBeGreaterThanOrEqual(14)
    expect(total).toBeLessThanOrEqual(15)
  })
})
