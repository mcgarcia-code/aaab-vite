// Propuesta automática de árbitros para las sedes de mini que están sin nadie: una persona por sede.
// datos: lo que devuelve designaciones_mini/obtenerDatosPropuestaMini
import { normalizarTexto } from '@/utils/texto'
import { fechaArg } from '@/utils/fechas'

export const sedesVacias = (sedes) => sedes.filter(s => !s.suspendida && !s.arbitros.some(a => a.rechazo === null))

export const gruposDe = (arbitros) => [...new Set(arbitros.map(a => a.grupo).filter(Boolean))].sort((a, b) => a.localeCompare(b, 'es', { numeric: true }))

// A mini suelen ir los del grupo 4 ("Grupo 4", "4"). Si no existe, todos
export const grupoHabitual = (grupos) => grupos.find(g => /(^|\D)0*4$/.test(normalizarTexto(g))) || ''

// Quiénes pueden ir a esa sede, en el orden en que conviene elegirlos: menos partidos ese día, menos en el mes,
// y quien hace más que no va a un mini (primero quien nunca fue). Si empatan, por apellido
export const candidatosDe = (idSede, arbitros, datos, grupo = '') => {
  const sede = datos.sedes.find(s => s.id === idSede)
  if (!sede) return []
  const descartados = new Set(sede.descartados)
  const valor = (a) => [datos.delDia[a.id] || 0, datos.enElMes[a.id] || 0]
  return arbitros
    .filter(a => !descartados.has(Number(a.id)) && (!grupo || a.grupo === grupo))
    .sort((a, b) => {
      const [diaA, mesA] = valor(a)
      const [diaB, mesB] = valor(b)
      return diaA - diaB || mesA - mesB ||
        (datos.ultimoMini[a.id] || '').localeCompare(datos.ultimoMini[b.id] || '') ||
        `${a.apellido} ${a.nombre}`.localeCompare(`${b.apellido} ${b.nombre}`, 'es')
    })
}

// { idSede: idArbitro } — nadie va a dos sedes. Empieza por la sede con menos opciones, y si a una no le queda nadie
// libre busca correr a otra persona de lugar: una sede queda vacía solo si no hay forma de cubrirla
export const proponer = (idsSedes, arbitros, datos, grupo = '') => {
  const candidatos = new Map(idsSedes.map(id => [id, candidatosDe(id, arbitros, datos, grupo).map(a => Number(a.id))]))
  const sedeDe = new Map() // idArbitro → idSede
  const ubicar = (idSede, vistos) => {
    const lista = candidatos.get(idSede)
    const libre = lista.find(id => !sedeDe.has(id))
    if (libre !== undefined) { sedeDe.set(libre, idSede); return true }
    for (const id of lista) {
      if (vistos.has(id)) continue
      vistos.add(id)
      if (ubicar(sedeDe.get(id), vistos)) { sedeDe.set(id, idSede); return true }
    }
    return false
  }
  ;[...idsSedes].sort((a, b) => candidatos.get(a).length - candidatos.get(b).length).forEach(id => ubicar(id, new Set()))
  return Object.fromEntries([...sedeDe].map(([idArbitro, idSede]) => [idSede, idArbitro]))
}

// "sin partidos ese día · 2 en el mes · último mini 05/12/2026"
export const motivoPropuesta = (id, datos) => {
  const dia = datos.delDia[id] || 0
  const mes = datos.enElMes[id] || 0
  const ultimo = datos.ultimoMini[id]
  return [
    dia ? `${dia} ${dia === 1 ? 'partido' : 'partidos'} ese día` : 'sin partidos ese día',
    `${mes} en el mes`,
    ultimo ? `último mini ${fechaArg(ultimo)}` : 'todavía no fue a mini'
  ].join(' · ')
}
