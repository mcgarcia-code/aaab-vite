<template>
  <ModalBase :show="show" titulo="Proponer árbitros" icono="bi-magic" color-icono="bg-danger-subtle text-danger" max-width="640px" @close="emit('close')">
    <EstadoCargando v-if="cargando" texto="Buscando quién puede ir" />
    <template v-else-if="datos">
      <p class="small text-muted mb-3">Una persona por sede, sin licencia, sanción, cruces de horario ni vínculos con los clubes. No se guarda ni se avisa a nadie hasta que confirmes.</p>

      <label class="form-label small fw-bold" for="grupo-propuesta">¿De qué grupo?</label>
      <select id="grupo-propuesta" v-model="grupo" class="form-select shadow-none mb-3">
        <option value="">Todos los grupos</option>
        <option v-for="g in grupos" :key="g" :value="g">{{ g }}</option>
      </select>

      <ul class="propuestas">
        <li v-for="s in sedes" :key="s.id" class="propuesta">
          <label :for="`propuesta-${s.id}`" class="sede">{{ s.sede }}<span v-if="s.desde" class="horario">{{ s.desde }}{{ s.hasta ? ` a ${s.hasta}` : '' }} hs</span></label>
          <p v-if="!opciones[s.id].length" class="sin-nadie"><i class="bi bi-exclamation-circle me-1"></i>No hay nadie que pueda ir{{ grupo ? ' en este grupo' : '' }}.</p>
          <template v-else>
            <select :id="`propuesta-${s.id}`" v-model="elegidos[s.id]" class="form-select shadow-none">
              <option value="">Dejar sin designar</option>
              <option v-for="a in opciones[s.id]" :key="a.id" :value="Number(a.id)" :disabled="estaEnOtra(a.id, s.id)">{{ a.apellido }}, {{ a.nombre }}{{ estaEnOtra(a.id, s.id) ? ' (en otra sede)' : '' }}</option>
            </select>
            <p class="motivo">{{ textoDe(s) }}</p>
          </template>
        </li>
      </ul>
    </template>

    <template #footer="{ cerrar }">
      <button type="button" class="btn btn-light rounded-pill px-4 fw-bold border w-100 mb-2 mb-md-0" :disabled="guardando" @click="cerrar">Cancelar</button>
      <button type="button" class="btn btn-danger rounded-pill px-4 fw-bold shadow-sm w-100" :disabled="guardando || cargando || !asignaciones.length" @click="emit('confirmar', asignaciones)">
        <span v-if="guardando" class="spinner-border spinner-border-sm me-2"></span>Designar {{ asignaciones.length }} {{ asignaciones.length === 1 ? 'sede' : 'sedes' }}
      </button>
    </template>
  </ModalBase>
</template>

<script setup>
import { ref, computed, watch } from 'vue'
import ModalBase from '@/components/ModalBase.vue'
import EstadoCargando from '@/components/comunes/EstadoCargando.vue'
import { candidatosDe, gruposDe, grupoHabitual, motivoPropuesta, proponer } from '@/utils/propuestaMini'

// Revisión de la propuesta automática: por sede se acepta, se cambia o se deja sin designar
const props = defineProps({
  show: { type: Boolean, default: false },
  cargando: { type: Boolean, default: false },
  guardando: { type: Boolean, default: false },
  sedes: { type: Array, default: () => [] },
  arbitros: { type: Array, default: () => [] },
  datos: { type: Object, default: null }
})
const emit = defineEmits(['close', 'confirmar'])

const grupo = ref('')
const elegidos = ref({}) // { idSede: idArbitro o '' }
const grupos = computed(() => gruposDe(props.arbitros))
const opciones = computed(() => Object.fromEntries(props.sedes.map(s => [s.id, candidatosDe(s.id, props.arbitros, props.datos, grupo.value)])))

const armar = () => {
  if (!props.datos) return
  const propuesta = proponer(props.sedes.map(s => s.id), props.arbitros, props.datos, grupo.value)
  elegidos.value = Object.fromEntries(props.sedes.map(s => [s.id, propuesta[s.id] ?? '']))
}
watch(() => props.datos, (d) => {
  if (!d) return
  grupo.value = grupoHabitual(grupos.value)
  armar()
})
watch(grupo, armar)

const estaEnOtra = (id, idSede) => Object.entries(elegidos.value).some(([sede, elegido]) => elegido === Number(id) && Number(sede) !== idSede)
const asignaciones = computed(() => Object.entries(elegidos.value).filter(([, id]) => id).map(([idSede, idArbitro]) => ({ idSede: Number(idSede), idArbitro })))

const textoDe = (sede) => {
  const id = elegidos.value[sede.id]
  if (!id) return opciones.value[sede.id].every(a => estaEnOtra(a.id, sede.id)) ? 'Quienes pueden ir ya están en otra sede.' : 'Queda sin designar.'
  const rechazo = sede.arbitros.some(a => a.id === id && a.rechazo !== null)
  return motivoPropuesta(id, props.datos) + (rechazo ? ' · ya había rechazado esta sede' : '')
}
</script>

<style scoped>
.propuestas { display: grid; gap: 14px; margin: 0; padding: 0; list-style: none; }
.sede { display: flex; flex-wrap: wrap; justify-content: space-between; gap: 2px 12px; margin-bottom: 4px; font-size: 0.9rem; font-weight: 700; color: var(--t-texto); }
.horario { font-size: 0.8rem; font-weight: 400; color: var(--t-texto-medio); }
.motivo, .sin-nadie { margin: 4px 0 0; font-size: 0.8rem; color: var(--t-texto-medio); }
.sin-nadie { margin: 0; color: var(--o-rojo-texto, #b91c1c); }
</style>
