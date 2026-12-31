import { describe, it, expect } from 'vitest'
import { ACCIONES, EMOCIONES, EVENTOS, LUGARES, OBJETOS, PERSONAS, SALIDAS } from '@/utils/carrera/datos'
import { MODELOS } from '@/utils/carrera/modelos'
import { alLado, buscarCamino, carasDeCaja, desproyectar, encima, proyectar, sePuedePoner } from '@/utils/carrera/iso'
import {
  DIA, HORA, SEMANA, TEMPORADA, aplicar, avanzar, cerrarFisico, cerrarPartido, cerrarTemporada, cerrarTeorico, cerrarTorneo, citaDeAhora, citasDe, completar,
  designar, efectosDe, elegirSolo, emocionActual, escenaDe, estaBien, faltarACita, irAReunion, monedasDe, notaFinal, objetosDe, partidaNueva,
  porQueNo, porQueNoSalir, preparacion, proximaCita, regalar, salir, seConfirma, sentir, terminar, textoHora
} from '@/utils/carrera/vida'
import { JUGADAS, crearJugada, pelota, pies } from '@/utils/carrera/jugadas'

const nueva = () => partidaNueva({ nombre: 'Prueba' })
const claves = new Set(['con', 'pareja', 'todos', 'monedas', ...Object.keys(nueva().nec), ...Object.keys(nueva().hab), ...Object.keys(PERSONAS)])

