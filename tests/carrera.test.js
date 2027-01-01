import { afterEach, describe, it, expect } from 'vitest'
import { ACCIONES, DESEOS, DESTINOS, DEVOLUCIONES, EMOCIONES, EVENTOS, FAMILIAS, HISTORIAS, HOGARES, LUGARES, MOMENTOS, NOCHES, NOVEDADES, PAREJAS, OBJETOS, PERSONAS, RASGOS, REGRESOS, SALIDAS, SUENIOS, TECNICOS, VIAJES } from '@/utils/carrera/datos'
import { MODELOS } from '@/utils/carrera/modelos'
import { alLado, buscarCamino, carasDeCaja, desproyectar, encima, proyectar, sePuedePoner } from '@/utils/carrera/iso'
import {
  DIA, HORA, SEMANA, TEMPORADA, aplicar, avanzar, cerrarFisico, cerrarPartido, cerrarTemporada, cerrarTeorico, cerrarTorneo, citaDeAhora, citasDe, completar,
  designar, efectosDe, elegirSolo, emocionActual, escenaDe, estaBien, faltarACita, irAReunion, monedasDe, notaFinal, objetosDe, partidaNueva,
  calleDe, callesDe, contar, contestar, empezarDia, entreno, frenaLaLesion, justificar, notasDe, obrasDe, puertaDe, recuerdoDe, rechazarPartido, frenaElTribunal, estacionDe, llueve, sincronizarPareja, personaDe, parejaDeHoy, anotarPregunta, faltaFamilia, vaLaFamilia, revisarSuenio, sinContestar, textoDeseo, textoMensaje,
  porQueNo, porQueNoSalir, preparacion, proximaCita, regalar, salir, seConfirma, sentir, terminar, textoHora
} from '@/utils/carrera/vida'
import { aplicarContenido, cartelDe, contenido, original, preguntaDeSancion, situacionesDe } from '@/utils/carrera/contenido'
import { CASOS, SANCIONES, SENIAS, esParecida, preguntaDeSenia, seniaDe } from '@/utils/carrera/preguntasPartido'
import { JUGADAS, NOMBRES_JUGADAS, cuerpo, enRuta, VERSIONES, crearJugada, pelota, pies } from '@/utils/carrera/jugadas'

const nueva = () => partidaNueva({ nombre: 'Prueba' })
const claves = new Set(['familia', 'con', 'pareja', 'todos', 'monedas', ...Object.keys(nueva().nec), ...Object.keys(nueva().hab), ...Object.keys(PERSONAS)])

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
    e.hogar = 2
    e.familia.con = 'hija'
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

describe('contenido que cambia el panel admin', () => {
  afterEach(() => aplicarContenido([]))
  it('una situación cambiada ajusta lo que suma, el ritmo y el trato, y lo demás queda igual', () => {
    const antes = JSON.parse(JSON.stringify(original.sit['tecnico-beto']))
    const opciones = antes.opciones.map(o => ({ texto: o.texto, paso: o.paso, actitud: o.actitud }))
    opciones[0] = { ...opciones[0], actitud: -1 }
    aplicarContenido([{ clave: 'sit:tecnico-beto', datos: { texto: 'Otra cosa', usar: true, opciones } }])
    const s = contenido.sit['tecnico-beto']
    expect([s.texto, s.opciones[0].actitud, s.opciones[0].extra.trato, s.opciones[0].ritmo > 1]).toEqual(['Otra cosa', -1, -1, true])
    expect(s.opciones[1]).toEqual(antes.opciones[1])
    expect(contenido.cambiadas).toEqual(['sit:tecnico-beto'])
    aplicarContenido([])
    expect(contenido.sit['tecnico-beto']).toEqual(antes)
  })
  it('lo que no aparece no sale, lo agregado sí, y lo roto se ignora', () => {
    const nueva = { texto: 'Se corta la luz', usar: true, opciones: [{ texto: 'a', paso: 'b', actitud: 1 }, { texto: 'c', paso: 'd', actitud: 0 }] }
    aplicarContenido([
      { clave: 'sit:nueva-1', datos: nueva }, { clave: 'sit:historia-final', datos: { ...nueva, usar: false } },
      { clave: 'sit:general-0', datos: { texto: 'x', opciones: [] } }, { clave: 'san:siete-golpe', datos: { texto: 'x', correcta: 'azul' } },
      { clave: 'dev:noexiste', datos: { texto: 'x' } }, { clave: 'zzz', datos: {} }, { clave: 'dev:pasos', datos: null }
    ])
    const { generales, propias } = situacionesDe('final', 'beto')
    expect(generales.map(s => s.texto)).toContain('Se corta la luz')
    expect(propias.length).toBe(1)
    expect(contenido.sit['general-0']).toEqual(original.sit['general-0'])
    expect(contenido.san['siete-golpe'].correcta).toBe('dos')
    expect(contenido.dev.noexiste).toBeUndefined()
  })
  it('las sanciones y los carteles salen de lo que dejó el admin', () => {
    const filas = Object.keys(original.san).filter(k => k.startsWith('cambio')).map(k => ({ clave: `san:${k}`, datos: { ...original.san[k], correcta: 'amarilla' } }))
    aplicarContenido([...filas, { clave: 'jug:lateral-mal-pelota', datos: { tit: 'Lateral', txt: 'Salió.' } }])
    expect(preguntaDeSancion('cambio').correcta).toBe('amarilla')
    expect(cartelDe(crearJugada('lateral', true, 'pelota'))).toEqual({ tit: 'Lateral', txt: 'Salió.' })
    expect(cartelDe(crearJugada('lateral', true, 'pie')).tit).toBe('Pie afuera de la cancha')
  })
})

