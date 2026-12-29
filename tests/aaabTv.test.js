import { describe, it, expect } from 'vitest'
import {
  VENTANA_SEGUNDOS, AJUSTE_MAXIMO, TECLAS_ATAJO, teclaDeBoton, botonDeTecla, colorTag, COLORES_TAG,
  BOTONES_DEFECTO, panelDe, esDefectoAnterior, formatearTiempo, limitesClip, limitesDeTag,
  segundosCronometro, segundosDesdePitazo, segundoEnVideo, normalizarSincronizacion, desfaseCamara,
  slug, nombreArchivoClip, huellaDe, claveCanal, idGrupoDeClave, estadoGeneral, resumenJugada,
  resumenClips, clipsPorTramo, nombreDescargaClip, momentoDeTag, estadisticasDeTags, arbitroDeJugada,
  VENTANA_TAGS_VIEJOS, ventanaDeTag, ventanaDeBoton, acotarVentana, cambiarSituacionDeTag,
  nombreSancion, mismaSancion, faltaSancionEscrita, aplicarArbitrosEvento, arbitrosDeTags, mismosArbitros,
  unificarTags, errorUnificacion, PARTES_PARTIDO, numerosDeClips,
  parteDesdeTitulo, basePartido, eventosDelMismoPartido, huellaTiempo, actualizarTagsUnificado, sinValorar,
  tramosParaUnir, sancionesQueNoViajan, sigueEnAaabTv, unirTags, corteDeTag, textoTramos, tramosDeTag, errorUnion, recalcularUnion, esSecuencia, etiquetaDeSecuencia, temaDeSecuencia, situacionesDeFiltro, mesDeEvento, eventosDelPeriodo, nombreDeSituacion
} from '@/utils/aaabTv'
import { conCortesDeSilaba } from '@/utils/texto'

// Tests de los cálculos de AAAB TV (src/utils/aaabTv.js): npm test

describe('formatearTiempo', () => {
  it('muestra minutos y segundos', () => {
    expect(formatearTiempo(0)).toBe('00:00')
    expect(formatearTiempo(65)).toBe('01:05')
    expect(formatearTiempo(59.9)).toBe('00:59')
  })
  it('agrega las horas solo si hacen falta', () => {
    expect(formatearTiempo(3600)).toBe('1:00:00')
    expect(formatearTiempo(3725)).toBe('1:02:05')
  })
  it('no falla con valores raros', () => {
    expect(formatearTiempo(-5)).toBe('00:00')
    expect(formatearTiempo(null)).toBe('00:00')
    expect(formatearTiempo('abc')).toBe('00:00')
  })
})

describe('límites de los clips', () => {
  it('por defecto toma 10 segundos antes y 10 después', () => {
    expect(VENTANA_SEGUNDOS).toBe(10)
    expect(limitesClip(100)).toEqual({ inicio: 90, fin: 110, duracion: 20 })
  })
  it('no arranca antes del segundo 0', () => {
    expect(limitesClip(3)).toEqual({ inicio: 0, fin: 13, duracion: 13 })
  })
  it('no pasa del final del video si se conoce su duración', () => {
    expect(limitesClip(1795, 1800)).toEqual({ inicio: 1785, fin: 1800, duracion: 15 })
    expect(limitesClip(1795, 0).fin).toBe(1805)
  })
  it('respeta el ajuste de cada tag, y los tags viejos usan 8 y 8', () => {
    expect(limitesDeTag({ segundo: 50, antes: 3, despues: AJUSTE_MAXIMO }, 0)).toEqual({ inicio: 47, fin: 110, duracion: 63 })
    expect(VENTANA_TAGS_VIEJOS).toBe(8)
    expect(limitesDeTag({ segundo: 50 }, 0)).toEqual({ inicio: 42, fin: 58, duracion: 16 })
    expect(ventanaDeTag({ antes: 12 }, 'antes')).toBe(12)
  })
  it('cada botón marca con sus tiempos, o 10 y 10 si no tiene', () => {
    expect(ventanaDeBoton({ id: 'x' }, 'antes')).toBe(10)
    expect(ventanaDeBoton({ id: 'x', antes: 5, despues: 20 }, 'despues')).toBe(20)
  })
  it('los tiempos quedan entre 1 y 60, enteros', () => {
    expect(acotarVentana(0)).toBe(1)
    expect(acotarVentana(90)).toBe(AJUSTE_MAXIMO)
    expect(acotarVentana(7.6)).toBe(8)
    expect(acotarVentana('abc')).toBe(1)
  })
})

describe('cambiar la situación de un tag', () => {
  const playOn = { id: 'play-on', nombre: 'Play on', color: 'verde' }
  it('toma nombre y color del botón y conserva momento, tiempos y valoración', () => {
    const tag = { id: 't1', idBoton: 'dos-minutos', nombre: '2 minutos', color: 'naranja', titulo: '2 minutos', segundo: 300, antes: 10, despues: 15, decision: 'correcta' }
    cambiarSituacionDeTag(tag, playOn)
    expect(tag).toMatchObject({ idBoton: 'play-on', nombre: 'Play on', color: 'verde', titulo: 'Play on', segundo: 300, antes: 10, despues: 15, decision: 'correcta' })
  })
  it('no pisa un título escrito a mano', () => {
    const tag = { nombre: '2 minutos', color: 'naranja', titulo: 'Exclusión al 7 rojo' }
    cambiarSituacionDeTag(tag, playOn)
    expect(tag.titulo).toBe('Exclusión al 7 rojo')
  })
})

