import { normalizarTexto } from '@/utils/texto'
import { claveFecha, parsearFecha, etiquetaDia, faltaConfirmar, estaConfirmado } from '@/components/panel-admin/designaciones/carga-partidos/ayudasPartido'

// Designaciones de mi grupo (coordinadores): solo lectura. Los partidos llegan ya filtrados por el back.
// p.del_grupo: { idPersona: idGrupo } con las personas del partido que son de los grupos que coordina
const LUGARES = [
  { lugar: 1, id: 'id_arb1', nombre: 'arbitro_1', funcion: 'Árbitro 1' },
  { lugar: 2, id: 'id_arb2', nombre: 'arbitro_2', funcion: 'Árbitro 2' },
  { lugar: 'observador', id: 'id_observador', nombre: 'observador', funcion: 'Observador' },
  { lugar: 'delegado', id: 'id_delegado', nombre: 'delegado', funcion: 'Del. técnico' },
  { lugar: 'delegado_2', id: 'id_delegado_2', nombre: 'delegado_2', funcion: '2° del. técnico' },
  { lugar: 'planillero', id: 'id_planillero', nombre: 'planillero', funcion: 'Planillero' },
  { lugar: 'cronometrista', id: 'id_cronometrista', nombre: 'cronometrista', funcion: 'Cronometrista' }
]

// Personas designadas en el partido. idGrupo: solo si es de un grupo que coordina
export const personasDe = (p) => LUGARES
  .filter(l => p[l.nombre])
  .map(l => ({ lugar: l.lugar, funcion: l.funcion, nombre: p[l.nombre], id: Number(p[l.id]) || null, idGrupo: p.del_grupo?.[p[l.id]] || null }))

export const nombreGrupo = (g) => [g.nombre, g.subgrupo].filter(Boolean).join(' ')

// filtros: { busqueda, grupo (id o ''), persona (id o ''), confirmacion ('' | 'sin_confirmar' | 'confirmado') }
export const filtrarPartidos = (partidos, filtros) => {
  const busqueda = normalizarTexto(filtros.busqueda)
  return partidos.filter(p => {
    const delGrupo = personasDe(p).filter(x => x.idGrupo)
    if (filtros.grupo && !delGrupo.some(x => x.idGrupo === Number(filtros.grupo))) return false
    if (filtros.persona && !delGrupo.some(x => x.id === Number(filtros.persona))) return false
    if (filtros.confirmacion === 'sin_confirmar' && !faltaConfirmar(p)) return false
    if (filtros.confirmacion === 'confirmado' && !estaConfirmado(p)) return false
    if (!busqueda) return true
    return normalizarTexto([p.cancha, p.local, p.visitante, p.categoria_division, ...personasDe(p).map(x => x.nombre)].join(' ')).includes(busqueda)
  })
}

// Personas del grupo con partidos en la semana, con cuántos tiene cada una
export const resumenPersonas = (partidos, idGrupo = '') => {
  const mapa = new Map()
  partidos.forEach(p => {
    const vistas = new Set()
    personasDe(p).forEach(x => {
      if (!x.idGrupo || vistas.has(x.id) || (idGrupo && x.idGrupo !== Number(idGrupo))) return
      vistas.add(x.id)
      const fila = mapa.get(x.id) || { id: x.id, nombre: x.nombre, cantidad: 0 }
      fila.cantidad++
      mapa.set(x.id, fila)
    })
  })
  return [...mapa.values()].sort((a, b) => a.nombre.localeCompare(b.nombre))
}

export const pestanasDias = (partidos) => {
  const mapa = {}
  partidos.forEach(p => { mapa[claveFecha(p)] = (mapa[claveFecha(p)] || 0) + 1 })
  return Object.keys(mapa).sort((a, b) => parsearFecha(a) - parsearFecha(b))
    .map(f => ({ clave: f, etiqueta: etiquetaDia(f), cantidad: mapa[f] }))
}

export const agruparPorCancha = (partidos) => {
  const mapa = {}
  partidos.forEach(p => { (mapa[String(p.cancha || 'SIN CANCHA').trim()] ??= []).push(p) })
  return Object.keys(mapa).sort((a, b) => a.localeCompare(b)).map(nombre => {
    const lista = mapa[nombre].sort((a, b) => String(a.horario || '').localeCompare(String(b.horario || '')))
    const direccion = [lista[0].cj_domicilio, lista[0].cj_localidad].filter(Boolean).join(', ').trim()
    return {
      nombre,
      partidos: lista,
      linkMapa: direccion ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(direccion)}` : null
    }
  })
}