describe('una situación que se sacó del juego', () => {
  it('no vuelve, aunque el panel admin la haya modificado antes', () => {
    aplicarContenido([{ clave: 'sit:historia-tele', datos: { texto: 'La cámara', opciones: [{ texto: 'a', actitud: 1 }, { texto: 'b', actitud: 0 }] } }])
    expect([original.sit['historia-tele'], contenido.sit['historia-tele']]).toEqual([undefined, undefined])
    expect(situacionesDe('tele', 'nadie').propias).toEqual([])
    aplicarContenido([])
  })
})

describe('se dice gestoforma', () => {
  it('también en lo que modificó el panel admin, sin tocar otras palabras', () => {
    aplicarContenido([{ clave: 'dev:senia', datos: { texto: 'La seña no se vio. Señas claras: es una señal que enseña.', tarea: 'Practicar señas' } }])
    expect(contenido.dev.senia).toEqual({ texto: 'La gestoforma no se vio. Gestoformas claras: es una señal que enseña.', tarea: 'Practicar gestoformas' })
    aplicarContenido([])
  })
  it('en los textos originales no quedó ninguna seña', () => {
    expect(JSON.stringify(original)).not.toMatch(/[^\p{L}]señas?(?!\p{L})/iu)
  })
})

describe('la pareja arbitral que es otra persona que juega', () => {
  const vecinos = [{ id: 43, arbitro: 'Prueba, Uno', yo: { nombre: 'Uno' } }, { id: 30, arbitro: 'Prueba, Dos', yo: { nombre: 'Dos' } }]
  it('empieza, dirigen juntos y al separarse vuelve con quien estaba', () => {
    const e = { ...nueva(), pareja: 'caro' }
    expect(sincronizarPareja(e, 43, vecinos)).toContain('Uno')
    expect(sincronizarPareja(e, 43, vecinos)).toBe('')
    designar(e, citasDe(e).find(c => c.clave === '0-designacion'), () => 0.9)
    expect([e.designacion.pareja, personaDe(e, parejaDeHoy(e)).nombre, e.rel.real]).toEqual(['real', 'Uno', 50])
    expect(preparacion(e, e.designacion.partidos[0]).pareja).toBe('Uno')
    expect(sincronizarPareja(e, null, vecinos)).toContain('Caro')
    expect(e.pareja).toBe('caro')
    sincronizarPareja(e, 30, vecinos)
    expect([e.real.id, e.parejaAntes]).toEqual([30, 'caro'])
  })
  it('si su personaje no llegó, queda todo como estaba', () => {
    const e = nueva()
    expect([sincronizarPareja(e, 99, vecinos), e.pareja, sincronizarPareja(e, null, [])]).toEqual(['', 'luz', ''])
  })
})