describe('reloj del en vivo', () => {
  const T0 = 1_800_000_000_000

  it('el cronómetro suma lo acumulado y lo que corre', () => {
    expect(segundosCronometro({ corriendo: false, acumulado: 12, desde: null }, T0)).toBe(12)
    expect(segundosCronometro({ corriendo: true, acumulado: 0, desde: T0 }, T0 + 90_500)).toBe(90)
    expect(segundosCronometro({ corriendo: true, acumulado: 30, desde: T0 }, T0 + 10_000)).toBe(40)
  })
  it('se cuenta con la hora real: no se atrasa aunque la pantalla se duerma', () => {
    const reloj = { corriendo: true, acumulado: 0, desde: T0, inicioReal: T0 }
    expect(segundosDesdePitazo(reloj, T0 + 25 * 60_000)).toBe(1500)
  })
  it('sin hora del pitazo (eventos viejos) usa el cronómetro', () => {
    expect(segundosDesdePitazo({ corriendo: false, acumulado: 77, desde: null, inicioReal: null }, T0)).toBe(77)
  })
  it('nunca da negativo', () => {
    expect(segundosDesdePitazo({ inicioReal: T0 + 5000 }, T0)).toBe(0)
  })
})

describe('sincronización con el video', () => {
  it('ubica el tag: segundo desde el pitazo + segundo del video en que sonó el pitazo', () => {
    expect(segundoEnVideo({ segundoReal: 312 }, 47)).toBe(359)
  })
  it('sin sincronizar, el tag queda sin ubicar', () => {
    expect(segundoEnVideo({ segundoReal: 312 }, null)).toBeNull()
    expect(segundoEnVideo({ segundoReal: 312 }, undefined)).toBeNull()
  })
  it('pitazo en el segundo 0 del video también vale', () => {
    expect(segundoEnVideo({ segundoReal: 10 }, 0)).toBe(10)
  })
  it('los tags viejos sin hora real usan el segundo del cronómetro', () => {
    expect(segundoEnVideo({ segundoReloj: 20 }, 5)).toBe(25)
    expect(segundoEnVideo({}, 5)).toBeNull()
  })
  it('el segundo del pitazo se guarda entero y nunca negativo', () => {
    expect(normalizarSincronizacion(47.9)).toBe(47)
    expect(normalizarSincronizacion(-3)).toBe(0)
    expect(normalizarSincronizacion('x')).toBe(0)
  })
  it('el desfase de una cámara extra se redondea a la décima', () => {
    expect(desfaseCamara(12.34, 10)).toBe(2.3)
    expect(desfaseCamara(8, 10.06)).toBe(-2.1)
  })
})

describe('teclas de atajo', () => {
  it('arrancan en 0 y siguen con la fila Q a P', () => {
    expect(TECLAS_ATAJO.slice(0, 11)).toEqual(['0', '1', '2', '3', '4', '5', '6', '7', '8', '9', 'Q'])
    expect(TECLAS_ATAJO).toHaveLength(20)
  })
  it('van y vuelven entre posición y tecla (sin importar mayúsculas)', () => {
    TECLAS_ATAJO.forEach((tecla, i) => {
      expect(teclaDeBoton(i)).toBe(tecla)
      expect(botonDeTecla(tecla.toLowerCase())).toBe(i)
    })
  })
  it('después del botón 20 no hay tecla', () => {
    expect(teclaDeBoton(20)).toBeNull()
    expect(botonDeTecla('Z')).toBe(-1)
  })
})

describe('panel por defecto', () => {
  it('tiene los 17 botones en orden, con ids únicos y colores válidos', () => {
    expect(BOTONES_DEFECTO.map(b => b.nombre)).toEqual([
      'Progresiva', '2 minutos', 'Roja', 'Azul', 'Extremos', 'Pivot zone', 'FA', '7 metros', 'Juego pasivo',
      'Faltas técnicas', 'SOP', 'Ref Mov/BL', 'Especiales', 'Play on', 'Ventaja', 'Ejecuciones', 'Invasión'
    ])
    expect(new Set(BOTONES_DEFECTO.map(b => b.id)).size).toBe(BOTONES_DEFECTO.length)
    BOTONES_DEFECTO.forEach(b => expect(COLORES_TAG[b.color]).toBeDefined())
  })
  it('todos los botones por defecto tienen tecla', () => {
    expect(BOTONES_DEFECTO.length).toBeLessThanOrEqual(TECLAS_ATAJO.length)
  })
  it('sin panel guardado se usa el de por defecto (una copia)', () => {
    const panel = panelDe(null)
    expect(panel).toEqual(BOTONES_DEFECTO)
    expect(panel[0]).not.toBe(BOTONES_DEFECTO[0])
  })
  it('un predeterminado viejo sin cambios pasa al nuevo', () => {
    const viejo = ['progresiva', 'dos-minutos', 'roja', 'azul', 'extremos', 'pivot-zone', 'fa', 'siete-metros', 'juego-pasivo',
      'faltas-tecnicas', 'sop', 'ref-mov-bl', 'especiales', 'play-on', 'ventaja'].map(id => ({ id, nombre: id, color: 'gris' }))
    expect(esDefectoAnterior(viejo)).toBe(true)
    expect(panelDe(viejo)).toEqual(BOTONES_DEFECTO)
    // El de antes de sumar Invasión también
    const sinInvasion = BOTONES_DEFECTO.filter(b => b.id !== 'invasion').map(b => ({ ...b }))
    expect(panelDe(sinInvasion)).toEqual(BOTONES_DEFECTO)
  })
  it('si le cambió los tiempos a un botón, el panel se respeta', () => {
    const conTiempos = BOTONES_DEFECTO.filter(b => b.id !== 'invasion').map((b, i) => (i === 0 ? { ...b, antes: 5, despues: 5 } : { ...b }))
    expect(esDefectoAnterior(conTiempos)).toBe(false)
    expect(panelDe(conTiempos)).toBe(conTiempos)
  })
  it('un panel personalizado se respeta', () => {
    const propio = [{ id: 'mio', nombre: 'Cambio antirreglamentario', color: 'rojo' }]
    expect(panelDe(propio)).toBe(propio)
  })
  it('un color desconocido se muestra gris', () => {
    expect(colorTag('fucsia')).toBe(COLORES_TAG.gris)
  })
})

