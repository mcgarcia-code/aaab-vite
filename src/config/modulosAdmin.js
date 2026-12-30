export const ROL_ADMIN = 'admin'

const ETIQUETAS_CARGO = {
  'admin': 'Administrador',
  'secretario': 'Secretaría',
  'etica': 'Tribunal de Ética',
  'designador': 'Designaciones',
  'coordinador general': 'Coordinador General',
  'tesorero': 'Tesorería',
  'indumentaria': 'Indumentaria',
  'curso': 'Curso de Árbitros',
  'facturacion': 'Facturación',
  'informes': 'Informes',
}

export const etiquetaRol = (rol) => {
  const clave = String(rol || '').trim().toLowerCase()
  if (!clave) return 'Sin cargo'
  if (ETIQUETAS_CARGO[clave]) return ETIQUETAS_CARGO[clave]
  return clave.replace(/(^|\s)\S/g, letra => letra.toUpperCase())
}

// Permisos que se otorgan en Permisos: uno por ítem del menú.
// modulo: grupo con el que el back valida los endpoints (tener cualquier ítem del módulo los habilita).
// Mismas claves y módulos que PermisosModulos::ITEMS en el back.
export const PERMISOS_ADMIN = [
  { clave: 'legajos', modulo: 'secretaria', categoria: 'Secretaría General', etiqueta: 'Legajos' },
  { clave: 'licencias', modulo: 'secretaria', categoria: 'Secretaría General', etiqueta: 'Licencias' },
  { clave: 'eventos', modulo: 'secretaria', categoria: 'Secretaría General', etiqueta: 'Eventos' },
  { clave: 'grupos', modulo: 'secretaria', categoria: 'Secretaría General', etiqueta: 'Grupos' },
  { clave: 'solicitudes_institucionales', modulo: 'secretaria', categoria: 'Secretaría General', etiqueta: 'Solicitudes institucionales' },
  { clave: 'notificaciones_generales', modulo: 'secretaria', categoria: 'Secretaría General', etiqueta: 'Notificaciones push (mensajes a los árbitros)' },
  { clave: 'aptos_medicos', modulo: 'secretaria', categoria: 'Secretaría General', etiqueta: 'Aptos médicos de los árbitros' },
  { clave: 'permisos', modulo: 'permisos', categoria: 'Secretaría General', etiqueta: 'Permisos (usuarios del panel)' },
  { clave: 'gestion_reuniones', modulo: 'gestion_reuniones', categoria: 'Secretaría General', etiqueta: 'Aprobar reuniones, asignar disertantes y ver la asistencia de todos los grupos' },
  { clave: 'sanciones', modulo: 'etica', categoria: 'Tribunal de Ética', etiqueta: 'Listado de sanciones' },
  { clave: 'cargar_sancion', modulo: 'etica', categoria: 'Tribunal de Ética', etiqueta: 'Cargar sanción' },
  { clave: 'disponibilidad_licencias', modulo: 'designaciones', categoria: 'Designaciones Arbitrales', etiqueta: 'Disponibilidad y licencias' },
  { clave: 'partidos', modulo: 'designaciones', categoria: 'Designaciones Arbitrales', etiqueta: 'Partidos y mini' },
  { clave: 'designaciones_rechazadas', modulo: 'designaciones', categoria: 'Designaciones Arbitrales', etiqueta: 'Designaciones rechazadas' },
  { clave: 'reparto_designaciones', modulo: 'designaciones', categoria: 'Designaciones Arbitrales', etiqueta: 'Reparto de designaciones' },
  { clave: 'orden_merito', modulo: 'orden_merito', categoria: 'Designaciones Arbitrales', etiqueta: 'Orden de mérito' },
  { clave: 'datos_personales', modulo: 'datos_personales', categoria: 'Tesorería', etiqueta: 'Datos personales' },
  { clave: 'valores_aporte', modulo: 'tesoreria_config', categoria: 'Tesorería', etiqueta: 'Aportes y pagos · Valores y porcentaje' },
  { clave: 'recargos', modulo: 'tesoreria_config', categoria: 'Tesorería', etiqueta: 'Aportes y pagos · Recargos de porcentaje' },
  { clave: 'movimientos', modulo: 'tesoreria_config', categoria: 'Tesorería', etiqueta: 'Aportes y pagos · Movimientos' },
  { clave: 'cierres', modulo: 'tesoreria_config', categoria: 'Tesorería', etiqueta: 'Aportes y pagos · Cierre mensual' },
  { clave: 'estado_cuenta', modulo: 'tesoreria_config', categoria: 'Tesorería', etiqueta: 'Aportes y pagos · Estado de cuenta general' },
  { clave: 'pagos_curso', modulo: 'tesoreria_aportes', categoria: 'Tesorería', etiqueta: 'Pagos del curso' },
  { clave: 'caja', modulo: 'caja', categoria: 'Tesorería', etiqueta: 'Ingresos, egresos y balance' },
  { clave: 'indumentaria_stock', modulo: 'indumentaria', categoria: 'Tesorería', etiqueta: 'Indumentaria · Stock' },
  { clave: 'indumentaria_pedidos', modulo: 'indumentaria', categoria: 'Tesorería', etiqueta: 'Indumentaria · Pedidos' },
  { clave: 'observaciones', modulo: 'desarrollo', categoria: 'Coordinador de Desarrollo Arbitral', etiqueta: 'Observaciones realizadas' },
  { clave: 'reuniones_mensuales', modulo: 'desarrollo', categoria: 'Coordinador de Desarrollo Arbitral', etiqueta: 'Reuniones mensuales' },
  { clave: 'planilla_arbitros', modulo: 'desarrollo', categoria: 'Coordinador de Desarrollo Arbitral', etiqueta: 'Planilla general: exámenes y reuniones' },
  { clave: 'habilitacion_examenes', modulo: 'desarrollo', categoria: 'Coordinador de Desarrollo Arbitral', etiqueta: 'Configuración de exámenes (habilitar y reglas de aprobación)' },
  { clave: 'planilla_observaciones', modulo: 'desarrollo', categoria: 'Coordinador de Desarrollo Arbitral', etiqueta: 'Planilla general: observaciones' },
  { clave: 'aaab_tv', modulo: 'desarrollo', categoria: 'Coordinador de Desarrollo Arbitral', etiqueta: 'AAAB TV' },
  { clave: 'legajos_curso', modulo: 'curso', categoria: 'Curso de Árbitros', etiqueta: 'Inscripciones y legajos' },
  { clave: 'alumnos_regulares', modulo: 'curso', categoria: 'Curso de Árbitros', etiqueta: 'Alumnos regulares' },
  { clave: 'encuentros_mini', modulo: 'curso', categoria: 'Curso de Árbitros', etiqueta: 'Encuentros de Mini' },
  { clave: 'clases_asistencia', modulo: 'curso', categoria: 'Curso de Árbitros', etiqueta: 'Clases y planilla de asistencia' },
  { clave: 'observaciones_curso', modulo: 'curso', categoria: 'Curso de Árbitros', etiqueta: 'Observaciones del curso' },
  { clave: 'examenes_curso', modulo: 'curso', categoria: 'Curso de Árbitros', etiqueta: 'Exámenes del curso' },
  { clave: 'practicas_catalogo', modulo: 'curso', categoria: 'Curso de Árbitros', etiqueta: 'Práctica del catálogo' },
  { clave: 'notificaciones_curso', modulo: 'curso', categoria: 'Curso de Árbitros', etiqueta: 'Notificaciones push (mensajes a los alumnos)' },
  { clave: 'aptos_medicos_curso', modulo: 'curso', categoria: 'Curso de Árbitros', etiqueta: 'Aptos médicos de los alumnos' },
  { clave: 'cuotas_curso', modulo: 'curso', categoria: 'Curso de Árbitros', etiqueta: 'Pagos del curso (valores, cuotas y pagos)' },
  { clave: 'prode', modulo: 'prode', categoria: 'Juegos', etiqueta: 'Prode Mundial 2027 (resultados, cruces y puntos)' },
  { clave: 'duelos', modulo: 'duelos', categoria: 'Juegos', etiqueta: 'Duelo de reglamento (tabla y actividad)' },
  { clave: 'carrera', modulo: 'carrera', categoria: 'Juegos', etiqueta: 'Mi carrera de árbitro (jugadores y actividad)' },
  { clave: 'facturacion', modulo: 'facturacion', categoria: 'Herramientas', etiqueta: 'Facturación' },
  { clave: 'informes', modulo: 'informes', categoria: 'Herramientas', etiqueta: 'Informes' },
  { clave: 'catalogo_preguntas', modulo: 'catalogo_preguntas', categoria: 'Herramientas', etiqueta: 'Catálogo de preguntas' },
  { clave: 'seguimiento_examenes', modulo: 'seguimiento_examenes', categoria: 'Herramientas', etiqueta: 'Seguimiento de exámenes' },
]

