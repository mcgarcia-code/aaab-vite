<template>
  <div class="border rounded-3 p-3 h-100 d-flex flex-column">
    <div class="d-flex justify-content-between align-items-center gap-2 mb-2">
      <strong>{{ grupo.nombre }}</strong>
      <span class="small text-muted">{{ jugados }} de {{ totalPartidos }} jugados</span>
    </div>
    <p v-if="!grupo.completo" class="small text-muted mb-0">Se habilita cuando estén los puestos de los grupos anteriores.</p>
    <template v-else>
      <div v-for="(_, i) in elegidos" :key="i" class="d-flex align-items-center gap-2 mb-2">
        <label :for="`pos-${grupo.clave}-${i}`" class="fw-bold flex-shrink-0 numero">{{ i + 1 }}.º</label>
        <select :id="`pos-${grupo.clave}-${i}`" v-model="elegidos[i]" class="form-select campo-filtro shadow-none">
          <option value="">A definir</option>
          <option v-for="e in grupo.equipos" :key="e" :value="e">{{ nombreLugar(e) }} ({{ sugerido.datos[e].puntos }} pts, {{ sugerido.datos[e].dif > 0 ? '+' : '' }}{{ sugerido.datos[e].dif }})</option>
        </select>
      </div>
      <p v-if="repetido" class="small text-danger fw-bold mb-2">Un equipo está en dos puestos.</p>
      <p v-else-if="jugados === totalPartidos && sugerido.hayEmpate" class="small text-warning-emphasis mb-2">Hay equipos con los mismos puntos: revisá el orden oficial, porque primero cuenta el partido entre ellos.</p>
      <div class="d-flex flex-wrap gap-2 mt-auto pt-1">
        <button v-if="jugados" type="button" class="btn btn-light border btn-sm rounded-pill fw-bold px-3" :disabled="guardando" @click="completar">Según resultados</button>
        <button type="button" class="btn btn-danger btn-sm rounded-pill fw-bold px-3" :disabled="guardando || repetido || !hayCambios" @click="guardar">
          <span v-if="guardando" class="spinner-border spinner-border-sm me-1"></span>{{ guardando ? 'Guardando...' : 'Guardar' }}
        </button>
      </div>
    </template>
  </div>
</template>

<script setup>
import { ref, computed, inject } from 'vue'
import { api } from '@/api/api'
import { nombreLugar, ordenSugerido } from '@/utils/prode'

const props = defineProps({
  grupo: { type: Object, required: true } // { clave, nombre, equipos, completo, guardados, partidos }
})
const emit = defineEmits(['guardado'])
const toast = inject('toast')

const totalPartidos = computed(() => (props.grupo.completo ? props.grupo.partidos.length : props.grupo.partidos.filter(p => p.fase !== 'grupos').length))
const jugados = computed(() => props.grupo.partidos.filter(p => p.estado === 'terminado').length)
const sugerido = computed(() => ordenSugerido(props.grupo.equipos, props.grupo.partidos))

const elegidos = ref([...props.grupo.guardados])
const hayCambios = computed(() => elegidos.value.join() !== props.grupo.guardados.join())
const repetido = computed(() => {
  const cargados = elegidos.value.filter(Boolean)
  return new Set(cargados).size !== cargados.length
})
const completar = () => { elegidos.value = elegidos.value.map((_, i) => sugerido.value.orden[i]) }

const guardando = ref(false)
const guardar = async () => {
  guardando.value = true
  const res = await api.post({ entity: 'prode_admin', action: 'guardarPosicionesProde', payload: { grupo: props.grupo.clave, equipos: elegidos.value } })
  guardando.value = false
  if (!res.ok) return toast({ titulo: 'No se guardó', mensaje: res.message || 'Probá de nuevo.', tipo: 'danger' })
  toast({ titulo: 'Puestos guardados', mensaje: `${props.grupo.nombre}: ya se completaron los partidos que siguen.`, tipo: 'success' })
  emit('guardado')
}
</script>

<style scoped>
.numero { width: 26px; }
</style>