describe('nombres de archivo', () => {
  it('slug sin tildes ni símbolos', () => {
    expect(slug('River vs. Ferro — 1º tiempo')).toBe('river-vs-ferro-1-tiempo')
    expect(slug('  Descalificación!! ')).toBe('descalificacion')
  })
  it('nombre del clip: número, título e inicio', () => {
    expect(nombreArchivoClip(3, 'Progresiva', 725.4)).toBe('03-progresiva-12m05s')
    expect(nombreArchivoClip(12, '¡¿?!', 0)).toBe('12-clip-00m00s')
  })
})

describe('huella del evento (cambios sin guardar)', () => {
  const base = { partido: 'River vs. Ferro', fecha: '2026-12-10', tags: [], sincronizacion: null, camaras: [] }
  it('no cambia por espacios de más en el título ni por datos que no se guardan', () => {
    expect(huellaDe({ ...base, partido: '  River vs. Ferro ', reloj: { corriendo: true } })).toBe(huellaDe(base))
  })
  it('cambia si cambia la sincronización o una cámara', () => {
    expect(huellaDe({ ...base, sincronizacion: 12 })).not.toBe(huellaDe(base))
    // Tildar clips para descargar o publicar no es un cambio del análisis
    const conTag = { ...base, tags: [{ id: 1, decision: null, seleccionado: true }] }
    expect(huellaDe({ ...conTag, tags: [{ id: 1, decision: null, seleccionado: false }] })).toBe(huellaDe(conTag))
    expect(huellaDe({ ...conTag, tags: [{ id: 1, decision: 'correcta', seleccionado: true }] })).not.toBe(huellaDe(conTag))
    expect(huellaDe({ ...base, camaras: [{ nombre: 'Cámara 2', desfase: 1.5 }] })).not.toBe(huellaDe(base))
  })
})

describe('canales y estados', () => {
  it('clave del canal y vuelta', () => {
    expect(claveCanal(null)).toBe('publico')
    expect(claveCanal(7)).toBe('g-7')
    expect(idGrupoDeClave('publico')).toBeNull()
    expect(idGrupoDeClave('g-7')).toBe(7)
  })
  it('estado general: pendiente gana, después autorizado', () => {
    expect(estadoGeneral({ destinos: [{ estado: 'autorizado' }, { estado: 'pendiente' }] })).toBe('pendiente')
    expect(estadoGeneral({ destinos: [{ estado: 'no_autorizado' }, { estado: 'autorizado' }] })).toBe('autorizado')
    expect(estadoGeneral({ destinos: [] })).toBe('no_autorizado')
  })
  it('resumen de la jugada, con la sanción que correspondía si es distinta', () => {
    expect(resumenJugada({ zona: 'area', equipo: 'local', sancion: 'exclusion', sancionCorrecta: 'descalificacion' }))
      .toBe('Área de 6 m · Local · 2 minutos (correspondía: Descalificación (roja))')
    expect(resumenJugada(null)).toBe('')
  })
})

describe('cortes de sílaba (nombres largos en los botones)', () => {
  it('solo marca palabras de 9 letras o más y no cambia lo que se lee', () => {
    expect(conCortesDeSilaba('Roja')).toBe('Roja')
    expect(conCortesDeSilaba('Ejecuciones').replace(/­/g, '')).toBe('Ejecuciones')
    expect(conCortesDeSilaba('Ejecuciones')).toContain('­')
  })
})

describe('resúmenes de clips', () => {
  const clips = [
    { etiqueta: '2 minutos', color: 'naranja', decision: 'correcta', inicio: 100, fin: 116, jugada: { sancion: 'exclusion', sancionCorrecta: 'exclusion' } },
    { etiqueta: '2 minutos', color: 'naranja', decision: 'incorrecta', inicio: 700, fin: 716, jugada: { sancion: 'exclusion', sancionCorrecta: 'descalificacion' } },
    { etiqueta: 'Pasivo', color: 'azul', decision: null, inicio: 1290, fin: 1306, jugada: { sancion: 'pasivo' } }
  ]
  it('cuenta decisiones, situaciones y sanciones acertadas', () => {
    const r = resumenClips(clips)
    expect(r.total).toBe(3)
    expect(r.porDecision).toEqual({ correcta: 1, incorrecta: 1, a_revisar: 0 })
    expect(r.valoradas).toBe(2)
    expect(r.porcentajeCorrectas).toBe(50)
    expect(r.porEtiqueta).toEqual([
      { etiqueta: '2 minutos', color: 'naranja', cantidad: 2 },
      { etiqueta: 'Pasivo', color: 'azul', cantidad: 1 }
    ])
    // Pasivo no tiene "Correspondía": es la misma, acertada
    expect(r.conSancion).toBe(3)
    expect(r.sancionAcertada).toBe(2)
  })
  it('"Correspondía" vacía es "la misma": la sanción cuenta como acertada', () => {
    const r = resumenClips([
      { etiqueta: 'X', jugada: { sancion: 'exclusion', sancionCorrecta: null } },
      { etiqueta: 'X', jugada: { sancion: 'exclusion', sancionCorrecta: 'descalificacion' } },
      { etiqueta: 'X', jugada: { sancion: null, sancionCorrecta: null } }
    ])
    expect(r.conSancion).toBe(2)
    expect(r.sancionAcertada).toBe(1)
  })
  it('sin clips ni decisiones', () => {
    expect(resumenClips([]).porcentajeCorrectas).toBeNull()
    expect(clipsPorTramo([])).toEqual([])
  })
  it('agrupa por tramo según el medio del clip, sin saltear tramos vacíos', () => {
    expect(clipsPorTramo(clips, 600).map(t => t.cantidad)).toEqual([1, 1, 1])
    expect(clipsPorTramo(clips, 900).map(t => t.cantidad)).toEqual([2, 1])
    expect(clipsPorTramo([clips[0], clips[2]], 600).map(t => t.cantidad)).toEqual([1, 0, 1])
  })
  it('nombre de la descarga', () => {
    expect(nombreDescargaClip({ partido: 'River vs. Ferro', titulo: 'Progresiva', urlVideo: 'https://x/media/c/1.MP4?v=2' })).toBe('river-vs-ferro-progresiva.mp4')
    expect(nombreDescargaClip({ titulo: '', urlVideo: '' }, 'Tribuna')).toBe('clip-tribuna.mp4')
  })
})

