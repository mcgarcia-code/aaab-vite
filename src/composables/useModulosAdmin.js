import { ref, shallowRef, computed } from 'vue'
import { api } from '@/api/api'
import { CATEGORIAS_ADMIN, SUBSECCIONES_ADMIN } from '@/config/modulosAdmin'
import { usePermisos } from '@/composables/usePermisos'

// Módulos del panel de gestión filtrados por los permisos del usuario,
// con los contadores de pendientes. Lo usan el menú lateral, el Inicio y los sub-menús.

// Qué muestra cada pendiente en el Inicio (quién ve cada uno: PENDIENTES_POR_CARGO)
const TIPOS_PENDIENTE = [
  { clave: 'solicitudesDatos', icono: 'bi-person-lines-fill', to: '/panel-admin/secretaria/modificacion-datos', detalle: 'Legajos', singular: 'solicitud de cambio de datos', plural: 'solicitudes de cambio de datos' },
  { clave: 'licencias', icono: 'bi-calendar-date', to: '/panel-admin/secretaria/licencias?pendientes=1', detalle: 'Licencias', singular: 'licencia para aprobar', plural: 'licencias para aprobar' },
  { clave: 'aptosMedicos', icono: 'bi-heart-pulse', to: '/panel-admin/secretaria/aptos-medicos', detalle: 'Aptos médicos', singular: 'apto médico para revisar', plural: 'aptos médicos para revisar' },
  { clave: 'reuniones', icono: 'bi-calendar-event', to: '/panel-admin/secretaria/eventos-notificaciones', detalle: 'Eventos', singular: 'reunión para aprobar', plural: 'reuniones para aprobar' },
  { clave: 'rechazos', icono: 'bi-x-octagon', to: '/panel-admin/designaciones/designaciones-rechazadas?pendientes=1', detalle: 'Designaciones rechazadas', singular: 'designación rechazada sin resolver', plural: 'designaciones rechazadas sin resolver' },
  { clave: 'rechazosMini', icono: 'bi-x-octagon', to: '/panel-admin/designaciones/mini', detalle: 'Mini', singular: 'designación de mini rechazada para reemplazar', plural: 'designaciones de mini rechazadas para reemplazar' },
  { clave: 'clipsAaabTv', icono: 'bi-camera-reels', to: '/panel-admin/desarrollo-arbitral/aaab-tv', detalle: 'AAAB TV · Autorizar', singular: 'clip de AAAB TV para autorizar', plural: 'clips de AAAB TV para autorizar' },
  { clave: 'observaciones', icono: 'bi-clipboard-data', to: '/panel-admin/desarrollo-arbitral/observaciones?pendientes=1', detalle: 'Observaciones realizadas', singular: 'observación para aprobar', plural: 'observaciones para aprobar' },
  { clave: 'respuestasObservaciones', icono: 'bi-chat-dots', to: '/panel-admin/desarrollo-arbitral/observaciones?respuestas=1', detalle: 'Observaciones realizadas', singular: 'observador respondió y espera tu respuesta', plural: 'observadores respondieron y esperan tu respuesta' },
  { clave: 'informes', icono: 'bi-file-earmark-text', to: '/panel-admin/informes?pendientes=1', detalle: 'Informes', singular: 'informe sin revisar', plural: 'informes sin revisar' },
  { clave: 'descargos', icono: 'bi-chat-text', to: '/panel-admin/tribunal/sanciones?pendientes=1', detalle: 'Listado de sanciones', singular: 'sanción con descargos nuevos', plural: 'sanciones con descargos nuevos' },
  { clave: 'pedidos', icono: 'bi-bag-check', to: '/panel-admin/tesoreria/indumentaria/pedidos?pendientes=1', detalle: 'Indumentaria · Pedidos', singular: 'pedido de indumentaria nuevo', plural: 'pedidos de indumentaria nuevos' },
  { clave: 'inscripcionesCurso', icono: 'bi-person-plus', to: '/panel-admin/curso-arbitros/alumnos?pestana=inscripciones', detalle: 'Curso · Alumnos', singular: 'inscripción nueva al curso', plural: 'inscripciones nuevas al curso' },
  { clave: 'observacionesCurso', icono: 'bi-clipboard-check', to: '/panel-admin/curso-arbitros/observaciones-curso?pendientes=1', detalle: 'Curso · Observaciones', singular: 'observación del curso para revisar', plural: 'observaciones del curso para revisar' },
  { clave: 'aptosMedicosCurso', icono: 'bi-heart-pulse', to: '/panel-admin/curso-arbitros/aptos-medicos', detalle: 'Curso · Aptos médicos', singular: 'apto médico del curso para revisar', plural: 'aptos médicos del curso para revisar' },
  { clave: 'clasesSinAsistencia', icono: 'bi-calendar-x', to: '/panel-admin/curso-arbitros/clases-mini?pestana=clases', detalle: 'Curso · Clases y mini', singular: 'clase dictada sin asistencia', plural: 'clases dictadas sin asistencia' },
  { clave: 'transferencias', icono: 'bi-bank', to: '/panel-admin/tesoreria/pagos-curso?pestana=verificar', detalle: 'Pagos del curso · A verificar', singular: 'transferencia del curso para verificar', plural: 'transferencias del curso para verificar' },
  { clave: 'transferenciasAportes', icono: 'bi-bank', to: '/panel-admin/tesoreria/aportes-pagos/verificar', detalle: 'Aportes · Pagos a verificar', singular: 'transferencia de aportes para verificar', plural: 'transferencias de aportes para verificar' },
  { clave: 'transferenciasIndumentaria', icono: 'bi-bank', to: '/panel-admin/tesoreria/indumentaria/pedidos?pendientes=pagos', detalle: 'Indumentaria · Pedidos', singular: 'pago de indumentaria para verificar', plural: 'pagos de indumentaria para verificar' },
  { clave: 'cambiosCerrados', icono: 'bi-calendar-x', to: '/panel-admin/tesoreria/aportes-pagos/movimientos?cambios=1', detalle: 'Aportes · Movimientos', singular: 'cuenta para corregir por un cambio en un mes cerrado', plural: 'cuentas para corregir por cambios en meses cerrados' },
  { clave: 'recargosAtraso', icono: 'bi-hourglass-split', to: '/panel-admin/tesoreria/aportes-pagos/atrasos', detalle: 'Aportes · Recargos por atraso', singular: 'persona no pagó a tiempo: falta aplicar el recargo', plural: 'personas no pagaron a tiempo: falta aplicar los recargos' },
  { clave: 'transferenciasCurso', icono: 'bi-bank', to: '/panel-admin/curso-arbitros/pagos-curso?pestana=verificar', detalle: 'Curso · Pagos a verificar', singular: 'transferencia para verificar', plural: 'transferencias para verificar' },
  { clave: 'prode', icono: 'bi-trophy', to: '/panel-admin/prode', detalle: 'Prode Mundial 2027', singular: 'partido del prode para completar', plural: 'partidos del prode para completar' }
]

