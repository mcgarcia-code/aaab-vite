<template>
  <div class="panel-layout">
   <div class="panel-cuerpo">

    <!-- ============ MENÚ LATERAL (solo escritorio) ============ -->
    <MenuLateral
      inicio="/panel-arbitro"
      :grupos="gruposModulos"
      :nombre="nombreFormateado"
      :subtitulo="`Árbitro · ID ${arbitro.id}`"
      :foto="urlFoto"
      perfil-interactivo
      :perfil-abierto="mostrarMenuPerfil"
      clave-almacenamiento="panelArbitro.menuColapsado"
      @perfil="mostrarMenuPerfil = !mostrarMenuPerfil"
      @error-foto="onErrorFoto"
    />

    <div class="panel-principal">
    <!-- ============ HEADER UNIFICADO ============ -->
    <header class="panel-header">
      <div class="panel-header-inner d-flex align-items-center gap-2 px-3 px-md-4 py-2">

        <!-- Inicio: foto (solo celular, lleva al Menú) + fecha (solo celular) + saludo.
             En escritorio la foto está en el menú lateral -->
        <div v-if="esInicio" class="d-flex align-items-center gap-3 min-w-0">
          <RouterLink to="/panel-arbitro/menu" class="d-lg-none flex-shrink-0" aria-label="Ir al menú y perfil">
            <img :src="urlFoto" @error="onErrorFoto" class="perfil-img" alt="">
          </RouterLink>
          <div class="min-w-0">
            <span class="fecha-hoy d-lg-none">{{ fechaHoy }}</span>
            <h1 class="titulo-seccion text-truncate m-0">Hola, {{ primerNombre }}</h1>
          </div>
        </div>

        <!-- Pestaña Menú (celular): es una pestaña, no lleva flecha para volver -->
        <h1 v-else-if="esMenu" class="titulo-seccion text-truncate m-0">Menú</h1>

        <!-- Secciones internas: flecha para volver + título -->
        <template v-else>
          <button type="button" class="btn-icono" @click="handleVolver" :aria-label="esRutaProfunda ? 'Volver atrás' : 'Volver al inicio'">
            <i class="bi bi-arrow-left"></i>
          </button>
          <h1 class="titulo-seccion text-truncate m-0">{{ tituloSeccion }}</h1>
          <BotonManual />
        </template>

        <!-- Campanita solo en escritorio: en celular las notificaciones están en la barra inferior -->
        <div class="campanita dropdown d-none d-lg-block">
            <button class="btn-icono position-relative" data-bs-toggle="dropdown" data-bs-display="static" aria-expanded="false"
                    :aria-label="notificacionesNoLeidas > 0 ? `Notificaciones, ${notificacionesNoLeidas} sin leer` : 'Notificaciones'">
              <i class="bi bi-bell-fill"></i>
              <span v-if="notificacionesNoLeidas > 0" class="badge-notif">{{ notificacionesNoLeidas }}</span>
            </button>

            <!-- Agregamos w-100 y max-width para que sea responsivo nativamente sin romper la pantalla en móviles -->
            <ul class="dropdown-menu dropdown-menu-end shadow-lg py-0 overflow-hidden dropdown-notificaciones" style="max-width: 95vw;">
              <li class="p-3 bg-light border-bottom d-flex justify-content-between align-items-center">
                <h6 class="m-0 fw-bold text-dark">Nuevas Notificaciones</h6>
                <span v-if="notificacionesNoLeidas > 0" class="badge bg-danger rounded-pill">{{ notificacionesNoLeidas }}</span>
              </li>

              <div class="notification-list">
                <li v-for="notif in notificacionesPendientes" :key="notif.id" class="border-bottom bg-light bg-opacity-50">
                  <RouterLink :to="destinoNotificacion(notif) || '/panel-arbitro/historial-notificaciones'" class="dropdown-item py-3 px-3 text-wrap" @click="marcarLeida(notif)">
                    <div class="d-flex gap-3 align-items-start">
                      <div class="icon-circle flex-shrink-0 shadow-sm" :class="getIconoNotificacion(notif.tipo).bg">
                        <i :class="['bi', getIconoNotificacion(notif.tipo).icono, 'text-white']"></i>
                      </div>
                      <div class="flex-grow-1">
                        <p class="mb-1 text-dark small fw-bold lh-12">
                          {{ notif.titulo }}
                          <span class="d-inline-block ms-1 bg-danger rounded-circle" style="width: 6px; height: 6px;"></span>
                        </p>
                        <p class="mb-1 text-muted texto-075 mensaje-notificacion" style="line-height: 1.3;">{{ notif.mensaje }}</p>
                        <small class="text-muted fw-bold texto-065">{{ notif.fecha }}</small>
                      </div>
                    </div>
                  </RouterLink>
                </li>

                <li v-if="notificacionesPendientes.length === 0" class="p-4 text-center text-muted">
                  <i class="bi bi-bell-slash fs-3 d-block mb-2 opacity-50"></i>
                  <small>No tenés notificaciones nuevas</small>
                </li>
              </div>

              <li class="p-2 text-center border-top bg-light d-flex flex-column gap-2">
                <button v-if="notificacionesNoLeidas > 0" @click.stop="marcarLeidas" class="btn btn-link btn-sm text-decoration-none text-muted small fw-bold p-0">
                  Marcar como leídas
                </button>
                <RouterLink to="/panel-arbitro/historial-notificaciones" class="btn btn-link btn-sm text-decoration-none text-dark small fw-bold p-0">
                  Ver historial completo
                </RouterLink>
              </li>
            </ul>
        </div>
      </div>
    </header>


    <!-- ============ MENU DE PERFIL ============ -->
    <MenuPerfil
      :abierto="mostrarMenuPerfil"
      :foto="urlFoto"
      :nombre="nombreFormateado"
      :subtitulo="`ID Árbitro ${arbitro.id}`"
      ruta-datos="/panel-arbitro/datos"
      ruta-credencial="/panel-arbitro/credencial"
      :texto-credencial="`Carnet oficial ${anioActual}`"
      @cerrar="cerrarMenuPerfil"
      @cambiar-foto="abrirSelectorFoto"
      @ampliar-foto="abrirFotoAmpliada"
      @salir="cerrarSesion"
      @error-foto="onErrorFoto"
    />

    <div class="container-fluid panel-contenido px-3 px-md-4 py-2">
      <RouterView />
    </div>
    </div>
   </div>

    <!-- ============ BARRA INFERIOR (celular y tablet) ============ -->
    <BarraInferior :items="itemsBarraInferior" />

    <!-- Foto de perfil: ampliada y cambio con recorte -->
    <EditorFotoPerfil
      ref="editorFoto"
      :foto="urlFoto"
      entity="datos_personales"
      action="actualizarFoto"
      @actualizada="versionFoto = Date.now()"
      @aviso="(m) => toastRef?.mostrar(m)"
    />

    <!-- Toasts de feedback -->
    <ToastNotificacion ref="toastRef" />
  </div>
