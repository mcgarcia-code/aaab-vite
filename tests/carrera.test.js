import { describe, it, expect } from 'vitest'
import { ACCIONES, CITAS, EMOCIONES, EVENTOS, LUGARES, OBJETOS } from '@/utils/carrera/datos'
import {
  DIA, HORA, SEMANA, avanzar, aplicar, cerrarExamen, cerrarPartido, citaDeAhora, completar, efectosDe, elegirSolo, emocionActual,
  estaBien, faltarACita, objetosDe, partidaNueva, porQueNo, preparacion, proximaCita, semanaDe, sentir, terminar, textoHora
} from '@/utils/carrera/vida'
import { JUGADAS, crearJugada, pies, pelota } from '@/utils/carrera/jugadas'

const nueva = () => partidaNueva({ nombre: 'Prueba' })
const claves = new Set(['con', 'monedas', 'energia', 'hambre', 'higiene', 'diversion', 'social', 'fisico', 'reglamento', 'confianza', 'luz', 'tito'])

describe('contenido del juego', () => {
  it('cada objeto usa lugares y acciones que existen', () => {
    for (const o of Object.values(OBJETOS)) {
      expect(LUGARES[o.lugar]).toBeTruthy()
      for (const a of o.acciones) expect(ACCIONES[a], a).toBeTruthy()
      if (o.acciones.some(a => 'con' in ACCIONES[a].ef)) expect(o.quien).toBeTruthy()
    }
  })
  it('los efectos y las emociones existen', () => {
    const efectos = [...Object.values(ACCIONES).flatMap(a => [a.ef, a.mal?.ef]), ...EVENTOS.flatMap(e => e.opciones.map(o => o[1]))].filter(Boolean)
    for (const ef of efectos) for (const k of Object.keys(ef)) expect(claves.has(k), k).toBe(true)
    const emos = [...Object.values(ACCIONES).flatMap(a => [a.emo, a.mal?.emo]), ...EVENTOS.flatMap(e => e.opciones.map(o => o[2]))].filter(Boolean)
    for (const [clave] of emos) expect(EMOCIONES[clave], clave).toBeTruthy()
    for (const a of Object.values(ACCIONES)) expect(!!a.riesgo).toBe(!!a.mal)
  })
})

describe('la vida', () => {
  it('con el tiempo bajan las necesidades y se pasan las emociones', () => {
    const e = nueva()
    sentir(e, ['alegria', 'Algo lindo', 2, 5])
    expect(emocionActual(e).clave).toBe('alegria')
    avanzar(e, 3 * HORA)
    expect(textoHora(e.min)).toBe('11:00')
    expect(e.nec.hambre).toBe(39)
    expect(e.emos).toHaveLength(0)
  })
  it('lo que falta se siente, y nada se va de 0 a 100', () => {
    const e = nueva()
    avanzar(e, 5 * DIA)
    expect(Object.values(e.nec).every(n => n === 0)).toBe(true)
    expect(emocionActual(e).clave).not.toBe('alegria')
    aplicar(e, { energia: 500, monedas: -9999 })
    expect(e.nec.energia).toBe(100)
    expect(e.monedas).toBe(0)
  })
  it('la emoción cambia lo que rinde una acción', () => {
    const e = nueva()
    const normal = efectosDe(e, 'estudiar').reglamento
    sentir(e, ['foco', 'Café', 2, 9])
    expect(efectosDe(e, 'estudiar').reglamento).toBe(normal * 1.5)
    expect(efectosDe(e, 'charlar', 'luz')).toHaveProperty('luz')
  })
  it('una acción puede salir mal', () => {
    const e = nueva()
    expect(terminar(e, 'chiste', 'luz', () => 0)).toBe(false)
    expect(e.rel.luz).toBe(32)
    expect(terminar(e, 'chiste', 'luz', () => 0.99)).toBe(true)
  })
  it('por su cuenta cubre lo más bajo, con lo que hay en el lugar', () => {
    const e = nueva()
    expect(elegirSolo(e, 'casa')).toBe(null)
    e.nec.higiene = 5
    expect(elegirSolo(e, 'casa')).toMatchObject({ objeto: 'ducha' })
    expect(elegirSolo(e, 'cancha')).toBe(null)
    e.nec = { energia: 5, hambre: 80, higiene: 80, diversion: 80, social: 80 }
    expect(elegirSolo(e, 'casa')).toMatchObject({ accion: 'dormir' })
  })
  it('sin que nadie lo cuide vive tres semanas en su casa sin quedarse trabado', () => {
    const e = nueva()
    let minimo = 100
    while (e.min < 3 * SEMANA) {
      const idea = elegirSolo(e, 'casa')
      const minutos = idea ? ACCIONES[idea.accion].min : 10
      const ef = idea && efectosDe(e, idea.accion)
      avanzar(e, minutos, idea?.accion === 'dormir')
      if (idea) {
        aplicar(e, ef)
        terminar(e, idea.accion)
      }
      minimo = Math.min(minimo, e.nec.hambre, e.nec.energia, e.nec.higiene, e.nec.diversion)
    }
    expect(e.nec.social).toBe(0)
    expect(minimo).toBeGreaterThan(0)
  })
  it('las visitas, lo comprado y los horarios cambian lo que hay', () => {
    const e = nueva()
    const ids = (lugar) => objetosDe(e, lugar).map(o => o.id)
    expect(ids('casa')).not.toContain('gato')
    e.cosas.push('gato')
    e.visita = { objeto: 'luzCasa', hasta: e.min + HORA }
    expect(ids('casa')).toEqual(expect.arrayContaining(['gato', 'luzCasa']))
    expect(ids('parque')).not.toContain('luzParque')
    avanzar(e, 2 * HORA)
    expect(e.visita).toBe(null)
    expect(ids('parque')).toContain('luzParque')
  })
  it('no deja hacer lo que no puede', () => {
    const e = nueva()
    e.monedas = 0
    e.nec.energia = 3
    expect(porQueNo(e, 'pancho')).not.toBe('')
    expect(porQueNo(e, 'correr')).not.toBe('')
    expect(porQueNo(e, 'picar')).toBe('')
  })
  it('una partida vieja se completa con lo nuevo', () => {
    const e = completar({ yo: { nombre: 'A' }, min: 999, nec: { energia: 1 }, cosas: ['gato'] })
    expect(e).toMatchObject({ min: 999, cosas: ['gato'], nec: { energia: 1, hambre: 60 } })
    expect(completar(JSON.parse(JSON.stringify(e)))).toEqual(e)
  })
})