describe('el clima y la ropa', () => {
  it('cada temporada es una estación y vuelve a empezar', () => {
    expect([0, 2, 4, 6, 8].map(s => estacionDe(s * 7 * DIA).nombre)).toEqual(['otoño', 'invierno', 'primavera', 'verano', 'otoño'])
  })
  it('llueve algunos días y unas horas, y siempre igual para la misma fecha', () => {
    const horas = Array.from({ length: 56 * 24 }, (_, h) => llueve(h * HORA))
    const dias = new Set(horas.flatMap((si, h) => si ? [Math.floor(h / 24)] : []))
    expect(dias.size).toBeGreaterThan(5)
    expect(dias.size).toBeLessThan(25)
    expect(horas.filter(Boolean).length).toBe(dias.size * 5)
  })
  it('una partida de antes recibe ropa de calle y conserva la que eligió', () => {
    const { prenda, calle, ...viejo } = nueva().yo
    expect([prenda, calle].every(Boolean)).toBe(true)
    expect(completar({ ...nueva(), yo: viejo }).yo.prenda).toBe('Remera')
    expect(completar({ ...nueva(), yo: { ...viejo, prenda: 'Buzo' } }).yo.prenda).toBe('Buzo')
  })
})

describe('el Tribunal de Ética', () => {
  const conDesignacion = () => {
    const e = nueva()
    designar(e, citasDe(e).find(c => c.clave === '0-designacion'))
    e.min = 3 * DIA + 13 * HORA
    return e
  }
  it('rechazar suspende una semana, también el otro partido, y después vuelve a dirigir', () => {
    const e = conDesignacion()
    const [sab, dom] = e.designacion.partidos
    dom.estado = 'confirmado'
    expect(rechazarPartido(e, sab)).toBe(1)
    expect([sab.estado, dom.estado]).toEqual(['rechazado', 'suspendido'])
    expect(citasDe(e).filter(c => c.tipo === 'partido' && c.semana === 0)).toEqual([])
    e.min = 10 * DIA + 12 * HORA
    designar(e, citasDe(e).find(c => c.clave === '1-designacion'))
    expect(e.designacion.partidos.map(p => p.estado)).toEqual(['pendiente', 'pendiente'])
    avanzar(e, 2 * HORA)
    expect(e.suspension).toBe(null)
  })
  it('si repite son dos semanas, y con una lesión no hay sanción', () => {
    const e = conDesignacion()
    e.temporada.rechazos = 1
    expect(rechazarPartido(e, e.designacion.partidos[0])).toBe(2)
    expect(frenaElTribunal(e, { tipo: 'torneo' })).toBe(true)
    expect(frenaElTribunal(e, { tipo: 'reunion' })).toBe(false)
    const otra = conDesignacion()
    otra.lesion = { texto: 'x', hasta: otra.min + DIA }
    expect([rechazarPartido(otra, otra.designacion.partidos[0]), otra.suspension, otra.designacion.partidos[0].estado]).toEqual([0, null, 'lesion'])
  })
})

describe('gestoformas, sanciones y repaso', () => {
  it('cada jugada que se cobra tiene su gestoforma o su sanción', () => {
    for (const v of VERSIONES.filter(x => x.mal)) {
      const s = seniaDe(crearJugada(v.tipo, true, v.variante))
      expect(s ? SENIAS[s] : preguntaDeSancion(v.tipo), v.nombre).toBeTruthy()
    }
    for (const c of Object.values(CASOS)) expect(SANCIONES[c.correcta]).toBeTruthy()
  })
  it('las opciones de gestoformas son tres, distintas y sin parecidas a la correcta', () => {
    for (const s of Object.keys(SENIAS)) for (let i = 0; i < 20; i++) {
      const { opciones } = preguntaDeSenia(s)
      expect([new Set(opciones).size, opciones.includes(s), opciones.some(o => esParecida(o, s))]).toEqual([3, true, false])
    }
  })
  it('lo que falló queda para repasar hasta que lo responde bien', () => {
    const e = nueva()
    for (const id of [5, 8, 5]) anotarPregunta(e, id, false)
    expect(e.falladas).toEqual([8, 5])
    anotarPregunta(e, 8, true)
    expect(e.falladas).toEqual([5])
  })
})