</template>

<script setup>
import { ref, onMounted, onUnmounted, computed, watch, provide } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { auth } from '@/api/auth'
import { quitarDeEsteDispositivo } from '@/composables/usePush'
import { useHead } from '@unhead/vue'
import { api } from '@/api/api'
import EditorFotoPerfil from '@/components/comunes/EditorFotoPerfil.vue'
import '@/assets/css/panel.css'
import ToastNotificacion from '@/components/ToastNotificacion.vue'
import { destinoNotificacion } from '@/utils/notificaciones'
import { useModulosArbitro } from '@/composables/useModulosArbitro'
import MenuLateral from '@/components/comunes/MenuLateral.vue'
import BotonManual from '@/components/comunes/BotonManual.vue'
import MenuPerfil from '@/components/comunes/MenuPerfil.vue'
import BarraInferior from '@/components/comunes/BarraInferior.vue'
import { FOTO_SIN_FOTO } from '@/utils/fotoPorDefecto'

// Módulos del menú lateral (escritorio)
const { gruposModulos } = useModulosArbitro()

const route = useRoute()
const router = useRouter()

// Referencia al componente de toasts
const toastRef = ref(null)

// Datos del Árbitro
const arbitro = ref(auth.getUser() || {})
const editorFoto = ref(null)

// Cache-buster: se actualiza al subir una foto nueva para forzar la recarga de la imagen
const versionFoto = ref(Date.now())

const urlFoto = computed(() => {
  if (!arbitro.value || !arbitro.value.dni) {
    return FOTO_POR_DEFECTO
  }
  const dniLimpio = String(arbitro.value.dni).trim()
  return `https://arbitroshandball.com.ar/uploads/carnet-arbitros/${dniLimpio}.webp?t=${versionFoto.value}`
})

