// Orden de mérito de los coordinadores: datos del grupo, órdenes automáticos (notas y
// disponibilidad), ajuste a mano con flechas, vista por parejas y guardado.
import { ref, computed } from 'vue'
import { api } from '@/api/api'
import { fechaArg } from '@/utils/fechas'
import { nombreArbitro, anioActual, resumenObservaciones, compararNivel, completarOrden, armarUnidades } from '@/utils/ordenMerito'

export { nombreArbitro, anioActual, resumenObservaciones }

export const PESTANAS_MERITO = [
  { clave: 'nivel', etiqueta: 'Nivel', icono: 'bi-bar-chart-steps' },
  { clave: 'notas', etiqueta: 'Notas', icono: 'bi-clipboard-check' },
  { clave: 'disponibilidad', etiqueta: 'Disponibilidad', icono: 'bi-clock' }
]

const VERDE = 'bg-success-subtle text-success-emphasis border-success-subtle'
const AZUL = 'bg-primary-subtle text-primary-emphasis border-primary-subtle'
const AMBAR = 'bg-warning-subtle text-warning-emphasis border-warning-subtle'
const ROJO = 'bg-danger-subtle text-danger-emphasis border-danger-subtle'
const GRIS = 'bg-secondary-subtle text-secondary-emphasis border-secondary-subtle'

export const TRAMOS_NOTAS = [
  { texto: 'Todo aprobado', clase: VERDE },
  { texto: 'Aprobó teórico', clase: AZUL },
  { texto: 'Aprobó físico', clase: AMBAR },
  { texto: 'Desaprobó ambos', clase: ROJO },
  { texto: 'Sin nota / ausente', clase: GRIS }
]

export const TRAMOS_DISPONIBILIDAD = [
  { texto: 'FT ambos días', clase: VERDE },
  { texto: 'FT + horario', clase: AZUL },
  { texto: 'FT un día', clase: AZUL },
  { texto: 'Horario ambos días', clase: AMBAR },
  { texto: 'Horario un día', clase: AMBAR },
  { texto: 'Sin disponibilidad', clase: GRIS }
]

/* ====================================================
   NOTAS: vale el recuperatorio si aprobó ahí
   ==================================================== */
const numero = (valor) => {
  const n = parseFloat(String(valor ?? '').replace(',', '.'))
  return Number.isNaN(n) ? null : n
}
const rindio = (nota) => nota?.estado === 'aprobado' || nota?.estado === 'desaprobado'

// { estado, nota, deRecuperatorio } con el resultado que cuenta para el orden
export const resultadoExamen = (examen) => {
  const { asamblea, recuperatorio } = examen || {}
  if (asamblea?.estado === 'aprobado') return { estado: 'aprobado', nota: numero(asamblea.calificacion), deRecuperatorio: false }
  if (rindio(recuperatorio)) return { estado: recuperatorio.estado, nota: numero(recuperatorio.calificacion), deRecuperatorio: true }
  if (rindio(asamblea)) return { estado: asamblea.estado, nota: numero(asamblea.calificacion), deRecuperatorio: false }
  return { estado: null, nota: null, deRecuperatorio: false }
}

export const tramoNotas = (a) => {
  const t = resultadoExamen(a.teorico)
  const f = resultadoExamen(a.fisico)
  if (!t.estado && !f.estado) return 4
  if (t.estado === 'aprobado' && f.estado === 'aprobado') return 0
  if (t.estado === 'aprobado') return 1
  if (f.estado === 'aprobado') return 2
  return 3
}

/* ====================================================
   DISPONIBILIDAD
   ==================================================== */
const minutos = (hora) => {
  const [h, m] = String(hora || '').split(':').map(Number)
  return Number.isNaN(h) ? 0 : h * 60 + (m || 0)
}
const esFT = (dia) => dia?.tipo === 'FT'
const esHorario = (dia) => dia?.tipo === 'OTROS' || dia?.tipo === 'U'

export const horasDia = (dia) => {
  if (esFT(dia)) return 14
  if (!esHorario(dia) || !dia.desde || !dia.hasta) return 0
  return Math.max(0, (minutos(dia.hasta) - minutos(dia.desde)) / 60)
}
export const horasDisponibles = (a) => horasDia(a.sabado) + horasDia(a.domingo)

export const tramoDisponibilidad = (a) => {
  const ft = [a.sabado, a.domingo].filter(esFT).length
  const horario = [a.sabado, a.domingo].filter(esHorario).length
  if (ft === 2) return 0
  if (ft === 1 && horario === 1) return 1
  if (ft === 1) return 2
  if (horario === 2) return 3
  if (horario === 1) return 4
  return 5
}

/* ====================================================
   TEXTOS
   ==================================================== */
const textoNota = (nota) => {
  if (!nota) return '—'
  if (nota.estado === 'ausente') return 'AUS'
  if (nota.estado === 'no lo hizo') return 'No lo hizo'
  const cal = String(nota.calificacion ?? '').trim()
  const estado = nota.estado === 'aprobado' ? 'APROB.' : nota.estado === 'desaprobado' ? 'DESAP.' : ''
  return [cal, estado].filter(Boolean).join(' · ') || '—'
}