// Estado compartido entre componentes
const contadoresPhp = ref({})
const cargandoPendientes = ref(false)
// Cambios en meses cerrados de Aportes (partidos, reuniones y clases): es una cuenta larga, va aparte para no demorar los demás
const cambiosCerrados = ref(0)
const recargosAtraso = ref(0) // personas con el plazo vencido y el recargo sin resolver

// Clips de AAAB TV esperando revisión: están en el Go, no en contarPendientes.
// Se cuentan con la misma lista de la pantalla Autorizar (estado compartido de useAaabTv),
// así el contador baja apenas se autoriza un clip. Se importa solo si el usuario tiene el permiso
const aaabTv = shallowRef(null)
const cargarClipsAaabTv = async () => {
  const { useAaabTv, estadoGeneral } = await import('@/composables/useAaabTv')
  if (!aaabTv.value) aaabTv.value = { ...useAaabTv(), estadoGeneral }
  await aaabTv.value.cargarClipsModeracion()
}
const clipsAaabTvPendientes = computed(() => {
  if (!aaabTv.value) return 0
  const { clipsModeracion, estadoGeneral } = aaabTv.value
  return clipsModeracion.value.filter(c => estadoGeneral(c) === 'pendiente').length
})

// Qué pendientes ve cada cargo (va solo por cargo, no por los permisos sueltos).
// El admin ve todos menos los del curso (esos son solo del usuario del curso, en su Inicio y en el Tablero);
// un cargo que no está en la lista (ej. facturación) no ve ninguno
const PENDIENTES_POR_CARGO = {
  'secretario': ['solicitudesDatos', 'licencias', 'aptosMedicos', 'reuniones', 'rechazos', 'rechazosMini', 'informes', 'prode'],
  'designador': ['rechazos', 'rechazosMini', 'informes', 'prode'],
  'tesorero': ['pedidos', 'transferencias', 'transferenciasAportes', 'transferenciasIndumentaria', 'cambiosCerrados', 'recargosAtraso'],
  'indumentaria': ['pedidos', 'transferenciasIndumentaria'],
  'etica': ['descargos'],
  'coordinador general': ['observaciones', 'respuestasObservaciones', 'clipsAaabTv', 'reuniones'],
  'curso': ['inscripcionesCurso', 'observacionesCurso', 'aptosMedicosCurso', 'clasesSinAsistencia', 'transferenciasCurso'],
  'informes': ['informes']
}

const permisos = usePermisos()
const cargo = computed(() => String(permisos.rol.value || '').trim().toLowerCase())
const esDelCurso = (clave) => PENDIENTES_POR_CARGO.curso.includes(clave)
const vePendiente = (clave) => (cargo.value === 'admin' && !esDelCurso(clave)) || (PENDIENTES_POR_CARGO[cargo.value] || []).includes(clave)

