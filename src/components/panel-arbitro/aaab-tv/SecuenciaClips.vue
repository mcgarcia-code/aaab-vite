<template>
  <ModalBase :show="!!secuencia" titulo="Clips unidos" icono="bi-collection-play" color-icono="bg-danger-subtle text-danger"
             max-width="960px" hay-cambios mensaje-cambios="Si salís sin descargar ni publicar la secuencia, hay que volver a armarla."
             @close="cerrar">
    <template v-if="secuencia">
      <div class="d-flex flex-wrap align-items-center justify-content-between gap-2 mb-3">
        <span class="small text-muted">
          {{ secuencia.cantidad }} clips unidos en un solo video, en el orden del partido.
          Cada parte puede empezar 1 o 2 segundos antes de lo marcado.
        </span>
        <button type="button" class="btn btn-sm btn-dark fw-bold" @click="descargarBlob(secuencia.inicial.archivo, secuencia.inicial.archivo.name)">
          <i class="bi bi-download" aria-hidden="true"></i> Descargar el video
        </button>
      </div>

      <!-- Coordinadores y observadores: además lo pueden publicar (sube como un video externo) -->
      <template v-if="puedePublicar">
        <p class="small text-muted">
          <i class="bi bi-info-circle" aria-hidden="true"></i>
          Para publicarlo, completá los datos. Es un clip nuevo: los originales siguen en el análisis y en las estadísticas.
        </p>
        <SubirVideoExterno :inicial="secuencia.inicial" @publicado="alPublicar" />
      </template>
      <video v-else :src="urlPrevia" controls playsinline class="w-100 rounded-3 bg-black video-secuencia"></video>
    </template>
  </ModalBase>
</template>

<script setup>
import { ref, watch, inject, onBeforeUnmount } from 'vue'
import ModalBase from '@/components/ModalBase.vue'
import SubirVideoExterno from '@/components/panel-arbitro/aaab-tv/SubirVideoExterno.vue'
import { useAaabTv } from '@/composables/useAaabTv'
import { descargarBlob } from '@/utils/zip'

// Los clips que se unieron en el paso 3 del Análisis: ver la secuencia, descargarla o publicarla.
// secuencia: { cantidad, inicial: { archivo: File, idBoton, titulo, descripcion, partido, fecha, arbitros } } o null (cerrado)
const props = defineProps({ secuencia: { type: Object, default: null } })
const emit = defineEmits(['cerrar', 'publicado'])
const toast = inject('toast')
const { puedePublicar, progresoSubida } = useAaabTv()

const urlPrevia = ref('')
const liberar = () => {
  if (urlPrevia.value) URL.revokeObjectURL(urlPrevia.value)
  urlPrevia.value = ''
}
watch(() => props.secuencia, (s) => {
  liberar()
  if (s && !puedePublicar.value) urlPrevia.value = URL.createObjectURL(s.inicial.archivo)
}, { immediate: true })
onBeforeUnmount(liberar)

const cerrar = () => {
  if (progresoSubida.value !== null) {
    toast({ tipo: 'warning', titulo: 'Se está subiendo el video', mensaje: 'Esperá a que termine o tocá "Cancelar subida".' })
    return
  }
  emit('cerrar')
}
const alPublicar = () => {
  emit('cerrar')
  emit('publicado')
}
</script>

<style scoped>
.video-secuencia { max-height: 60vh; }
</style>
