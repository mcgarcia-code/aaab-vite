// Mi carrera de árbitro: las reglas del juego, sin pantalla. Las funciones cambian la partida (e) que reciben.
import {
  CALLES, ESTACIONES, PRENDAS, ACCIONES, ANIMOS, CATEGORIAS, DESEOS, DEVOLUCIONES, DIAS, EMOCIONES, ENTRENAR, ESTILOS_CASA, LESIONES, LUGARES, NECESIDADES, NOVEDADES, OBJETOS, PERSONAS, PREMIO_DESEO,
  DE_VISITA, LARGO_TRAMO, DESTINOS, FAMILIAS, HISTORIAS, HOGARES, OBRAS, PAREJAS, RASGOS, TECNICOS, REGALO, TERRENOS, TRAMOS_POR_CALLE, SALIDAS, SUENIOS, TORNEOS, TRABAJOS, VECES_DEVOLUCION, nombreDe
} from './datos'
import { baldosasDe } from './iso'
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
  reunion: null, // true = fue, false = faltó
  exento: false // no rindió la física por una lesión
})

export const partidaNueva = (yo) => ({
  version: VERSION,
  yo: yo && { prenda: PRENDAS[0], calle: CALLES[0], ...yo }, // { nombre, piel, pelo, peinado, camisa, lentes, barba, accesorio, prenda, calle }
  trabajo: 'docente',
  rasgos: [], // hasta tres, de RASGOS
  suenio: '', // de SUENIOS
  hitos: 0, // cuántos pasos del sueño cumplió
  veces: {}, // cuántas veces hizo cada acción
  deseos: [], // lo que quiere hoy: [{ n: cuál de DESEOS, quien, van, hecho }]
  diaVida: -1, // el último día que se armaron los deseos y las novedades
  gente: { luz: { cat: 1 }, tito: { cat: 4 }, caro: { cat: 2 }, rama: { cat: 1 }, meli: { cat: 3 } }, // cada uno: { cat, animo, lesion: hasta qué minuto }
  mensajes: [], // [{ n: cuál de NOVEDADES, quien, otro, cat, dia, respuesta: null | cuál }]
  sorpresa: null, // { quien, hora }: hoy cae de visita sin avisar
  falladas: [], // id de las preguntas del catálogo que respondió mal, para repasarlas
  devolucion: null, // lo último que le marcó el observador: { tema, van }
  familia: { con: '', pareja: '', vinculo: 50 }, // con: de FAMILIAS, pareja: de PAREJAS ('' = todavía no eligió)
  hogar: 0, // de HOGARES
  tecnicos: {}, // cómo quedó con cada uno: de -3 a 3
  recuerdos: [], // lo que trajo de los viajes: [{ ciudad, texto }]
  carga: 0, // entrenamientos sin descansar
  lesion: null, // { texto, hasta }
  suspension: null, // { hasta, semanas }: la pone el Tribunal de Ética por rechazar una designación
  min: 8 * HORA, // minutos desde el lunes de la semana 1 a las 0
  nec: { energia: 85, hambre: 60, higiene: 70, diversion: 65, social: 55 },
  hab: { fisico: 35, reglamento: 30, confianza: 40 },
  rel: { luz: 40, tito: 20, caro: 20, rama: 20, meli: 20 },
  pareja: 'luz', // su pareja arbitral: de PERSONAS, o 'real' si es otra persona que juega
  parejaAntes: 'luz', // con quién vuelve si se separa de otra persona que juega
  real: null, // { id, nombre, yo }: la otra persona que juega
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
  stats: { partidos: 0, mejorExamen: 0, jugadas: { pasos: [0, 0], pique: [0, 0], area: [0, 0], lateral: [0, 0], pasivo: [0, 0], ataque: [0, 0], siete: [0, 0], ventaja: [0, 0], cambio: [0, 0], sancion: [0, 0], senia: [0, 0] } } // tipo: [vistas, mal]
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
export const estacionDe = (min) => ESTACIONES[Math.floor(min / (2 * SEMANA)) % 4]
// Sale de la fecha: no hace falta guardarlo. Llueve unas horas del día
export const llueve = (min) => {
  const suerte = (n) => Math.abs(Math.floor(Math.sin((diaDe(min) + 1) * n) * 43758.5)) % 10
  const empieza = 8 + suerte(78.2)
  return suerte(12.9) < estacionDe(min).lluvia && horaDe(min) >= empieza && horaDe(min) < empieza + 5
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

// Más de la mitad de los partidos tiene algo especial
const historiaPara = (e, azar) => azar() < 0.4
  ? 'comun'
  : elegirUno(Object.keys(HISTORIAS).filter(h => h !== 'comun' && e.cat >= (HISTORIAS[h].desde ?? 0) && e.cat <= (HISTORIAS[h].hasta ?? 9)), azar)
// Lo que recuerda el técnico de la última vez: '' si no pasó nada
export const recuerdoDe = (e, tecnico) => {
  const trato = e.tecnicos[tecnico] || 0
  return !trato ? '' : TECNICOS[tecnico].recuerda[trato > 0 ? 0 : 1]
}
// Si en casa está todo bien, van a verlo. A una final van igual, aunque lo vean poco
export const vaLaFamilia = (e, partido) => conFamilia(e) && e.familia.vinculo >= (partido?.historia === 'final' ? 40 : 65)

const COLORES = ['Rojo', 'Azul', 'Verde', 'Amarillo', 'Blanco', 'Negro']
export const designar = (e, cita, azar = Math.random) => {
  // Casi siempre dirige con su pareja; a veces la designan con otra persona
  const sanas = Object.keys(PERSONAS).filter(p => p !== e.pareja && !estaLesionado(e, p))
  const otras = sanas.length ? sanas : Object.keys(PERSONAS).filter(p => p !== e.pareja)
  const pareja = azar() < 0.2 || estaLesionado(e, e.pareja) ? elegirUno(otras, azar) : e.pareja
  // En toda temporada lo observan por lo menos una vez
  const observado = cita.semana === 1 && !e.temporada.observaciones.length ? 0 : azar() < 0.5 ? 0 : -1
  e.designacion = {
    semana: cita.semana,
    pareja,
    partidos: PARTIDOS.map((p, i) => {
      const a = elegirUno(COLORES, azar)
      const b = elegirUno(COLORES.filter(c => c !== a), azar)
      return { clave: p.clave, equipos: `Equipo ${a} vs. Equipo ${b}`, observador: i === observado, estado: 'pendiente', historia: historiaPara(e, azar), tecnico: elegirUno(Object.keys(TECNICOS), azar) }
    })
  }
  suspenderPartidos(e)
  pasarCita(e, cita)
}
const empiezaPartido = (e, partido) => {
  const { dia, hora } = PARTIDOS.find(p => p.clave === partido.clave)
  return e.temporada.inicio + e.designacion.semana * SEMANA + dia * DIA + hora * HORA
}
// Un partido se confirma hasta la hora en que empieza
export const seConfirma = (e, partido) => e.min < empiezaPartido(e, partido)

// ── Tribunal de Ética ── Rechazar una designación es una semana sin dirigir, y dos si repite en la temporada
const suspenderPartidos = (e) => {
  if (!e.suspension) return
  for (const p of e.designacion?.partidos || []) {
    const empieza = empiezaPartido(e, p)
    if (['pendiente', 'confirmado'].includes(p.estado) && empieza > e.min && empieza < e.suspension.hasta) p.estado = 'suspendido'
  }
}
// Devuelve las semanas de suspensión. Con una lesión está justificado: 0
export const rechazarPartido = (e, partido) => {
  if (e.lesion) {
    partido.estado = 'lesion'
    return 0
  }
  partido.estado = 'rechazado'
  e.temporada.rechazos = (e.temporada.rechazos || 0) + 1
  const semanas = e.temporada.rechazos > 1 ? 2 : 1
  e.suspension = { hasta: e.min + semanas * SEMANA, semanas }
  suspenderPartidos(e)
  aplicar(e, { confianza: -4, [parejaDeHoy(e)]: -8 })
  sentir(e, ['verguenza', 'Lo suspendió el Tribunal de Ética', 48, 3])
  return semanas
}
// Los datos de cualquiera, también de la pareja que es otra persona que juega: { nombre, persona }
export const personaDe = (e, clave) => clave === 'real' && e.real ? { nombre: e.real.nombre, persona: e.real.yo } : PERSONAS[clave] || PERSONAS.luz
// Acomoda la partida a lo que dice el back: id de su pareja o null => lo que hay que contarle, o ''
export const sincronizarPareja = (e, id, vecinos) => {
  if (!id) {
    if (e.pareja !== 'real') return ''
    e.pareja = e.parejaAntes
    return `${e.real.nombre} ya no es su pareja arbitral. Vuelve a dirigir con ${PERSONAS[e.pareja].nombre}, y puede elegir a otra persona desde el celular.`
  }
  const v = vecinos.find(x => x.id === id)
  if (!v) return ''
  const nueva = e.pareja !== 'real' || e.real?.id !== id
  if (e.pareja !== 'real') e.parejaAntes = e.pareja
  if (e.real?.id !== id || e.rel.real === undefined) e.rel.real = 50
  e.pareja = 'real'
  e.real = { id, nombre: v.yo.nombre, yo: v.yo }
  return nueva ? `${v.yo.nombre} (${v.arbitro}) es su nueva pareja arbitral. Dirigen juntos desde la próxima designación.` : ''
}
export const parejaDeHoy = (e) => e.designacion?.pareja || e.pareja

// Por cuánto multiplican sus rasgos: tipo = gana | baja | emo
export const porRasgos = (e, tipo, clave) => e.rasgos.reduce((k, r) => k * (RASGOS[r]?.[tipo]?.[clave] || 1), 1)

// ── Emociones ──
export const sentir = (e, emo) => {
  if (!emo) return
  const [clave, texto, horas, peso] = emo
  e.emos = [...e.emos.filter(m => m.texto !== texto), { emo: clave, texto, peso, hasta: e.min + horas * HORA }].slice(-12)
}

export const tienePareja = (con) => !!FAMILIAS[con]?.gente.some(f => f.pareja)
// Falta elegir con quién vive o, si vive en pareja, cómo es
export const faltaFamilia = (e) => !FAMILIAS[e.familia.con] || (tienePareja(e.familia.con) && !PAREJAS[e.familia.pareja])
export const conFamilia = (e) => !!FAMILIAS[e.familia.con]?.gente.length
// Todo lo que siente ahora: lo que le pasó y lo que le falta. [{ emo, texto, peso, horas|null }]
export const sentimientos = (e) => {
  const falta = (clave, emo, texto, fuerte) => e.nec[clave] < 25 ? [{ emo, texto: e.nec[clave] < 10 ? fuerte : texto, peso: e.nec[clave] < 10 ? 5 : 2, horas: null }] : []
  const cita = citasDe(e).find(c => !c.aviso)
  const horasCita = cita ? (cita.min - e.min) / HORA : 99
  return [
    ...e.emos.filter(m => m.hasta > e.min).map(m => ({ emo: m.emo, texto: m.texto, peso: m.peso * porRasgos(e, 'emo', m.emo), horas: Math.ceil((m.hasta - e.min) / HORA) })),
    ...falta('energia', 'cansancio', 'Tiene sueño', 'No da más de sueño'),
    ...falta('hambre', 'bronca', 'Tiene hambre', 'Está muriéndose de hambre'),
    ...falta('higiene', 'verguenza', 'Necesita una ducha', 'Huele muy mal'),
    ...falta('diversion', 'aburrimiento', 'Le falta diversión', 'Se aburre muchísimo'),
    ...falta('social', 'tristeza', 'Le falta compañía', 'Extraña a su gente'),
    ...(conFamilia(e) && e.familia.vinculo < 20 ? [{ emo: 'tristeza', texto: 'Pasa poco tiempo en casa', peso: 2, horas: null }] : []),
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
  else if (clave === 'familia') e.familia.vinculo = limitar(e.familia.vinculo + n)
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
  const hoy = ANIMOS[e.gente[quien]?.animo]?.rinde[idAccion] || 1
  const ef = Object.fromEntries(Object.entries(accion.ef).map(([clave, n]) => clave === 'con'
    ? [quien, n * tema * (tema > 0 ? rinde(emo, clave, true) * porRasgos(e, 'gana', 'con') * hoy : 1)]
    : [clave, n > 0 && clave !== 'monedas' ? n * rinde(emo, clave) * porRasgos(e, 'gana', clave) : n]))
  const monedas = monedasDe(idAccion)
  return monedas ? { ...ef, monedas } : ef
}
export const textoEfectos = (ef) => Object.entries(ef)
  .filter(([, n]) => Math.abs(n) >= 1)
  .map(([clave, n]) => {
    const signo = n > 0 ? '+' : '−'
    if (clave === 'monedas') return `${signo}${Math.round(Math.abs(n))} ${Math.round(Math.abs(n)) === 1 ? 'moneda' : 'monedas'}`
    return `${signo}${{ pareja: 'Tu pareja arbitral', todos: 'Todos los vínculos' }[clave] || nombreDe(clave)}`
  })
  .join(', ')

export const porQueNo = (e, idAccion, quien) => {
  const accion = ACCIONES[idAccion]
  if (accion.unaPorDia && e.diaPregunta === diaDe(e.min)) return 'Ya la respondió hoy'
  if ((accion.ef.monedas || 0) < 0 && e.monedas < -accion.ef.monedas) return 'No le alcanzan las monedas'
  if ((accion.ef.energia || 0) < -8 && e.nec.energia < 15) return 'No le da la energía'
  if (idAccion === 'dormir' && e.nec.energia > 85) return 'No tiene sueño'
  if (idAccion === 'trabajar') return 'Va en su horario, de lunes a viernes'
  if (e.lesion && [...ENTRENAR, 'penales', 'bailar'].includes(idAccion)) return 'Se está recuperando de la lesión'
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

// Anota que hizo algo: suma para los deseos de hoy y para lo que le marcó el observador. Devuelve los textos de lo que cumplió
export const contar = (e, idAccion, quien) => {
  e.veces[idAccion] = (e.veces[idAccion] || 0) + 1
  const cumplidos = []
  for (const d of e.deseos) {
    const deseo = DESEOS[d.n]
    if (d.hecho || !deseo?.acciones.includes(idAccion) || (d.quien && d.quien !== quien)) continue
    d.van++
    if (d.van < (deseo.n || 1)) continue
    d.hecho = true
    aplicar(e, { monedas: PREMIO_DESEO })
    sentir(e, ['alegria', 'Se dio un gusto', 6, 2])
    cumplidos.push(`Cumplió un deseo: ${textoDeseo(d).toLowerCase()}. +${PREMIO_DESEO} monedas`)
  }
  const dev = e.devolucion
  if (dev && dev.van < VECES_DEVOLUCION && DEVOLUCIONES[dev.tema].acciones.includes(idAccion)) {
    dev.van++
    if (dev.van === VECES_DEVOLUCION) cumplidos.push('Ya trabajó lo que le marcó el observador')
  }
  return cumplidos
}
export const textoDeseo = (d) => DESEOS[d.n].texto.replace('{quien}', PERSONAS[d.quien]?.nombre)

// Entrenar sin descansar, o sin energía, puede terminar en una lesión. Devuelve si se lesionó
export const DIAS_LESION = 3
export const entreno = (e, idAccion, azar = Math.random) => {
  if (!ENTRENAR.includes(idAccion)) return false
  e.carga++
  const riesgo = Math.max(0, e.carga - 3) * 0.18 + (e.nec.energia < 20 ? 0.2 : 0)
  if (azar() >= riesgo) return false
  e.lesion = { texto: elegirUno(LESIONES, azar), hasta: e.min + DIAS_LESION * DIA }
  e.carga = 0
  aplicar(e, { fisico: -6 })
  sentir(e, ['tristeza', `${e.lesion.texto} entrenando`, 24, 3])
  return true
}

// ── Cada día ── Los deseos, cómo anda cada compañero y las novedades que llegan al celular
export const textoMensaje = (m, texto) => texto.replace('{quien}', PERSONAS[m.quien].nombre).replace('{otro}', PERSONAS[m.otro]?.nombre).replace('{cat}', CATEGORIAS[m.cat])
export const sinContestar = (e) => e.mensajes.filter(m => m.respuesta === null).length
export const contestar = (e, m, i) => {
  const [, ef, emo] = NOVEDADES[m.n].respuestas[i]
  m.respuesta = i
  aplicar(e, Object.fromEntries(Object.entries(ef).map(([k, n]) => [m[k] || k, n])))
  if (emo) sentir(e, [emo[0], textoMensaje(m, emo[1]), emo[2], emo[3]])
}
export const empezarDia = (e, azar = Math.random) => {
  const dia = diaDe(e.min)
  const gente = Object.keys(PERSONAS)
  e.diaVida = dia
  e.carga = Math.max(0, e.carga - 1.2)

  const libres = DESEOS.map((_, n) => n)
  e.deseos = [0, 1, 2].map(() => {
    const [n] = libres.splice(Math.floor(azar() * libres.length), 1)
    return { n, quien: DESEOS[n].con ? elegirUno(gente, azar) : '', van: 0, hecho: false }
  })
  for (const quien of gente) e.gente[quien].animo = azar() < 0.5 ? 'bien' : elegirUno(Object.keys(ANIMOS), azar)

  // Lo que quedó sin contestar desde ayer se contesta solo, con la última opción
  for (const m of e.mensajes) if (m.respuesta === null && m.dia < dia) contestar(e, m, NOVEDADES[m.n].respuestas.length - 1)
  if (dia > 0 && azar() < 0.6) {
    const quien = elegirUno(gente, azar)
    const otro = elegirUno(gente.filter(g => g !== quien), azar)
    const suyo = e.gente[quien]
    const recientes = e.mensajes.slice(-5).map(m => m.n)
    const posibles = NOVEDADES.map((_, n) => n).filter(n => !recientes.includes(n) &&
      (NOVEDADES[n].pasa !== 'asciende' || suyo.cat < CATEGORIAS.length - 1) && (NOVEDADES[n].pasa !== 'lesion' || !(suyo.lesion > e.min)))
    const n = elegirUno(posibles, azar)
    if (NOVEDADES[n].pasa === 'asciende') suyo.cat++
    if (NOVEDADES[n].pasa === 'lesion') suyo.lesion = e.min + 5 * DIA
    e.mensajes = [...e.mensajes, { n, quien, otro, cat: suyo.cat, dia, respuesta: null }].slice(-12)
  }
  const cercanos = gente.filter(g => e.rel[g] >= 35 && !(e.gente[g].lesion > e.min))
  e.sorpresa = dia > 0 && cercanos.length && azar() < 0.25 ? { quien: elegirUno(cercanos, azar), hora: 17 + Math.floor(azar() * 3) } : null
}
export const estaLesionado = (e, quien) => e.gente[quien]?.lesion > e.min

// El próximo paso de su sueño. Si lo cumplió, lo cobra y lo devuelve
export const revisarSuenio = (e) => {
  const hito = SUENIOS[e.suenio]?.hitos[e.hitos]
  if (!hito?.cumple(e)) return null
  e.hitos++
  aplicar(e, { monedas: hito.premio, confianza: 6 })
  sentir(e, ['alegria', `Dio un paso hacia su sueño`, 24, 4])
  return hito
}

// Pasa el tiempo. Durmiendo todo baja más lento y la energía no baja
export const avanzar = (e, minutos, durmiendo = false) => {
  const dia = diaDe(e.min)
  e.min += minutos
  for (const n of NECESIDADES) {
    if (durmiendo && n.clave === 'energia') continue
    e.nec[n.clave] = limitar(e.nec[n.clave] - n.baja * minutos / HORA * (durmiendo ? 0.4 : 1) * porRasgos(e, 'baja', n.clave))
  }
  if (e.emos.some(m => m.hasta <= e.min)) e.emos = e.emos.filter(m => m.hasta > e.min)
  if (e.lesion && e.lesion.hasta <= e.min) e.lesion = null
  if (e.suspension && e.suspension.hasta <= e.min) e.suspension = null
  if (e.visita && e.visita.hasta <= e.min) e.visita = null
  if (diaDe(e.min) !== dia) {
    e.hab.fisico = limitar(e.hab.fisico - 1.5)
    e.hab.confianza = limitar(e.hab.confianza - 0.5)
    e.familia.vinculo = limitar(e.familia.vinculo - 3)
    for (const quien of Object.keys(e.rel)) e.rel[quien] = limitar(e.rel[quien] - 0.8)
  }
}

// ── El mundo ──
const enHorario = (horas, min) => !horas || (horaDe(min) >= horas[0] && horaDe(min) < horas[1])
export const estaAbierto = (e, lugar) => enHorario(LUGARES[lugar].horas, e.min)

// barrio: lo que llega del back, { vecinos: [{ id, arbitro, yo, estilo, cosas, puestos }], partidos: los que dirigieron los demás },
// y calle: cuál se está viendo (desde 0). Siempre queda por lo menos un terreno libre
const A_MEDIDA = { // lo que se suma con cada ampliación
  zonas: [[[11, 0, 4, 9, '#86cd68'], [11, 3, 4, 1, '#e8dcc0'], [11, 4, 1, 2, '#e8dcc0']], [[11, 9, 4, 3, '#86cd68'], [0, 9, 11, 3, '#9fb8d9']]],
  tabiques: [[['x', 11, 0, 4], ['x', 11, 6, 9]], [['y', 9, 0, 4], ['y', 9, 8, 11], ['x', 11, 9, 12]]]
}
const casaDeHogar = (base, hogar) => {
  const { ancho = base.ancho, largo = base.largo } = HOGARES[hogar] || {}
  const suma = (lista) => lista.slice(0, hogar).flat()
  return { ...base, ancho, largo, zonas: (c, p) => [...base.zonas(c, p), ...suma(A_MEDIDA.zonas)], tabiques: [...base.tabiques, ...suma(A_MEDIDA.tabiques)] }
}
const SIN_BARRIO = { vecinos: [], partidos: 0, calle: 0 }
export const CASAS_POR_CALLE = TRAMOS_POR_CALLE * TERRENOS.length
export const callesDe = ({ vecinos }) => Math.floor(vecinos.length / CASAS_POR_CALLE) + 1
export const calleDe = ({ vecinos }, id) => Math.max(0, Math.floor(vecinos.findIndex(v => v.id === id) / CASAS_POR_CALLE))
const tramosDe = ({ vecinos, calle = 0 }) => Math.min(TRAMOS_POR_CALLE, Math.floor(vecinos.length / TERRENOS.length) + 1 - calle * TRAMOS_POR_CALLE)
// El lugar con sus medidas de hoy: el barrio se alarga cuando se muda más gente, y la casa (de quien la habita: { hogar }) se amplía
export const lugarDe = (clave, barrio = SIN_BARRIO, habita = null) => {
  const lugar = LUGARES[clave]
  if (['casa', 'vecino'].includes(clave) && habita?.hogar) return casaDeHogar(lugar, habita.hogar)
  if (clave !== 'barrio') return lugar
  const ancho = lugar.ancho + tramosDe(barrio) * LARGO_TRAMO
  const nuevo = ancho - lugar.ancho
  return {
    ...lugar,
    ancho,
    zonas: () => {
      const [pasto, ...resto] = lugar.zonas()
      return [[0, 0, ancho, lugar.largo, pasto[4]], [18, 6, nuevo, 4, '#d9d3c7'], [18, 7, nuevo, 2, '#6b6f80'],
        ...Array.from({ length: nuevo / LARGO_TRAMO }, (_, i) => 18 + i * LARGO_TRAMO).flatMap(x => [[x, 0, 1, 6, '#e8dcc0'], [x, 10, 1, 6, '#e8dcc0'], [x + 1, 2, 7, 1, '#e8dcc0'], [x + 1, 12, 7, 1, '#e8dcc0']]), ...resto]
    },
    calle: [...lugar.calle, [[18, 8], [ancho, 8]]]
  }
}
// La casa por afuera crece con los muebles
const casaDe = ({ estilo, cosas, hogar }) => `${cosas.length >= 10 || hogar > 1 ? 'casona' : cosas.length >= 4 || hogar ? 'jardin' : 'casa'}-${ESTILOS_CASA[estilo] ? estilo : 'clasica'}`
const terrenosDe = (barrio) => Array.from({ length: tramosDe(barrio) * TERRENOS.length }, (_, i) => {
  const [[x, y], puerta] = TERRENOS[i % TERRENOS.length]
  const en = [x + LUGARES.barrio.ancho + Math.floor(i / TERRENOS.length) * LARGO_TRAMO, y]
  const v = barrio.vecinos[i + (barrio.calle || 0) * CASAS_POR_CALLE]
  return v
    ? [`vecino-${v.id}`, { en, puerta, modelo: casaDe(v), nombre: `Casa de ${v.yo.nombre}`, que: v.arbitro, rotulo: v.yo.nombre, va: 'vecino', de: v.id, fijo: true, acciones: ['entrar'] }]
    : [`terreno-${i}`, { en, modelo: 'terreno', nombre: 'Terreno libre', que: 'Acá se muda el próximo árbitro que empiece a jugar.', fijo: true, acciones: ['mirarBarrio'] }]
})
export const obrasDe = (e, barrio = SIN_BARRIO) => OBRAS.map(o => ({ ...o, faltan: Math.max(0, o.partidos - barrio.partidos - e.stats.partidos) }))

// Las cosas y personas que hay ahora: [{ id, x, y, w, d, alto, ...objeto }]. anfitrion: de quién es la casa que visita
export const objetosDe = (e, lugar, anfitrion = null, barrio = SIN_BARRIO) => {
  if (lugar === 'vecino') return enCasaDe(barrio.vecinos.find(v => v.id === anfitrion))
  const lista = Object.entries(OBJETOS)
    .filter(([id, o]) => o.lugar === lugar && (!o.cosa || e.cosas.includes(id)) && (o.hogar || 0) <= e.hogar && (!o.visita || e.visita?.quien === o.quien) &&
      (!o.anfitrion || o.quien === anfitrion) && enHorario(o.horas, e.min))
  if (lugar === 'visita' && anfitrion) {
    const { cosa } = PERSONAS[anfitrion].casa
    lista.push(['cosaVisita', { ...OBJETOS[cosa], en: MODELOS[cosa].w > 1 ? [1, 0] : [6, 3] }])
  }
  if (lugar === 'barrio') {
    lista.push(...terrenosDe(barrio), ...obrasDe(e, barrio).map(o => [o.clave, o.faltan
      ? { en: o.en, modelo: 'obra', nombre: `En obra: ${o.nombre.toLowerCase()}`, que: o.faltan === 1 ? 'Falta un partido, de cualquiera del barrio.' : `Faltan ${o.faltan} partidos, sumando los de todo el barrio.`, fijo: true, acciones: ['mirarBarrio'] }
      : { ...o, modelo: o.clave, que: 'Se hizo con los partidos de todo el barrio.', fijo: true }]))
  }
  const cosas = ubicar(lista, lugar === 'casa' ? e.puestos : {}, e)
  return lugar === 'casa' ? [...cosas, ...familiaresDe(e, cosas)] : cosas
}
const LIBRES = [[8, 7], [7, 5], [6, 5], [5, 5], [6, 7], [6, 8], [7, 4], [5, 4], [9, 7], [10, 7]]
const baldosaLibre = (muebles, lugares = LIBRES) => {
  const ocupadas = muebles.filter(m => !m.plano).flatMap(baldosasDe).map(String)
  return lugares.find(b => !ocupadas.includes(String(b)))
}
// Quienes viven con el personaje y a esta hora están en casa
const familiaresDe = (e, muebles) => {
  const lista = []
  for (const f of FAMILIAS[e.familia.con]?.gente || []) {
    const lugar = f.horas.some(h => enHorario(h, e.min)) && baldosaLibre([...muebles, ...lista], [[5, 5], [8, 4], [7, 5], [9, 4], [5, 4], [9, 7], [6, 8], [8, 7]])
    if (lugar) lista.push({ ...f, persona: (f.pareja && PAREJAS[e.familia.pareja]?.persona) || f.persona, id: `fam-${f.nombre}`, x: lugar[0], y: lugar[1], w: 1, d: 1, alto: 62, blando: true, fijo: true })
  }
  return lista
}
const ubicar = (lista, puestos, e) => lista.map(([id, o]) => {
  const [x, y] = puestos[id] || o.en
  const { w, d, alto, plano, apoyo } = MODELOS[o.modelo] || { w: 1, d: 1, alto: 62 }
  return { ...o, id, x, y, w, d, alto, plano, apoyo, modelo: id === 'miCasa' ? casaDe(e) : o.modelo }
})
// La casa de otro árbitro, con su gente adentro: se mira y se usa algo, pero no se cambia nada
const enCasaDe = (v) => {
  if (!v) return []
  const muebles = ubicar(Object.entries(OBJETOS)
    .filter(([id, o]) => o.lugar === 'casa' && !o.quien && (!o.cosa || v.cosas.includes(id)) && (o.hogar || 0) <= (v.hogar || 0))
    .map(([id, o]) => [id, { ...o, fijo: true, acciones: ['curiosear', ...o.acciones.filter(a => DE_VISITA.includes(a))] }]), v.puestos)
  const [ex, ey] = LUGARES.casa.entrada
  const libre = baldosaLibre(muebles) || [ex + 1, ey]
  return [...muebles, { id: 'vecino', persona: v.yo, nombre: v.yo.nombre, que: v.arbitro, x: libre[0], y: libre[1], w: 1, d: 1, alto: 62, fijo: true, acciones: ['saludarVecino'] }]
}
export const escenaDe = (e, lugar, anfitrion = null, barrio = SIN_BARRIO) => {
  const { ancho, largo, tabiques = [] } = lugarDe(lugar, barrio, lugar === 'vecino' ? barrio.vecinos.find(v => v.id === anfitrion) : e)
  return { ancho, largo, tabiques, muebles: objetosDe(e, lugar, anfitrion, barrio) }
}
export const coloresDe = (e) => ESTILOS_CASA[e.estilo] || ESTILOS_CASA.clasica

// La baldosa del barrio desde donde se entra a un lugar
export const puertaDe = (lugar, de, barrio = SIN_BARRIO) => {
  const { en, puerta } = [...Object.values(OBJETOS), ...terrenosDe(barrio).map(t => t[1])].find(o => o.va === lugar && (!de || o.de === de)) || { en: LUGARES.barrio.entrada, puerta: [0, 0] }
  return [en[0] + puerta[0], en[1] + puerta[1]]
}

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
export const nombresFamilia = (e) => FAMILIAS[e.familia.con].gente.map(f => f.nombre).join(' y ')
// Cómo llega: { velocidad, ayuda, salva, pareja, motivos: [[bien, texto]] }
export const preparacion = (e, partido = null) => {
  const emo = emocionActual(e)
  const pareja = parejaDeHoy(e)
  const { nombre } = personaDe(e, pareja)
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
  const historia = HISTORIAS[partido?.historia]
  if (historia?.velocidad) {
    velocidad += historia.velocidad
    motivos.push([historia.velocidad < 0, historia.velocidad < 0 ? 'Partido tranquilo: las jugadas van más lentas.' : 'No es un partido más: todo pasa más rápido.'])
  }
  const trato = e.tecnicos[partido?.tecnico] || 0
  if (trato) {
    velocidad -= trato * 0.02
    motivos.push([trato > 0, recuerdoDe(e, partido.tecnico)])
  }
  if (partido && vaLaFamilia(e, partido)) {
    velocidad -= 0.05
    motivos.push([true, `${nombresFamilia(e)} en la tribuna: dirige con más calma.`])
  }
  if (e.devolucion?.van >= VECES_DEVOLUCION) motivos.push([true, 'Trabajó lo que le marcó el observador: suma un punto si hoy hay observación.'])
  return { velocidad: Math.max(0.85, velocidad), ayuda, salva, pareja: nombre, motivos }
}

// Una pregunta fallada queda para repasar hasta que la responda bien
export const anotarPregunta = (e, id, bien) => {
  e.falladas = e.falladas.filter(x => x !== id)
  if (!bien) e.falladas = [...e.falladas, id].slice(-60)
}
export const anotarJugada = (e, tipo, bien) => {
  e.stats.jugadas[tipo][0]++
  if (!bien) e.stats.jugadas[tipo][1]++
}

const animoDespues = (e, parte) => sentir(e, parte >= 0.8 ? ['alegria', 'Dirigió un partidazo', 14, 4] : parte >= 0.6 ? ['seguridad', 'Dirigió bien', 10, 2] : ['tristeza', 'No le salió el partido', 10, 3])

// actitud: lo que hizo entre jugada y jugada (negativa = se enganchó). fallas: { tipo de jugada: cuántas }. trato: cómo manejó al técnico. Devuelve { monedas, observacion|null }
export const cerrarPartido = (e, cita, bien, puntos, actitud = 0, fallas = {}, trato = 0) => {
  const { historia, tecnico } = cita.partido || {}
  const fueLaFamilia = vaLaFamilia(e, cita.partido)
  const pareja = parejaDeHoy(e)
  pasarCita(e, cita)
  e.temporada.partidos[0] += bien
  e.temporada.partidos[1] += JUGADAS_POR_PARTIDO
  e.stats.partidos++
  const observacion = cita.partido?.observador ? limitar(Math.round(3 + bien * 7 / JUGADAS_POR_PARTIDO + actitud * 0.5) + (e.devolucion?.van >= VECES_DEVOLUCION ? 1 : 0), 1, 10) : null
  if (observacion) {
    e.temporada.observaciones.push(observacion)
    const [peor] = Object.entries(fallas).sort((a, b) => b[1] - a[1])
    e.devolucion = { tema: actitud < 0 ? 'manejo' : peor?.[0] || 'seguir', van: 0 }
  }
  const parte = bien / JUGADAS_POR_PARTIDO
  const monedas = Math.round((puntos / 12 + 30 + 12 * e.cat) * (HISTORIAS[historia]?.paga || 1))
  if (tecnico) e.tecnicos[tecnico] = limitar((e.tecnicos[tecnico] || 0) + trato + (parte >= 0.8 ? 1 : parte < 0.5 ? -1 : 0), -3, 3)
  if (fueLaFamilia) {
    aplicar(e, { familia: 8 })
    sentir(e, ['alegria', 'Su familia estuvo en la tribuna', 12, 3])
  }
  aplicar(e, { monedas, confianza: parte >= 0.8 ? 7 : parte >= 0.6 ? 3 : -5, energia: -20, higiene: -35, social: 15, fisico: 2, [pareja]: parte >= 0.6 ? 5 : -1 })
  e.min += 2 * HORA
  animoDespues(e, parte)
  return { monedas, observacion }
}

// Con una lesión no se dirige ni se rinde la física: no cuenta como falta
export const frenaLaLesion = (e, cita) => !!e.lesion && ['partido', 'fisico'].includes(cita.tipo)
// Con una suspensión no se dirige: tampoco se viaja a un torneo
export const frenaElTribunal = (e, cita) => !!e.suspension && ['partido', 'torneo'].includes(cita.tipo)
export const perderPorTribunal = (e, cita) => {
  pasarCita(e, cita)
  if (cita.tipo === 'torneo') e.torneo = null
}
export const justificar = (e, cita) => {
  pasarCita(e, cita)
  if (cita.tipo === 'fisico') e.temporada.exento = true
  else {
    const partido = e.designacion?.partidos.find(p => p.clave === cita.partido?.clave)
    if (partido) partido.estado = 'lesion'
  }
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
    { clave: 'fisico', nombre: 'Físico', nota: t.fisico ?? (t.exento ? null : 1), detalle: t.fisico ? 'Rendido' : t.exento ? 'Con lesión: no cuenta' : 'Sin rendir' },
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
export const destinoDe = (torneo, azar = Math.random) => elegirUno(DESTINOS[torneo], azar)
// viaje: { ciudad, recuerdo }
export const cerrarTorneo = (e, cita, bien, jugadas, viaje = null) => {
  const torneo = e.torneo
  const parte = bien / jugadas
  pasarCita(e, cita)
  e.torneo = null
  e.medallas.push({ torneo, bien: Math.round(parte * 100), ciudad: viaje?.ciudad })
  if (viaje?.recuerdo) e.recuerdos.push({ ciudad: viaje.ciudad, texto: viaje.recuerdo })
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
  if (clave === 'kinesiologia' && !e.lesion) return 'Solo con una lesión'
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
  if (clave === 'kinesiologia' && e.lesion) e.lesion = e.lesion.hasta - DIA > e.min ? { ...e.lesion, hasta: e.lesion.hasta - DIA } : null
}
export const regalar = (e, quien) => aplicar(e, { monedas: -REGALO.precio, [quien]: REGALO.vinculo })

// Pregunta del día o de examen: bien solo si marcó todas las correctas y ninguna otra
export const estaBien = (pregunta, elegidas) => pregunta.opciones.every(o => !!o.es_correcta === elegidas.includes(o.id))
