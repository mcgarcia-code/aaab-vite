// Prode del Mundial 2027. Las fechas llegan como texto "aaaa-mm-dd hh:mm:ss" en hora de Argentina y se muestran tal cual:
// así se ve la hora argentina aunque el celular tenga otra zona horaria.
import { ref, computed, onUnmounted } from 'vue'

export const EQUIPOS = {
  ALG: 'Argelia', ANG: 'Angola', ARG: 'Argentina', BHR: 'Baréin', BRA: 'Brasil', CHI: 'Chile', CPV: 'Cabo Verde', CRO: 'Croacia',
  DEN: 'Dinamarca', EGY: 'Egipto', ESP: 'España', FRA: 'Francia', FRO: 'Islas Feroe', GER: 'Alemania', GRE: 'Grecia', ISL: 'Islandia',
  ITA: 'Italia', JPN: 'Japón', KSA: 'Arabia Saudita', KUW: 'Kuwait', MKD: 'Macedonia del Norte', NOR: 'Noruega', POL: 'Polonia', POR: 'Portugal',
  QAT: 'Catar', SLO: 'Eslovenia', SRB: 'Serbia', SWE: 'Suecia', TUN: 'Túnez', TUR: 'Turquía', URU: 'Uruguay', USA: 'Estados Unidos'
}
export const equiposOrdenados = Object.entries(EQUIPOS).map(([codigo, nombre]) => ({ codigo, nombre })).sort((a, b) => a.nombre.localeCompare(b.nombre, 'es'))

const ROMANOS = ['', 'I', 'II', 'III', 'IV']
const PARTIDOS = { QF1: 'cuartos 1', QF2: 'cuartos 2', QF3: 'cuartos 3', QF4: 'cuartos 4', SF1: 'semifinal 1', SF2: 'semifinal 2', PM1: '5 al 8 (1)', PM2: '5 al 8 (2)' }

// Un equipo, o el lugar que todavía no se conoce: '1A' → "1.º grupo A", 'GQF1' → "Ganador cuartos 1"
export const nombreLugar = (lugar) => {
  if (EQUIPOS[lugar]) return EQUIPOS[lugar]
  const puesto = /^([1-4])([A-H]|[MP][1-4])$/.exec(lugar || '')
  if (puesto) {
    const [, numero, grupo] = puesto
    if (grupo[0] === 'M' && grupo[1]) return `${numero}.º principal ${ROMANOS[grupo[1]]}`
    if (grupo[0] === 'P' && grupo[1]) return `${numero}.º Presidente ${ROMANOS[grupo[1]]}`
    return `${numero}.º grupo ${grupo}`
  }
  const partido = PARTIDOS[String(lugar || '').slice(1)]
  return partido ? `${lugar[0] === 'G' ? 'Ganador' : 'Perdedor'} ${partido}` : 'A definir'
}

export const nombreGrupo = (grupo) => {
  if (/^M\d$/.test(grupo)) return `Ronda principal · Grupo ${ROMANOS[grupo[1]]}`
  if (/^P\d$/.test(grupo)) return `Copa Presidente · Grupo ${ROMANOS[grupo[1]]}`
  return `Grupo ${grupo}`
}

export const nombreFase = (p) => {
  if (p.fase === 'puestos') return `Puestos ${p.grupo}`
  return { cuartos: 'Cuartos de final', semis: 'Semifinal', final: 'Final' }[p.fase] || nombreGrupo(p.grupo)
}

const DIAS = ['Dom', 'Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb']
export const diaDe = (fecha) => fecha.slice(0, 10)
export const horaDe = (fecha) => fecha.slice(11, 16)
export const nombreDia = (dia) => {
  const [anio, mes, numero] = dia.split('-').map(Number)
  return `${DIAS[new Date(anio, mes - 1, numero).getDay()]} ${numero}/${mes}`
}

// El estado que manda el servidor se actualiza solo cuando llega la hora del partido
export const estadoActual = (p, ahora) => (p.estado === 'abierto' && p.inicio <= ahora ? 'jugando' : p.estado)

