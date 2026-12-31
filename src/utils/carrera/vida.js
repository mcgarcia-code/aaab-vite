// Mi carrera de árbitro: las reglas del juego, sin pantalla. Las funciones cambian la partida (e) que reciben.
import { ACCIONES, CATEGORIAS, DIAS, EMOCIONES, ESTILOS_CASA, LUGARES, NECESIDADES, OBJETOS, PERSONAS, REGALO, SALIDAS, TORNEOS, TRABAJOS, nombreDe } from './datos'
import { MODELOS } from './modelos'

export const HORA = 60
export const DIA = 24 * HORA
export const SEMANA = 7 * DIA
export const TEMPORADA = 2 * SEMANA // cada dos semanas se sacan las notas y se define el ascenso
export const JUGADAS_POR_PARTIDO = 6
export const VINCULO_PAREJA = 40 // desde cuánto acepta ser su pareja arbitral
const VERSION = 2
const limitar = (n, a = 0, b = 100) => Math.max(a, Math.min(b, n))
const elegirUno = (lista, azar = Math.random) => lista[Math.floor(azar() * lista.length)]

const temporadaNueva = (inicio) => ({
  inicio, // minuto del lunes en que empieza
  hechas: [], // citas que ya pasaron
  partidos: [0, 0], // jugadas [bien, total]
  observaciones: [], // notas de los partidos en que lo observaron
  teorico: null,
  fisico: null,
  reunion: null // true = fue, false = faltó
})

export const partidaNueva = (yo) => ({
  version: VERSION,
  yo, // { nombre, piel, pelo, peinado, camisa, lentes, accesorio }
  trabajo: 'docente',
  min: 8 * HORA, // minutos desde el lunes de la semana 1 a las 0
  nec: { energia: 85, hambre: 60, higiene: 70, diversion: 65, social: 55 },
  hab: { fisico: 35, reglamento: 30, confianza: 40 },
  rel: { luz: 40, tito: 20, caro: 20, rama: 20, meli: 20 },
  pareja: 'luz', // su pareja arbitral
  emos: [], // [{ emo, texto, hasta, peso }]
  monedas: 60,
  cat: 0,
  cosas: [], // muebles comprados
  puestos: {}, // muebles que movió: { id: [x, y] }
  estilo: 'clasica',
  estilos: ['clasica'],
  accesorios: [],
  visita: null, // { quien, hasta }
  diaPregunta: -1,
  diaEvento: 0, // el primer lunes no pasa nada raro
  diaTrabajo: -1,
  eventos: [], // los que ya salieron
  designacion: null, // { semana, pareja, partidos: [{ clave, equipos, observador, estado }] }
  temporada: temporadaNueva(0),
  torneo: null, // el próximo al que lo invitaron
  medallas: [], // [{ torneo, bien }]
  solo: true, // se cuida por su cuenta cuando no tiene nada que hacer
  stats: { partidos: 0, mejorExamen: 0, jugadas: { pasos: [0, 0], pique: [0, 0], area: [0, 0], lateral: [0, 0] } } // tipo: [vistas, mal]
})

const mezclar = (a, b) => {
  if (b === undefined) return a
  if (a && b && typeof a === 'object' && typeof b === 'object' && !Array.isArray(a) && !Array.isArray(b)) {
    return Object.fromEntries([...new Set([...Object.keys(a), ...Object.keys(b)])].map(k => [k, mezclar(a[k], b[k])]))
  }
  return b
}
// Una partida guardada con una versión anterior del juego puede no tener todo
export const completar = (guardada) => {
  const base = partidaNueva(guardada?.yo)
  if (guardada?.version === VERSION) return mezclar(base, guardada)
  // La primera versión tenía otra semana y otras categorías: queda el personaje con lo que ganó y empieza una temporada nueva
  const { hab, rel, monedas, cosas, stats, solo } = guardada || {}
  return mezclar(base, { hab, rel, monedas, cosas, stats, solo })
}

// ── Reloj ──
export const diaDe = (min) => Math.floor(min / DIA)
export const semanaDe = (min) => Math.floor(min / SEMANA) + 1
export const horaDe = (min) => (min % DIA) / HORA
export const textoHora = (min) => {
  const m = Math.floor(min % DIA / 10) * 10
  return `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`
}
export const textoDia = (min) => DIAS[diaDe(min) % 7]
export const luzDelDia = (min) => {
  const h = horaDe(min)
  return h >= 7 && h < 18 ? 'dia' : h >= 18 && h < 20 ? 'tarde' : 'noche'
}
export const trabajaHoy = (e) => diaDe(e.min) % 7 < 5

