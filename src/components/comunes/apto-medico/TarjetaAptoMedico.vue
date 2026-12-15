<template>
  <section class="apto-tarjeta border rounded-3 p-3 mb-4" :class="claseBorde" aria-labelledby="apto-titulo">
    <div class="d-flex flex-wrap justify-content-between align-items-start gap-2">
      <div class="flex-grow-1">
        <h6 id="apto-titulo" class="fw-bold text-uppercase mb-1 apto-titulo">
          <i class="bi bi-heart-pulse me-1"></i> Apto médico {{ datos?.temporada || '' }}
        </h6>
        <p v-if="datos" class="small text-muted mb-0">{{ textoEstado }}</p>
      </div>
      <span v-if="datos" class="estado-pill px-3 py-2" :class="pill.clase">
        <i :class="['bi', pill.icono, 'me-1']"></i>{{ pill.texto }}
      </span>
    </div>

    <div v-if="cargando" class="text-center py-3">
      <span class="spinner-border spinner-border-sm text-danger" aria-hidden="true"></span>
      <span class="small text-muted ms-2">Cargando tu apto médico</span>
    </div>

    <div v-else-if="errorCarga" class="d-flex flex-wrap align-items-center gap-2 mt-3">
      <span class="small text-danger"><i class="bi bi-wifi-off me-1"></i>No se pudo cargar tu apto médico.</span>
      <button type="button" class="btn btn-outline-danger btn-sm fw-bold rounded-pill px-3" @click="cargar">
        <i class="bi bi-arrow-clockwise me-1"></i>Reintentar
      </button>
    </div>

    <template v-else-if="datos">
      <div v-if="actual?.estado === 'rechazado' && !datos.vigente" class="alert alert-danger small py-2 px-3 mt-3 mb-0">
        <strong>Motivo del rechazo:</strong> {{ actual.motivo_rechazo }}
      </div>

      <div v-if="actual && actual.estado !== 'rechazado'" class="mt-3">
        <button type="button" class="btn btn-outline-dark btn-sm fw-bold rounded-pill px-3 boton-tactil" @click="mostrarVisor = true">
          <i :class="['bi', actual.es_pdf ? 'bi-file-earmark-pdf' : 'bi-image', 'me-1']"></i>Ver el archivo que subí
        </button>
      </div>

      <!-- SUBIR (sin apto, o el último fue rechazado) -->
      <div v-if="puedeSubir" class="mt-3">
        <input ref="inputArchivo" type="file" accept="image/*,application/pdf" class="d-none" aria-label="Archivo del apto médico" @change="elegirArchivo">

        <div v-if="!archivo">
          <button type="button" class="btn btn-danger fw-bold rounded-pill px-4 boton-tactil" @click="inputArchivo?.click()">
            <i class="bi bi-upload me-1"></i>{{ actual?.estado === 'rechazado' ? 'Subir uno nuevo' : 'Subir apto médico' }}
          </button>
          <p class="small text-muted mt-2 mb-0">Una foto donde se lea bien, o un PDF de hasta 5 MB. En el celular podés sacarle la foto en el momento.</p>
        </div>

        <div v-else class="d-flex flex-wrap align-items-center gap-3 border rounded-3 p-2 bg-body-tertiary">
          <img v-if="vistaPrevia" :src="vistaPrevia" alt="Vista previa del apto médico" class="apto-miniatura rounded border">
          <i v-else class="bi bi-file-earmark-pdf fs-1 text-danger px-2" aria-hidden="true"></i>
          <div class="flex-grow-1 min-w-0">
            <div class="fw-bold small text-truncate">{{ archivo.name }}</div>
            <div class="small text-muted">{{ tamanio(archivo.size) }}</div>
          </div>
          <div class="d-flex gap-2 w-100 w-sm-auto">
            <button type="button" class="btn btn-outline-secondary btn-sm fw-bold rounded-pill px-3 boton-tactil flex-fill" :disabled="subiendo" @click="descartar">
              Cambiar
            </button>
            <button type="button" class="btn btn-danger btn-sm fw-bold rounded-pill px-3 boton-tactil flex-fill" :disabled="subiendo" @click="subir">
              <span v-if="subiendo" class="spinner-border spinner-border-sm me-1" aria-hidden="true"></span>
              <i v-else class="bi bi-send me-1"></i>Enviar a revisión
            </button>
          </div>
        </div>

        <p v-if="errorArchivo" class="small text-danger fw-bold mt-2 mb-0" role="alert">
          <i class="bi bi-exclamation-circle me-1"></i>{{ errorArchivo }}
        </p>
      </div>
    </template>

    <VisorAptoMedico
      :show="mostrarVisor"
      :id-apto="actual?.id || 0"
      :temporada="datos?.temporada"
      :titulo="`Mi apto médico ${datos?.temporada || ''}`"
      @close="mostrarVisor = false"
    />
  </section>