// "8,5 · APROB." o "5 · DESAP. → Recup. 7 · APROB."
export const textoExamen = (examen) => {
  const { asamblea, recuperatorio } = examen || {}
  if (!recuperatorio) return textoNota(asamblea)
  return `${textoNota(asamblea)} → Recup. ${textoNota(recuperatorio)}`
}

export const textoDia = (dia) => {
  if (esFT(dia)) return 'FT'
  if (esHorario(dia)) return dia.desde && dia.hasta ? `${String(dia.desde).slice(0, 5)}–${String(dia.hasta).slice(0, 5)}` : 'Horario'
  return 'NO'
}
export const claseDia = (dia) => (esFT(dia) ? VERDE : esHorario(dia) ? AMBAR : GRIS)

export const textoLicencia = (l) => {
  if (!l) return ''
  if (l.indeterminada) return 'Licencia por tiempo indeterminado'
  return l.hasta && l.hasta !== l.desde ? `Licencia ${fechaArg(l.desde)} al ${fechaArg(l.hasta)}` : `Licencia ${fechaArg(l.desde)}`
}
export const textoSuspension = (s) => {
  if (!s) return ''
  return s.indefinida ? 'Suspensión vigente (indefinida)' : `Suspensión vigente hasta ${fechaArg(s.hasta)}`
}

/* ====================================================
   NIVEL: textos de las observaciones
   ==================================================== */
const numeroCorto = (n) => (n === null || n === undefined ? '—' : Number(n).toLocaleString('es-AR', { maximumFractionDigits: 2 }))

export const textoPromedio = (r) => (r.cantidad ? numeroCorto(r.promedio) : 'Sin observaciones')
export const textoUltimaObservacion = (r) => (r.ultima ? `${numeroCorto(r.ultima.puntaje)} · ${fechaArg(r.ultima.fecha)}` : '—')

/* ====================================================
   COMPOSABLE
   ==================================================== */