describe('momentoDeTag', () => {
  it('usa el cronómetro del en vivo si lo tiene', () => {
    expect(momentoDeTag({ segundoReloj: 125, segundo: 300 }, 100)).toBe(125)
  })
  it('si se marcó sobre el video, resta la sincronización', () => {
    expect(momentoDeTag({ segundoReloj: null, segundo: 300 }, 100)).toBe(200)
    expect(momentoDeTag({ segundoReloj: null, segundo: 300 })).toBe(300)
    expect(momentoDeTag({ segundoReloj: null, segundo: 50 }, 100)).toBe(0)
  })
  it('sin ningún tiempo devuelve null', () => {
    expect(momentoDeTag({ segundoReloj: null, segundo: null })).toBeNull()
  })
})

describe('estadisticasDeTags', () => {
  const tags = [
    { nombre: 'Pasos', color: 'rojo', segundoReloj: 900, decision: 'correcta', arbitros: [{ id: 1, nombre: 'Ana' }] },
    { nombre: 'Pasos', color: 'rojo', segundoReloj: 60, decision: 'incorrecta', arbitros: [{ id: 2, nombre: 'Luis' }] },
    { nombre: 'Falta', color: 'azul', segundoReloj: null, segundo: 700, decision: null, arbitros: [{ id: 1, nombre: 'Ana' }] }
  ]
  const e = estadisticasDeTags(tags, 100)
  it('ordena las situaciones por momento del partido', () => {
    expect(e.situaciones.map(s => s.momento)).toEqual([60, 600, 900])
  })
  it('cuenta decisiones por situación', () => {
    const pasos = e.porEtiqueta.find(x => x.etiqueta === 'Pasos')
    expect(pasos).toMatchObject({ cantidad: 2, correcta: 1, incorrecta: 1, a_revisar: 0 })
    expect(e.porcentajeCorrectas).toBe(50)
  })
  it('arma los tramos de 10 minutos y la lista de árbitros sin repetir', () => {
    expect(e.tramos.map(t => t.cantidad)).toEqual([1, 2])
    expect(e.arbitros).toEqual(['Luis', 'Ana'])
  })
})

describe('jugada: árbitro que tomó la decisión', () => {
  const arbitros = [{ id: 7, nombre: 'Pérez' }, { id: 9, nombre: 'Gómez' }]

  it('muestra quién decidió, buscado entre los involucrados', () => {
    expect(resumenJugada({ zona: 'area', arbitro: 9, sancion: 'exclusion' }, arbitros)).toBe('Área de 6 m · Decidió Gómez · 2 minutos')
    expect(arbitroDeJugada({ arbitro: 3 }, arbitros)).toBe('')
  })

  it('cuenta las decisiones de cada árbitro', () => {
    const e = estadisticasDeTags([
      { nombre: 'Pasos', decision: 'correcta', arbitros, jugada: { arbitro: 7 } },
      { nombre: 'Pasos', decision: 'incorrecta', arbitros, jugada: { arbitro: 7 } },
      { nombre: 'Falta', decision: 'correcta', arbitros, jugada: { arbitro: 9 } },
      { nombre: 'Falta', decision: 'correcta', arbitros }
    ])
    expect(e.porArbitro).toEqual([
      { nombre: 'Pérez', total: 2, correcta: 1, incorrecta: 1, a_revisar: 0 },
      { nombre: 'Gómez', total: 1, correcta: 1, incorrecta: 0, a_revisar: 0 }
    ])
  })
})

describe('sanciones: pérdida de posesión y otra escrita', () => {
  it('nombra la sanción, escrita si es "otra"', () => {
    expect(nombreSancion({ sancion: 'perdida_posesion' })).toBe('Pérdida de posesión')
    expect(nombreSancion({ sancionCorrecta: 'otra', sancionCorrectaOtra: ' Retención ' }, 'sancionCorrecta')).toBe('Retención')
    expect(nombreSancion({ sancion: 'otra' })).toBe('Otra')
    expect(nombreSancion(null)).toBe('')
  })
  it('compara las escritas por texto', () => {
    expect(mismaSancion({ sancion: 'otra', sancionOtra: 'Retención', sancionCorrecta: 'otra', sancionCorrectaOtra: 'retencion' })).toBe(true)
    expect(mismaSancion({ sancion: 'otra', sancionOtra: 'Retención', sancionCorrecta: 'otra', sancionCorrectaOtra: 'Pasos' })).toBe(false)
    expect(mismaSancion({ sancion: 'exclusion', sancionCorrecta: 'exclusion' })).toBe(true)
  })
  it('pide el texto de "otra"', () => {
    expect(faltaSancionEscrita({ sancion: 'otra', sancionOtra: '  ' })).toBe(true)
    expect(faltaSancionEscrita({ sancion: 'otra', sancionOtra: 'Pasos' })).toBe(false)
    expect(faltaSancionEscrita(null)).toBe(false)
  })
  it('resumen y estadísticas con la escrita', () => {
    const j = { sancion: 'otra', sancionOtra: 'Pasos', sancionCorrecta: 'perdida_posesion' }
    expect(resumenJugada(j)).toBe('Pasos (correspondía: Pérdida de posesión)')
    expect(resumenClips([{ etiqueta: 'X', jugada: { sancion: 'otra', sancionOtra: 'Pasos', sancionCorrecta: 'otra', sancionCorrectaOtra: 'pasos' } }]).sancionAcertada).toBe(1)
  })
})