// ── Citas de la temporada ── En orden. aviso: llega al celular, no hay que ir a ningún lado
const PARTIDOS = [{ clave: 'sab', dia: 5, hora: 16 }, { clave: 'dom', dia: 6, hora: 11 }]
export const citasDe = (e) => {
  const lista = []
  const sumar = (semana, dia, hora, datos) => lista.push({ ...datos, clave: `${semana}-${datos.clave}`, semana, min: e.temporada.inicio + semana * SEMANA + dia * DIA + hora * HORA })
  for (const semana of [0, 1]) {
    if (semana === 0) sumar(0, 2, 19, { clave: 'reunion', tipo: 'reunion', nombre: 'Reunión de árbitros' })
    else {
      sumar(1, 1, 18, { clave: 'fisico', tipo: 'fisico', nombre: 'Prueba física' })
      sumar(1, 2, 19, { clave: 'teorico', tipo: 'teorico', nombre: 'Examen teórico' })
    }
    if (semana === 0 && e.torneo) sumar(0, 4, 10, { clave: 'torneo', tipo: 'torneo', nombre: TORNEOS[e.torneo].nombre })
    else {
      sumar(semana, 3, 12, { clave: 'designacion', tipo: 'designacion', aviso: true, nombre: 'Llega la designación' })
      // Con la segunda designación, lo que no dirigió de la primera ya pasó
      if (e.designacion?.semana > semana) continue
      for (const p of PARTIDOS) {
        const partido = e.designacion?.semana === semana && e.designacion.partidos.find(x => x.clave === p.clave)
        if (!partido || partido.estado === 'confirmado') sumar(semana, p.dia, p.hora, { clave: p.clave, tipo: 'partido', partido, nombre: p.clave === 'sab' ? 'Partido del sábado' : 'Partido del domingo' })
      }
    }
  }
  sumar(1, 6, 20, { clave: 'balance', tipo: 'balance', aviso: true, nombre: 'Notas de la temporada' })
  return lista.filter(c => !e.temporada.hechas.includes(c.clave))
}
export const proximaCita = (e) => citasDe(e)[0] || null
export const citaDeAhora = (e) => {
  const cita = proximaCita(e)
  return cita && e.min >= cita.min ? cita : null
}
export const pasarCita = (e, cita) => { e.temporada.hechas.push(cita.clave) }

const COLORES = ['Rojo', 'Azul', 'Verde', 'Amarillo', 'Blanco', 'Negro']
export const designar = (e, cita, azar = Math.random) => {
  // Casi siempre dirige con su pareja; a veces la designan con otra persona
  const otras = Object.keys(PERSONAS).filter(p => p !== e.pareja)
  const pareja = azar() < 0.2 ? elegirUno(otras, azar) : e.pareja
  // En toda temporada lo observan por lo menos una vez
  const observado = cita.semana === 1 && !e.temporada.observaciones.length ? 0 : azar() < 0.5 ? 0 : -1
  e.designacion = {
    semana: cita.semana,
    pareja,
    partidos: PARTIDOS.map((p, i) => {
      const a = elegirUno(COLORES, azar)
      const b = elegirUno(COLORES.filter(c => c !== a), azar)
      return { clave: p.clave, equipos: `Equipo ${a} vs. Equipo ${b}`, observador: i === observado, estado: 'pendiente' }
    })
  }
  pasarCita(e, cita)
}
// Un partido se confirma hasta la hora en que empieza
export const seConfirma = (e, partido) => {
  const { dia, hora } = PARTIDOS.find(p => p.clave === partido.clave)
  return e.min < e.temporada.inicio + e.designacion.semana * SEMANA + dia * DIA + hora * HORA
}
export const parejaDeHoy = (e) => e.designacion?.pareja || e.pareja

// ── Emociones ──
export const sentir = (e, emo) => {
  if (!emo) return
  const [clave, texto, horas, peso] = emo
  e.emos = [...e.emos.filter(m => m.texto !== texto), { emo: clave, texto, peso, hasta: e.min + horas * HORA }].slice(-12)
}

