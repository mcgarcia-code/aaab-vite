import { reactive } from 'vue'
import { DEVOLUCIONES, HISTORIAS, MOMENTOS, TECNICOS } from './datos'
import { CASOS, SANCIONES } from './preguntasPartido'

// Mi carrera de árbitro: los textos y las respuestas que se pueden cambiar desde el panel admin.
// Lo original está en datos.js, jugadas.js y preguntasPartido.js; el back guarda solo lo modificado: [{ clave, datos }]
// Claves: dev:<tema>, sit:<situación>, san:<caso>, jug:<tipo>-<mal|ok>-<variante>. Las que agrega el admin empiezan con "nueva-"
const SITUACIONES = {
  ...Object.fromEntries(MOMENTOS.map((m, i) => [`general-${i}`, { ...m, de: '' }])),
  ...Object.fromEntries(Object.entries(HISTORIAS).filter(([, h]) => h.momento).map(([k, h]) => [`historia-${k}`, { ...h.momento, de: h.nombre }])),
  ...Object.fromEntries(Object.entries(TECNICOS).map(([k, t]) => [`tecnico-${k}`, { ...t.momento, de: `Técnico ${t.nombre}` }]))
}
const copiar = (x) => JSON.parse(JSON.stringify(x))
// Opciones como objetos: { texto, ritmo, actitud, paso, extra }. ritmo: por cuánto cambia la velocidad del partido
const abrir = (s) => ({ texto: s.texto, de: s.de, usar: true, opciones: s.opciones.map(([texto, ritmo, actitud, paso, extra]) => ({ texto, ritmo, actitud, paso, extra: extra || {} })) })
export const original = {
  dev: Object.fromEntries(Object.entries(DEVOLUCIONES).map(([k, d]) => [k, { texto: d.texto, tarea: d.tarea }])),
  sit: Object.fromEntries(Object.entries(SITUACIONES).map(([k, s]) => [k, abrir(s)])),
  san: Object.fromEntries(Object.entries(CASOS).map(([k, c]) => [k, { ...c, usar: true }])),
  jug: {}
}
export const contenido = reactive({ ...copiar(original), cambiadas: [] })

const RITMOS = { '-1': 1.12, 0: 1.03, 1: 0.95 }
// En la asociación se dice gestoforma: también en los textos que se guardaron con "seña". No toca señal ni enseña
const conGestoforma = (t) => t.replace(/(^|[^\p{L}])(s)eña(s?)(?!\p{L})/giu, (_, antes, s, plural) => `${antes}${s === 'S' ? 'G' : 'g'}estoforma${plural}`)
const texto = (v, sino = '') => typeof v === 'string' && v.trim() ? conGestoforma(v.trim()) : sino
// Si cambió lo que suma o resta, cambian con eso el ritmo del partido y cómo queda el técnico
const opcionFinal = (o, antes, conTecnico) => {
  const actitud = [-1, 0, 1].includes(o?.actitud) ? o.actitud : 0
  const igual = antes?.actitud === actitud
  const sancion = Object.fromEntries(Object.entries(antes?.extra || {}).filter(([k]) => k !== 'trato'))
  return { texto: texto(o?.texto), paso: texto(o?.paso), actitud, ritmo: igual ? antes.ritmo : RITMOS[actitud], extra: igual ? antes.extra : conTecnico && actitud ? { ...sancion, trato: actitud } : sancion }
}
const armar = {
  dev: (d, antes) => antes && { texto: texto(d.texto, antes.texto), tarea: texto(d.tarea, antes.tarea) },
  sit: (d, antes, id) => {
    if (!antes && !id.startsWith('nueva-')) return null // era una del juego que ya no está
    const opciones = (Array.isArray(d.opciones) ? d.opciones : []).map((o, i) => opcionFinal(o, antes?.opciones[i], id.startsWith('tecnico-'))).filter(o => o.texto)
    return texto(d.texto) && opciones.length > 1 ? { texto: texto(d.texto), de: antes?.de || '', usar: d.usar !== false, opciones } : antes
  },
  san: (d, antes) => {
    const tipo = antes?.tipo || d.tipo
    return texto(d.texto) && SANCIONES[d.correcta] && ['siete', 'ventaja', 'cambio'].includes(tipo) ? { tipo, texto: texto(d.texto), correcta: d.correcta, porque: texto(d.porque), usar: d.usar !== false } : antes
  },
  jug: (d) => texto(d.txt) && { tit: texto(d.tit), txt: texto(d.txt) }
}
export const aplicarContenido = (filas) => {
  const nuevo = { ...copiar(original), cambiadas: [] }
  for (const { clave, datos } of Array.isArray(filas) ? filas : []) {
    const [clase, id] = String(clave).split(':')
    if (!armar[clase] || !id || !datos || typeof datos !== 'object') continue
    const final = armar[clase](datos, original[clase][id], id)
    if (!final) continue
    nuevo[clase][id] = final
    nuevo.cambiadas.push(clave)
  }
  Object.assign(contenido, nuevo)
}

export const claveJugada = (j) => `${j.tipo}-${j.mal ? 'mal' : 'ok'}-${j.variante || 'unica'}`
// Cómo se explica la jugada: lo que escribió el admin o lo original
export const cartelDe = (j) => {
  const c = contenido.jug[claveJugada(j)]
  return { tit: c?.tit || j.tit, txt: c?.txt || j.txt }
}
const enUso = (s) => s?.usar ? [s] : []
export const situacionesDe = (historia, tecnico) => ({
  generales: Object.values(contenido.sit).filter(s => !s.de && s.usar),
  propias: [...enUso(contenido.sit[`historia-${historia}`]), ...enUso(contenido.sit[`tecnico-${tecnico}`])]
})
export const preguntaDeSancion = (tipo) => {
  const casos = Object.values(contenido.san).filter(c => c.tipo === tipo && c.usar)
  if (!casos.length) return null
  const c = casos[Math.floor(Math.random() * casos.length)]
  return { clase: 'sancion', texto: `${c.texto} ¿Qué sanción corresponde?`, opciones: Object.keys(SANCIONES), correcta: c.correcta, porque: c.porque }
}