describe('las jugadas', () => {
  it('en los contactos, lo limpio nunca se toca y en lo que se cobra hay contacto en ese momento', () => {
    const cerca = (j, t) => Math.min(...j.otros.filter(o => !o.r && !o.arq).map(o => { const c = cuerpo(j, t), [x, y] = j.mundo(c.f, c.l), [a, b] = enRuta(o, t); return Math.hypot(a - x, b - y) }))
    for (let i = 0; i < 40; i++) {
      for (const tipo of ['ataque', 'siete']) {
        const limpia = crearJugada(tipo, false)
        for (let t = 0; t < limpia.fin; t += 0.05) expect(cerca(limpia, t), `${tipo} ${t}`).toBeGreaterThan(1.05)
        const mal = crearJugada(tipo, true)
        expect(cerca(mal, mal.tf), tipo).toBeLessThan(1.05)
      }
      const adentro = (j, t) => { const c = cuerpo(j, t); return j.mundo(c.f, c.l)[0] < 20 }
      const sale = (j, t) => enRuta(j.otros[2], t)[0]
      const mal = crearJugada('cambio', true)
      expect(sale(mal, mal.tf)).toBeLessThan(20)
      const bien = crearJugada('cambio', false)
      for (let t = 0; t < bien.fin; t += 0.05) if (adentro(bien, t)) expect(sale(bien, t)).toBeGreaterThan(20.2)
    }
  })
  const recorrer = (j, hasta, cada) => { for (let t = 0; t < hasta; t += 0.01) cada(pelota(j, t).p, t) }
  it('en la línea lateral, lo limpio nunca tiene la pelota afuera y lo que se cobra está afuera de verdad', () => {
    for (let i = 0; i < 60; i++) {
      for (const v of ['pieLinea', 'pelotaLinea', 'cerca']) {
        const j = crearJugada('lateral', false, v)
        recorrer(j, j.fin, ([x]) => expect(x, v).toBeLessThan(20.2))
        for (const p of j.pies) expect(j.mundo(p.f, p.l)[0], v).toBeLessThan(20.01)
      }
      const pie = crearJugada('lateral', true, 'pie')
      recorrer(pie, pie.fin, ([x]) => expect(x).toBeLessThan(20.2))
      const sale = crearJugada('lateral', true, 'pelota')
      recorrer(sale, sale.tf - 0.01, ([x]) => expect(x).toBeLessThan(20.31))
      recorrer(sale, sale.fin, ([x], t) => { if (t > sale.tf + 0.01) expect(x).toBeGreaterThan(20.29) })
      for (const p of sale.pies) expect(sale.mundo(p.f, p.l)[0]).toBeLessThan(20.01)
    }
  })
  it('el pasivo se cobra al recibir el quinto pase después del aviso', () => {
    for (let i = 0; i < 80; i++) {
      const mal = crearJugada('pasivo', true)
      const pases = mal.bola.filter(b => b.m === 'pase' && b.t0 > mal.aviso)
      expect(pases.length).toBe(5)
      expect(pases[4].t1).toBeCloseTo(mal.tf)
      const limpia = crearJugada('pasivo', false)
      const despues = limpia.bola.filter(b => b.m === 'pase' && b.t0 > limpia.aviso)
      expect(despues.length - 1).toBeLessThanOrEqual(4) // el último es el lanzamiento
      expect(despues.at(-1).a[1]).toBeLessThan(1)
    }
  })
  it('hay para revisar y una devolución por cada tipo', () => {
    for (const tipo of Object.keys(JUGADAS)) {
      expect([true, false].map(mal => VERSIONES.some(v => v.tipo === tipo && v.mal === mal)), tipo).toEqual([true, true])
      expect(DEVOLUCIONES[tipo] && NOMBRES_JUGADAS[tipo] && nueva().stats.jugadas[tipo], tipo).toBeTruthy()
    }
  })
  it('la pareja es como la eligió', () => {
    const e = { ...nueva(), min: 20 * HORA }
    expect(faltaFamilia(e)).toBe(true)
    e.familia = { con: 'pareja', pareja: '', vinculo: 50 }
    expect(faltaFamilia(e)).toBe(true)
    for (const p of Object.keys(PAREJAS)) {
      e.familia.pareja = p
      expect(faltaFamilia(e)).toBe(false)
      expect(objetosDe(e, 'casa').find(o => o.id === 'fam-Ale').persona).toBe(PAREJAS[p].persona)
    }
    e.familia = { con: 'mama', pareja: '', vinculo: 50 }
    expect(faltaFamilia(e)).toBe(false)
  })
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

describe('el barrio y la vida de cada día', () => {
  it('se llega caminando a la puerta de cada lugar y de cada casa', () => {
    const escena = escenaDe(nueva(), 'barrio')
    for (const o of Object.values(OBJETOS).filter(x => x.puerta)) {
      const [x, y] = puertaDe(o.va, o.de)
      expect(buscarCamino(escena, LUGARES.barrio.entrada, b => b[0] === x && b[1] === y), o.nombre).toBeTruthy()
    }
    for (const lugar of Object.keys(LUGARES)) if (!['barrio', 'vecino'].includes(lugar)) expect(Object.values(OBJETOS).some(o => o.va === lugar), lugar).toBe(true)
  })
  it('deseos, devoluciones, rasgos y mensajes usan cosas que existen', () => {
    for (const d of [...DESEOS, ...Object.values(DEVOLUCIONES)]) for (const a of d.acciones) expect(ACCIONES[a], a).toBeTruthy()
    for (const d of DESEOS.filter(x => x.con)) for (const a of d.acciones) expect(ACCIONES[a].social).toBe(true)
    for (const n of NOVEDADES) {
      for (const [, ef, emo] of n.respuestas) {
        for (const k of Object.keys(ef)) expect(claves.has(k) || ['quien', 'otro'].includes(k), k).toBe(true)
        if (emo) expect(EMOCIONES[emo[0]]).toBeTruthy()
      }
      expect(n.respuestas[n.respuestas.length - 1][1].monedas || 0).toBe(0) // la que queda sola no cobra
    }
    for (const r of Object.values(RASGOS)) for (const k of Object.keys({ ...r.gana, ...r.baja })) expect(claves.has(k), k).toBe(true)
  })
  it('el barrio crece con cada árbitro que se muda, y se llega a todo', () => {
    const e = nueva()
    const cosas = Object.keys(OBJETOS).filter(k => OBJETOS[k].cosa)
    const vecinos = Array.from({ length: 130 }, (_, i) => ({ id: i + 10, arbitro: 'X', yo: { nombre: `V${i}` }, estilo: i % 2 ? 'mar' : 'raro', cosas: cosas.slice(0, i), puestos: {} }))
    for (const [n, calle] of [[0, 0], [1, 0], [6, 0], [7, 0], [23, 0], [24, 0], [24, 1], [100, 2], [100, 4], [130, 5]]) {
      const barrio = { vecinos: vecinos.slice(0, n), partidos: n, calle }
      expect(callesDe(barrio)).toBeGreaterThan(calle)
      const escena = escenaDe(e, 'barrio', null, barrio)
      const aca = barrio.vecinos.slice(calle * 24, calle * 24 + 24)
      expect(escena.muebles.filter(m => m.va === 'vecino')).toHaveLength(aca.length)
      if (calle === callesDe(barrio) - 1) expect(escena.muebles.some(m => m.modelo === 'terreno')).toBe(true) // siempre hay lugar para alguien más
      for (const v of aca) {
        expect(calleDe(barrio, v.id)).toBe(calle)
        expect(puertaDe('vecino', v.id, barrio)).not.toEqual(LUGARES.barrio.entrada)
      }
      for (const a of escena.muebles) {
        expect(MODELOS[a.modelo] || a.quien, a.id).toBeTruthy()
        for (const b of escena.muebles) if (a.id < b.id) expect(a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.d && b.y < a.y + a.d, `${a.id} pisa ${b.id}`).toBe(false)
        expect(buscarCamino(escena, LUGARES.barrio.entrada, a.puerta ? b => b[0] === a.x + a.puerta[0] && b[1] === a.y + a.puerta[1] : alLado(a)), a.id).toBeTruthy()
      }
      for (const v of aca) {
        const casa = escenaDe(e, 'vecino', v.id, barrio)
        for (const m of casa.muebles) {
          for (const a of m.acciones) expect(ACCIONES[a], a).toBeTruthy()
          expect(buscarCamino(casa, LUGARES.casa.entrada, m.plano ? encima(m) : alLado(m, casa.tabiques)), m.id).toBeTruthy()
        }
      }
    }
  })
  it('las obras avanzan con los partidos de todos', () => {
    const e = nueva()
    e.stats.partidos = 2
    expect(obrasDe(e, { vecinos: [], partidos: 3 })[0].faltan).toBe(1)
    expect(objetosDe(e, 'barrio', null, { vecinos: [], partidos: 4 }).find(o => o.id === 'juegos').modelo).toBe('juegos')
  })
  it('los rasgos cambian lo que gana y lo que gasta', () => {
    const e = { ...nueva(), rasgos: ['fiesta', 'deporte'] }
    expect(efectosDe(e, 'correr').fisico).toBeCloseTo(9 * 1.25)
    avanzar(e, HORA)
    expect(e.nec.social).toBeCloseTo(55 - 3.5 * 1.4)
  })
  it('un deseo se cumple una sola vez y con quien corresponde', () => {
    const e = nueva()
    e.deseos = [{ n: 0, quien: 'luz', van: 0, hecho: false }]
    expect(contar(e, 'handball', 'tito')).toHaveLength(0)
    expect(contar(e, 'handball', 'luz')).toHaveLength(1)
    expect(contar(e, 'handball', 'luz')).toHaveLength(0)
    expect(e.monedas).toBe(75)
  })
  it('un año de días seguidos: siempre hay deseos y mensajes legibles, y nada se rompe', () => {
    const e = nueva()
    for (let d = 1; d < 365; d++) {
      e.min = d * DIA + 60
      empezarDia(e)
      expect(new Set(e.deseos.map(x => x.n)).size).toBe(3)
      for (const x of e.deseos) expect(textoDeseo(x)).not.toMatch(/undefined|[{}]/)
      for (const m of e.mensajes) expect(textoMensaje(m, NOVEDADES[m.n].texto)).not.toMatch(/undefined|[{}]/)
      expect(sinContestar(e)).toBeLessThan(2)
      expect(e.mensajes.length).toBeLessThan(13)
    }
    expect(Object.values(e.gente).every(g => g.cat <= 6)).toBe(true)
    expect(JSON.stringify(e).length).toBeLessThan(20000)
    expect(completar(JSON.parse(JSON.stringify(e)))).toEqual(e)
  })
  it('contestar un mensaje cambia el vínculo con quien escribió', () => {
    const e = nueva()
    const m = { n: 2, quien: 'tito', otro: 'caro', cat: 1, dia: 1, respuesta: null }
    contestar(e, m, 0)
    expect(e.rel).toMatchObject({ tito: 28, caro: 28, luz: 40 })
    expect(m.respuesta).toBe(0)
  })
  it('el observador marca algo y trabajarlo suma un punto', () => {
    const e = nueva()
    const cita = { clave: '0-sab', tipo: 'partido', partido: { observador: true } }
    expect(cerrarPartido(e, cita, 4, 400, 0, { area: 2, pasos: 1 }).observacion).toBe(8)
    expect(e.devolucion).toEqual({ tema: 'area', van: 0 })
    contar(e, 'desplazamientos')
    expect(contar(e, 'velocidad')).toHaveLength(1)
    expect(cerrarPartido(e, cita, 4, 400, -1, {}).observacion).toBe(9 - 1 + 0)
    expect(e.devolucion.tema).toBe('manejo')
  })
  it('entrenar sin descanso lesiona, y lesionarse no cuenta como faltar', () => {
    const e = nueva()
    for (let i = 0; i < 3; i++) expect(entreno(e, 'correr', () => 0)).toBe(false)
    expect(entreno(e, 'correr', () => 0)).toBe(true)
    expect(porQueNo(e, 'correr')).not.toBe('')
    expect(frenaLaLesion(e, { tipo: 'fisico' })).toBe(true)
    justificar(e, { clave: '1-fisico', tipo: 'fisico' })
    expect(notasDe(e.temporada).find(n => n.clave === 'fisico').nota).toBe(null)
    avanzar(e, 3 * DIA)
    expect(e.lesion).toBe(null)
  })
  it('cada sueño se cumple paso a paso', () => {
    const e = { ...nueva(), suenio: 'amistad' }
    expect(revisarSuenio(e)).toBe(null)
    e.rel.luz = 65
    expect(revisarSuenio(e).premio).toBe(60)
    expect(revisarSuenio(e)).toBe(null)
    const todo = { ...nueva(), cat: 6, medallas: [{ torneo: 'olimpico' }], veces: { ayudarCurso: 12, explicar: 10 }, cosas: Object.keys(OBJETOS).filter(k => OBJETOS[k].cosa), rel: { luz: 90, tito: 90, caro: 90, rama: 90, meli: 90 } }
    for (const s of Object.values(SUENIOS)) for (const h of s.hitos) expect(h.cumple(todo), h.texto).toBe(true)
  })
})

describe('partidos con historia, familia, casa y viajes', () => {
  it('los momentos, los viajes y la familia usan cosas que existen', () => {
    const momentos = [...MOMENTOS, ...Object.values(TECNICOS).map(t => t.momento), ...Object.values(HISTORIAS).map(h => h.momento).filter(Boolean)]
    for (const m of momentos) for (const [texto, ritmo, actitud, paso, extra] of m.opciones) {
      expect([typeof texto, typeof paso, Math.abs(actitud) <= 1, ritmo > 0.8 && ritmo < 1.2], texto).toEqual(['string', 'string', true, true])
      for (const k of Object.keys(extra || {})) expect(['amarilla', 'dos', 'trato']).toContain(k)
    }
    const opciones = [...VIAJES, ...NOCHES, ...REGRESOS, ...Object.values(DESTINOS).flat().flatMap(d => d.paseos.map(([t, ef, , emo]) => [t, ef, emo]))]
    for (const [texto, ef, emo] of opciones) {
      for (const k of Object.keys(ef)) expect(claves.has(k) || k === 'cuarto', `${texto}: ${k}`).toBe(true)
      if (emo) expect(EMOCIONES[emo[0]]).toBeTruthy()
    }
    for (const f of Object.values(FAMILIAS)) for (const g of f.gente) for (const a of g.acciones) expect(ACCIONES[a], a).toBeTruthy()
  })
  it('cada categoría recibe solo los partidos que le tocan', () => {
    for (const cat of [0, 3, 6]) {
      const e = { ...nueva(), cat }
      const vistas = new Set()
      for (let i = 0; i < 300; i++) {
        designar(e, { clave: 'x', semana: 0 })
        for (const p of e.designacion.partidos) {
          vistas.add(p.historia)
          expect(TECNICOS[p.tecnico]).toBeTruthy()
        }
      }
      expect(vistas.has('tele')).toBe(cat >= 3)
      expect(vistas.has('chicos')).toBe(cat <= 2)
    }
  })
  it('el técnico se acuerda y un partido especial paga más', () => {
    const jugar = (historia, trato) => {
      const e = nueva()
      const { monedas } = cerrarPartido(e, { clave: 'x', tipo: 'partido', partido: { historia, tecnico: 'beto' } }, 4, 400, 0, {}, trato)
      return [e, monedas]
    }
    const [bien, paga] = jugar('final', 1)
    const [mal, comun] = jugar('comun', -1)
    expect(paga).toBeGreaterThan(comun)
    expect(recuerdoDe(bien, 'beto')).toContain('abrazo')
    expect(recuerdoDe(mal, 'beto')).not.toBe(recuerdoDe(bien, 'beto'))
    expect(preparacion(bien, { tecnico: 'beto' }).velocidad).toBeLessThan(preparacion(mal, { tecnico: 'beto' }).velocidad)
  })
  it('la familia va a verlo si hay vínculo, y a las finales va antes', () => {
    const e = nueva()
    expect(vaLaFamilia(e, { historia: 'final' })).toBe(false) // todavía no eligió
    e.familia = { con: 'mama', vinculo: 50 }
    expect([vaLaFamilia(e, { historia: 'comun' }), vaLaFamilia(e, { historia: 'final' })]).toEqual([false, true])
    e.familia = { con: 'sola', vinculo: 100 }
    expect(vaLaFamilia(e, { historia: 'final' })).toBe(false)
  })
  it('cada ampliación agranda la casa y habilita sus muebles', () => {
    const e = nueva()
    e.cosas = ['pileta', 'cinta']
    const hay = () => objetosDe(e, 'casa').map(o => o.id).filter(id => e.cosas.includes(id))
    expect(hay()).toEqual([])
    e.hogar = 1
    expect(hay()).toEqual(['pileta'])
    expect(escenaDe(e, 'casa').ancho).toBe(HOGARES[1].ancho)
    e.hogar = 2
    expect(hay()).toEqual(['pileta', 'cinta'])
    expect(escenaDe(e, 'casa').largo).toBe(HOGARES[2].largo)
  })
  it('del viaje queda el recuerdo', () => {
    const e = nueva()
    e.torneo = 'nacional'
    cerrarTorneo(e, { clave: 'torneo' }, 9, 12, { ciudad: 'Mendoza', recuerdo: 'Una piedra' })
    expect(e.recuerdos).toEqual([{ ciudad: 'Mendoza', texto: 'Una piedra' }])
    expect(e.medallas[0]).toMatchObject({ bien: 75, ciudad: 'Mendoza' })
  })
})
