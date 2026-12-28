<template>
  <div class="container-fluid py-0 animate__animated animate__fadeIn">

    <div class="card shadow border-0 mb-4 w-100 mx-auto radio-12 overflow-hidden">

      <div class="card-header bg-white py-3 d-flex flex-column flex-md-row justify-content-between align-items-md-center border-bottom gap-3">
        <p class="seccion-descripcion">Revisá todos tus avisos y alertas pasadas. Tocá uno para ir a su sección.</p>
        <div class="d-flex flex-wrap gap-2 align-items-center justify-content-center">
          <BotonHerramienta v-if="hayNuevas" tipo="enlace" icono="bi-check2-all" texto="Marcar todas como leídas" :solo-icono-en-celular="false" :cargando="marcando" @click="marcarTodas" />
          <BotonHerramienta tipo="actualizar" :cargando="cargando" @click="actualizar" />
        </div>
      </div>

      <div class="card-body bg-white p-3 p-md-4">

        <TarjetaAvisosPush />

        <EstadoCargando v-if="cargando" texto="Cargando historial" />

        <EstadoError v-else-if="errorCarga" @reintentar="cargarHistorial" />

        <EstadoVacio v-else-if="notificaciones.length === 0" icono="bi-bell-slash"
                     titulo="Historial limpio" mensaje="No tenés ninguna notificación registrada." />

        <!-- LISTA UNIFICADA (Reemplaza a la tabla hackeada por CSS) -->
        <div v-else class="border rounded shadow-sm overflow-hidden">

          <!-- Encabezado de Columnas (Solo visible en Escritorio) -->
          <div class="row g-0 d-none d-md-flex bg-light border-bottom p-2 fw-bold text-uppercase text-muted texto-075">
            <div class="col-md-2 ps-3">Fecha</div>
            <div class="col-md-3">Tipo</div>
            <div class="col-md-5">Mensaje</div>
            <div class="col-md-2 text-center pe-3">Estado</div>
          </div>

          <!-- Filas de Datos -->
          <div class="d-flex flex-column">
            <component :is="destinoNotificacion(notif) ? RouterLink : 'div'" v-for="notif in notificacionesPaginadas" :key="notif.id"
                 v-bind="destinoNotificacion(notif) ? { to: destinoNotificacion(notif) } : {}"
                 class="row g-0 align-items-center p-3 p-md-2 border-bottom notif-item text-decoration-none"
                 :class="Number(notif.leida) === 0 ? 'bg-unread' : 'bg-white'">

              <!-- HEADER MOBILE: Fecha y Estado (Se oculta en PC) -->
              <div class="col-12 d-md-none d-flex justify-content-between align-items-center mb-2 pb-2 border-bottom">
                <span class="text-muted small fw-bold">{{ notif.fecha }}</span>
                <span v-if="Number(notif.leida) === 1" class="estado-pill estado-gris d-inline-flex align-items-center gap-1">
                  <i class="bi bi-check2-all text-danger texto-14px"></i> Leída
                </span>
                <span v-else class="estado-pill estado-rojo">
                  Nueva
                </span>
              </div>

              <!-- COL 1: FECHA (Escritorio) -->
              <div class="col-md-2 d-none d-md-block text-muted small fw-bold ps-3">
                {{ notif.fecha }}
              </div>

              <!-- COL 2: TIPO DE AVISO (Ambos) -->
              <div class="col-12 col-md-3 mb-2 mb-md-0 px-0 px-md-2">
                <span class="badge rounded-pill fw-bold d-inline-flex align-items-center gap-1 py-1 px-2" :class="getEstiloBadge(notif.tipo)">
                  <i class="texto-14px" :class="['bi', getIcono(notif.tipo)]"></i>
                  {{ notif.titulo }}
                </span>
              </div>

              <!-- COL 3: MENSAJE (Ambos) -->
              <div class="col-12 col-md-5 mb-0 mb-md-0 px-0 px-md-2 text-dark small lh-sm">
                <div class="texto-renglones">{{ notif.mensaje }}</div>
                <span v-if="destinoNotificacion(notif)" class="d-inline-block mt-1 text-danger fw-bold">Ver <i class="bi bi-arrow-right"></i></span>
              </div>

              <!-- COL 4: ESTADO (Escritorio) -->
              <div class="col-md-2 d-none d-md-flex justify-content-center pe-3">
                <span v-if="Number(notif.leida) === 1" class="estado-pill estado-gris d-inline-flex align-items-center gap-1">
                  <i class="bi bi-check2-all text-danger texto-14px"></i> Leída
                </span>
                <span v-else class="estado-pill estado-rojo">
                  Nueva
                </span>
              </div>

            </component>
          </div>
        </div>

        <!-- Paginación -->
        <BarraPaginacion v-model="paginaActual" :total="totalPaginas" class="mt-4" />

      </div>
    </div>

    <!-- Alerta de contacto -->
    <div class="alert alert-secondary mt-4 border-0 shadow-sm mx-auto w-100 radio-12">
      <div class="d-flex align-items-center">
        <i class="bi bi-info-square-fill me-3 fs-3 text-secondary opacity-75"></i>
        <div class="small text-dark lh-sm">
          Cualquier duda o consulta realizar a <a href="mailto:secretaria@arbitroshandball.com.ar" class="text-danger fw-bold text-decoration-none">secretaria@arbitroshandball.com.ar</a>
        </div>
      </div>
    </div>

  </div>
