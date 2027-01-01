/* eslint-disable no-unused-vars */
import { createRouter, createWebHistory } from 'vue-router'
import HomeView from '@/views/public/HomeView.vue'
import { auth } from '@/api/auth.js'
import { usePermisos } from '@/composables/usePermisos'
import { PERMISOS_APORTES, PERMISOS_INDUMENTARIA } from '@/config/modulosAdmin'
import { esAppInstalada } from '@/utils/app'
import { setRutaActual } from '@/composables/useTema'
import { IDS_AAAB_TV } from '@/composables/useModulosArbitro'
import { useAccesoCarrera } from '@/composables/useAccesoCarrera'
import { actualizarAlCambiarDeSeccion } from '@/utils/version'

// Panel que le corresponde a cada usuario
const rutaPanel = (user) => {
  if (user?.rol === 'alumno_curso') return '/panel-curso'
  return user?.esAutoridad ? '/panel-admin' : '/panel-arbitro'
}

// Páginas sin login que sí se usan dentro de la app instalada (el resto del sitio público no)
const PUBLICAS_EN_APP = ['LoginArbitro', 'OlvidePassword', 'RestablecerPassword', 'RegistroArbitro', 'RegistroCursoAnual', 'RegistroCursoIntensivo', 'CredencialArbitro']