describe('la semana', () => {
  it('las citas salen en orden y se reinician el lunes', () => {
    const e = nueva()
    expect(citaDeAhora(e)).toBe(null)
    avanzar(e, 2 * DIA + 11 * HORA)
    expect(citaDeAhora(e).clave).toBe('partido1')
    cerrarPartido(e, CITAS[0], 5, 700)
    expect(proximaCita(e).clave).toBe('partido2')
    faltarACita(e, CITAS[1])
    faltarACita(e, CITAS[2])
    expect(proximaCita(e)).toBe(null)
    avanzar(e, SEMANA)
    expect(semanaDe(e.min)).toBe(2)
    expect(e.semana.hechas).toEqual([])
  })
  it('asciende con el examen y dos de cada tres jugadas', () => {
    const a = nueva()
    cerrarPartido(a, CITAS[0], 4, 400)
    expect(cerrarExamen(a, CITAS[2], 3)).toMatchObject({ asciende: true })
    expect(a.cat).toBe(1)
    const b = nueva()
    cerrarPartido(b, CITAS[0], 3, 300)
    expect(cerrarExamen(b, CITAS[2], 9)).toMatchObject({ aprobo: true, jugadas: false, asciende: false })
    const c = nueva()
    expect(cerrarExamen(c, CITAS[2], 9).asciende).toBe(false)
  })
  it('el ánimo cambia el partido', () => {
    const e = nueva()
    e.nec.energia = 90
    const bien = preparacion(e).velocidad
    sentir(e, ['nervios', 'Lo observan', 5, 9])
    expect(preparacion(e).velocidad).toBeGreaterThan(bien)
    e.nec.energia = 30
    expect(preparacion(e).velocidad).toBeGreaterThan(bien + 0.2)
  })
  it('una pregunta está bien solo con todas las correctas', () => {
    const p = { opciones: [{ id: 1, es_correcta: 1 }, { id: 2, es_correcta: 0 }, { id: 3, es_correcta: 1 }] }
    expect(estaBien(p, [1, 3])).toBe(true)
    expect(estaBien(p, [1])).toBe(false)
    expect(estaBien(p, [1, 2, 3])).toBe(false)
  })
})

describe('las jugadas', () => {
  it('se pueden dibujar de punta a punta y la falta cae adentro', () => {
    for (const tipo of Object.keys(JUGADAS)) {
      for (let i = 0; i < 100; i++) {
        const j = crearJugada(tipo, i % 2 === 0)
        expect(j.fin).toBeGreaterThan(0)
        if (j.mal) expect(j.tf).toBeLessThan(j.fin)
        for (let t = 0; t <= j.fin; t += 0.2) {
          expect(pelota(j, t).p.every(Number.isFinite)).toBe(true)
          expect(pies(j, t).every(p => Number.isFinite(p.f))).toBe(true)
        }
      }
    }
  })
})