// Todo lo que siente ahora: lo que le pasó y lo que le falta. [{ emo, texto, peso, horas|null }]
export const sentimientos = (e) => {
  const falta = (clave, emo, texto, fuerte) => e.nec[clave] < 25 ? [{ emo, texto: e.nec[clave] < 10 ? fuerte : texto, peso: e.nec[clave] < 10 ? 5 : 2, horas: null }] : []
  const cita = citasDe(e).find(c => !c.aviso)
  const horasCita = cita ? (cita.min - e.min) / HORA : 99
  return [
    ...e.emos.filter(m => m.hasta > e.min).map(m => ({ emo: m.emo, texto: m.texto, peso: m.peso, horas: Math.ceil((m.hasta - e.min) / HORA) })),
    ...falta('energia', 'cansancio', 'Tiene sueño', 'No da más de sueño'),
    ...falta('hambre', 'bronca', 'Tiene hambre', 'Está muriéndose de hambre'),
    ...falta('higiene', 'verguenza', 'Necesita una ducha', 'Huele muy mal'),
    ...falta('diversion', 'aburrimiento', 'Le falta diversión', 'Se aburre muchísimo'),
    ...falta('social', 'tristeza', 'Le falta compañía', 'Extraña a su gente'),
    ...(NECESIDADES.every(n => e.nec[n.clave] > 60) ? [{ emo: 'alegria', texto: 'Tiene todo en orden', peso: 2, horas: null }] : []),
    ...(horasCita > 0 && horasCita <= 4
      ? [e.hab.confianza < 50 ? { emo: 'nervios', texto: `Se acerca: ${cita.nombre.toLowerCase()}`, peso: 3, horas: null } : { emo: 'foco', texto: `Se prepara: ${cita.nombre.toLowerCase()}`, peso: 2, horas: null }]
      : [])
  ]
}

// La que más pesa
export const emocionActual = (e) => {
  const pesos = {}
  for (const s of sentimientos(e)) pesos[s.emo] = (pesos[s.emo] || 0) + s.peso
  const [clave] = Object.entries(pesos).sort((a, b) => b[1] - a[1])[0] || ['calma']
  return { clave, ...EMOCIONES[clave] }
}

// Cuánto rinde lo que gana según lo que siente (lo que pierde no cambia)
export const rinde = (emo, clave, social = false) => {
  if (emo === 'tristeza') return 0.8
  if (clave === 'reglamento') return { foco: 1.5, cansancio: 0.6, aburrimiento: 0.7 }[emo] || 1
  if (clave === 'fisico') return { impulso: 1.5, cansancio: 0.6 }[emo] || 1
  if (social) return { alegria: 1.3, bronca: 0.6, verguenza: 0.7 }[emo] || 1
  return 1
}

// ── Cambios ──
const sumarUno = (e, clave, n) => {
  if (clave === 'monedas') e.monedas = Math.max(0, e.monedas + n)
  else if (clave === 'pareja') sumarUno(e, e.pareja, n)
  else if (clave === 'todos') for (const p of Object.keys(e.rel)) sumarUno(e, p, n)
  else {
    const grupo = [e.nec, e.hab, e.rel].find(g => clave in g)
    if (grupo) grupo[clave] = limitar(grupo[clave] + n)
  }
}
export const aplicar = (e, ef, parte = 1) => {
  for (const [clave, n] of Object.entries(ef || {})) sumarUno(e, clave, n * parte)
}

// Cada acción suma monedas según lo que dura (dormir y trabajar tienen su propia cuenta)
export const monedasDe = (idAccion) => {
  const accion = ACCIONES[idAccion]
  if ('monedas' in accion.ef) return accion.ef.monedas
  if (accion.abre || ['ir', 'desmayo', 'trabajar'].includes(idAccion)) return 0
  return idAccion === 'dormir' ? 6 : Math.max(1, Math.round(accion.min / 12))
}