// --- PUBLIC ---
const routes = [
  { path: '/', name: 'inicio', component: HomeView },
  { path: '/descargas', name: 'descargas', component: () => import('@/views/public/DescargasView.vue') },
  { path: '/escuela-arbitros', name: 'escuelaArbitros', redirect: '/escuela-arbitros/curso-anual' },
  { path: '/escuela-arbitros/curso-anual', name: 'CursoAnual', component: () => import('@/views/public/EscuelaArbitros.vue'), props: { modalidad: 'anual' } },
  { path: '/escuela-arbitros/curso-intensivo', name: 'CursoIntensivo', component: () => import('@/views/public/EscuelaArbitros.vue'), props: { modalidad: 'intensivo' } },
  { path: '/preguntas-frecuentes', name: 'faq', component: () => import('@/views/public/FaqView.vue') },
  { path: '/designaciones', name: 'designaciones', component: () => import('@/views/public/DesignacionesView.vue') },
  { path: '/tribunal-de-etica', name: 'tribunalEtica', component: () => import('@/views/public/TribunalEticaView.vue') },
  { path: '/sanciones', name: 'sanciones', component: () => import('@/views/public/SancionesView.vue') },
  { path: '/catalogo', name: 'catalogoOnline', component: () => import('@/views/public/CatalogoOnlineView.vue') },
  { path: '/glosario', name: 'glosario', component: () => import('@/views/public/GlosarioView.vue') },
  // QR de la credencial del árbitro. /perfil/<dni> es el de las credenciales viejas: avisa que hay que renovarla
  { path: '/credencial/:codigo', name: 'CredencialArbitro', component: () => import('@/views/public/CredencialArbitroView.vue') },
  { path: '/perfil/:anterior', redirect: '/credencial/anterior' },
  // Muestran datos de los árbitros: piden iniciar sesión (antes eran públicas)
  { path: '/contactos-celulares', name: 'ContactosCelulares', component: () => import('@/views/public/ContactosCelularesView.vue'), meta: { requiresAuth: true } },
  { path: '/coordinadores-base', name: 'CoordinadoresBase', component: () => import('@/views/public/CoordinadoresDatosView.vue'), meta: { requiresAuth: true } },
  { path: '/registro-arbitro', name: 'RegistroArbitro', component: () => import('@/views/public/RegistroArbitro.vue') },
  // Un enlace de inscripción por curso
  { path: '/registro-curso-anual', name: 'RegistroCursoAnual', component: () => import('@/views/public/RegistroArbitroCurso.vue'), props: { modalidad: 'anual' } },
  { path: '/registro-curso-intensivo', name: 'RegistroCursoIntensivo', component: () => import('@/views/public/RegistroArbitroCurso.vue'), props: { modalidad: 'intensivo' } },

  // --- LOGIN & RECUPERACIÓN DE CLAVE ---
  {
    path: '/login-arbitro',
    name: 'LoginArbitro',
    component: () => import('@/views/public/LoginArbitro.vue'),
    beforeEnter: (to, from, next) => {
      // ?agregar=1: sumar otra cuenta sin cerrar la actual (Cambiar de cuenta)
      if (auth.isLoggedIn() && !to.query.agregar) {
        next(rutaPanel(auth.getUser()))
      } else {
        next()
      }
    }
  },
  {
    path: '/olvide-password',
    name: 'OlvidePassword',
    component: () => import('@/views/public/OlvidePassword.vue')
  },
  {
    path: '/recuperar-password',
    name: 'RestablecerPassword',
    component: () => import('@/views/public/RestablecerPassword.vue')
  },

  // --- PANEL ARBITRO ---
  {
    path: '/panel-arbitro',
    component: () => import('@/components/panel-arbitro/PanelArbitro.vue'),
    meta: { requiresAuth: true },
    children: [
      // --- INICIO ---
      { path: '', name: 'PanelInicio', component: () => import('@/components/panel-arbitro/InicioPanel.vue') },

      // --- LICENCIAS ---
      { path: 'licencia', name: 'PanelLicencia', component: () => import('@/components/panel-arbitro/licencias/SolicitarLicencia.vue') },

      // --- DATOS PERSONALES ---
      { path: 'datos', name: 'PanelDatos', component: () => import('@/components/panel-arbitro/datos-personales/MisDatos.vue') },

      // --- DISPONIBILIDAD ---
      { path: 'disponibilidad', name: 'PanelDisponibilidad', component: () => import('@/components/panel-arbitro/disponibilidad/PanelDisponibilidad.vue') },

      // --- SANCIONES ---
      { path: 'sanciones', name: 'PanelSanciones', component: () => import('@/components/panel-arbitro/sanciones/MisSanciones.vue') },

      // --- CREDENCIAL DIGITAL ---
      { path: 'credencial', name: 'PanelCredencial', component: () => import('@/components/panel-arbitro/credencial/CredencialDigital.vue') },

      // --- RENDIMIENTO ---
      { path: 'rendimiento', name: 'PanelRendimiento', component: () => import('@/components/panel-arbitro/rendimiento/MiRendimiento.vue') },

      // --- MIS OBSERVACIONES ---
      { path: 'mis-observaciones', name: 'PanelMisObservaciones', component: () => import('@/components/panel-arbitro/mis-observaciones/MisObservacionesPartidos.vue') },

      // --- APORTES Y PAGOS ---
      { path: 'aportes', name: 'PanelAportes', component: () => import('@/components/panel-arbitro/tesoreria/MisAportes.vue') },

      // --- REF-FLIX ---
      { path: 'ref-flix', name: 'PanelRefFlix', beforeEnter() { window.location.href = 'https://refflix.com.ar' } },

      // --- OBSERVACIONES ---
      { path: 'observaciones', name: 'Observaciones', component: () => import('@/components/panel-arbitro/observadores/ObservacionesPanel.vue'), meta: { roles: [2, 4] } },
      { path: 'observaciones/carga', name: 'ObservacionesCarga', component: () => import('@/components/panel-arbitro/observadores/CargaObservaciones.vue'), meta: { roles: [2, 4] } },
      { path: 'observaciones/mis-observaciones', name: 'ObservacionesMias', component: () => import('@/components/panel-arbitro/observadores/MisObservaciones.vue'), meta: { roles: [2, 4] } },
      { path: 'observaciones/observaciones-mini', name: 'ObservacionesMini', component: () => import('@/components/panel-arbitro/observadores/ObservacionesMini.vue'), meta: { roles: [2, 4] } },

      // --- COORDINADORES ---
      { path: 'coordinadores', name: 'PanelCoordinadoresAdmin', component: () => import('@/components/panel-arbitro/coordinadores/CoordinadoresAdmin.vue'), meta: { roles: [4] } },
      { path: 'coordinadores/resumen-arbitros', name: 'CoordinadoresResumen', component: () => import('@/components/panel-arbitro/coordinadores/PlanillaGeneralCoordinadores.vue'), meta: { roles: [4] } },
      { path: 'coordinadores/reuniones-mensuales', name: 'CoordinadoresReuniones', component: () => import('@/components/panel-arbitro/coordinadores/ReunionesMensualesCoordinadores.vue'), meta: { roles: [4] } },
      { path: 'coordinadores/designaciones', name: 'CoordinadoresDesignaciones', component: () => import('@/components/panel-arbitro/coordinadores/DesignacionesMiGrupo.vue'), meta: { roles: [4] } },
      { path: 'coordinadores/disponibilidad-horaria', name: 'CoordinadoresDisponibilidad', component: () => import('@/components/panel-arbitro/coordinadores/DisponibilidadHorariaCoordinadores.vue'), meta: { roles: [4] } },
      { path: 'coordinadores/orden-merito', name: 'CoordinadoresOrdenMerito', component: () => import('@/components/panel-arbitro/coordinadores/OrdenMeritoCoordinadores.vue'), meta: { roles: [4] } },
      { path: 'coordinadores/planilla-general-observaciones', redirect: { name: 'CoordinadoresResumen', query: { pestana: 'observaciones' } } },
      {path: 'coordinadores/informes-coordinadores', name: 'InformesCoordinadores', component: () => import('@/components/panel-arbitro/coordinadores/InformesCoordinadores.vue'), meta: { roles: [4] } },

      // --- INDUMENTARIA ---
      { path: 'indumentaria', name: 'PanelIndumentaria', component: () => import('@/components/panel-arbitro/indumentaria/IndumentariaArbitro.vue') },
      { path: 'indumentaria/nuevo', name: 'RealizarPedido', component: () => import('@/components/panel-arbitro/indumentaria/RealizarPedido.vue') },
      { path: 'indumentaria/mis-pedidos', name: 'MisPedidos', component: () => import('@/components/panel-arbitro/indumentaria/MisPedidos.vue') },

      // --- FACTURACION ---
      { path: 'facturacion', name: 'InstitucionesCuit', component: () => import('@/components/panel-arbitro/facturacion/InstitucionesCuit.vue') },

      // --- HISTORIAL DE NOTIFICACIONES ---
      { path: 'historial-notificaciones', name: 'HistorialNotificacionesArbitro', component: () => import('@/components/panel-arbitro/notificaciones/HistorialNotificaciones.vue') },

      // --- MENÚ (pestaña de la barra inferior en celular) ---
      { path: 'menu', name: 'PanelMenu', component: () => import('@/components/panel-arbitro/MenuPanel.vue') },

      // --- CONTACTOS CELULARES (misma vista que la pública /contactos-celulares) ---
      { path: 'contactos-celulares', name: 'PanelContactosCelulares', component: () => import('@/views/public/ContactosCelularesView.vue') },

      // --- DELEGADO TÉCNICO ---
      { path: 'aaab-tv', name: 'PanelAaabTv', component: () => import('@/components/panel-arbitro/aaab-tv/AaabTv.vue'), meta: { idsPermitidos: IDS_AAAB_TV } },
      { path: 'delegado-tecnico', name: 'DelegadoTecnico', component: () => import('@/components/panel-arbitro/delegado-tecnico/DelegadosTecnicos.vue') },

      // --- JUEGOS ---
      { path: 'prode', name: 'ProdeArbitro', component: () => import('@/components/panel-arbitro/prode/ProdeArbitro.vue') },
      { path: 'duelo/:idDuelo(\\d+)?', name: 'DueloArbitro', component: () => import('@/components/panel-arbitro/duelo/DueloArbitro.vue') },
      { path: 'carrera', name: 'CarreraArbitro', component: () => import('@/components/panel-arbitro/carrera/CarreraArbitro.vue'), meta: { soloCarrera: true } },

      // --- DESIGNACIONES ---
      { path: 'designaciones', name: 'DesignacionesArbitro', component: () => import('@/components/panel-arbitro/designaciones/MisDesignaciones.vue') },

      // --- EXAMEN ASAMBLEA GENERAL - REUNIÓN MENSUAL ---
      { path: 'examenes', name: 'ExamenesArbitro', component: () => import('@/components/panel-arbitro/examenes/ExamenesArbitro.vue') },
      // Dirección vieja (favoritos, accesos rápidos guardados): el examen puede ser de reunión, asamblea o recuperatorio
      { path: 'examen-asamblea', redirect: { name: 'ExamenesArbitro' } },

      // --- PRÁCTICA DEL CATÁLOGO (exámenes de práctica guardados por árbitro) ---
      { path: 'practica-catalogo', name: 'PracticaCatalogo', component: () => import('@/components/comunes/practica-catalogo/PracticaCatalogo.vue') },

      // --- INFORMES ---
      { path: 'informes', name: 'InformesArbitro', component: () => import('@/components/panel-arbitro/informes/MisInformes.vue') },

    ]
  },

    // --- PANEL CURSO ---
  {
    path: '/panel-curso',
    component: () => import('@/components/panel-curso/PanelCurso.vue'),
    meta: { requiresAuth: true, roles: ['alumno_curso'] },
    children: [
      { path: '', name: 'PanelInicioCurso', component: () => import('@/components/panel-curso/InicioPanelCurso.vue') },
      { path: 'datos-curso', name: 'PanelDatosCurso', component: () => import('@/components/panel-curso/datos-personales-curso/MisDatosCurso.vue') },
      { path: 'credencial-curso', name: 'PanelCredencialCurso', component: () => import('@/components/panel-curso/credencial-curso/CredencialDigitalCurso.vue') },
      { path: 'historial-notificaciones', name: 'HistorialNotificacionesCurso', component: () => import('@/components/panel-curso/notificaciones-curso/HistorialNotificacionesCurso.vue') },
      // Agenda (clases + mini) y Mi progreso (rendimiento + observaciones): pantallas en pestañas; las direcciones viejas abren la pestaña
      { path: 'agenda', name: 'AgendaCurso', component: () => import('@/components/panel-curso/SeccionPestanasAlumno.vue'), props: { grupo: 'agenda' } },
      { path: 'mi-progreso', name: 'MiProgresoCurso', component: () => import('@/components/panel-curso/SeccionPestanasAlumno.vue'), props: { grupo: 'progreso' } },
      { path: 'observaciones-curso', redirect: to => ({ path: '/panel-curso/mi-progreso', query: { ...to.query, pestana: 'observaciones' } }) },
      { path: 'examenes-curso', name: 'MisExamenesCurso', component: () => import('@/components/panel-curso/examenes-curso/MisExamenesCurso.vue') },
      { path: 'designaciones-curso', redirect: to => ({ path: '/panel-curso/agenda', query: { ...to.query, pestana: 'mini' } }) },
      { path: 'rendimiento-curso', redirect: to => ({ path: '/panel-curso/mi-progreso', query: { ...to.query, pestana: 'rendimiento' } }) },
      { path: 'cuota-curso', name: 'CuotaCurso', component: () => import('@/components/panel-curso/tesoreria/CuotaCurso.vue') },
      // --- MENÚ (pestaña de la barra inferior en celular) ---
      { path: 'menu', name: 'PanelMenuCurso', component: () => import('@/components/panel-curso/MenuPanelCurso.vue') },
      { path: 'cronograma-curso', redirect: to => ({ path: '/panel-curso/agenda', query: { ...to.query, pestana: 'clases' } }) },
      // --- PRÁCTICA DEL CATÁLOGO (la misma pantalla que el panel árbitro; se guarda por alumno) ---
      { path: 'practica-catalogo', name: 'PracticaCatalogoCurso', component: () => import('@/components/comunes/practica-catalogo/PracticaCatalogo.vue') },

    ]
  },

  // --- PANEL ADMIN ---
  {
    path: '/panel-admin',
    component: () => import('@/components/panel-admin/AdminPanel.vue'),
    meta: { requiresAuth: true, soloAutoridad: true },
    children: [
      { path: '', name: 'AdminInicio', component: () => import('@/components/panel-admin/AdminInicio.vue') },

      // --- SECRETARÍA ---

      { path: 'secretaria/modificacion-datos', name: 'LegajosPersonales', component: () => import('@/components/panel-admin/secretaria/LegajosPersonales.vue'), meta: { modulo: 'legajos' } },
      { path: 'secretaria/licencias', name: 'LicenciasAdmin', component: () => import('@/components/panel-admin/secretaria/LicenciasAdmin.vue'), meta: { modulo: 'licencias' } },
      { path: 'secretaria/eventos-notificaciones', name: 'GestionEventos', component: () => import('@/components/panel-admin/secretaria/GestionEventos.vue'), meta: { modulo: 'eventos' } },
      { path: 'secretaria/permisos', name: 'PermisosAdmin', component: () => import('@/components/panel-admin/secretaria/PermisosAdmin.vue'), meta: { modulo: 'permisos' } },
      { path: 'secretaria/grupos', name: 'GruposAdmin', component: () => import('@/components/panel-admin/secretaria/GruposAdmin.vue'), meta: { modulo: 'grupos' } },
      { path: 'secretaria/solicitudes-institucionales', name: 'SolicitudesInstitucionales', component: () => import('@/components/panel-admin/secretaria/SolicitudesInstitucionales.vue'), meta: { modulo: 'solicitudes_institucionales' } },
      { path: 'secretaria/notificaciones-push', name: 'NotificacionesPushAdmin', component: () => import('@/components/panel-admin/secretaria/NotificacionesPushAdmin.vue'), meta: { modulo: 'notificaciones_generales' } },
      { path: 'secretaria/aptos-medicos', name: 'AptosMedicosAdmin', component: () => import('@/components/panel-admin/secretaria/AptosMedicosAdmin.vue'), meta: { modulo: 'aptos_medicos' } },

      // --- DESIGNACIONES ---

      { path: 'designaciones/disponibilidad-licencias', name: 'DisponibilidadLicencias', component: () => import('@/components/panel-admin/designaciones/DisponibilidadLicencias.vue'), meta: { modulo: 'disponibilidad_licencias' } },
      { path: 'designaciones/partidos', name: 'CargaPartidos', component: () => import('@/components/panel-admin/designaciones/CargaPartidos.vue'), meta: { modulo: 'partidos' } },
      { path: 'designaciones/mini', name: 'DesignacionesMini', component: () => import('@/components/panel-admin/designaciones/DesignacionesMini.vue'), meta: { modulo: 'partidos' } },
      { path: 'designaciones/designaciones-rechazadas', name: 'DesignacionesRechazadas', component: () => import('@/components/panel-admin/designaciones/DesignacionesRechazadas.vue'), meta: { modulo: 'designaciones_rechazadas' }, },
      { path: 'designaciones/reparto', name: 'RepartoDesignaciones', component: () => import('@/components/panel-admin/designaciones/RepartoDesignaciones.vue'), meta: { modulo: 'reparto_designaciones' } },
      { path: 'designaciones/orden-merito', name: 'OrdenMeritoAdmin', component: () => import('@/components/panel-admin/designaciones/OrdenMeritoAdmin.vue'), meta: { modulo: 'orden_merito', rolesAdmin: ['coordinador general'] } },

      // --- TRIBUNAL ---

      { path: 'tribunal/sanciones', name: 'TribunalSanciones', component: () => import('@/components/panel-admin/etica/SancionesListado.vue'), meta: { modulo: 'sanciones' } },
      { path: 'tribunal/cargar-sancion', name: 'TribunalCargar', component: () => import('@/components/panel-admin/etica/CargarSanciones.vue'), meta: { modulo: 'cargar_sancion' } },

      // --- TESORERÍA ---

      { path: 'tesoreria/datos-personales', name: 'DatosPersonales', component: () => import('@/components/panel-admin/tesoreria/DatosPersonales.vue'), meta: { modulo: 'datos_personales' } },
      { path: 'tesoreria/aportes-pagos', name: 'TesoreriaAportes', component: () => import('@/components/panel-admin/tesoreria/AportesPagos.vue'), meta: { modulo: PERMISOS_APORTES } },
      { path: 'tesoreria/aportes-pagos/valores', name: 'TesoreriaValores', component: () => import('@/components/panel-admin/tesoreria/ValoresAporte.vue'), meta: { modulo: 'valores_aporte' } },
      { path: 'tesoreria/aportes-pagos/viaticos', name: 'TesoreriaViaticos', component: () => import('@/components/panel-admin/tesoreria/CanchasViatico.vue'), meta: { modulo: 'valores_aporte' } },
      { path: 'tesoreria/aportes-pagos/atrasos', name: 'TesoreriaAtrasos', component: () => import('@/components/panel-admin/tesoreria/RecargosAtraso.vue'), meta: { modulo: 'cierres' } },
      { path: 'tesoreria/aportes-pagos/cuenta', name: 'TesoreriaCuenta', component: () => import('@/components/panel-admin/tesoreria/CuentaCobro.vue'), meta: { modulo: PERMISOS_APORTES } },
      { path: 'tesoreria/aportes-pagos/verificar', name: 'TesoreriaVerificar', component: () => import('@/components/panel-admin/tesoreria/AportesAVerificar.vue'), meta: { modulo: PERMISOS_APORTES } },
      { path: 'tesoreria/aportes-pagos/recargos', name: 'TesoreriaRecargos', component: () => import('@/components/panel-admin/tesoreria/RecargosPorcentaje.vue'), meta: { modulo: 'recargos' } },
      { path: 'tesoreria/aportes-pagos/movimientos', name: 'TesoreriaMovimientos', component: () => import('@/components/panel-admin/tesoreria/MovimientosTesoreria.vue'), meta: { modulo: 'movimientos' } },
      { path: 'tesoreria/aportes-pagos/cierres', name: 'TesoreriaCierres', component: () => import('@/components/panel-admin/tesoreria/CierresTesoreria.vue'), meta: { modulo: 'cierres' } },
      { path: 'tesoreria/aportes-pagos/estado-cuenta', name: 'TesoreriaEstadoCuenta', component: () => import('@/components/panel-admin/tesoreria/EstadoCuentaGeneral.vue'), meta: { modulo: 'estado_cuenta' } },
      { path: 'tesoreria/indumentaria', name: 'TesoreriaIndumentaria', component: () => import('@/components/panel-admin/tesoreria/IndumentariaAdmin.vue'), meta: { modulo: PERMISOS_INDUMENTARIA } },
      { path: 'tesoreria/indumentaria/stock', name: 'IndumentariaStock', component: () => import('@/components/panel-admin/tesoreria/StockIndumentaria.vue'), meta: { modulo: 'indumentaria_stock' } },
      { path: 'tesoreria/indumentaria/pedidos', name: 'IndumentariaPedidos', component: () => import('@/components/panel-admin/tesoreria/PedidosRealizados.vue'), meta: { modulo: 'indumentaria_pedidos' } },
      { path: 'tesoreria/ingresos-egresos', name: 'TesoreriaCaja', component: () => import('@/components/panel-admin/tesoreria/IngresosEgresos.vue'), meta: { modulo: 'caja' } },
      { path: 'tesoreria/balance', name: 'TesoreriaBalance', component: () => import('@/components/panel-admin/tesoreria/BalanceTesoreria.vue'), meta: { modulo: 'caja' } },
      { path: 'tesoreria/pagos-curso', name: 'PagosCurso', component: () => import('@/components/panel-admin/curso-arbitros/pagos/PagosCurso.vue'), meta: { modulo: 'pagos_curso' } },

      // --- HERRAMIENTAS ---
      { path: 'facturacion', name: 'InstitucionesCuitAdmin', component: () => import('@/components/panel-admin/facturacion/InstitucionesCuitAdmin.vue'), meta: { modulo: 'facturacion' } },
      { path: 'catalogo-preguntas', name: 'CatalogoPreguntasAdmin', component: () => import('@/components/panel-admin/catalogo-preguntas/CatalogoPreguntasAdmin.vue'), meta: { modulo: 'catalogo_preguntas' } },
      { path: 'seguimiento-examenes', name: 'SeguimientoExamenesAdmin', component: () => import('@/components/panel-admin/seguimiento-examenes/SeguimientoExamenesAdmin.vue'), meta: { modulo: 'seguimiento_examenes' } },
      { path: 'prode', name: 'ProdeAdmin', component: () => import('@/components/panel-admin/prode/ProdeAdmin.vue'), meta: { modulo: 'prode' } },
      { path: 'duelo', name: 'DueloAdmin', component: () => import('@/components/panel-admin/duelo/DueloAdmin.vue'), meta: { modulo: 'duelos' } },
      { path: 'carrera', name: 'CarreraAdmin', component: () => import('@/components/panel-admin/carrera/CarreraAdmin.vue'), meta: { modulo: 'carrera' } },

      // --- INFORMES ---
      { path: 'informes', name: 'InformesAdmin', component: () => import('@/components/panel-admin/informes/InformesAdmin.vue'), meta: { modulo: 'informes' } },

      // --- MENÚ (pestaña de la barra inferior en celular) ---
      { path: 'menu', name: 'AdminMenu', component: () => import('@/components/panel-admin/AdminMenu.vue') },

      // --- DESARROLLO ARBITRAL ---

      { path: 'desarrollo-arbitral/aaab-tv', name: 'AaabTvAdmin', component: () => import('@/components/panel-admin/desarrollo-arbitral/AaabTvAdmin.vue'), meta: { modulo: 'aaab_tv' } },
      { path: 'desarrollo-arbitral/observaciones', name: 'ObservacionesAdmin', component: () => import('@/components/panel-admin/desarrollo-arbitral/ObservacionesAdmin.vue'), meta: { modulo: 'observaciones' } },
      { path: 'desarrollo-arbitral/reuniones-mensuales', name: 'ReunionesAdmin', component: () => import('@/components/panel-admin/desarrollo-arbitral/ReunionesAdmin.vue'), meta: { modulo: 'reuniones_mensuales' } },
      { path: 'desarrollo-arbitral/resumen-arbitros', name: 'ResumenArbitrosAdmin', component: () => import('@/components/panel-admin/desarrollo-arbitral/PlanillaGeneralAdmin.vue'), meta: { modulo: ['planilla_arbitros', 'planilla_observaciones'] } },
      { path: 'desarrollo-arbitral/habilitacion-examenes', name: 'HabilitacionExamenes', component: () => import('@/components/panel-admin/desarrollo-arbitral/HabilitacionExamenes.vue'), meta: { modulo: 'habilitacion_examenes' } },
      { path: 'desarrollo-arbitral/habilitacion-examenes-asamblea', redirect: { name: 'HabilitacionExamenes' } },
      { path: 'desarrollo-arbitral/planilla-general-observaciones', redirect: { name: 'ResumenArbitrosAdmin', query: { pestana: 'observaciones' } } },

      // --- CURSOS ---

      { path: 'curso-arbitros/tablero', name: 'TableroCursoAdmin', component: () => import('@/components/panel-admin/curso-arbitros/TableroCursoAdmin.vue'), meta: { modulo: 'curso' }},
      // Alumnos y Clases y mini: pantallas en pestañas; las direcciones viejas abren la pestaña que corresponde
      { path: 'curso-arbitros/alumnos', name: 'AlumnosCursoAdmin', component: () => import('@/components/panel-admin/curso-arbitros/SeccionPestanasCurso.vue'), props: { grupo: 'alumnos' }, meta: { modulo: ['legajos_curso', 'alumnos_regulares'] }},
      { path: 'curso-arbitros/clases-mini', name: 'ClasesMiniCursoAdmin', component: () => import('@/components/panel-admin/curso-arbitros/SeccionPestanasCurso.vue'), props: { grupo: 'clases' }, meta: { modulo: ['clases_asistencia', 'encuentros_mini'] }},
      { path: 'curso-arbitros/legajos-curso', redirect: to => ({ path: '/panel-admin/curso-arbitros/alumnos', query: { ...to.query, pestana: 'inscripciones' } }) },
      { path: 'curso-arbitros/observaciones-curso', name: 'ObservacionesCursoAdmin', component: () => import('@/components/panel-admin/curso-arbitros/ObservacionesCursoAdmin.vue'), meta: { modulo: 'observaciones_curso' }},
      { path: 'curso-arbitros/alumnos-regulares', redirect: to => ({ path: '/panel-admin/curso-arbitros/alumnos', query: { ...to.query, pestana: 'regulares' } }) },
      { path: 'curso-arbitros/encuentros-mini', redirect: to => ({ path: '/panel-admin/curso-arbitros/clases-mini', query: { ...to.query, pestana: 'mini' } }) },
      { path: 'curso-arbitros/cronograma', redirect: to => ({ path: '/panel-admin/curso-arbitros/clases-mini', query: { ...to.query, pestana: 'clases' } }) },
      { path: 'curso-arbitros/examenes-curso', name: 'ExamenesCursoAdmin', component: () => import('@/components/panel-admin/curso-arbitros/ExamenesCursoAdmin.vue'), meta: { modulo: 'examenes_curso' }},
      { path: 'curso-arbitros/configuracion-examenes', redirect: { path: '/panel-admin/curso-arbitros/examenes-curso', query: { pestana: 'configuracion' } } },
      { path: 'curso-arbitros/practicas-catalogo', name: 'PracticasCatalogoCursoAdmin', component: () => import('@/components/panel-admin/curso-arbitros/PracticasCatalogoCursoAdmin.vue'), meta: { modulo: 'practicas_catalogo' }},
      { path: 'curso-arbitros/notificaciones-push', name: 'NotificacionesPushCursoAdmin', component: () => import('@/components/panel-admin/curso-arbitros/NotificacionesPushCursoAdmin.vue'), meta: { modulo: 'notificaciones_curso' }},
      { path: 'curso-arbitros/aptos-medicos', name: 'AptosMedicosCursoAdmin', component: () => import('@/components/panel-admin/secretaria/AptosMedicosAdmin.vue'), props: { tipo: 'curso' }, meta: { modulo: 'aptos_medicos_curso' } },
      { path: 'curso-arbitros/pagos-curso', name: 'PagosCursoArbitros', component: () => import('@/components/panel-admin/curso-arbitros/pagos/PagosCurso.vue'), meta: { modulo: 'cuotas_curso' } },


    ]
  }
]