// Ítems de Aportes y pagos / Indumentaria (para mostrar la pantalla madre si tiene alguno)
export const PERMISOS_APORTES = ['valores_aporte', 'recargos', 'movimientos', 'cierres', 'estado_cuenta']
export const PERMISOS_INDUMENTARIA = ['indumentaria_stock', 'indumentaria_pedidos']

// Módulos del panel por categoría. El título y la descripción (desc) son
// los mismos que muestra cada sección al entrar (header + descripción).
// pendiente: qué contador de panel_admin/contarPendientes se muestra en rojo junto al módulo (si es una lista, la suma).
export const CATEGORIAS_ADMIN = [
  {
    categoria: 'Secretaría General',
    icono: 'bi bi-pc-display-horizontal',
    items: [
      { modulo: 'legajos', to: '/panel-admin/secretaria/modificacion-datos', title: 'Legajos', icon: 'bi bi-people', desc: 'Datos y disponibilidad de los árbitros', pendiente: 'solicitudesDatos' },
      { modulo: 'licencias', to: '/panel-admin/secretaria/licencias', title: 'Licencias', icon: 'bi bi-calendar-date-fill', desc: 'Licencias e inasistencias', pendiente: 'licencias' },
      { modulo: 'eventos', to: '/panel-admin/secretaria/eventos-notificaciones', title: 'Eventos', icon: 'bi bi-bell', desc: 'Avisos, reuniones y noticias', pendiente: 'reuniones' },
      { modulo: 'grupos', to: '/panel-admin/secretaria/grupos', title: 'Grupos', icon: 'bi bi-people-fill', desc: 'Grupos de árbitros' },
      { modulo: 'solicitudes_institucionales', to: '/panel-admin/secretaria/solicitudes-institucionales', title: 'Solicitudes institucionales', icon: 'bi bi-envelope-paper', desc: 'Pedidos de los coordinadores' },
      { modulo: 'notificaciones_generales', to: '/panel-admin/secretaria/notificaciones-push', title: 'Notificaciones push', icon: 'bi bi-megaphone', desc: 'Mensajes a todos los árbitros o por grupo' },
      { modulo: 'aptos_medicos', to: '/panel-admin/secretaria/aptos-medicos', title: 'Aptos médicos', icon: 'bi bi-heart-pulse', desc: 'Revisar los aptos que suben los árbitros', pendiente: 'aptosMedicos' },
      { modulo: 'permisos', to: '/panel-admin/secretaria/permisos', title: 'Permisos', icon: 'bi bi-person-lock', desc: 'Usuarios del panel y sus roles' }
    ]
  },
  {
    categoria: 'Tribunal de Ética',
    icono: 'bi bi-shield-exclamation',
    items: [
      { modulo: 'sanciones', to: '/panel-admin/tribunal/sanciones', title: 'Listado de sanciones', icon: 'bi bi-journal-text', desc: 'Sanciones vigentes e históricas', pendiente: 'descargos' },
      { modulo: 'cargar_sancion', to: '/panel-admin/tribunal/cargar-sancion', title: 'Cargar sanción', icon: 'bi bi-shield-plus', desc: 'Nueva resolución disciplinaria' }
    ]
  },
  {
    categoria: 'Designaciones Arbitrales',
    icono: 'bi bi-calendar4-week',
    items: [
      { modulo: 'disponibilidad_licencias', to: '/panel-admin/designaciones/disponibilidad-licencias', title: 'Disponibilidad y licencias', icon: 'bi bi-calendar-date-fill', desc: 'Quién puede dirigir cada fecha' },
      { modulo: 'partidos', to: '/panel-admin/designaciones/partidos', title: 'Partidos', icon: 'bi bi-clipboard2-data-fill', desc: 'Cargá y asigná partidos' },
      { modulo: 'partidos', to: '/panel-admin/designaciones/mini', title: 'Mini', icon: 'bi bi-dribbble', desc: 'Designá las sedes de mini', pendiente: 'rechazosMini' },
      { modulo: 'designaciones_rechazadas', to: '/panel-admin/designaciones/designaciones-rechazadas', title: 'Designaciones rechazadas', icon: 'bi bi-x-octagon', desc: 'Rechazos de los árbitros', pendiente: 'rechazos' },
      { modulo: 'reparto_designaciones', to: '/panel-admin/designaciones/reparto', title: 'Reparto de designaciones', icon: 'bi bi-bar-chart', desc: 'Partidos por persona en el torneo' },
      { modulo: 'orden_merito', rolesAdmin: ['coordinador general'], to: '/panel-admin/designaciones/orden-merito', title: 'Orden de mérito', icon: 'bi bi-award-fill', desc: 'Por grupo: nivel, notas, disponibilidad y parejas' }
    ]
  },
  {
    categoria: 'Tesorería',
    icono: 'bi bi-cash-stack',
    items: [
      { modulo: 'datos_personales', to: '/panel-admin/tesoreria/datos-personales', title: 'Datos personales', icon: 'bi bi-person-lines-fill', desc: 'Datos de los miembros' },
      { modulo: PERMISOS_APORTES, to: '/panel-admin/tesoreria/aportes-pagos', title: 'Aportes y pagos', icon: 'bi bi-cash-coin', desc: 'Valores, movimientos y cierres', pendiente: ['transferenciasAportes', 'cambiosCerrados', 'recargosAtraso'] },
      { modulo: 'pagos_curso', to: '/panel-admin/tesoreria/pagos-curso', title: 'Pagos del curso', icon: 'bi bi-mortarboard', desc: 'Cuotas, pagos y becas de los alumnos', pendiente: 'transferencias' },
      { modulo: 'caja', to: '/panel-admin/tesoreria/ingresos-egresos', title: 'Ingresos y egresos', icon: 'bi bi-arrow-left-right', desc: 'Pagos a externos y otros ingresos' },
      { modulo: 'caja', to: '/panel-admin/tesoreria/balance', title: 'Balance', icon: 'bi bi-bar-chart', desc: 'Balance del mes y del año' },
      { modulo: PERMISOS_INDUMENTARIA, to: '/panel-admin/tesoreria/indumentaria', title: 'Indumentaria', icon: 'bi bi-bag-check', desc: 'Stock y pedidos', pendiente: ['pedidos', 'transferenciasIndumentaria'] }
    ]
  },
  {
    categoria: 'Coordinador de Desarrollo Arbitral',
    icono: 'bi bi-person-workspace',
    items: [
      { modulo: 'observaciones', to: '/panel-admin/desarrollo-arbitral/observaciones', title: 'Observaciones realizadas', icon: 'bi bi-clipboard-data-fill', desc: 'Seguimiento de las observaciones', pendiente: 'observaciones' },
      { modulo: 'reuniones_mensuales', to: '/panel-admin/desarrollo-arbitral/reuniones-mensuales', title: 'Reuniones mensuales', icon: 'bi bi-calendar-event', desc: 'Presentes y ausentes' },
      { modulo: ['planilla_arbitros', 'planilla_observaciones'], to: '/panel-admin/desarrollo-arbitral/resumen-arbitros', title: 'Planilla general', icon: 'bi bi-table', desc: 'Exámenes, reuniones y observaciones de cada árbitro' },
      { modulo: 'habilitacion_examenes', to: '/panel-admin/desarrollo-arbitral/habilitacion-examenes', title: 'Configuración de exámenes', icon: 'bi bi-shield-check', desc: 'Quiénes rinden y con qué se aprueban el teórico y el físico' },
      { modulo: 'aaab_tv', to: '/panel-admin/desarrollo-arbitral/aaab-tv', title: 'AAAB TV', icon: 'bi bi-camera-reels', desc: 'Clips pendientes y visibilidad', pendiente: 'clipsAaabTv' }
    ]
  },
  {
    categoria: 'Curso de Árbitros',
    icono: 'bi bi-file-person-fill',
    items: [
      { modulo: 'curso', to: '/panel-admin/curso-arbitros/tablero', title: 'Tablero del curso', icon: 'bi bi-speedometer2', desc: 'Pendientes, alumnos en riesgo y lo que viene' },
      // Alumnos y Clases y mini agrupan dos pantallas en pestañas (se ve con el permiso de cualquiera de las dos)
      { modulo: ['alumnos_regulares', 'legajos_curso'], to: '/panel-admin/curso-arbitros/alumnos', title: 'Alumnos', icon: 'bi bi-person-check-fill', desc: 'Regulares, inscripciones y legajos', pendiente: 'inscripcionesCurso' },
      { modulo: ['clases_asistencia', 'encuentros_mini'], to: '/panel-admin/curso-arbitros/clases-mini', title: 'Clases y mini', icon: 'bi bi-calendar3-week', desc: 'Cronograma, asistencia y encuentros de mini', pendiente: 'clasesSinAsistencia' },
      { modulo: 'observaciones_curso', to: '/panel-admin/curso-arbitros/observaciones-curso', title: 'Observaciones del curso', icon: 'bi bi-clipboard-data-fill', desc: 'Observaciones de los alumnos', pendiente: 'observacionesCurso' },
      { modulo: 'examenes_curso', to: '/panel-admin/curso-arbitros/examenes-curso', title: 'Exámenes del curso', icon: 'bi bi-journal-check', desc: 'Exámenes, resultados y con qué se aprueban' },
      { modulo: 'practicas_catalogo', to: '/panel-admin/curso-arbitros/practicas-catalogo', title: 'Práctica del catálogo', icon: 'bi bi-ui-checks-grid', desc: 'Prácticas y seguimiento de exámenes' },
      { modulo: 'notificaciones_curso', to: '/panel-admin/curso-arbitros/notificaciones-push', title: 'Notificaciones push', icon: 'bi bi-megaphone', desc: 'Mensajes a los alumnos del curso' },
      { modulo: 'aptos_medicos_curso', to: '/panel-admin/curso-arbitros/aptos-medicos', title: 'Aptos médicos', icon: 'bi bi-heart-pulse', desc: 'Revisar los aptos que suben los alumnos', pendiente: 'aptosMedicosCurso' },
      { modulo: 'cuotas_curso', to: '/panel-admin/curso-arbitros/pagos-curso', title: 'Pagos del curso', icon: 'bi bi-cash-coin', desc: 'Cuotas, pagos y becas de los alumnos', pendiente: 'transferenciasCurso' }
    ]
  },
  {
    categoria: 'Juegos',
    icono: 'bi bi-controller',
    items: [
      { modulo: 'prode', to: '/panel-admin/prode', title: 'Prode Mundial 2027', icon: 'bi bi-trophy', desc: 'Resultados, cruces y puntos', pendiente: 'prode' },
      { modulo: 'duelos', to: '/panel-admin/duelo', title: 'Duelo de reglamento', icon: 'bi bi-lightning-charge', desc: 'Tabla y preguntas que más se fallan' },
      { modulo: 'carrera', to: '/panel-admin/carrera', title: 'Mi carrera de árbitro', icon: 'bi bi-person-arms-up', desc: 'Jugadores y actividad (en prueba)' }
    ]
  },
  {
    categoria: 'Herramientas',
    icono: 'bi bi-tools',
    items: [
      { modulo: 'facturacion', to: '/panel-admin/facturacion', title: 'Facturación', icon: 'bi bi-receipt', desc: 'Datos fiscales de clubes' },
      { modulo: 'informes', to: '/panel-admin/informes', title: 'Informes', icon: 'bi bi-file-earmark-text', desc: 'Informes arbitrales', pendiente: 'informes' },
      { modulo: 'catalogo_preguntas', to: '/panel-admin/catalogo-preguntas', title: 'Catálogo de preguntas', icon: 'bi bi-ui-checks-grid', desc: 'Preguntas y respuestas de exámenes y práctica' },
      { modulo: 'seguimiento_examenes', to: '/panel-admin/seguimiento-examenes', title: 'Seguimiento de exámenes', icon: 'bi bi-clock-history', desc: 'Exámenes online de los árbitros paso a paso' }
    ]
  }
]

