<template>
  <section class="tarjeta-push border rounded-3 p-3 mb-3" aria-labelledby="titulo-avisos-push">
    <div class="d-flex flex-column flex-sm-row gap-3 align-items-sm-center">
      <div class="d-flex gap-3 align-items-start flex-grow-1 min-w-0">
        <span class="icono-push flex-shrink-0" :class="claseIcono" aria-hidden="true">
          <i class="bi" :class="activo ? 'bi-bell-fill' : 'bi-bell'"></i>
        </span>
        <div class="min-w-0">
          <h2 id="titulo-avisos-push" class="h6 fw-bold mb-1">Avisos en este dispositivo</h2>
          <p class="small text-muted mb-0">{{ texto }}</p>
        </div>
      </div>

      <div v-if="estado === 'activo' || estado === 'inactivo'" class="flex-shrink-0">
        <button
          v-if="estado === 'inactivo'"
          type="button"
          class="btn btn-danger btn-sm fw-bold w-100 px-3"
          :disabled="procesando"
          @click="alActivar"
        >
          <span v-if="procesando" class="spinner-border spinner-border-sm me-1"></span>
          <i v-else class="bi bi-bell me-1"></i>Activar avisos
        </button>
        <button
          v-else
          type="button"
          class="btn btn-outline-secondary btn-sm fw-bold w-100 px-3"
          :disabled="procesando"
          @click="alDesactivar"
        >
          <span v-if="procesando" class="spinner-border spinner-border-sm me-1"></span>
          <i v-else class="bi bi-bell-slash me-1"></i>Desactivar
        </button>
      </div>
    </div>

    <ol v-if="estado === 'bloqueado'" class="small text-muted mb-0 mt-2 ps-3">
      <li>Tocá el candado o el ícono de ajustes al lado de la dirección (o «Información de la app» si está instalada).</li>
      <li>En «Notificaciones», elegí «Permitir».</li>
      <li>Volvé a esta pantalla y tocá «Activar avisos».</li>
    </ol>
  </section>
</template>

<script setup>
import { computed, inject, onMounted } from 'vue'
import { usePush } from '@/composables/usePush'

// panel: 'arbitro' | 'curso' (cambian los ejemplos de los textos)
const props = defineProps({ panel: { type: String, default: 'arbitro' } })

const toast = inject('toast')
const { estado, procesando, activo, cargarEstado, activar, desactivar } = usePush()

const TEXTOS_CURSO = {
  activo: 'Te llegan notificaciones en este dispositivo aunque la app esté cerrada: exámenes habilitados, convocatorias a mini, cambios en el cronograma y los mensajes del curso. Por eso los de cuotas, pagos y observaciones ya no te llegan por email.',
  inactivo: 'Activalos para recibir una notificación en este dispositivo cada vez que tengas un aviso nuevo del curso (exámenes, convocatorias a mini, cronograma, etc.).',
  'no-configurado': 'Los avisos en el dispositivo todavía no están disponibles. Mientras tanto te siguen llegando acá en Notificaciones.'
}

const TEXTOS = {
  cargando: 'Revisando si este dispositivo recibe avisos…',
  activo: 'Te llegan notificaciones en este dispositivo aunque la app esté cerrada: designaciones, licencias, sanciones y el resto de los avisos. Por eso la mayoría ya no te llega por email.',
  inactivo: 'Activalos para recibir una notificación en este dispositivo cada vez que tengas un aviso nuevo (designaciones, licencias, sanciones, etc.).',
  bloqueado: 'Las notificaciones están bloqueadas para este sitio. Para recibirlas tenés que habilitarlas en el navegador:',
  'instalar-ios': 'En iPhone y iPad los avisos llegan solo con la app instalada: en Safari tocá Compartir → «Agregar a inicio» y abrí la app desde ese ícono.',
  'no-soportado': 'Este navegador no permite recibir notificaciones. Probá con Chrome, Edge o Firefox, o instalá la app.',
  'no-configurado': 'Los avisos en el dispositivo todavía no están disponibles. Mientras tanto te siguen llegando por email y acá en Avisos.'
}

const texto = computed(() => (props.panel === 'curso' && TEXTOS_CURSO[estado.value]) || TEXTOS[estado.value] || '')
const claseIcono = computed(() => {
  if (estado.value === 'activo') return 'icono-activo'
  if (estado.value === 'bloqueado') return 'icono-alerta'
  return 'icono-neutro'
})

const alActivar = async () => {
  try {
    const ok = await activar()
    if (ok) toast({ titulo: 'Avisos activados', mensaje: 'Vas a recibir las notificaciones en este dispositivo.', tipo: 'success' })
  } catch (err) {
    console.error('Error al activar el push:', err)
    toast({ titulo: 'Error', mensaje: 'No se pudieron activar los avisos en este dispositivo.', tipo: 'danger' })
  }
}

const alDesactivar = async () => {
  try {
    await desactivar()
    toast({ titulo: 'Avisos desactivados', mensaje: 'Este dispositivo ya no va a recibir notificaciones.', tipo: 'success' })
  } catch (err) {
    console.error('Error al desactivar el push:', err)
    toast({ titulo: 'Error', mensaje: 'No se pudieron desactivar los avisos.', tipo: 'danger' })
  }
}

onMounted(cargarEstado)
</script>

<style scoped>
.min-w-0 { min-width: 0; }

.tarjeta-push {
  background: var(--t-superficie, #f8fafc);
  color: var(--t-texto, #0f172a);
}

.icono-push {
  width: 40px;
  height: 40px;
  border-radius: 50%;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  font-size: 1.1rem;
}
.icono-activo { background: var(--bs-success-bg-subtle); color: var(--bs-success-text-emphasis); }
.icono-alerta { background: var(--bs-warning-bg-subtle); color: var(--bs-warning-text-emphasis); }
.icono-neutro { background: var(--bs-secondary-bg-subtle); color: var(--bs-secondary-text-emphasis); }
</style>