describe('árbitros del partido', () => {
  const a = { id: 1, nombre: 'Pérez' }
  const b = { id: 2, nombre: 'Gómez' }
  const c = { id: 3, nombre: 'López' }
  it('los toman los clips sin árbitros o con los anteriores del partido', () => {
    const tags = [
      { id: 't1', arbitros: [] },
      { id: 't2', arbitros: [a, b] },
      { id: 't3', arbitros: [c], jugada: { arbitro: 3 } },
      { id: 't4', arbitros: [b, a], jugada: { arbitro: 1 } }
    ]
    expect(aplicarArbitrosEvento(tags, [a, b], [])).toBe(1)
    expect(tags[0].arbitros).toEqual([a, b])
    expect(aplicarArbitrosEvento(tags, [b, c], [a, b])).toBe(3)
    expect(tags[2].arbitros).toEqual([c]) // elegido a mano: no se pisa
    expect(tags[3].arbitros).toEqual([b, c])
    expect(tags[3].jugada.arbitro).toBeNull() // el que decidió ya no está
  })
  it('evento viejo: los más repetidos entre sus clips', () => {
    expect(arbitrosDeTags([{ arbitros: [a, b] }, { arbitros: [b, a] }, { arbitros: [c] }, {}])).toEqual([a, b])
    expect(arbitrosDeTags([])).toEqual([])
    expect(mismosArbitros([a, b], [b, a])).toBe(true)
  })
})

describe('unificar eventos de un partido', () => {
  const primero = { id: 'ev1', sincronizacion: null, tags: [{ id: 'a', nombre: 'Pasos', segundoReloj: 600, segundo: 700, seleccionado: true }] }
  // El 2.º tiempo marcado sobre el video: el momento sale del video menos la sincronización
  const segundo = { id: 'ev2', sincronizacion: 100, tags: [{ id: 'a', nombre: '7 m', segundoReloj: null, segundo: 400, comentario: 'Bien' }] }

  it('acumula los minutos por parte y ordena por parte', () => {
    const tags = unificarTags([{ parte: 'segundo_tiempo', evento: segundo }, { parte: 'primer_tiempo', evento: primero }])
    expect(tags.map(t => [t.id, t.parte, t.segundoReloj])).toEqual([
      ['primer_tiempo-a', 'primer_tiempo', 600],
      ['segundo_tiempo-a', 'segundo_tiempo', PARTES_PARTIDO.segundo_tiempo.desde + 300]
    ])
    // Conservan su lugar en el video de su parte (no hay que volver a sincronizar), sin elegir para publicar
    expect(tags.map(t => t.segundo)).toEqual([700, 400])
    expect(tags.every(t => t.seleccionado === false)).toBe(true)
    expect(tags[1].comentario).toBe('Bien')
    // Los eventos originales no cambian
    expect(primero.tags[0].segundo).toBe(700)
  })

  it('las estadísticas traen el comentario y la parte, en orden de partido', () => {
    const tags = unificarTags([{ parte: 'segundo_tiempo', evento: segundo }, { parte: 'primer_tiempo', evento: primero }])
    const e = estadisticasDeTags(tags, null)
    expect(e.situaciones.map(s => s.parte)).toEqual(['primer_tiempo', 'segundo_tiempo'])
    expect(e.situaciones[1].comentario).toBe('Bien')
    expect(e.situaciones[1].momento).toBe(2100)
    expect(e.partes).toEqual(['primer_tiempo', 'segundo_tiempo'])
    // Un evento común no tiene partes
    expect(estadisticasDeTags(primero.tags, null).partes).toEqual([])
  })

  it('pide al menos dos eventos, una parte distinta para cada uno y el partido', () => {
    expect(errorUnificacion([{ idEvento: '1', parte: 'primer_tiempo' }], 'X')).toMatch(/dos eventos/)
    expect(errorUnificacion([{ idEvento: '1', parte: 'primer_tiempo' }, { idEvento: '2', parte: '' }], 'X')).toMatch(/qué parte/)
    expect(errorUnificacion([{ idEvento: '1', parte: 'primer_tiempo' }, { idEvento: '2', parte: 'primer_tiempo' }], 'X')).toMatch(/una sola vez/)
    expect(errorUnificacion([{ idEvento: '1', parte: 'primer_tiempo' }, { idEvento: '2', parte: 'segundo_tiempo' }], ' ')).toMatch(/nombre del partido/)
    expect(errorUnificacion([{ idEvento: '1', parte: 'primer_tiempo' }, { idEvento: '2', parte: 'segundo_tiempo' }], 'X')).toBe('')
  })
})

