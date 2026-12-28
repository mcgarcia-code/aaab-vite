<template>
  <div class="container-fluid py-0 animate__animated animate__fadeIn">
    <div class="card shadow border-0 overflow-hidden mx-auto mb-4 w-100 radio-15">
      <div class="card-header bg-white py-3 d-flex flex-column flex-md-row justify-content-between align-items-md-center border-bottom gap-3">
        <p class="seccion-descripcion">Avisos del curso: cambios de estado, notas y observaciones. Tocá uno para ir a su sección.</p>
        <div class="d-flex flex-wrap gap-2 align-items-center justify-content-center">
          <BotonHerramienta v-if="noLeidas.length" tipo="enlace" icono="bi-check2-all" texto="Marcar todas como leídas" :solo-icono-en-celular="false" @click="marcarLeidas" />
          <BotonHerramienta tipo="actualizar" :cargando="cargando" @click="cargar" />
        </div>
      </div>

      <div class="px-3 px-md-4 pt-3 pt-md-4">
        <TarjetaAvisosPush panel="curso" />
      </div>

      <EstadoCargando v-if="cargando" texto="Cargando notificaciones" />
      <EstadoError v-else-if="errorCarga" @reintentar="cargar" />
      <EstadoVacio v-else-if="!notificaciones.length" icono="bi-bell-slash" titulo="No tenés notificaciones" />
      <div v-else class="card-body p-3 p-md-4 d-flex flex-column gap-2">
        <component :is="destinoNotificacion(n) ? RouterLink : 'div'" v-for="n in notificaciones" :key="n.id"
                   v-bind="destinoNotificacion(n) ? { to: destinoNotificacion(n) } : {}"
                   class="notif-item d-flex gap-3 align-items-start text-decoration-none" :class="{ nueva: !n.leida }">
          <div class="icono-notif flex-shrink-0" :class="ICONOS_NOTIFICACION[n.tipo]?.bg || 'bg-secondary'">
            <i :class="['bi', ICONOS_NOTIFICACION[n.tipo]?.icono || 'bi-bell', 'text-white']"></i>
          </div>
          <div class="min-w-0 flex-grow-1">
            <div class="d-flex flex-wrap justify-content-between gap-2">
              <span class="fw-bold text-dark">{{ n.titulo }}</span>
              <span class="small text-muted fw-bold">{{ fechaHoraDMA(n.fecha) }}</span>
            </div>
            <div class="small text-dark texto-notif mt-1">{{ n.mensaje }}</div>
            <span v-if="destinoNotificacion(n)" class="d-inline-block mt-1 small text-danger fw-bold">Ver <i class="bi bi-arrow-right"></i></span>
          </div>
        </component>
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
import { onMounted } from 'vue'
import { RouterLink } from 'vue-router'
import { useHead } from '@unhead/vue'
import { useNotificacionesCurso, ICONOS_NOTIFICACION } from '@/composables/useNotificacionesCurso'
import { fechaHoraDMA } from '@/utils/fechas'
import { destinoNotificacion } from '@/utils/notificaciones'

useHead({ title: 'Notificaciones | Curso AAAB' })

const { notificaciones, noLeidas, cargando, errorCarga, cargar, marcarLeidas } = useNotificacionesCurso()

onMounted(cargar)
</script>

<style scoped>
.notif-item {
  border: 1px solid var(--o-borde, #e2e8f0);
  border-radius: 12px;
  padding: 12px;
  background: var(--o-tarjeta, #fff);
}
.notif-item.nueva { border-left: 4px solid #dc2626; background: var(--o-rojo-fondo, #fef2f2); }
.icono-notif {
  width: 38px;
  height: 38px;
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
}
.texto-notif { white-space: pre-line; }
.min-w-0 { min-width: 0; }
</style>