// Lo que cambia la acción para esta persona y este momento. A cada compañero le gusta un tema y le cansa otro
export const efectosDe = (e, idAccion, quien) => {
  const accion = ACCIONES[idAccion]
  if (idAccion === 'trabajar') return { ...accion.ef, monedas: TRABAJOS[e.trabajo].paga }
  const emo = emocionActual(e).clave
  const persona = PERSONAS[quien]
  const tema = persona?.gusta === idAccion ? 2 : persona?.cansa === idAccion ? -0.6 : 1
  const ef = Object.fromEntries(Object.entries(accion.ef).map(([clave, n]) => clave === 'con'
    ? [quien, n * tema * (tema > 0 ? rinde(emo, clave, true) : 1)]
    : [clave, n > 0 && clave !== 'monedas' ? n * rinde(emo, clave) : n]))
  const monedas = monedasDe(idAccion)
  return monedas ? { ...ef, monedas } : ef
}
export const textoEfectos = (ef) => Object.entries(ef)
  .filter(([, n]) => Math.abs(n) >= 1)
  .map(([clave, n]) => {
    const signo = n > 0 ? '+' : '−'
    if (clave === 'monedas') return `${signo}${Math.round(Math.abs(n))} ${Math.round(Math.abs(n)) === 1 ? 'moneda' : 'monedas'}`
    return `${signo}${{ pareja: 'Tu pareja', todos: 'Todos los vínculos' }[clave] || nombreDe(clave)}`
  })
  .join(', ')

export const porQueNo = (e, idAccion, quien) => {
  const accion = ACCIONES[idAccion]
  if (accion.unaPorDia && e.diaPregunta === diaDe(e.min)) return 'Ya la respondió hoy'
  if ((accion.ef.monedas || 0) < 0 && e.monedas < -accion.ef.monedas) return 'No le alcanzan las monedas'
  if ((accion.ef.energia || 0) < -8 && e.nec.energia < 15) return 'No le da la energía'
  if (idAccion === 'dormir' && e.nec.energia > 85) return 'No tiene sueño'
  if (idAccion === 'trabajar') return 'Va en su horario, de lunes a viernes'
  if (accion.vinculo && e.rel[quien] < accion.vinculo) return 'Todavía no tienen tanta confianza'
  if (accion.vinculoMaximo && e.rel[quien] > accion.vinculoMaximo) return 'No hay nada que disculpar'
  return ''
}

// Al terminar una acción: puede salir mal. Devuelve si salió bien
export const terminar = (e, idAccion, quien, azar = Math.random) => {
  const accion = ACCIONES[idAccion]
  const emo = emocionActual(e).clave
  const leGusta = PERSONAS[quien]?.gusta === idAccion
  const riesgo = leGusta ? 0 : (accion.riesgo || 0) * (accion.social ? { bronca: 1.6, verguenza: 1.4, alegria: 0.5 }[emo] || 1 : 1)
  if (azar() < riesgo) {
    aplicar(e, Object.fromEntries(Object.entries(accion.mal.ef).map(([k, n]) => [k === 'con' ? quien : k, n])))
    sentir(e, accion.mal.emo)
    return false
  }
  sentir(e, accion.emo)
  return true
}

// Pasa el tiempo. Durmiendo todo baja más lento y la energía no baja
export const avanzar = (e, minutos, durmiendo = false) => {
  const dia = diaDe(e.min)
  e.min += minutos
  for (const n of NECESIDADES) {
    if (durmiendo && n.clave === 'energia') continue
    e.nec[n.clave] = limitar(e.nec[n.clave] - n.baja * minutos / HORA * (durmiendo ? 0.4 : 1))
  }
  if (e.emos.some(m => m.hasta <= e.min)) e.emos = e.emos.filter(m => m.hasta > e.min)
  if (e.visita && e.visita.hasta <= e.min) e.visita = null
  if (diaDe(e.min) !== dia) {
    e.hab.fisico = limitar(e.hab.fisico - 1.5)
    e.hab.confianza = limitar(e.hab.confianza - 0.5)
    for (const quien of Object.keys(e.rel)) e.rel[quien] = limitar(e.rel[quien] - 0.8)
  }
}

// ── El mundo ──
const enHorario = (horas, min) => !horas || (horaDe(min) >= horas[0] && horaDe(min) < horas[1])
export const estaAbierto = (e, lugar) => enHorario(LUGARES[lugar].horas, e.min)