const FOTO_POR_DEFECTO = FOTO_SIN_FOTO

const onErrorFoto = (e) => {
  if (e.target.src !== FOTO_POR_DEFECTO) e.target.src = FOTO_POR_DEFECTO
}

// Capitaliza cada palabra respetando tildes y ñ (\b\w no las reconoce)
const nombreFormateado = computed(() => {
  const nombre = arbitro.value.nombre || ''
  return nombre.toLowerCase().replace(/(^|\s)(\S)/g, (_, espacio, letra) => espacio + letra.toUpperCase())
})

const primerNombre = computed(() => nombreFormateado.value.split(' ')[0] || '')

// =======================================================
// HEADER: inicio vs secciones internas
// =======================================================
const esInicio = computed(() => route.name === 'PanelInicio')
const esMenu = computed(() => route.name === 'PanelMenu')

// Barra inferior (celular): Inicio · Designaciones · Avisos (notificaciones sin leer) · Menú
const itemsBarraInferior = computed(() => [
  { to: '/panel-arbitro', label: 'Inicio', icono: 'bi-house-door', iconoActivo: 'bi-house-door-fill', exacta: true },
  { to: '/panel-arbitro/designaciones', label: 'Designaciones', icono: 'bi-calendar4-week' },
  { to: '/panel-arbitro/historial-notificaciones', label: 'Avisos', icono: 'bi-bell', badge: notificacionesNoLeidas.value || null },
  { to: '/panel-arbitro/menu', label: 'Menú', icono: 'bi-list' }
])

// Fecha de hoy para el saludo del Inicio en celular (ej. "Jueves 20 de noviembre")
const fechaHoy = (() => {
  const texto = new Date().toLocaleDateString('es-AR', { weekday: 'long', day: 'numeric', month: 'long' }).replace(',', '')
  return texto.charAt(0).toUpperCase() + texto.slice(1)
})()

const TITULOS_SECCION = {
  PanelAaabTv: 'AAAB TV',
  PanelLicencia: 'Licencias',
  PanelDatos: 'Datos personales',
  PanelDisponibilidad: 'Disponibilidad',
  PanelSanciones: 'Tribunal de Ética',
  PanelCredencial: 'Credencial digital',
  PanelRendimiento: 'Rendimiento',
  PanelMisObservaciones: 'Observaciones recibidas',
  PanelAportes: 'Aportes',
  Observaciones: 'Observaciones realizadas',
  ObservacionesCarga: 'Partidos Fe.Me.Bal',
  ObservacionesMias: 'Historial de observaciones',
  ObservacionesMini: 'Encuentros de Mini',
  PanelCoordinadoresAdmin: 'Coordinadores',
  CoordinadoresResumen: 'Planilla general',
  CoordinadoresReuniones: 'Reuniones mensuales',
  CoordinadoresDesignaciones: 'Designaciones de mi grupo',
  CoordinadoresDisponibilidad: 'Disponibilidad horaria',
  CoordinadoresOrdenMerito: 'Orden de mérito',
  InformesCoordinadores: 'Informes',
  PanelIndumentaria: 'Indumentaria',
  RealizarPedido: 'Nuevo pedido',
  MisPedidos: 'Pedidos',
  InstitucionesCuit: 'Facturación',
  HistorialNotificacionesArbitro: 'Notificaciones',
  PanelContactosCelulares: 'Contactos',
  DelegadoTecnico: 'Delegado técnico',
  DesignacionesArbitro: 'Designaciones',
  ExamenesArbitro: 'Exámenes',
  PracticaCatalogo: 'Practicar catálogo',
  InformesArbitro: 'Informes',
  ProdeArbitro: 'Prode Mundial 2027',
  DueloArbitro: 'Duelo de reglamento',
  CarreraArbitro: 'Mi carrera de árbitro',
  PanelMenu: 'Menú'
}

const tituloSeccion = computed(() => TITULOS_SECCION[route.name] || 'Panel árbitro')

// =======================================================
// MENU DE PERFIL
// =======================================================
const mostrarMenuPerfil = ref(false)
const anioActual = new Date().getFullYear()

const cerrarMenuPerfil = () => {
  mostrarMenuPerfil.value = false
}