</template>

<script setup>
import { ref, computed, onMounted, onUnmounted, inject } from 'vue'
import { api } from '@/api/api'
import VisorAptoMedico from '@/components/comunes/apto-medico/VisorAptoMedico.vue'

// Apto médico de la temporada del árbitro o del alumno del curso (el back sabe quién es por el token).
// Emite "estado" con true / false (vigente) para que la pantalla actualice su resumen
const emit = defineEmits(['estado'])
const toast = inject('toast', () => {})

const MAX_BYTES = 5 * 1024 * 1024
const LADO_MAX = 1800

const datos = ref(null)
const cargando = ref(true)
const errorCarga = ref(false)
const archivo = ref(null)
const vistaPrevia = ref('')
const errorArchivo = ref('')
const subiendo = ref(false)
const mostrarVisor = ref(false)
const inputArchivo = ref(null)

const actual = computed(() => datos.value?.actual || null)
const puedeSubir = computed(() => datos.value && !datos.value.vigente && actual.value?.estado !== 'pendiente')

const pill = computed(() => {
  if (datos.value?.vigente) return { texto: 'Aprobado', clase: 'estado-verde', icono: 'bi-check-circle-fill' }
  if (actual.value?.estado === 'pendiente') return { texto: 'En revisión', clase: 'estado-ambar', icono: 'bi-hourglass-split' }
  if (actual.value?.estado === 'rechazado') return { texto: 'Rechazado', clase: 'estado-rojo', icono: 'bi-x-circle-fill' }
  return { texto: 'Sin apto', clase: 'estado-rojo', icono: 'bi-exclamation-triangle-fill' }
})

const claseBorde = computed(() => {
  if (datos.value?.vigente) return 'border-success-subtle'
  if (actual.value?.estado === 'pendiente') return 'border-warning-subtle'
  return 'border-danger-subtle'
})

const textoEstado = computed(() => {
  const d = datos.value
  if (d.vigente) {
    return actual.value?.estado === 'aprobado'
      ? `Aprobado el ${actual.value.fecha_revision}. Vale hasta el 31/12/${d.temporada}.`
      : `Secretaría lo registró como presentado. Vale hasta el 31/12/${d.temporada}.`
  }
  if (actual.value?.estado === 'pendiente') return `Lo subiste el ${actual.value.fecha_subida}. Secretaría lo va a revisar y te avisamos.`
  if (actual.value?.estado === 'rechazado') return 'Secretaría lo rechazó. Subí uno nuevo.'
  return `Todavía no presentaste el apto médico ${d.temporada}.`
})

const tamanio = (bytes) => (bytes >= 1024 * 1024 ? `${(bytes / 1024 / 1024).toFixed(1)} MB` : `${Math.max(1, Math.round(bytes / 1024))} KB`)

const cargar = async () => {
  cargando.value = true
  errorCarga.value = false
  const res = await api.get({ entity: 'aptos_medicos', action: 'obtenerMiAptoMedico' })
  cargando.value = false
  if (!res?.ok || !res.payload) {
    errorCarga.value = true
    return
  }
  datos.value = res.payload
  emit('estado', !!res.payload.vigente)
}

