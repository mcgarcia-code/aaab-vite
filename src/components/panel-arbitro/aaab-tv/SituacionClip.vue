<template>
  <span v-if="!puedeCambiar" class="estado-pill text-white" :style="{ background: colorTag(clip.color).solido }">{{ clip.etiqueta }}</span>
  <template v-else>
    <button type="button" class="estado-pill text-white border-0 boton-situacion" :style="{ background: colorTag(clip.color).solido }"
            :aria-expanded="abierto" :aria-label="`Situación: ${clip.etiqueta}. ${textoCambiar}`" :title="textoCambiar" @click="alternar">
      {{ clip.etiqueta }} <i class="bi bi-pencil-fill" aria-hidden="true"></i>
    </button>
    <!-- Opciones debajo, a todo el ancho (el detalle del clip ya es un modal) -->
    <div v-if="abierto" class="w-100 card card-body shadow-sm border-light-subtle rounded-3 p-2 p-sm-3">
      <div class="d-flex align-items-center gap-2 mb-2">
        <span class="small fw-bold text-body">{{ secuencia ? '¿De qué es la secuencia?' : '¿Qué situación es?' }}</span>
        <button type="button" class="btn-close ms-auto" aria-label="Cerrar" @click="abierto = false"></button>
      </div>
      <OpcionesSituacion :actual="secuencia ? temaDeSecuencia(clip.etiqueta) : clip.etiqueta" :botones="botones" :guardando="guardando" @elegir="elegir" />
      <button v-if="secuencia && temaDeSecuencia(clip.etiqueta)" type="button" class="btn btn-sm btn-light border fw-bold align-self-start mt-2" :disabled="guardando" @click="elegir(null)">
        Dejar solo “Secuencia”
      </button>
    </div>
  </template>
</template>

<script setup>
import { ref, computed, inject, watch } from 'vue'
import OpcionesSituacion from '@/components/panel-arbitro/aaab-tv/OpcionesSituacion.vue'
import { useAaabTv, colorTag } from '@/composables/useAaabTv'
import { esSecuencia, temaDeSecuencia, etiquetaDeSecuencia } from '@/utils/aaabTv'
import { esUsuarioActual } from '@/api/aaabTvClips'
import { AAAB_TV_CAMBIAR_SITUACION } from '@/api/aaabTvEventos'

// Situación de un clip publicado. Quien lo publicó y la coordinación general la pueden corregir
// (ej. se marcó "2 minutos" y era "Play on"): se elige entre los botones de su panel.
// En una secuencia se cambia la segunda etiqueta ("Secuencia · 7 metros").
// Emite 'cambiado' con el clip actualizado
const props = defineProps({
  clip: { type: Object, required: true },
  // Vista de la coordinación general: puede cambiar cualquier clip
  moderar: { type: Boolean, default: false }
})
const emit = defineEmits(['cambiado'])
const toast = inject('toast')

const { botones, cargarPanel, cambiarSituacionClip } = useAaabTv()

const secuencia = computed(() => esSecuencia(props.clip))
const textoCambiar = computed(() => (secuencia.value ? 'Cambiar la segunda etiqueta' : 'Cambiar situación'))
const puedeCambiar = computed(() => AAAB_TV_CAMBIAR_SITUACION && (props.moderar || esUsuarioActual(props.clip.idAutor, props.clip.tipoAutor)))
const abierto = ref(false)
const guardando = ref(false)
watch(() => props.clip.id, () => { abierto.value = false })

const alternar = () => {
  abierto.value = !abierto.value
  // El panel lo carga el Estudio: si se entra directo al portal, se trae acá
  if (abierto.value) cargarPanel()
}

const elegir = async (elegido) => {
  const boton = secuencia.value ? etiquetaDeSecuencia(elegido) : elegido
  const anterior = props.clip.etiqueta
  guardando.value = true
  try {
    const res = await cambiarSituacionClip(props.clip, boton)
    if (!res?.ok) {
      toast({ tipo: 'danger', titulo: 'No se pudo cambiar la situación', mensaje: res?.message || 'Intentá de nuevo.' })
      return
    }
    abierto.value = false
    emit('cambiado', { ...props.clip, etiqueta: boton.nombre, color: boton.color, ...(res.payload?.id ? res.payload : {}) })
    toast({ tipo: 'success', titulo: secuencia.value ? 'Etiqueta cambiada' : 'Situación cambiada', mensaje: `“${anterior}” pasó a “${boton.nombre}”.` })
  } finally {
    guardando.value = false
  }
}
</script>

<style scoped>
.boton-situacion { cursor: pointer; }
.boton-situacion .bi { font-size: 0.65em; opacity: 0.85; }
.boton-situacion:focus-visible { outline: 2px solid var(--o-texto, #0f172a); outline-offset: 2px; }
</style>