describe('numerosDeClips', () => {
  it('numera los tags ubicados en el video, en orden, y deja sin número a los que no están', () => {
    const tags = [
      { id: 'b', segundo: 300 },
      { id: 'x', segundo: null, segundoReloj: 100 },
      { id: 'a', segundo: 120 }
    ]
    expect(numerosDeClips(tags)).toEqual({ a: 1, b: 2 })
  })
  it('en el partido completo, por parte y minuto acumulado', () => {
    const tags = [
      { id: '2t', parte: 'segundo_tiempo', segundo: 50, segundoReloj: 1850 },
      { id: '1t', parte: 'primer_tiempo', segundo: 900, segundoReloj: 900 }
    ]
    expect(numerosDeClips(tags)).toEqual({ '1t': 1, '2t': 2 })
  })
})

describe('partido completo: sugerencias y actualización', () => {
  it('reconoce la parte por el título', () => {
    expect(parteDesdeTitulo('Estudiantes vs Mun. 3 de Febrero - 1 tiempo')).toBe('primer_tiempo')
    expect(parteDesdeTitulo('Estudiantes vs Mun. 3 de Febrero - 2 tiempo')).toBe('segundo_tiempo')
    expect(parteDesdeTitulo('Ferro vs SAG - 2do tiempo')).toBe('segundo_tiempo')
    expect(parteDesdeTitulo('Ferro vs SAG - Segundo tiempo')).toBe('segundo_tiempo')
    expect(parteDesdeTitulo('Ferro vs SAG - PT')).toBe('primer_tiempo')
    expect(parteDesdeTitulo('Estudiantes vs Mun. 3 de Febrero - Alargue 1 tiempo')).toBe('primer_alargue')
    expect(parteDesdeTitulo('Estudiantes vs Mun. 3 de Febrero - Alargue 2 tiempo')).toBe('segundo_alargue')
    expect(parteDesdeTitulo('Ferro vs SAG - 7 m')).toBe('lanzamientos')
    expect(parteDesdeTitulo('Ferro vs SAG')).toBe('')
  })

  it('agrupa los eventos del mismo partido y fecha', () => {
    const eventos = [
      { id: '1', partido: 'Ferro vs SAG - 1 tiempo', fecha: '2026-12-10' },
      { id: '2', partido: 'Ferro vs SAG - 2 tiempo', fecha: '2026-12-10' },
      { id: '3', partido: 'Ferro vs SAG - Alargue 1', fecha: '2026-12-10' },
      { id: '4', partido: 'Ferro vs SAG - 2 tiempo', fecha: '2026-11-01' },
      { id: '5', partido: 'River vs Boca - 2 tiempo', fecha: '2026-12-10' }
    ]
    expect(basePartido('Ferro vs SAG - 1 tiempo')).toBe('ferro vs sag')
    expect(eventosDelMismoPartido(eventos[0], eventos)).toEqual([{ id: '2', parte: 'segundo_tiempo' }, { id: '3', parte: 'primer_alargue' }])
  })

  it('la huella cambia si cambian los tags o la sincronización, no por la selección', () => {
    const ev = { tags: [{ id: 'a', segundo: 10, decision: null }], sincronizacion: 5 }
    const h = huellaTiempo(ev)
    expect(huellaTiempo({ ...ev, tags: [{ ...ev.tags[0], seleccionado: true }] })).toBe(h)
    expect(huellaTiempo({ ...ev, sincronizacion: 6 })).not.toBe(h)
    expect(huellaTiempo({ ...ev, tags: [{ ...ev.tags[0], segundo: 11 }] })).not.toBe(h)
  })

  it('actualiza el partido completo conservando la valoración hecha ahí', () => {
    const primero = { sincronizacion: 0, tags: [{ id: 'a', segundo: 100, antes: 10, despues: 10, decision: null }, { id: 'b', segundo: 200, decision: 'correcta' }] }
    const actuales = unificarTags([{ parte: 'primer_tiempo', evento: primero }])
    actuales[0].decision = 'incorrecta'
    actuales[0].comentario = 'Ojo'
    // En el tiempo: se corrió 'a', se borró 'b' y se sumó 'c' (valorada)
    const cambiado = { sincronizacion: 0, tags: [{ id: 'a', segundo: 104, antes: 12, despues: 10, decision: null }, { id: 'c', segundo: 300, decision: 'correcta' }] }
    const { tags, agregados, quitados } = actualizarTagsUnificado(actuales, [{ parte: 'primer_tiempo', evento: cambiado }])
    expect(agregados).toBe(1)
    expect(quitados).toBe(1)
    expect(tags.map(t => t.id)).toEqual(['primer_tiempo-a', 'primer_tiempo-c'])
    expect(tags[0]).toMatchObject({ segundo: 104, antes: 12, decision: 'incorrecta', comentario: 'Ojo' })
    expect(tags[1].decision).toBe('correcta')
    expect(sinValorar([{ decision: null }, { decision: 'correcta' }, {}])).toBe(2)
  })
})

describe('tramosParaUnir', () => {
  const tag = (segundo, antes = 5, despues = 5) => ({ segundo, antes, despues })
  it('ordena por el video y deja separados los clips lejanos', () => {
    expect(tramosParaUnir([tag(100), tag(20)])).toEqual([
      { inicio: 15, fin: 25, duracion: 10 }, { inicio: 95, fin: 105, duracion: 10 }
    ])
  })
  it('corta de corrido los que se pisan, están pegados o quedan adentro de otro', () => {
    expect(tramosParaUnir([tag(20), tag(28)])).toEqual([{ inicio: 15, fin: 33, duracion: 18 }])
    expect(tramosParaUnir([tag(20), tag(32)])).toEqual([{ inicio: 15, fin: 37, duracion: 22 }])
    expect(tramosParaUnir([tag(50, 30, 30), tag(50)])).toEqual([{ inicio: 20, fin: 80, duracion: 60 }])
  })
  it('no pasa del final del video ni incluye clips vacíos', () => {
    expect(tramosParaUnir([tag(20), tag(58), tag(90)], 60)).toEqual([
      { inicio: 15, fin: 25, duracion: 10 }, { inicio: 53, fin: 60, duracion: 7 }
    ])
  })
})

