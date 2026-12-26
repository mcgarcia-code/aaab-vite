<template>
  <form class="puntos" @submit.prevent="guardar">
    <div v-if="cerrada" class="alert alert-warning small" role="status">El Mundial ya empezó: los puntos no se pueden cambiar.</div>
    <div v-for="c in CAMPOS" :key="c.clave" class="d-flex justify-content-between align-items-center gap-3 py-2 border-bottom">
      <label :for="c.clave">{{ c.etiqueta }}</label>
      <input :id="c.clave" v-model="valores[c.clave]" type="number" min="0" max="99" step="1" class="form-control campo-filtro shadow-none text-center numero" :disabled="cerrada || guardando" required>
    </div>
    <p class="small text-muted mt-3">Los cuartos y las semifinales valen doble, y la final triple.</p>
    <button v-if="!cerrada" type="submit" class="btn btn-danger rounded-pill fw-bold px-4" :disabled="guardando || !hayCambios">
      <span v-if="guardando" class="spinner-border spinner-border-sm me-1"></span>{{ guardando ? 'Guardando...' : 'Guardar' }}
    </button>
  </form>
</template>

<script setup>
import { ref, computed, inject } from 'vue'
import { api } from '@/api/api'

const props = defineProps({
  config: { type: Object, required: true },
  cerrada: { type: Boolean, default: false }
})
const emit = defineEmits(['guardado'])
const toast = inject('toast')

const CAMPOS = [
  { clave: 'puntos_ganador', etiqueta: 'Acierta el ganador o el empate' },
  { clave: 'puntos_diferencia', etiqueta: 'Además, se acerca a la diferencia de gol' },
  { clave: 'margen_diferencia', etiqueta: 'Por cuántos goles puede errarle a la diferencia' },
  { clave: 'puntos_exacto', etiqueta: 'Además, es el resultado exacto' },
  { clave: 'puntos_campeon', etiqueta: 'Acierta el campeón' }
]

const valores = ref({ ...props.config })
const hayCambios = computed(() => CAMPOS.some(c => Number(valores.value[c.clave]) !== Number(props.config[c.clave])))
const guardando = ref(false)
const guardar = async () => {
  guardando.value = true
  const res = await api.post({ entity: 'prode_admin', action: 'guardarConfigProde', payload: valores.value })
  guardando.value = false
  if (!res.ok) return toast({ titulo: 'No se guardó', mensaje: res.message || 'Probá de nuevo.', tipo: 'danger' })
  toast({ titulo: 'Puntos guardados', mensaje: 'Las reglas que ven los árbitros ya se actualizaron.', tipo: 'success' })
  emit('guardado')
}
</script>

<style scoped>
.puntos { max-width: 560px; }
.numero { width: 80px; flex-shrink: 0; }
</style>
