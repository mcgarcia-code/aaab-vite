<template>
  <ModalBase :show="show" :titulo="titulo" :icono="icono" color-icono="bg-danger-subtle text-danger" max-width="760px" @close="emit('close')">
    <EstadoCargando v-if="cargando" texto="Abriendo el archivo" />
    <EstadoError v-else-if="error" titulo="No se pudo abrir el archivo" :mensaje="error" @reintentar="cargar" />
    <template v-else-if="url">
      <slot name="encabezado"></slot>
      <img v-if="!esPdf" :src="url" :alt="titulo" class="visor-imagen rounded border">
      <iframe v-else :src="url" :title="`${titulo} (PDF)`" class="visor-pdf rounded border d-none d-md-block"></iframe>
      <p v-if="esPdf" class="small text-muted text-center mt-2 mb-0 d-md-none">En el celular, el PDF se abre con el botón de abajo.</p>
      <div class="d-flex flex-wrap justify-content-center gap-2 mt-3">
        <a :href="url" target="_blank" rel="noopener" class="btn btn-outline-dark btn-sm fw-bold rounded-pill px-3">
          <i class="bi bi-box-arrow-up-right me-1"></i>Abrir en otra pestaña
        </a>
        <a :href="url" :download="nombreDescarga" class="btn btn-outline-dark btn-sm fw-bold rounded-pill px-3">
          <i class="bi bi-download me-1"></i>Descargar
        </a>
      </div>
    </template>
    <template v-if="$slots.acciones && url && !cargando" #footer>
      <slot name="acciones"></slot>
    </template>
  </ModalBase>
</template>

<script setup>
import { ref, computed, watch, onUnmounted } from 'vue'
import { api } from '@/api/api'
import ModalBase from '@/components/ModalBase.vue'
import EstadoCargando from '@/components/comunes/EstadoCargando.vue'
import EstadoError from '@/components/comunes/EstadoError.vue'

// Muestra un archivo privado (apto médico, comprobante de pago): se pide con el token a entity/accion
// y se muestra desde la memoria del navegador
const props = defineProps({
  show: Boolean,
  id: { type: Number, default: 0 },
  entity: { type: String, required: true },
  accion: { type: String, required: true },
  titulo: { type: String, required: true },
  icono: { type: String, default: 'bi-file-earmark' },
  nombre: { type: String, default: 'archivo' } // con el que se descarga, sin extensión
})
const emit = defineEmits(['close'])

const url = ref('')
const tipo = ref('')
const cargando = ref(false)
const error = ref('')
const esPdf = computed(() => tipo.value.includes('pdf'))
const nombreDescarga = computed(() => `${props.nombre}.${esPdf.value ? 'pdf' : 'jpg'}`)

const liberar = () => {
  if (url.value) URL.revokeObjectURL(url.value)
  url.value = ''
}

const cargar = async () => {
  liberar()
  error.value = ''
  cargando.value = true
  const res = await api.obtenerArchivo({ entity: props.entity, action: props.accion, payload: { id: props.id } })
  cargando.value = false
  if (!res.ok) {
    error.value = res.message
    return
  }
  tipo.value = res.tipo
  url.value = URL.createObjectURL(res.blob)
}

watch(() => [props.show, props.id], ([visible]) => {
  if (visible && props.id) cargar()
  else if (!visible) liberar()
}, { immediate: true })

onUnmounted(liberar)
</script>

<style scoped>
.visor-imagen {
  display: block;
  max-width: 100%;
  max-height: 50vh;
  margin: 0 auto;
  object-fit: contain;
  background: var(--bs-light);
}

.visor-pdf {
  width: 100%;
  height: 50vh;
}
</style>