const descartar = () => {
  if (vistaPrevia.value) URL.revokeObjectURL(vistaPrevia.value)
  archivo.value = null
  vistaPrevia.value = ''
  errorArchivo.value = ''
}

// Las fotos se achican en el celular antes de subirlas (una foto de 4 MB queda en unos 300 KB)
// Celulares viejos sin createImageBitmap: se lee con una imagen común
const leerImagen = async (original) => {
  try {
    return await createImageBitmap(original, { imageOrientation: 'from-image' })
  } catch {
    const url = URL.createObjectURL(original)
    try {
      const img = new Image()
      img.src = url
      await img.decode()
      return img
    } finally {
      URL.revokeObjectURL(url)
    }
  }
}

const comprimirImagen = async (original) => {
  const bitmap = await leerImagen(original)
  const escala = Math.min(1, LADO_MAX / Math.max(bitmap.width, bitmap.height))
  const canvas = document.createElement('canvas')
  canvas.width = Math.round(bitmap.width * escala)
  canvas.height = Math.round(bitmap.height * escala)
  const ctx = canvas.getContext('2d')
  ctx.fillStyle = '#ffffff'
  ctx.fillRect(0, 0, canvas.width, canvas.height)
  ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height)
  bitmap.close?.()
  const blob = await new Promise(resolver => canvas.toBlob(resolver, 'image/jpeg', 0.85))
  if (!blob) throw new Error('sin imagen')
  const nombre = original.name.replace(/\.[^.]+$/, '') + '.jpg'
  return new File([blob], nombre, { type: 'image/jpeg' })
}

const elegirArchivo = async (evento) => {
  const elegido = evento.target.files?.[0]
  evento.target.value = ''
  if (!elegido) return
  descartar()

  if (elegido.type === 'application/pdf') {
    if (elegido.size > MAX_BYTES) {
      errorArchivo.value = `El PDF pesa ${tamanio(elegido.size)} y el máximo es 5 MB. Probá subiendo una foto del certificado.`
      return
    }
    archivo.value = elegido
    return
  }
  if (!elegido.type.startsWith('image/')) {
    errorArchivo.value = 'Ese archivo no es una foto ni un PDF.'
    return
  }
  try {
    archivo.value = await comprimirImagen(elegido)
    vistaPrevia.value = URL.createObjectURL(archivo.value)
  } catch {
    errorArchivo.value = 'No se pudo leer la foto. Probá con otra (JPG o PNG) o con un PDF.'
  }
}

const subir = async () => {
  if (!archivo.value || subiendo.value) return
  if (archivo.value.size > MAX_BYTES) {
    errorArchivo.value = 'El archivo supera los 5 MB.'
    return
  }
  subiendo.value = true
  errorArchivo.value = ''
  const formData = new FormData()
  formData.append('archivo', archivo.value)
  const res = await api.postFile({ entity: 'aptos_medicos', action: 'subirAptoMedico', payload: formData })
  subiendo.value = false
  if (!res?.ok || !res.payload) {
    errorArchivo.value = res?.message || 'No se pudo subir el archivo. Intentá de nuevo.'
    return
  }
  descartar()
  datos.value = res.payload
  emit('estado', !!res.payload.vigente)
  toast({ titulo: 'Apto médico enviado', mensaje: 'Secretaría lo va a revisar. Te avisamos cuando esté aprobado.', tipo: 'success' })
}

onMounted(cargar)
onUnmounted(descartar)
</script>

<style scoped>
.apto-titulo {
  font-size: 0.85rem;
  letter-spacing: 0.5px;
}

.apto-miniatura {
  width: 64px;
  height: 64px;
  object-fit: cover;
}

.boton-tactil {
  min-height: 44px;
}

.min-w-0 {
  min-width: 0;
}

@media (min-width: 576px) {
  .w-sm-auto {
    width: auto !important;
  }
}
</style>