const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  routes,
  scrollBehavior(_to, _from, _savedPosition) {
    return { top: 0 }
  },
})

router.beforeEach(async (to, from, next) => {
  const estaLogueado = auth.isLoggedIn()
  const user = auth.getUser()
  const userRole = user?.rol
  const esAutoridad = !!user?.esAutoridad

  // En la app instalada no hay menú del sitio web: cualquier página pública (Home, Descargas, etc.)
  // lleva al panel, o al login si todavía no se inició sesión
  if (esAppInstalada() && !to.path.startsWith('/panel-') && !PUBLICAS_EN_APP.includes(to.name)) {
    return next(estaLogueado ? rutaPanel(user) : '/login-arbitro')
  }

  if (to.matched.some(record => record.meta.requiresAuth)) {
    if (!estaLogueado) {
      // Después de iniciar sesión vuelve a la página que se quería abrir
      return next({ path: '/login-arbitro', query: { volver: to.fullPath } })
    }

    // Los alumnos del curso solo usan su panel
    if (userRole === 'alumno_curso' && !to.path.startsWith('/panel-curso')) {
      return next('/panel-curso')
    }

    if (to.path.startsWith('/panel-arbitro') && esAutoridad) {
      // Enlace directo a un clip de AAAB TV: la autoridad lo abre en su pestaña AAAB TV del panel admin
      if (to.path.startsWith('/panel-arbitro/aaab-tv') && to.query.clip) {
        return next({ path: '/panel-admin/desarrollo-arbitral/aaab-tv', query: { vista: 'tv', clip: to.query.clip } })
      }
      return next('/panel-admin')
    }

    if (to.matched.some(record => record.meta.soloAutoridad) && !esAutoridad) {
      return next('/panel-arbitro')
    }

    const matchedRecord = [...to.matched].reverse().find(record => record.meta.roles)
    const rolesPermitidos = matchedRecord ? matchedRecord.meta.roles : null

    // Se compara como texto: el rol puede venir como número o como string según el endpoint
    const idsPermitidos = [...to.matched].reverse().find(record => record.meta.idsPermitidos)?.meta.idsPermitidos
    const rolValido = !rolesPermitidos || rolesPermitidos.some(rol => String(rol) === String(userRole))
    const idValido = !idsPermitidos || idsPermitidos.some(id => String(id) === String(user?.id))

    if (!rolValido || !idValido) {
      return esAutoridad ? next('/panel-admin') : next('/panel-arbitro')
    }

    if (to.meta.soloCarrera && !await useAccesoCarrera().consultarAcceso()) return next('/panel-arbitro')

    const registroModulo = [...to.matched].reverse().find(record => record.meta.modulo)
    const moduloRequerido = registroModulo?.meta.modulo
    if (moduloRequerido) {
      const { cargarPermisos, tieneAcceso } = usePermisos()
      await cargarPermisos()
      if (!tieneAcceso(moduloRequerido, registroModulo.meta.rolesAdmin)) return next('/panel-admin')
    }

    next()
  } else {
    next()
  }
})

actualizarAlCambiarDeSeccion(router)

// Tema claro/oscuro: solo dentro de los paneles; las páginas públicas quedan con sus colores
router.afterEach((to) => setRutaActual(to.path))

export default router