const abrirFotoAmpliada = () => {
  cerrarMenuPerfil()
  editorFoto.value?.ampliar()
}

const abrirSelectorFoto = () => {
  cerrarMenuPerfil()
  editorFoto.value?.abrirSelector()
}

const onTeclaMenuPerfil = (e) => {
  if (e.key === 'Escape' && mostrarMenuPerfil.value) cerrarMenuPerfil()
}

// Si cambia la ruta (ej: atrás del navegador) el menú no queda abierto
watch(() => route.fullPath, cerrarMenuPerfil)

const esRutaProfunda = computed(() => {
  const segmentos = route.path.split('/').filter(p => p !== '')
  return segmentos.length > 2
})

const handleVolver = () => {
  if (esRutaProfunda.value) {
    router.back()
  } else {
    router.push('/panel-arbitro')
  }
}

const cerrarSesion = async () => {
  cerrarMenuPerfil()
  // Este dispositivo deja de recibir los avisos de quien sale (como mucho se espera 2 s)
  await Promise.race([
    quitarDeEsteDispositivo().catch(err => console.error('Error al quitar el push:', err)),
    new Promise(resolver => setTimeout(resolver, 2000))
  ])
  auth.logout()
}

// =======================================================
// LÓGICA DE NOTIFICACIONES
// =======================================================

const notificaciones = ref([])

// 1. Filtramos solo las que no están leídas para mostrarlas en la campanita
const notificacionesPendientes = computed(() => {
  return notificaciones.value.filter(n => Number(n.leida) === 0)
})

// 2. El contador ahora se basa en el filtro anterior
const notificacionesNoLeidas = computed(() => notificacionesPendientes.value.length)

const getIconoNotificacion = (tipo) => {
  switch (tipo) {
    case 'success': return { icono: 'bi-check-circle', bg: 'bg-success' }
    case 'danger': return { icono: 'bi-exclamation-octagon', bg: 'bg-danger' }
    case 'warning': return { icono: 'bi-exclamation-triangle', bg: 'bg-warning text-dark' }
    case 'info': return { icono: 'bi-info-circle', bg: 'bg-secondary' }
    case 'general': return { icono: 'bi-megaphone', bg: 'bg-primary' }
    default: return { icono: 'bi-bell', bg: 'bg-secondary' }
  }
}

const obtenerNotificaciones = async () => {
  try {
    const res = await api.get({ entity: 'notificaciones', action: 'obtenerNotificaciones' })
    if (res.ok) {
      notificaciones.value = res.payload
    }
  } catch (error) {
    console.error('Error cargando notificaciones', error)
  }
}

const marcarLeidas = async () => {
  try {
    const res = await api.post({ entity: 'notificaciones', action: 'marcarLeidas' })
    if (res.ok) {
      notificaciones.value.forEach(n => n.leida = 1)
    }
    return !!res.ok
  } catch (error) {
    console.error('Error al marcar como leídas', error)
    return false
  }
}

// Al tocar una: se abre su sección y queda leída solo esa
const marcarLeida = async (notif) => {
  if (Number(notif.leida) === 1) return
  try {
    const res = await api.post({ entity: 'notificaciones', action: 'marcarLeidas', payload: { id: notif.id } })
    if (res.ok) notif.leida = 1
  } catch (error) {
    console.error('Error al marcar como leída', error)
  }
}

// Celular: la pestaña "Avisos" abre el historial. Al salir de ahí las damos por leídas
// (al salir y no al entrar, así en el historial todavía se ven cuáles eran nuevas)
watch(() => route.name, (nueva, anterior) => {
  if (anterior === 'HistorialNotificacionesArbitro' && nueva !== anterior && notificacionesNoLeidas.value > 0) {
    marcarLeidas()
  }
})

// La pestaña Menú usa la foto y las acciones de perfil que maneja este componente
// y el historial de notificaciones, la campanita
provide('panelArbitro', { obtenerNotificaciones, marcarLeidas, urlFoto, abrirSelectorFoto, cerrarSesion, onErrorFoto })

onMounted(() => {
  window.addEventListener('keydown', onTeclaMenuPerfil)
  if (auth.isLoggedIn()) {
    auth.startInactivityTimer()
    obtenerNotificaciones()
  }
})

onUnmounted(() => {
  window.removeEventListener('keydown', onTeclaMenuPerfil)
})