describe('contenido del juego', () => {
  it('cada cosa usa lugares, modelos y acciones que existen', () => {
    for (const [id, o] of Object.entries(OBJETOS)) {
      expect(LUGARES[o.lugar], id).toBeTruthy()
      expect(o.quien ? PERSONAS[o.quien] : MODELOS[o.modelo], id).toBeTruthy()
      for (const a of o.acciones) expect(ACCIONES[a], a).toBeTruthy()
      if (o.acciones.some(a => ACCIONES[a].social)) expect(o.quien, id).toBeTruthy()
    }
    for (const p of Object.values(PERSONAS)) for (const tema of [p.gusta, p.cansa]) expect(ACCIONES[tema].social).toBe(true)
  })
  it('los efectos y las emociones existen', () => {
    const cosas = [...Object.values(ACCIONES).flatMap(a => [[a.ef, a.emo], [a.mal?.ef, a.mal?.emo]]), ...EVENTOS.flatMap(e => e.opciones.map(o => [o[1], o[2]])), ...Object.values(SALIDAS).map(s => [s.ef, s.emo])]
    for (const [ef, emo] of cosas) {
      for (const k of Object.keys(ef || {})) expect(claves.has(k), k).toBe(true)
      if (emo) expect(EMOCIONES[emo[0]], emo[0]).toBeTruthy()
    }
    for (const a of Object.values(ACCIONES)) expect(!!a.riesgo).toBe(!!a.mal)
  })
  it('los dibujos no tienen medidas ni colores rotos', () => {
    for (const [id, m] of Object.entries(MODELOS)) {
      for (const c of m.cajas) for (const cara of carasDeCaja(c)) expect(`${cara.puntos} ${cara.color}`, id).toMatch(/^[-\d., ]+ #[0-9a-f]{6}$/i)
    }
  })
})

describe('el mundo', () => {
  it('la perspectiva va y vuelve', () => {
    const [x, y] = desproyectar(...proyectar(3.5, 7.25))
    expect([x, y]).toEqual([3.5, 7.25])
  })
  it('se llega a todo desde la entrada, a cualquier hora y con todo comprado', () => {
    const e = nueva()
    e.cosas = Object.keys(OBJETOS).filter(id => OBJETOS[id].cosa)
    for (const h of [9, 11, 12, 15, 18, 21]) {
      e.min = h * HORA
      for (const [clave, l] of Object.entries(LUGARES)) {
        for (const quien of clave === 'visita' || clave === 'casa' ? Object.keys(PERSONAS) : [null]) {
          if (clave === 'casa') e.visita = { quien, hasta: 1e9 }
          const escena = escenaDe(e, clave, quien)
          for (const m of escena.muebles) {
            expect(m.x + m.w <= escena.ancho && m.y + m.d <= escena.largo, `${m.id} entra`).toBe(true)
            const camino = buscarCamino(escena, l.entrada, m.plano ? encima(m) : alLado(m, escena.tabiques))
            expect(camino, `${clave} ${h} h: ${m.id}`).toBeTruthy()
          }
          const fijos = escena.muebles.filter(m => !m.plano)
          for (const a of fijos) for (const b of fijos) if (a.id < b.id) expect(a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.d && b.y < a.y + a.d, `${clave}: ${a.id} pisa ${b.id}`).toBe(false)
        }
      }
    }
  })
  it('no se atraviesan paredes y no se puede tapar el paso', () => {
    const e = nueva()
    const escena = escenaDe(e, 'casa')
    const camino = buscarCamino(escena, [6, 4], alLado(escena.muebles.find(m => m.id === 'ducha'), escena.tabiques))
    expect(camino.some(([x, y]) => x === 2 && y === 2)).toBe(true) // la puerta del baño
    const cama = escena.muebles.find(m => m.id === 'cama')
    expect(sePuedePoner(escena, { ...cama, x: 7, y: 3 }, [6, 4])).toBe(true)
    expect(sePuedePoner(escena, { ...cama, x: 6, y: 3 }, [6, 4])).toBe(false) // tapa la entrada
    expect(sePuedePoner(escena, { ...cama, x: 1, y: 2 }, [6, 4])).toBe(false) // cruza una pared
    expect(sePuedePoner(escena, { ...cama, x: 10, y: 8 }, [6, 4])).toBe(false) // afuera
  })
})

describe('la vida', () => {
  it('con el tiempo bajan las necesidades y se pasan las emociones', () => {
    const e = nueva()
    sentir(e, ['alegria', 'Algo lindo', 2, 5])
    expect(emocionActual(e).clave).toBe('alegria')
    avanzar(e, 3 * HORA)
    expect(textoHora(e.min)).toBe('11:00')
    expect(e.nec.hambre).toBe(42)
    expect(e.emos).toHaveLength(0)
  })
  it('nada se va de 0 a 100', () => {
    const e = nueva()
    avanzar(e, 5 * DIA)
    expect(Object.values(e.nec).every(n => n === 0)).toBe(true)
    aplicar(e, { energia: 500, monedas: -9999, todos: 500 })
    expect(e.nec.energia).toBe(100)
    expect(e.monedas).toBe(0)
    expect(Object.values(e.rel).every(n => n === 100)).toBe(true)
  })
  it('la emoción y los gustos cambian lo que rinde una acción', () => {
    const e = nueva()
    const normal = efectosDe(e, 'estudiar').reglamento
    sentir(e, ['foco', 'Café', 2, 9])
    expect(efectosDe(e, 'estudiar').reglamento).toBe(normal * 1.5)
    expect(efectosDe(e, 'handball', 'luz').luz).toBe(12)
    expect(efectosDe(e, 'chiste', 'luz').luz).toBe(-3)
    expect(terminar(e, 'chiste', 'rama', () => 0)).toBe(true)
    expect(terminar(e, 'chiste', 'caro', () => 0)).toBe(false)
  })
  it('todo lo que hace suma monedas, salvo lo que se paga', () => {
    for (const [id, a] of Object.entries(ACCIONES)) {
      if (a.abre || ['ir', 'desmayo', 'trabajar'].includes(id)) continue
      expect(monedasDe(id) > 0, id).toBe(!(a.ef.monedas < 0))
    }
    expect(efectosDe(nueva(), 'trabajar').monedas).toBe(55)
  })
  it('no deja hacer lo que no puede', () => {
    const e = nueva()
    e.monedas = 0
    e.nec.energia = 3
    for (const a of ['pancho', 'correr', 'trabajar']) expect(porQueNo(e, a)).not.toBe('')
    expect(porQueNo(e, 'picar')).toBe('')
    expect(porQueNo(e, 'abrazo', 'tito')).not.toBe('')
    expect(porQueNo(e, 'abrazo', 'luz')).toBe('')
  })
  it('sin que nadie lo cuide vive tres semanas en su casa sin quedarse trabado', () => {
    const e = nueva()
    let minimo = 100
    while (e.min < 3 * SEMANA) {
      const idea = elegirSolo(e, objetosDe(e, 'casa'))
      const ef = idea && efectosDe(e, idea.accion)
      avanzar(e, idea ? ACCIONES[idea.accion].min : 10, idea?.accion === 'dormir')
      if (idea) {
        aplicar(e, ef)
        terminar(e, idea.accion)
      }
      minimo = Math.min(minimo, e.nec.hambre, e.nec.energia, e.nec.higiene, e.nec.diversion)
    }
    expect(minimo).toBeGreaterThan(0)
  })
  it('una partida de la primera versión conserva lo ganado y arranca de nuevo la semana', () => {
    const e = completar({ yo: { nombre: 'A' }, min: 9999, cat: 1, monedas: 300, cosas: ['gato'], rel: { luz: 70, tito: 30 }, semana: { hechas: ['x'] } })
    expect(e).toMatchObject({ min: 480, monedas: 300, cosas: ['gato'], cat: 0, version: 2, rel: { luz: 70, meli: 20 } })
    expect(completar(JSON.parse(JSON.stringify(e)))).toEqual(e)
  })
})

// Juega una temporada con un rendimiento parejo. bien: jugadas acertadas de 6
const temporada = (e, { bien, seguidas, vueltas, reunion = true }) => {
  for (;;) {
    const cita = proximaCita(e)
    e.min = Math.max(e.min, cita.min)
    expect(citaDeAhora(e).clave).toBe(cita.clave)
    if (cita.tipo === 'reunion') (reunion ? irAReunion : faltarACita)(e, cita)
    if (cita.tipo === 'designacion') {
      designar(e, cita)
      e.designacion.partidos.forEach(p => { p.estado = 'confirmado' })
    }
    if (cita.tipo === 'partido') cerrarPartido(e, cita, bien, bien * 120, 1)
    if (cita.tipo === 'fisico') cerrarFisico(e, cita, vueltas)
    if (cita.tipo === 'teorico') cerrarTeorico(e, cita, seguidas)
    if (cita.tipo === 'torneo') cerrarTorneo(e, cita, 7, 8)
    if (cita.tipo === 'balance') return cerrarTemporada(e)
  }
}

describe('la carrera', () => {
  it('las citas de la temporada salen en orden', () => {
    const e = nueva()
    expect(citasDe(e).map(c => c.clave)).toEqual(['0-reunion', '0-designacion', '0-sab', '0-dom', '1-fisico', '1-teorico', '1-designacion', '1-sab', '1-dom', '1-balance'])
    expect(citasDe(e).every((c, i, l) => !i || c.min > l[i - 1].min)).toBe(true)
    expect(citaDeAhora(e)).toBe(null)
  })
  it('un partido rechazado no aparece, y en toda temporada lo observan', () => {
    const e = nueva()
    designar(e, citasDe(e).find(c => c.clave === '1-designacion'), () => 0.99)
    expect(e.designacion.partidos.some(p => p.observador)).toBe(true)
    expect(e.designacion.pareja).toBe('luz')
    e.designacion.partidos[0].estado = 'rechazado'
    e.designacion.partidos[1].estado = 'confirmado'
    const quedan = citasDe(e).map(c => c.clave)
    expect(quedan).not.toContain('1-sab')
    expect(quedan).toContain('1-dom')
  })
  it('un partido rechazado en la primera semana no vuelve con la segunda designación', () => {
    const e = nueva()
    designar(e, citasDe(e).find(c => c.clave === '0-designacion'))
    e.designacion.partidos.forEach(p => { p.estado = 'rechazado' })
    designar(e, citasDe(e).find(c => c.clave === '1-designacion'))
    e.designacion.partidos.forEach(p => { p.estado = 'confirmado' })
    expect(citasDe(e).map(c => c.clave)).toEqual(['0-reunion', '1-fisico', '1-teorico', '1-sab', '1-dom', '1-balance'])
  })
  it('con buenas notas asciende y con malas no', () => {
    const e = nueva()
    const r = temporada(e, { bien: 5, seguidas: 5, vueltas: 14 })
    expect(r).toMatchObject({ asciende: true, categoria: 'Local', torneo: null })
    expect(e.temporada.inicio).toBe(TEMPORADA)
    expect(proximaCita(e).min).toBeGreaterThan(e.min)
    expect(temporada(e, { bien: 2, seguidas: 1, vueltas: 4, reunion: false }).asciende).toBe(false)
  })
  it('dirigiendo mal o faltando no asciende, aunque el promedio alcance', () => {
    expect(temporada(nueva(), { bien: 2, seguidas: 8, vueltas: 18 })).toMatchObject({ asciende: false })
    const e = nueva()
    faltarACita(e, citasDe(e).find(c => c.clave === '0-sab'))
    expect(e.temporada.partidos).toEqual([0, 6])
  })
  it('se puede llegar a los Juegos Olímpicos, y solo después de un Mundial', () => {
    const e = nueva()
    for (let i = 0; i < 14 && !e.medallas.some(m => m.torneo === 'olimpico'); i++) temporada(e, { bien: 6, seguidas: 8, vueltas: 18 })
    const orden = e.medallas.map(m => m.torneo)
    expect(orden).toEqual(expect.arrayContaining(['nacional', 'mundial', 'olimpico']))
    expect(orden.indexOf('mundial')).toBeLessThan(orden.indexOf('olimpico'))
    expect(e.cat).toBe(6)
  })
  it('sin presentarse a nada la nota es baja, pero no se rompe', () => {
    expect(notaFinal(nueva().temporada)).toBe(1.25)
  })
  it('el ánimo cambia el partido', () => {
    const e = nueva()
    const bien = preparacion(e).velocidad
    sentir(e, ['nervios', 'Lo observan', 5, 9])
    expect(preparacion(e).velocidad).toBeGreaterThan(bien)
  })
  it('una pregunta está bien solo con todas las correctas', () => {
    const p = { opciones: [{ id: 1, es_correcta: 1 }, { id: 2, es_correcta: 0 }, { id: 3, es_correcta: 1 }] }
    expect(estaBien(p, [1, 3])).toBe(true)
    expect(estaBien(p, [1])).toBe(false)
    expect(estaBien(p, [1, 2, 3])).toBe(false)
  })
})

describe('las monedas', () => {
  it('una salida se paga, lleva tiempo y no se cruza con el trabajo ni con una cita', () => {
    const e = nueva()
    e.monedas = 500
    expect(porQueNoSalir(e, 'cine')).toBe('Se cruza con el trabajo')
    e.min = 14 * HORA
    expect(porQueNoSalir(e, 'cine')).toBe('')
    salir(e, 'cine')
    expect(e.monedas).toBe(460)
    expect(textoHora(e.min)).toBe('17:00')
    e.min = 2 * DIA + 14 * HORA
    expect(porQueNoSalir(e, 'mar')).toContain('reunión')
    e.monedas = 0
    expect(porQueNoSalir(e, 'cine')).toBe('No le alcanzan las monedas')
  })
  it('un regalo cuesta y acerca', () => {
    const e = nueva()
    regalar(e, 'meli')
    expect([e.monedas, e.rel.meli]).toEqual([30, 34])
  })
  it('un partido se confirma hasta que empieza', () => {
    const e = nueva()
    designar(e, citasDe(e).find(c => c.clave === '0-designacion'))
    e.min = 5 * DIA + 15 * HORA
    expect(e.designacion.partidos.map(p => seConfirma(e, p))).toEqual([true, true])
    e.min = 5 * DIA + 16 * HORA
    expect(e.designacion.partidos.map(p => seConfirma(e, p))).toEqual([false, true])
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