describe('sancionesQueNoViajan', () => {
  it('nombra solo las que el servidor todavía no guarda, sin repetir', () => {
    expect(sancionesQueNoViajan(null)).toEqual([])
    expect(sancionesQueNoViajan({ sancion: 'exclusion', sancionCorrecta: null })).toEqual([])
    expect(sancionesQueNoViajan({ sancion: 'perdida_posesion', sancionCorrecta: 'perdida_posesion' })).toEqual(['Pérdida de posesión'])
    expect(sancionesQueNoViajan({ sancion: 'exclusion', sancionCorrecta: 'otra', sancionCorrectaOtra: 'Aviso' })).toEqual(['Aviso'])
  })
})

describe('sigueEnAaabTv', () => {
  const clips = [{ idTag: 'x1' }, { idTag: null }, { idTag: 'segundo_tiempo-x2' }]
  it('encuentra el clip por el id del tag', () => {
    expect(sigueEnAaabTv({ id: 'x1' }, clips)).toBe(true)
    expect(sigueEnAaabTv({ id: 'x9' }, clips)).toBe(false)
    expect(sigueEnAaabTv({ id: 'x1' }, [])).toBe(false)
  })
  it('en el partido completo también busca el id que tenía en su tiempo', () => {
    expect(sigueEnAaabTv({ id: 'primer_tiempo-x1', parte: 'primer_tiempo' }, clips)).toBe(true)
    expect(sigueEnAaabTv({ id: 'segundo_tiempo-x2', parte: 'segundo_tiempo' }, clips)).toBe(true)
    expect(sigueEnAaabTv({ id: 'primer_tiempo-x2', parte: 'primer_tiempo' }, clips)).toBe(false)
  })
})