// Días con partidos; se abre en el de hoy o, si hoy no hay, en el próximo (o el último, si ya terminó)
export const diasDe = (partidos) => [...new Set(partidos.map(p => diaDe(p.inicio)))].sort()
export const diaInicial = (dias, ahora) => dias.find(d => d >= diaDe(ahora)) || dias.at(-1) || ''

export const sumarSegundos = (fecha, segundos) => {
  const [anio, mes, dia, hora, minuto, segundo] = fecha.split(/[- :]/).map(Number)
  return new Date(Date.UTC(anio, mes - 1, dia, hora, minuto, segundo) + segundos * 1000).toISOString().slice(0, 19).replace('T', ' ')
}

// La hora del servidor, que sigue corriendo en la pantalla (no se usa el reloj del celular: puede estar mal)
export function useHoraServidor() {
  const base = ref('')
  const transcurridos = ref(0)
  let desde = 0
  const sincronizar = (ahora) => {
    base.value = ahora
    desde = performance.now()
    transcurridos.value = 0
  }
  const reloj = setInterval(() => { transcurridos.value = Math.floor((performance.now() - desde) / 1000) }, 5000)
  onUnmounted(() => clearInterval(reloj))
  const ahora = computed(() => (base.value ? sumarSegundos(base.value, transcurridos.value) : ''))
  return { ahora, sincronizar }
}

// Mismos puntos que Prode::puntos en el back (para los ejemplos de las reglas)
export const puntosDe = (pronostico, resultado, config) => {
  const dif = pronostico[0] - pronostico[1]
  const real = resultado[0] - resultado[1]
  if (Math.sign(dif) !== Math.sign(real)) return 0
  return config.puntos_ganador
    + (Math.abs(dif - real) <= config.margen_diferencia ? config.puntos_diferencia : 0)
    + (pronostico[0] === resultado[0] && pronostico[1] === resultado[1] ? config.puntos_exacto : 0)
}

// Orden sugerido de un grupo según los resultados cargados: puntos, diferencia y goles a favor.
// Es una ayuda: el desempate oficial mira primero el partido entre los que igualaron.
export const ordenSugerido = (equipos, partidos) => {
  const datos = Object.fromEntries(equipos.map(e => [e, { puntos: 0, dif: 0, goles: 0 }]))
  partidos.forEach(p => {
    if (p.estado !== 'terminado' || !datos[p.local] || !datos[p.visitante]) return
    const dif = p.goles_local - p.goles_visitante
    ;[[p.local, dif, p.goles_local], [p.visitante, -dif, p.goles_visitante]].forEach(([equipo, d, goles]) => {
      datos[equipo].puntos += d > 0 ? 2 : d === 0 ? 1 : 0
      datos[equipo].dif += d
      datos[equipo].goles += goles
    })
  })
  const orden = [...equipos].sort((a, b) => datos[b].puntos - datos[a].puntos || datos[b].dif - datos[a].dif || datos[b].goles - datos[a].goles)
  const hayEmpate = orden.some((e, i) => i && datos[e].puntos === datos[orden[i - 1]].puntos)
  return { orden, hayEmpate, datos }
}

// Un número de goles escrito en una casilla: entero de 0 a 99, o null
export const golesValidos = (valor) => {
  const texto = String(valor ?? '').trim()
  return /^\d{1,2}$/.test(texto) ? Number(texto) : null
}

// La tabla separada por el grupo de cada árbitro, con el puesto dentro del grupo (quienes empatan comparten puesto).
// filas: la tabla general, ya ordenada. Primero va el grupo propio y después por nombre
export const tablaPorGrupos = (filas) => {
  const grupos = new Map()
  filas.forEach(f => {
    const nombre = f.grupo || 'Sin grupo'
    if (!grupos.has(nombre)) grupos.set(nombre, [])
    const lista = grupos.get(nombre)
    const anterior = lista.at(-1)
    lista.push({ ...f, puestoGrupo: anterior?.puesto === f.puesto ? anterior.puestoGrupo : lista.length + 1 })
  })
  return [...grupos].map(([nombre, lista]) => ({ nombre, filas: lista, propio: lista.some(f => f.yo) }))
    .sort((a, b) => b.propio - a.propio || (a.nombre === 'Sin grupo') - (b.nombre === 'Sin grupo') || a.nombre.localeCompare(b.nombre, 'es', { numeric: true }))
}