</template>

<script setup>
import BotonHerramienta from '@/components/comunes/BotonHerramienta.vue'
import EstadoError from '@/components/comunes/EstadoError.vue'
import EstadoCargando from '@/components/comunes/EstadoCargando.vue'
import EstadoVacio from '@/components/comunes/EstadoVacio.vue'
import TarjetaAvisosPush from '@/components/panel-arbitro/notificaciones/TarjetaAvisosPush.vue'
import { ref, computed, inject, onMounted } from 'vue'
import { RouterLink } from 'vue-router'
import BarraPaginacion from '@/components/comunes/BarraPaginacion.vue'
import { usePaginacion } from '@/composables/usePaginacion'
import { api } from '@/api/api'
import { useHead } from '@unhead/vue'
import { destinoNotificacion } from '@/utils/notificaciones'

useHead({
  title: 'Historial de Notificaciones | AAAB',
  meta: [
    { name: 'description', content: 'Historial completo de notificaciones del árbitro.' }
  ],
})

const notificaciones = ref([])
const cargando = ref(true)

const paginaActual = ref(1)
const registrosPorPagina = ref(10)

const { totalPaginas, paginados: notificacionesPaginadas } = usePaginacion(notificaciones, registrosPorPagina, paginaActual)



const getEstiloBadge = (tipo) => {
  switch (tipo) {
    case 'success': return 'bg-success-subtle text-success border border-success-subtle'
    case 'danger': return 'bg-danger-subtle text-danger border border-danger-subtle'
    case 'warning': return 'bg-warning-subtle text-dark border border-warning'
    case 'info': return 'bg-secondary-subtle text-secondary-emphasis border border-secondary-subtle'
    case 'general': return 'bg-primary-subtle text-primary-emphasis border border-primary-subtle'
    default: return 'bg-secondary-subtle text-secondary border border-secondary-subtle'
  }
}

const getIcono = (tipo) => {
  switch (tipo) {
    case 'success': return 'bi-check-circle'
    case 'danger': return 'bi-exclamation-octagon'
    case 'warning': return 'bi-exclamation-triangle'
    case 'info': return 'bi-info-circle'
    case 'general': return 'bi-megaphone'
    default: return 'bi-bell'
  }
}

const errorCarga = ref(false)
const cargarHistorial = async () => {
  cargando.value = true
  errorCarga.value = false
  try {
    const res = await api.get({ entity: 'notificaciones', action: 'obtenerNotificaciones' })
    if (res.ok) {
      notificaciones.value = res.payload
    } else {
      errorCarga.value = true
    }
  } catch (error) {
    console.error('Error obteniendo historial de notificaciones', error)
    errorCarga.value = true
  } finally {
    cargando.value = false
  }
}

// La campanita del panel usa la misma información: se actualiza junto con el historial
const panelArbitro = inject('panelArbitro')
const toast = inject('toast')
const actualizar = () => {
  cargarHistorial()
  panelArbitro.obtenerNotificaciones()
}

const hayNuevas = computed(() => notificaciones.value.some(n => Number(n.leida) === 0))
const marcando = ref(false)
const marcarTodas = async () => {
  marcando.value = true
  if (await panelArbitro.marcarLeidas()) notificaciones.value.forEach(n => { n.leida = 1 })
  else toast({ titulo: 'No se pudieron marcar', mensaje: 'Revisá tu conexión y probá de nuevo.', tipo: 'danger' })
  marcando.value = false
}

onMounted(cargarHistorial)
</script>

<style scoped>
/* El mensaje respeta los renglones con que se escribió */
.texto-renglones { white-space: pre-line; overflow-wrap: anywhere; }

/* ====================================================
   1. ESTILOS DE LA LISTA Y ESTADOS
   ==================================================== */
.notif-item {
  transition: background-color 0.2s ease;
}

.notif-item:hover {
  background-color: var(--o-superficie, #f8fafc) !important;
}

.bg-unread {
  background-color: rgba(220, 38, 38, 0.03) !important;
}

</style>