describe('clips unidos', () => {
  const tag = (id, segundo, extra = {}) => ({
    id, segundo, segundoReloj: segundo, antes: 5, despues: 5, nombre: id, titulo: id, color: 'rojo', decision: null,
    arbitros: [], jugada: null, comentario: '', publicado: false, seleccionado: true, ...extra
  })
  const T1 = 'primer_tiempo'
  const T2 = 'segundo_tiempo'
  it('el clip unido reemplaza a los originales y los guarda en el orden del video', () => {
    const u = unirTags([tag('b', 100, { decision: 'correcta', comentario: 'Dos' }), tag('a', 20, { comentario: 'Uno', publicado: true })], 'u')
    expect(u).toMatchObject({ id: 'u', segundo: 20, titulo: 'a + b', nombre: 'Secuencia', decision: null, jugada: null, comentario: 'a: Uno\nb: Dos', publicado: false })
    expect(u.unidos.map(t => t.id)).toEqual(['a', 'b'])
    expect(corteDeTag(u)).toMatchObject({ inicio: 15, duracion: 20, tramos: [{ inicio: 15 }, { inicio: 95 }] })
    expect(textoTramos(u)).toBe('00:15 – 00:25 + 01:35 – 01:45')
    expect(tramosDeTag(tag('a', 20))).toEqual([{ inicio: 15, fin: 25, duracion: 10 }])
    expect(unirTags([u, tag('c', 200)], 'v').unidos.map(t => t.id)).toEqual(['a', 'b', 'c'])
  })
  it('en las estadísticas cada situación cuenta por separado, con el número del clip', () => {
    const sueltos = [tag('a', 20, { decision: 'correcta' }), tag('b', 100, { decision: 'incorrecta' }), tag('c', 200)]
    const tags = [unirTags(sueltos.slice(0, 2), 'u'), sueltos[2]]
    expect(tags[0].decision).toBeNull()
    expect(estadisticasDeTags(tags, 0)).toEqual(estadisticasDeTags(sueltos, 0))
    expect(sinValorar(tags)).toBe(1)
    expect(numerosDeClips(tags)).toEqual({ u: 1, a: 1, b: 1, c: 2 })
  })
  it('une clips de distintos tiempos, en el orden del partido y cada uno de su video', () => {
    const u = unirTags([tag('b', 10, { parte: T2 }), tag('a', 900, { parte: T1 })], 'u')
    expect(u).toMatchObject({ parte: T1, segundo: 900 })
    expect(textoTramos(u)).toBe('1T 14:55 – 15:05 + 2T 00:05 – 00:15')
    expect(corteDeTag(u, 0, { [T1]: 'v1', [T2]: 'v2' }).tramos.map(t => [t.inicio, t.archivo])).toEqual([[895, 'v1'], [5, 'v2']])
    // Mismo lugar en videos distintos: no se pisan
    expect(tramosDeTag(unirTags([tag('a', 10, { parte: T1 }), tag('b', 10, { parte: T2 })], 'u'))).toHaveLength(2)
  })
  it('el clip unido no lleva decisión, solo los comentarios de sus situaciones', () => {
    const u = unirTags([tag('a', 20), tag('b', 100)], 'u')
    u.unidos[1].decision = 'incorrecta'
    u.unidos[1].comentario = 'Ojo'
    expect(recalcularUnion(u)).toMatchObject({ decision: null, comentario: 'b: Ojo' })
    expect(esSecuencia({ etiqueta: u.nombre })).toBe(true)
    // Dos iguales en el mismo tiempo se distinguen por el minuto
    const x = [tag('x', 20, { nombre: 'Roja', parte: T1 }), tag('y', 100, { nombre: 'Roja', parte: T1 })]
    expect(nombreDeSituacion(x[0], x)).toBe('1T Roja (00:20)')
    expect(nombreDeSituacion(x[0], [x[0]])).toBe('1T Roja')
  })
  it('la secuencia lleva una segunda etiqueta: sola si todas son de la misma situación, o la que se elija', () => {
    const roja = { nombre: '7 metros', color: 'verde' }
    const u = unirTags([tag('a', 20, roja), tag('b', 100, roja)], 'u')
    expect(u).toMatchObject({ nombre: 'Secuencia · 7 metros', color: 'verde' })
    expect(unirTags([tag('a', 20, roja), tag('b', 100)], 'v')).toMatchObject({ nombre: 'Secuencia', color: 'gris' })
    // Al recalcular se respeta la elegida
    expect(recalcularUnion(Object.assign(u, etiquetaDeSecuencia({ nombre: 'Ventaja', color: 'amarillo' })))).toMatchObject({ nombre: 'Secuencia · Ventaja', color: 'amarillo' })
    expect(etiquetaDeSecuencia(null)).toEqual({ nombre: 'Secuencia', color: 'gris' })
    expect(['Secuencia', 'Secuencia · 7 metros', '7 metros'].map(temaDeSecuencia)).toEqual(['', '7 metros', ''])
    expect(['Secuencia', 'Secuencia · 7 metros', 'Secuencias', '7 metros', null].map(etiqueta => esSecuencia({ etiqueta }))).toEqual([true, true, false, false, false])
    expect(situacionesDeFiltro({ etiqueta: 'Secuencia · 7 metros' })).toEqual(['Secuencia', '7 metros'])
    expect(situacionesDeFiltro({ etiqueta: '7 metros' })).toEqual(['7 metros'])
  })
  it('no une un solo clip, clips sin ubicar ni más de 5 minutos', () => {
    expect(errorUnion([tag('a', 1)])).toContain('dos')
    expect(errorUnion([tag('a', 1), tag('b', null)])).toContain('sincronizá')
    expect(errorUnion([0, 1, 2].map(i => tag(`t${i}`, 100 + i * 500, { antes: 60, despues: 60 })))).toContain('5 minutos')
    expect(errorUnion([tag('a', 20, { parte: T1 }), tag('b', 100, { parte: T2 })])).toBe('')
  })
  it('una unión hecha en un tiempo pasa al partido completo', () => {
    const evento = { tags: [unirTags([tag('a', 20), tag('b', 100)], 'u')], sincronizacion: 0 }
    const [u] = unificarTags([{ parte: T2, evento }])
    expect(u).toMatchObject({ id: `${T2}-u`, segundo: 20, segundoReloj: 1820 })
    expect(u.unidos.map(t => [t.id, t.segundoReloj])).toEqual([[`${T2}-a`, 1820], [`${T2}-b`, 1900]])
  })
  it('actualizar el partido completo conserva la unión entre tiempos y lo valorado', () => {
    const partes = (uno, dos) => [{ parte: T1, evento: { tags: uno, sincronizacion: 0 } }, { parte: T2, evento: { tags: dos, sincronizacion: 0 } }]
    const [a, b, c] = unificarTags(partes([tag('a', 20), tag('b', 100)], [tag('c', 30)]))
    const u = { ...unirTags([a, c], 'u'), nombre: 'Secuencia · Roja', color: 'rojo', titulo: 'Secuencia', publicado: true }
    u.unidos[1].decision = 'correcta'
    const actuales = [recalcularUnion(u), b]
    const res = actualizarTagsUnificado(actuales, partes([tag('a', 22), tag('b', 100), tag('d', 300)], [tag('c', 30)]))
    expect(res).toMatchObject({ agregados: 1, quitados: 0 })
    const nuevo = res.tags.find(t => t.id === 'u')
    expect(nuevo).toMatchObject({ nombre: 'Secuencia · Roja', color: 'rojo', titulo: 'Secuencia', publicado: true, segundo: 22, decision: null })
    expect(nuevo.unidos[1].decision).toBe('correcta')
    expect(nuevo.unidos.map(t => [t.id, t.segundo])).toEqual([[`${T1}-a`, 22], [`${T2}-c`, 30]])
    // Si se borró uno de los que la forman, el otro vuelve suelto con su valoración
    const sinA = actualizarTagsUnificado(actuales, partes([tag('b', 100)], [tag('c', 30)]))
    expect(sinA.quitados).toBe(1)
    expect(sinA.tags.map(t => [t.id, t.decision])).toEqual([[`${T1}-b`, null], [`${T2}-c`, 'correcta']])
  })
})

describe('filtro de Mis eventos por mes y año', () => {
  const lista = [
    { id: 1, fecha: '2026-12-01' }, { id: 2, fecha: '2026-12-31' }, { id: 3, fecha: '2026-11-30' }, { id: 4, fecha: '2027-01-02' },
    { id: 5, fecha: '', guardadoEl: new Date(2026, 11, 31, 23, 30).toISOString() }, { id: 6, fecha: null }
  ]
  const ids = (periodo) => eventosDelPeriodo(lista, periodo).map(e => e.id)
  it('por la fecha del partido; sin fecha, por el día en que se guardó', () => {
    expect(ids({ anio: '2026', mes: '12' })).toEqual([1, 2, 5])
    expect(ids({ anio: '2026', mes: '' })).toEqual([1, 2, 3, 5])
    expect(ids({ anio: '2027', mes: '01' })).toEqual([4])
    expect(ids({ anio: '2027', mes: '02' })).toEqual([])
    expect(mesDeEvento({})).toBe('')
  })
})