// Las cosas y personas que hay ahora: [{ id, x, y, w, d, alto, ...objeto }]. anfitrion: de quién es la casa que visita
export const objetosDe = (e, lugar, anfitrion = null) => {
  const lista = Object.entries(OBJETOS)
    .filter(([id, o]) => o.lugar === lugar && (!o.cosa || e.cosas.includes(id)) && (!o.visita || e.visita?.quien === o.quien) &&
      (!o.anfitrion || o.quien === anfitrion) && enHorario(o.horas, e.min))
  if (lugar === 'visita' && anfitrion) {
    const { cosa } = PERSONAS[anfitrion].casa
    lista.push(['cosaVisita', { ...OBJETOS[cosa], en: MODELOS[cosa].w > 1 ? [1, 0] : [6, 3] }])
  }
  return lista.map(([id, o]) => {
    const [x, y] = (lugar === 'casa' && e.puestos[id]) || o.en
    const { w, d, alto, plano, apoyo } = MODELOS[o.modelo] || { w: 1, d: 1, alto: 62 }
    return { ...o, id, x, y, w, d, alto, plano, apoyo }
  })
}
export const escenaDe = (e, lugar, anfitrion = null) => ({ ancho: LUGARES[lugar].ancho, largo: LUGARES[lugar].largo, tabiques: LUGARES[lugar].tabiques || [], muebles: objetosDe(e, lugar, anfitrion) })
export const coloresDe = (e) => ESTILOS_CASA[e.estilo] || ESTILOS_CASA.clasica

// Qué hace por su cuenta: lo que más levanta la necesidad más baja que se pueda cubrir en ese lugar. { objeto, accion } | null
export const elegirSolo = (e, objetos) => {
  const deNoche = horaDe(e.min) >= 23 || horaDe(e.min) < 6
  if (deNoche && e.nec.energia < 75 && objetos.some(o => o.id === 'cama')) return { objeto: 'cama', accion: 'dormir' }
  const bajas = NECESIDADES.map(n => n.clave).filter(clave => e.nec[clave] < 30).sort((a, b) => e.nec[a] - e.nec[b])
  for (const clave of bajas) {
    const [mejor] = objetos.flatMap(o => o.acciones
      .filter(a => !ACCIONES[a].abre && a !== 'trabajar' && (ACCIONES[a].ef[clave] || 0) > 10 && !(ACCIONES[a].ef.monedas < 0) && PERSONAS[o.quien]?.cansa !== a && !porQueNo(e, a, o.quien))
      .map(a => ({ objeto: o.id, accion: a, gana: ACCIONES[a].ef[clave] }))).sort((a, b) => b.gana - a.gana)
    if (mejor) return { objeto: mejor.objeto, accion: mejor.accion }
  }
  return null
}

// ── Partidos ──
// Cómo llega: { velocidad, ayuda, salva, pareja, motivos: [[bien, texto]] }
export const preparacion = (e) => {
  const emo = emocionActual(e)
  const pareja = parejaDeHoy(e)
  const { nombre } = PERSONAS[pareja]
  const motivos = []
  let velocidad = 1 + e.cat * 0.05
  if (e.nec.energia < 45) {
    velocidad += (45 - e.nec.energia) / 130
    motivos.push([false, 'Llega con poca energía: las jugadas van más rápido.'])
  } else motivos.push([true, 'Descansó bien: las jugadas van a ritmo normal.'])
  if (e.hab.fisico < 30) {
    velocidad += 0.08
    motivos.push([false, 'Le falta estado físico: llega tarde a las jugadas.'])
  } else if (e.hab.fisico > 65) velocidad -= 0.06
  if (emo.clave === 'nervios') velocidad += 0.12
  if (emo.clave === 'bronca') velocidad += 0.1
  if (emo.clave === 'seguridad') velocidad -= 0.1
  if (['nervios', 'bronca', 'seguridad'].includes(emo.clave)) motivos.push([emo.clave === 'seguridad', `${emo.nombre}: ${emo.efecto.charAt(0).toLowerCase()}${emo.efecto.slice(1)}`])
  const ayuda = e.hab.reglamento >= 50 || emo.clave === 'foco'
  motivos.push(ayuda ? [true, 'Sabe qué mirar: va a tener una pista en cada jugada.'] : [false, 'Le falta reglamento: va sin pistas.'])
  const salva = e.rel[pareja] >= 50
  motivos.push(salva ? [true, `Se entiende con ${nombre}: le puede salvar un error.`] : [false, `Con ${nombre} todavía no se entienden: no le va a salvar errores.`])
  return { velocidad: Math.max(0.85, velocidad), ayuda, salva, pareja: nombre, motivos }
}

export const anotarJugada = (e, tipo, bien) => {
  e.stats.jugadas[tipo][0]++
  if (!bien) e.stats.jugadas[tipo][1]++
}

const animoDespues = (e, parte) => sentir(e, parte >= 0.8 ? ['alegria', 'Dirigió un partidazo', 14, 4] : parte >= 0.6 ? ['seguridad', 'Dirigió bien', 10, 2] : ['tristeza', 'No le salió el partido', 10, 3])