// Secciones a las que se entra desde otra (Aportes y pagos, Indumentaria).
// También las usan esos menús, así título y descripción coinciden.
export const SUBSECCIONES_ADMIN = [
  { modulo: 'valores_aporte', padre: '/panel-admin/tesoreria/aportes-pagos', to: '/panel-admin/tesoreria/aportes-pagos/valores', title: 'Valores y porcentaje', icon: 'bi bi-currency-dollar', desc: 'Valor por categoría, pagos y % de aporte' },
  { modulo: 'valores_aporte', padre: '/panel-admin/tesoreria/aportes-pagos', to: '/panel-admin/tesoreria/aportes-pagos/viaticos', title: 'Canchas con viático', icon: 'bi bi-geo-alt', desc: 'Dónde cobran viático los árbitros' },
  { modulo: PERMISOS_APORTES, padre: '/panel-admin/tesoreria/aportes-pagos', to: '/panel-admin/tesoreria/aportes-pagos/cuenta', title: 'Cuentas para transferencias', icon: 'bi bi-bank', desc: 'Alias y CBU de Aportes, Curso e Indumentaria' },
  { modulo: PERMISOS_APORTES, padre: '/panel-admin/tesoreria/aportes-pagos', to: '/panel-admin/tesoreria/aportes-pagos/verificar', title: 'Pagos a verificar', icon: 'bi bi-check2-circle', desc: 'Transferencias que informaron los árbitros', pendiente: 'transferenciasAportes' },
  { modulo: 'recargos', padre: '/panel-admin/tesoreria/aportes-pagos', to: '/panel-admin/tesoreria/aportes-pagos/recargos', title: 'Recargos de porcentaje', icon: 'bi bi-graph-up-arrow', desc: 'Porcentaje propio por los partidos' },
  { modulo: 'movimientos', padre: '/panel-admin/tesoreria/aportes-pagos', to: '/panel-admin/tesoreria/aportes-pagos/movimientos', title: 'Movimientos', icon: 'bi bi-list-check', desc: 'Aportes del período y ajustes', pendiente: 'cambiosCerrados' },
  { modulo: 'cierres', padre: '/panel-admin/tesoreria/aportes-pagos', to: '/panel-admin/tesoreria/aportes-pagos/cierres', title: 'Cierre mensual', icon: 'bi bi-calendar-check', desc: 'Cerrar el período e historial' },
  { modulo: 'cierres', padre: '/panel-admin/tesoreria/aportes-pagos', to: '/panel-admin/tesoreria/aportes-pagos/atrasos', title: 'Recargos por atraso', icon: 'bi bi-hourglass-split', desc: 'A quienes no pagaron a tiempo', pendiente: 'recargosAtraso' },
  { modulo: 'estado_cuenta', padre: '/panel-admin/tesoreria/aportes-pagos', to: '/panel-admin/tesoreria/aportes-pagos/estado-cuenta', title: 'Estado de cuenta general', icon: 'bi bi-people', desc: 'Saldo de todos los árbitros' },
  { modulo: 'indumentaria_stock', padre: '/panel-admin/tesoreria/indumentaria', to: '/panel-admin/tesoreria/indumentaria/stock', title: 'Stock', icon: 'bi bi-box-seam', desc: 'Talles, ingresos y cantidades' },
  { modulo: 'indumentaria_pedidos', padre: '/panel-admin/tesoreria/indumentaria', to: '/panel-admin/tesoreria/indumentaria/pedidos', title: 'Pedidos', icon: 'bi bi-list-check', desc: 'Solicitudes y entregas', pendiente: ['pedidos', 'transferenciasIndumentaria'] }
]

// Título y descripción de la sección actual (para el header y la descripción)
export const buscarSeccionAdmin = (ruta) => {
  const path = String(ruta || '').replace(/\/+$/, '')
  for (const cat of CATEGORIAS_ADMIN) {
    const item = cat.items.find(i => i.to === path)
    if (item) return item
  }
  return SUBSECCIONES_ADMIN.find(i => i.to === path) || null
}