// modo: 'coordinador' (sus grupos) o 'admin' (todos los grupos). Los dos pueden editar
export function useOrdenMerito({ toast, modo = 'coordinador' }) {
  const cargando = ref(false)
  const errorCarga = ref(false)
  const guardando = ref(false)
  const grupos = ref([])
  const idGrupo = ref(null)
  const asambleas = ref([])
  const idAsamblea = ref(null)
  const arbitros = ref([])
  const parejas = ref([])
  const pestana = ref('nivel')
  const vista = ref('individual')
  const anioObservaciones = ref(anioActual())
  // null = orden automático; array de ids = orden a mano
  const ordenes = ref({ nivel: null, notas: null, disponibilidad: null })
  const guardados = ref({ nivel: null, notas: null, disponibilidad: null })
  const infoGuardado = ref({ nivel: null, notas: null, disponibilidad: null })
  const movidos = ref([])

  const porId = computed(() => Object.fromEntries(arbitros.value.map(a => [a.id, a])))
  const delGrupo = computed(() => arbitros.value.filter(a => !a.externo))
  const idsDelGrupo = computed(() => delGrupo.value.map(a => a.id))

  const parejaDe = (id) => parejas.value.find(p => p.ids.includes(id)) || null
  const companero = (id) => {
    const p = parejaDe(id)
    return p ? porId.value[p.ids.find(x => x !== id)] || null : null
  }

  const completar = (ids) => completarOrden(ids, delGrupo.value)

  // Años con observaciones en el grupo (siempre incluye el actual), del más nuevo al más viejo
  const aniosObservaciones = computed(() => {
    const anios = new Set([anioActual()])
    arbitros.value.forEach(a => (a.observaciones || []).forEach(o => {
      const anio = String(o.fecha || '').slice(0, 4)
      if (anio) anios.add(anio)
    }))
    return [...anios].sort().reverse()
  })

  const resumenDe = (a) => resumenObservaciones(a, anioObservaciones.value)

  const ordenNivel = computed(() => ordenIndividual('nivel'))
  const puestoNivel = (id) => {
    const i = ordenNivel.value.indexOf(id)
    return i === -1 ? Number.MAX_SAFE_INTEGER : i
  }

  const COMPARAR = {
    nivel: (a, b) => compararNivel(a, b, anioObservaciones.value),
    notas: (a, b) => {
      const ta = resultadoExamen(a.teorico), tb = resultadoExamen(b.teorico)
      const fa = resultadoExamen(a.fisico), fb = resultadoExamen(b.fisico)
      return tramoNotas(a) - tramoNotas(b) ||
        (tb.nota ?? -1) - (ta.nota ?? -1) ||
        (fb.nota ?? -1) - (fa.nota ?? -1) ||
        puestoNivel(a.id) - puestoNivel(b.id)
    },
    disponibilidad: (a, b) =>
      tramoDisponibilidad(a) - tramoDisponibilidad(b) ||
      horasDisponibles(b) - horasDisponibles(a) ||
      puestoNivel(a.id) - puestoNivel(b.id)
  }

  const esAutomatico = (tipo) => ordenes.value[tipo] === null

  function ordenIndividual(tipo) {
    if (!esAutomatico(tipo)) return completar(ordenes.value[tipo])
    return [...delGrupo.value].sort(COMPARAR[tipo]).map(a => a.id)
  }

  // Cada unidad es [id] o [id, idCompañero]. El compañero puede ser de otro grupo
  const unidadesDe = (tipo) => {
    const orden = ordenIndividual(tipo)
    if (vista.value === 'individual') return orden.map(id => [id])
    return armarUnidades({ orden, automatico: esAutomatico(tipo), companero, porId: porId.value, comparar: COMPARAR[tipo] })
  }

  const unidades = computed(() => unidadesDe(pestana.value))

  const mover = (indice, direccion) => {
    const lista = unidadesDe(pestana.value)
    const destino = indice + direccion
    if (destino < 0 || destino >= lista.length) return
    const movida = lista[indice]
    lista[indice] = lista[destino]
    lista[destino] = movida
    ordenes.value = { ...ordenes.value, [pestana.value]: lista.flat().filter(id => idsDelGrupo.value.includes(id)) }
    movidos.value = lista[destino]
  }

  const volverAutomatico = () => {
    ordenes.value = { ...ordenes.value, [pestana.value]: null }
  }

  const hayCambios = (tipo) => {
    const actual = ordenes.value[tipo]
    const guardado = guardados.value[tipo]
    if (actual === null || guardado === null) return actual !== guardado
    return completar(actual).join() !== completar(guardado).join()
  }
  const hayCambiosSinGuardar = computed(() => PESTANAS_MERITO.some(p => hayCambios(p.clave)))

  /* ====================================================
     CARGA Y GUARDADO
     ==================================================== */
  // conservarOrdenes: recarga árbitros y parejas sin perder lo que se ordenó y no se guardó
  const cargar = async ({ conservarOrdenes = false } = {}) => {
    const sinGuardar = { ...ordenes.value }
    cargando.value = true
    errorCarga.value = false
    try {
      const resultado = await api.get({
        entity: 'orden_merito',
        action: modo === 'admin' ? 'obtenerOrdenMeritoAdmin' : 'obtenerOrdenMerito',
        payload: { idGrupo: idGrupo.value, idAsamblea: idAsamblea.value }
      })
      if (!resultado.ok) throw new Error(resultado.message || 'Error del servidor')
      const d = resultado.payload
      grupos.value = d.grupos || []
      idGrupo.value = d.idGrupo ?? null
      asambleas.value = d.asambleas || []
      idAsamblea.value = d.idAsamblea ?? null
      arbitros.value = d.arbitros || []
      parejas.value = d.parejas || []
      const copia = (o) => ({ nivel: o?.nivel ?? null, notas: o?.notas ?? null, disponibilidad: o?.disponibilidad ?? null })
      guardados.value = copia(d.ordenes)
      ordenes.value = conservarOrdenes ? sinGuardar : copia(d.ordenes)
      infoGuardado.value = { nivel: null, notas: null, disponibilidad: null, ...(d.guardados || {}) }
    } catch (err) {
      console.error('Error al cargar el orden de mérito:', err)
      // Sin grupos cargados se muestra el error en pantalla; si ya había datos, alcanza con el aviso
      if (grupos.value.length) toast({ titulo: 'Error', mensaje: 'No se pudo cargar el orden de mérito.', tipo: 'danger' })
      else errorCarga.value = true
    } finally {
      cargando.value = false
    }
  }

  const guardar = async () => {
    const tipo = pestana.value
    guardando.value = true
    try {
      const ids = ordenes.value[tipo] === null ? null : completar(ordenes.value[tipo])
      const resultado = await api.post({
        entity: 'orden_merito',
        action: 'guardarOrdenMerito',
        payload: { idGrupo: idGrupo.value, tipo, ids }
      })
      if (!resultado.ok) throw new Error(resultado.message || 'Error del servidor')
      guardados.value = { ...guardados.value, [tipo]: ids }
      ordenes.value = { ...ordenes.value, [tipo]: ids }
      infoGuardado.value = { ...infoGuardado.value, [tipo]: ids === null ? null : { fecha: new Date().toISOString().slice(0, 19).replace('T', ' '), por: 'vos' } }
      toast({ titulo: 'Orden guardado', mensaje: ids === null ? 'Quedó el orden automático.' : 'El orden se guardó.', tipo: 'success' })
    } catch (err) {
      console.error('Error al guardar el orden de mérito:', err)
      toast({ titulo: 'Error', mensaje: err.message || 'No se pudo guardar el orden.', tipo: 'danger' })
    } finally {
      guardando.value = false
    }
  }

  return {
    cargando, errorCarga, guardando, grupos, idGrupo, asambleas, idAsamblea, arbitros, parejas,
    pestana, vista, ordenes, infoGuardado, movidos,
    anioObservaciones, aniosObservaciones, resumenDe,
    porId, delGrupo, unidades, puestoNivel, companero,
    esAutomatico, hayCambios, hayCambiosSinGuardar,
    cargar, guardar, mover, volverAutomatico
  }
}