const contadores = computed(() => {
  const todos = { ...contadoresPhp.value, clipsAaabTv: clipsAaabTvPendientes.value, cambiosCerrados: cambiosCerrados.value, recargosAtraso: recargosAtraso.value }
  return Object.fromEntries(Object.entries(todos).filter(([clave]) => vePendiente(clave)))
})

export function useModulosAdmin() {
  const { cargarPermisos, tienePermiso, tieneAcceso, modulos, rol } = usePermisos()

  const contadorDe = (item) => [item.pendiente || []].flat().reduce((suma, clave) => suma + (Number(contadores.value[clave]) || 0), 0)

  // Depende de modulos/rol para recalcularse cuando llegan los permisos
  const gruposModulos = computed(() => {
    void modulos.value
    void rol.value
    return CATEGORIAS_ADMIN
      .map(cat => ({
        ...cat,
        items: cat.items
          .filter(item => tieneAcceso(item.modulo, item.rolesAdmin))
          .map(item => ({ ...item, badge: contadorDe(item) || null }))
      }))
      .filter(cat => cat.items.length > 0)
  })

  // Sub-menús (Aportes y pagos, Indumentaria) filtrados por permiso
  const subseccionesDe = (padre) => computed(() => {
    void modulos.value
    void rol.value
    return SUBSECCIONES_ADMIN
      .filter(item => item.padre === padre && tienePermiso(item.modulo))
      .map(item => ({ ...item, badge: contadorDe(item) || null }))
  })

  const pendientes = computed(() =>
    TIPOS_PENDIENTE
      .map(tipo => ({ ...tipo, cantidad: Number(contadores.value[tipo.clave]) || 0 }))
      .filter(tipo => tipo.cantidad > 0)
      .map(tipo => ({
        to: tipo.to,
        icono: tipo.icono,
        detalle: tipo.detalle,
        titulo: `${tipo.cantidad} ${tipo.cantidad === 1 ? tipo.singular : tipo.plural}`
      }))
  )

  // Total de pendientes (se muestra en la pestaña Inicio de la barra inferior)
  const totalPendientes = computed(() =>
    TIPOS_PENDIENTE.reduce((total, tipo) => total + (Number(contadores.value[tipo.clave]) || 0), 0)
  )

  const contarPendientesPhp = async () => {
    try {
      const res = await api.get({ entity: 'panel_admin', action: 'contarPendientes' })
      if (res?.ok && res.payload) contadoresPhp.value = res.payload
    } catch (err) {
      console.error('Error al contar pendientes:', err)
    }
  }

  const contarClipsAaabTv = async () => {
    if (!vePendiente('clipsAaabTv') || !tienePermiso('aaab_tv')) return
    try {
      await cargarClipsAaabTv()
    } catch (err) {
      console.error('Error al contar los clips de AAAB TV:', err)
    }
  }

  const contarCambiosCerrados = async () => {
    if (!vePendiente('cambiosCerrados') || !tienePermiso('movimientos')) return
    try {
      const res = await api.get({ entity: 'aportes_correcciones', action: 'obtenerCambiosMesesCerrados' })
      if (res?.ok && Array.isArray(res.payload)) cambiosCerrados.value = res.payload.length
    } catch (err) {
      console.error('Error al contar los cambios de meses cerrados:', err)
    }
  }

  const contarRecargosAtraso = async () => {
    if (!vePendiente('recargosAtraso') || !tienePermiso('cierres')) return
    try {
      const res = await api.get({ entity: 'recargos_atraso', action: 'obtenerRecargosAtraso' })
      if (res?.ok) recargosAtraso.value = res.payload?.cierre?.vencido ? res.payload.personas.filter(p => p.recargo > 0).length : 0
    } catch (err) {
      console.error('Error al contar los recargos por atraso:', err)
    }
  }

  // Los contadores del PHP (panel_admin/contarPendientes) y los clips de AAAB TV (Go), en paralelo
  const cargarPendientes = async () => {
    cargandoPendientes.value = true
    contarCambiosCerrados()
    contarRecargosAtraso()
    try {
      await Promise.all([contarPendientesPhp(), contarClipsAaabTv()])
    } finally {
      cargandoPendientes.value = false
    }
  }

  // Pendientes del curso para el Tablero del curso (todos, aunque sean 0; los cuenta el mismo contarPendientes)
  const pendientesCurso = computed(() =>
    TIPOS_PENDIENTE
      .filter(tipo => PENDIENTES_POR_CARGO.curso.includes(tipo.clave))
      .map(tipo => ({ ...tipo, cantidad: Number(contadoresPhp.value[tipo.clave]) || 0 }))
  )

  return {
    cargarPermisos,
    tienePermiso,
    gruposModulos,
    subseccionesDe,
    pendientes,
    pendientesCurso,
    totalPendientes,
    cargarPendientes,
    cargandoPendientes
  }
}