// actitud: lo que hizo entre jugada y jugada (negativa = se enganchó). Devuelve { monedas, observacion|null }
export const cerrarPartido = (e, cita, bien, puntos, actitud = 0) => {
  const pareja = parejaDeHoy(e)
  pasarCita(e, cita)
  e.temporada.partidos[0] += bien
  e.temporada.partidos[1] += JUGADAS_POR_PARTIDO
  e.stats.partidos++
  const observacion = cita.partido?.observador ? limitar(Math.round(3 + bien * 7 / JUGADAS_POR_PARTIDO + actitud * 0.5), 1, 10) : null
  if (observacion) e.temporada.observaciones.push(observacion)
  const parte = bien / JUGADAS_POR_PARTIDO
  const monedas = Math.round(puntos / 12) + 30 + 12 * e.cat
  aplicar(e, { monedas, confianza: parte >= 0.8 ? 7 : parte >= 0.6 ? 3 : -5, energia: -20, higiene: -35, social: 15, fisico: 2, [pareja]: parte >= 0.6 ? 5 : -1 })
  e.min += 2 * HORA
  animoDespues(e, parte)
  return { monedas, observacion }
}

export const faltarACita = (e, cita) => {
  pasarCita(e, cita)
  if (cita.tipo === 'partido') {
    e.temporada.partidos[1] += JUGADAS_POR_PARTIDO // cuenta como mal dirigido
    aplicar(e, { confianza: -6, [parejaDeHoy(e)]: -10 })
  }
  if (cita.tipo === 'reunion') e.temporada.reunion = false
  if (cita.tipo === 'torneo') e.torneo = null
  sentir(e, ['verguenza', `Faltó: ${cita.nombre.toLowerCase()}`, 12, 3])
}

export const irAReunion = (e, cita) => {
  pasarCita(e, cita)
  e.temporada.reunion = true
  aplicar(e, { reglamento: 5, social: 35, todos: 3, monedas: 15, energia: -5 })
  e.min += 2 * HORA
  sentir(e, ['foco', 'La reunión estuvo buena', 8, 2])
}

export const notaTeorico = (seguidas) => Math.min(10, 1 + seguidas * 1.5)
export const cerrarTeorico = (e, cita, seguidas) => {
  pasarCita(e, cita)
  e.temporada.teorico = notaTeorico(seguidas)
  e.stats.mejorExamen = Math.max(e.stats.mejorExamen, seguidas)
  aplicar(e, { reglamento: seguidas, monedas: 10 + seguidas * 4, energia: -6 })
  e.min += HORA
  sentir(e, e.temporada.teorico >= 7 ? ['seguridad', 'Le fue bien en el teórico', 12, 3] : ['tristeza', 'El teórico no salió', 8, 2])
}

export const notaFisico = (vueltas) => Math.min(10, 1 + vueltas * 0.5)
export const cerrarFisico = (e, cita, vueltas) => {
  pasarCita(e, cita)
  e.temporada.fisico = notaFisico(vueltas)
  aplicar(e, { fisico: 5, monedas: 10 + vueltas * 2, energia: -25, higiene: -35 })
  e.min += HORA
  sentir(e, e.temporada.fisico >= 7 ? ['impulso', 'Voló en la prueba física', 12, 3] : ['cansancio', 'La prueba física costó', 8, 2])
}

// ── Notas y ascenso ── Del 1 al 10. Sin observación, ese renglón no cuenta
export const notasDe = (t) => {
  const promedio = (lista) => lista.reduce((n, x) => n + x, 0) / lista.length
  const [bien, total] = t.partidos
  return [
    { clave: 'partidos', nombre: 'Partidos', nota: total ? Math.max(1, bien * 10 / total) : 1, detalle: total ? `${bien} de ${total} jugadas bien` : 'No dirigió' },
    { clave: 'observaciones', nombre: 'Observaciones', nota: t.observaciones.length ? promedio(t.observaciones) : null, detalle: t.observaciones.length ? `${t.observaciones.length === 1 ? 'Una observación' : `${t.observaciones.length} observaciones`}` : 'Sin observación' },
    { clave: 'teorico', nombre: 'Teórico', nota: t.teorico ?? 1, detalle: t.teorico ? 'Rendido' : 'Sin rendir' },
    { clave: 'fisico', nombre: 'Físico', nota: t.fisico ?? 1, detalle: t.fisico ? 'Rendido' : 'Sin rendir' },
    { clave: 'reunion', nombre: 'Reuniones', nota: t.reunion ? 10 : 2, detalle: t.reunion ? 'Fue' : 'No fue' }
  ]
}
export const notaFinal = (t) => {
  const notas = notasDe(t).filter(n => n.nota !== null)
  return notas.reduce((s, n) => s + n.nota, 0) / notas.length
}
export const MINIMO_PARTIDOS = 5 // sin esa nota en partidos no asciende, por más que el promedio alcance
export const notaParaAscender = (cat) => 6 + cat * 0.25
export const textoNota = (n) => n === null ? '-' : (Math.round(n * 10) / 10).toLocaleString('es-AR')