useHead({
  title: 'Panel de Árbitro | AAAB',
  meta: [
    { name: 'description', content: 'Panel de control oficial para árbitros de la AAAB.' },
    { property: 'og:title', content: 'Panel de Árbitro | AAAB' },
    { property: 'og:image', content: 'https://arbitroshandball.com.ar/logo.png' }
  ],
})
</script>

<style scoped>
.panel-layout {
  position: relative;
  min-height: 100vh;
  background-color: var(--t-panel-fondo);
}

/* ============ ESTRUCTURA: menú lateral + contenido ============ */
.panel-cuerpo {
  display: flex;
  align-items: stretch;
}

.panel-principal {
  flex: 1 1 auto;
  min-width: 0;
  /* Celular: lugar para la barra inferior fija */
  padding-bottom: calc(96px + env(safe-area-inset-bottom));
}
@media (min-width: 992px) {
  .panel-principal { padding-bottom: 40px; }
}

.fecha-hoy {
  display: block;
  font-size: 0.8rem;
  color: var(--t-barra-texto-suave);
}

/* ============ HEADER UNIFICADO ============ */
.panel-header {
  background: var(--t-barra-fondo);
  border-bottom: 1px solid var(--t-barra-borde);
  position: relative;
  z-index: 90;
  margin-bottom: 8px;
}

.panel-header-inner {
  min-height: 68px;
}

.min-w-0 { min-width: 0; }

/* La campanita va a la derecha; si está el botón Manual, él ocupa ese lugar y ella queda al lado */
.campanita { margin-left: auto; }
.ms-auto + .campanita { margin-left: 0; }

.perfil-img {
  width: 44px;
  height: 44px;
  min-width: 44px;
  border-radius: 50%;
  object-fit: cover;
  border: 2px solid var(--t-avatar-borde);
}

.saludo {
  font-size: 1rem;
  font-weight: 700;
  color: var(--t-barra-texto);
  line-height: 1.2;
  max-width: 100%;
}

.btn-icono {
  width: 44px;
  height: 44px;
  min-width: 44px;
  border-radius: 50%;
  border: 0;
  background: var(--t-barra-elevado);
  color: var(--t-barra-texto);
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 1.1rem;
  transition: background 0.2s;
}
.btn-icono:hover, .btn-icono:focus-visible { background: var(--t-barra-elevado-hover); }

.titulo-seccion {
  font-size: 1.1rem;
  font-weight: 700;
  color: var(--t-barra-texto);
  min-width: 0;
}

.badge-notif {
  position: absolute;
  top: 2px;
  right: 0;
  min-width: 18px;
  height: 18px;
  padding: 0 4px;
  border-radius: 8px;
  background: #dc2626;
  color: #fff;
  font-size: 0.7rem;
  font-weight: 700;
  display: flex;
  align-items: center;
  justify-content: center;
  border: 2px solid var(--t-barra-fondo);
}

.dropdown-notificaciones {
  width: 350px;
  border-radius: 12px;
  margin-top: 15px;
}

.cursor-pointer {
  cursor: pointer;
}

.dropdown-item {
  transition: background-color 0.2s;
  white-space: normal;
}

/* Campanita: respeta los renglones y muestra hasta 4 líneas (completo en «Avisos») */
.mensaje-notificacion {
  white-space: pre-line;
  display: -webkit-box;
  -webkit-line-clamp: 4;
  -webkit-box-orient: vertical;
  overflow: hidden;
}

.dropdown-item:active {
  background-color: var(--o-chip, #f1f5f9) !important;
  color: inherit;
}

.dropdown-item:hover {
  background-color: var(--o-chip, #e2e8f0);
}

.icon-circle {
  width: 36px;
  height: 36px;
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 1.1rem;
}

.notification-list {
  max-height: 50vh; /* Cambiado a vh para mejor soporte en pantallas chicas */
  overflow-y: auto;
}

.notification-list::-webkit-scrollbar {
  width: 6px;
}
.notification-list::-webkit-scrollbar-track {
  background: var(--o-chip, #f1f1f1);
}
.notification-list::-webkit-scrollbar-thumb {
  background: #cbd5e1;
  border-radius: 12px;
}
.notification-list::-webkit-scrollbar-thumb:hover {
  background: #94a3b8;
}

</style>
