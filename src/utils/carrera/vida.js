// Mi carrera de árbitro: las reglas del juego, sin pantalla. Las funciones cambian la partida (e) que reciben.
import { ACCIONES, CATEGORIAS, CITAS, DIAS, EMOCIONES, NECESIDADES, OBJETOS, nombreDe } from './datos'

export const HORA = 60
export const DIA = 24 * HORA
export const SEMANA = 7 * DIA
export const JUGADAS_POR_PARTIDO = 6
const limitar = (n, a = 0, b = 100) => Math.max(a, Math.min(b, n))

export const partidaNueva = (yo) => ({
  yo, // { nombre, piel, pelo, peinado, camisa, lentes }
  min: 8 * HORA, // minutos desde el lunes de la semana 1 a las 0
  nec: { energia: 85, hambre: 60, higiene: 70, diversion: 65, social: 55 },
  hab: { fisico: 35, reglamento: 30, confianza: 40 },
  rel: { luz: 35, tito: 15 },
  emos: [], // [{ emo, texto, hasta, peso }]
  monedas: 60,
  cat: 0,
  cosas: [],
  visita: null, // { objeto, hasta }
  diaPregunta: -1,
  diaEvento: 0, // el lunes de la primera semana no pasa nada raro
  eventos: [], // los que ya salieron
  semana: { hechas: [], bien: 0, jugadas: 0, examen: null },
  solo: true, // se cuida por su cuenta cuando no tiene nada que hacer
  stats: { partidos: 0, mejorExamen: 0, jugadas: { pasos: [0, 0], pique: [0, 0], area: [0, 0], lateral: [0, 0] } } // tipo: [vistas, mal]
})