// El torneo más grande al que lo pueden llamar con esa nota
const torneoPara = (e, nota) => Object.keys(TORNEOS).reverse().find(k => {
  const t = TORNEOS[k]
  return e.cat >= t.desde && nota >= t.nota && (!t.requiere || e.medallas.some(m => m.torneo === t.requiere))
}) || null

// Cierra la temporada y empieza otra. Devuelve { notas, nota, asciende, categoria, torneo }
export const cerrarTemporada = (e) => {
  const notas = notasDe(e.temporada)
  const nota = notaFinal(e.temporada)
  const asciende = nota >= notaParaAscender(e.cat) && notas[0].nota >= MINIMO_PARTIDOS && e.cat < CATEGORIAS.length - 1
  if (asciende) e.cat++
  e.torneo = torneoPara(e, nota)
  e.temporada = temporadaNueva(e.temporada.inicio + TEMPORADA)
  e.designacion = null
  aplicar(e, { monedas: Math.round(nota * 5) + (asciende ? 80 : 0), confianza: asciende ? 12 : nota >= 6 ? 3 : -3 })
  sentir(e, asciende ? ['alegria', `Ascendió a ${CATEGORIAS[e.cat]}`, 48, 6] : nota >= 6 ? ['calma', 'Cerró una buena temporada', 12, 2] : ['tristeza', 'No fue su temporada', 10, 2])
  return { notas, nota, asciende, categoria: CATEGORIAS[e.cat], torneo: e.torneo }
}

// ── Torneos ──
export const cerrarTorneo = (e, cita, bien, jugadas) => {
  const torneo = e.torneo
  const parte = bien / jugadas
  pasarCita(e, cita)
  e.torneo = null
  e.medallas.push({ torneo, bien: Math.round(parte * 100) })
  e.stats.partidos += 2
  e.min += 2 * DIA + 8 * HORA
  const monedas = Math.round(TORNEOS[torneo].premio * (0.5 + parte / 2))
  aplicar(e, { monedas, confianza: 12, todos: 8, reglamento: 4, energia: -25, social: 60, diversion: 60, higiene: -20 })
  sentir(e, ['alegria', `Volvió del ${TORNEOS[torneo].nombre}`.replace('del Juegos', 'de los Juegos'), 72, 6])
  return { torneo, monedas, parte }
}

// ── En qué se gastan las monedas (además de los muebles) ──
export const porQueNoSalir = (e, clave) => {
  const { precio, horas } = SALIDAS[clave]
  if (e.monedas < precio) return 'No le alcanzan las monedas'
  if (horaDe(e.min) >= 23 || horaDe(e.min) < 8) return 'A esta hora no se puede'
  const cita = citasDe(e).find(c => !c.aviso)
  if (cita && cita.min < e.min + horas * HORA) return `Se cruza con: ${cita.nombre.toLowerCase()}`
  const { entra, sale } = TRABAJOS[e.trabajo]
  if (trabajaHoy(e) && e.diaTrabajo !== diaDe(e.min) && horaDe(e.min) < sale && horaDe(e.min) + horas > entra) return 'Se cruza con el trabajo'
  return ''
}
export const salir = (e, clave) => {
  const { precio, horas, ef, emo } = SALIDAS[clave]
  avanzar(e, horas * HORA)
  aplicar(e, { ...ef, monedas: -precio })
  sentir(e, emo)
}
export const regalar = (e, quien) => aplicar(e, { monedas: -REGALO.precio, [quien]: REGALO.vinculo })

// Pregunta del día o de examen: bien solo si marcó todas las correctas y ninguna otra
export const estaBien = (pregunta, elegidas) => pregunta.opciones.every(o => !!o.es_correcta === elegidas.includes(o.id))
