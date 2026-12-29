<template>
  <div>
    <EstadoCargando v-if="cargando" texto="Buscando tus análisis" />
    <div v-else-if="error" class="d-flex flex-wrap align-items-center gap-2">
      <p class="small text-danger mb-0">{{ error }}</p>
      <button type="button" class="btn btn-sm btn-light border fw-bold" @click="cargar">Reintentar</button>
    </div>
    <p v-else-if="!analisis.length" class="small text-muted mb-0">
      No tenés análisis con situaciones marcadas. Hacelo en AAAB TV (Estudio, en el panel de árbitro); también lo podés vincular después, desde Mis observaciones.
    </p>
    <template v-else>
      <label for="carga-analisis-observacion" class="visually-hidden">Análisis del partido</label>
      <select id="carga-analisis-observacion" v-model="idEvento" class="form-select form-select-sm">
        <option value="">Sin estadísticas</option>
        <option v-for="a in analisis" :key="a.id" :value="a.id">
          {{ a.partido || 'Sin nombre' }}{{ a.modo === MODO_UNIFICADO ? ' (partido completo)' : '' }}{{ a.fecha ? ' · ' + fechaArg(a.fecha) : '' }} · {{ a.cantidadTags }} {{ a.cantidadTags === 1 ? 'situación' : 'situaciones' }}
        </option>
      </select>
      <AvisoSinValorar :id-evento="idEvento" />
    </template>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import EstadoCargando from '@/components/comunes/EstadoCargando.vue'
import AvisoSinValorar from '@/components/observaciones/AvisoSinValorar.vue'
import { listarMisAnalisis } from '@/api/observacionesEstadisticas'
import { MODO_UNIFICADO } from '@/utils/aaabTv'
import { fechaArg } from '@/utils/fechas'

// Al cargar una observación: elegir uno de mis análisis de AAAB TV para sus estadísticas (opcional).
// v-model: id del evento elegido ('' = ninguno). Se vincula después de guardar la observación (lo hace el padre)
const idEvento = defineModel({ type: String, default: '' })

const analisis = ref([])
const cargando = ref(false)
const error = ref('')

const cargar = async () => {
  cargando.value = true
  const res = await listarMisAnalisis()
  cargando.value = false
  if (res?.ok) {
    analisis.value = res.payload
    error.value = ''
  } else {
    error.value = res?.message || 'No se pudieron cargar tus análisis.'
  }
}
onMounted(cargar)
</script>