// Una partida guardada con una versión anterior del juego puede no tener todo
export const completar = (guardada) => {
  const base = partidaNueva(guardada?.yo)
  const mezclar = (a, b) => {
    if (b === undefined) return a
    if (a && b && typeof a === 'object' && typeof b === 'object' && !Array.isArray(a) && !Array.isArray(b)) {
      return Object.fromEntries([...new Set([...Object.keys(a), ...Object.keys(b)])].map(k => [k, mezclar(a[k], b[k])]))
    }
    return b
  }
  return mezclar(base, guardada)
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

// ── Citas de la semana ──
const minutoDeCita = (e, cita) => (semanaDe(e.min) - 1) * SEMANA + cita.dia * DIA + cita.hora * HORA
export const proximaCita = (e) => {
  const cita = CITAS.find(c => !e.semana.hechas.includes(c.clave))
  return cita ? { ...cita, min: minutoDeCita(e, cita) } : null
}
export const citaDeAhora = (e) => {
  const cita = proximaCita(e)
  return cita && e.min >= cita.min ? cita : null
}

// ── Emociones ──
export const sentir = (e, emo) => {
  if (!emo) return
  const [clave, texto, horas, peso] = emo
  e.emos = [...e.emos.filter(m => m.texto !== texto), { emo: clave, texto, peso, hasta: e.min + horas * HORA }].slice(-12)
}

// Todo lo que siente ahora: lo que le pasó y lo que le falta. [{ emo, texto, peso, horas|null }]
export const sentimientos = (e) => {
  const falta = (clave, emo, texto, fuerte) => e.nec[clave] < 25 ? [{ emo, texto: e.nec[clave] < 10 ? fuerte : texto, peso: e.nec[clave] < 10 ? 5 : 2, horas: null }] : []
  const cita = proximaCita(e)
  const horasCita = cita ? (cita.min - e.min) / HORA : 99
  return [
    ...e.emos.filter(m => m.hasta > e.min).map(m => ({ emo: m.emo, texto: m.texto, peso: m.peso, horas: Math.ceil((m.hasta - e.min) / HORA) })),
    ...falta('energia', 'cansancio', 'Tiene sueño', 'No da más de sueño'),
    ...falta('hambre', 'bronca', 'Tiene hambre', 'Está muriéndose de hambre'),
    ...falta('higiene', 'verguenza', 'Necesita una ducha', 'Huele muy mal'),
    ...falta('diversion', 'aburrimiento', 'Le falta diversión', 'Se aburre muchísimo'),
    ...falta('social', 'tristeza', 'Le falta compañía', 'Extraña a su gente'),
    ...(NECESIDADES.every(n => e.nec[n.clave] > 60) ? [{ emo: 'alegria', texto: 'Tiene todo en orden', peso: 2, horas: null }] : []),
    ...(horasCita > 0 && horasCita <= 5
      ? [e.hab.confianza < 50 ? { emo: 'nervios', texto: `Se acerca: ${cita.nombre.toLowerCase()}`, peso: 3, horas: null } : { emo: 'foco', texto: `Piensa en el ${cita.nombre.toLowerCase()}`, peso: 2, horas: null }]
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
const sumar = (e, clave, n) => {
  if (clave === 'monedas') e.monedas = Math.max(0, e.monedas + n)
  else {
    const grupo = [e.nec, e.hab, e.rel].find(g => clave in g)
    if (grupo) grupo[clave] = limitar(grupo[clave] + n)
  }
}
export const aplicar = (e, ef, parte = 1) => {
  for (const [clave, n] of Object.entries(ef || {})) sumar(e, clave, n * parte)
}

// Los efectos de una acción para esta persona y este momento
export const efectosDe = (e, idAccion, quien) => {
  const accion = ACCIONES[idAccion]
  const emo = emocionActual(e).clave
  return Object.fromEntries(Object.entries(accion.ef).map(([clave, n]) => [
    clave === 'con' ? quien : clave,
    n > 0 ? n * rinde(emo, clave, clave === 'con') : n
  ]))
}
export const textoEfectos = (ef) => Object.entries(ef)
  .filter(([, n]) => Math.abs(n) >= 1)
  .map(([clave, n]) => `${n > 0 ? '+' : '−'}${clave === 'monedas' ? `${Math.abs(n)} ` : ''}${clave === 'monedas' ? 'monedas' : nombreDe(clave)}`)
  .join(', ')

export const porQueNo = (e, idAccion) => {
  const accion = ACCIONES[idAccion]
  if (accion.unaPorDia && e.diaPregunta === diaDe(e.min)) return 'Ya la respondió hoy'
  if ((accion.ef.monedas || 0) < 0 && e.monedas < -accion.ef.monedas) return 'No le alcanzan las monedas'
  if ((accion.ef.energia || 0) < -8 && e.nec.energia < 15) return 'No le da la energía'
  if (idAccion === 'dormir' && e.nec.energia > 80) return 'No tiene sueño'
  return ''
}

// Al terminar una acción: puede salir mal. Devuelve si salió bien
export const terminar = (e, idAccion, quien, azar = Math.random) => {
  const accion = ACCIONES[idAccion]
  const emo = emocionActual(e).clave
  const riesgo = (accion.riesgo || 0) * (accion.social ? { bronca: 1.6, verguenza: 1.4, alegria: 0.5 }[emo] || 1 : 1)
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
  const semana = semanaDe(e.min)
  e.min += minutos
  for (const n of NECESIDADES) {
    if (durmiendo && n.clave === 'energia') continue
    e.nec[n.clave] = limitar(e.nec[n.clave] - n.baja * minutos / HORA * (durmiendo ? 0.4 : 1))
  }
  if (e.emos.some(m => m.hasta <= e.min)) e.emos = e.emos.filter(m => m.hasta > e.min)
  if (e.visita && e.visita.hasta <= e.min) e.visita = null
  if (diaDe(e.min) !== dia) {
    e.hab.fisico = limitar(e.hab.fisico - 2)
    e.hab.confianza = limitar(e.hab.confianza - 1)
    for (const quien of Object.keys(e.rel)) e.rel[quien] = limitar(e.rel[quien] - 1.5)
  }
  if (semanaDe(e.min) !== semana) e.semana = { hechas: [], bien: 0, jugadas: 0, examen: null }
}

// ── Objetos ──
export const objetosDe = (e, lugar) => Object.entries(OBJETOS)
  .filter(([id, o]) => o.lugar === lugar && (!o.cosa || e.cosas.includes(id)) && (!o.visita || e.visita?.objeto === id) &&
    (!o.horas || (horaDe(e.min) >= o.horas[0] && horaDe(e.min) < o.horas[1])))
  .map(([id, o]) => ({ id, ...o }))

// Qué hace por su cuenta: lo que más levanta la necesidad más baja que se pueda cubrir con lo que hay en ese lugar. { objeto, accion } | null
export const elegirSolo = (e, lugar) => {
  const objetos = objetosDe(e, lugar)
  const bajas = NECESIDADES.map(n => n.clave).filter(clave => e.nec[clave] < 30).sort((a, b) => e.nec[a] - e.nec[b])
  for (const clave of bajas) {
    const [mejor] = objetos.flatMap(o => o.acciones
      .filter(a => !ACCIONES[a].abre && (ACCIONES[a].ef[clave] || 0) > 10 && !(ACCIONES[a].ef.monedas < 0) && !porQueNo(e, a))
      .map(a => ({ objeto: o.id, accion: a, gana: ACCIONES[a].ef[clave] }))).sort((a, b) => b.gana - a.gana)
    if (mejor) return { objeto: mejor.objeto, accion: mejor.accion }
  }
  return null
}

// ── Partidos y ascenso ──
// Cómo llega al partido: { velocidad, ayuda, salva, motivos: [[bien, texto]] }
export const preparacion = (e) => {
  const emo = emocionActual(e)
  const motivos = []
  let velocidad = 1 + e.cat * 0.07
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
  const salva = e.rel.luz >= 50
  motivos.push(salva ? [true, 'Se entiende con Luz: le puede salvar un error.'] : [false, 'Con Luz todavía no se entienden: no le va a salvar errores.'])
  return { velocidad: Math.max(0.85, velocidad), ayuda, salva, motivos }
}

export const anotarJugada = (e, tipo, bien) => {
  e.stats.jugadas[tipo][0]++
  if (!bien) e.stats.jugadas[tipo][1]++
}

export const cerrarPartido = (e, cita, bien, puntos) => {
  e.semana.hechas.push(cita.clave)
  e.semana.bien += bien
  e.semana.jugadas += JUGADAS_POR_PARTIDO
  e.stats.partidos++
  const ef = { monedas: Math.round(puntos / 10) + 10 * (e.cat + 1), confianza: bien >= 5 ? 9 : bien >= 4 ? 4 : -6, energia: -22, higiene: -35, luz: bien >= 4 ? 4 : -1, fisico: 2 }
  aplicar(e, ef)
  e.min += 2 * HORA
  sentir(e, bien >= 5 ? ['alegria', 'Dirigió un partidazo', 14, 4] : bien >= 4 ? ['seguridad', 'Dirigió bien', 10, 2] : ['tristeza', 'No le salió el partido', 10, 3])
  return ef
}

export const faltarACita = (e, cita) => {
  e.semana.hechas.push(cita.clave)
  aplicar(e, cita.tipo === 'partido' ? { confianza: -6, luz: -10 } : { confianza: -3 })
  sentir(e, ['verguenza', `Faltó: ${cita.nombre.toLowerCase()}`, 12, 3])
}

// Para ascender: aprobar el examen y acertar dos de cada tres jugadas de la semana
export const preguntasParaAprobar = (cat) => Math.min(6, 3 + cat)
export const cerrarExamen = (e, cita, seguidas) => {
  e.semana.hechas.push(cita.clave)
  e.semana.examen = seguidas
  e.stats.mejorExamen = Math.max(e.stats.mejorExamen, seguidas)
  e.min += HORA
  const aprobo = seguidas >= preguntasParaAprobar(e.cat)
  const jugadas = e.semana.jugadas > 0 && e.semana.bien / e.semana.jugadas >= 2 / 3
  const asciende = aprobo && jugadas && e.cat < CATEGORIAS.length - 1
  if (asciende) e.cat++
  aplicar(e, { monedas: seguidas * 5 + (asciende ? 60 : 0), reglamento: seguidas, confianza: asciende ? 12 : aprobo ? 5 : -3 })
  sentir(e, asciende ? ['alegria', `Ascendió a ${CATEGORIAS[e.cat]}`, 48, 6] : aprobo ? ['seguridad', 'Aprobó el examen', 12, 3] : ['tristeza', 'No aprobó el examen', 8, 2])
  return { aprobo, jugadas, asciende }
}

// Pregunta del día o de examen: bien solo si marcó todas las correctas y ninguna otra
export const estaBien = (pregunta, elegidas) => pregunta.opciones.every(o => !!o.es_correcta === elegidas.includes(o.id))

