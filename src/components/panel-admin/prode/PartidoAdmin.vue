<template>
  <TarjetaPartido :partido="partido">
    <template #estado>
      <span class="estado-pill" :class="ESTADOS[estado].clase">{{ ESTADOS[estado].texto }}</span>
    </template>
    <template #centro>
      <CasillasGoles v-if="puedeCargar" v-model="goles" :partido="partido" :disabled="guardando" />
      <span v-else class="text-muted fw-bold">vs.</span>
    </template>

    <div v-if="puedeCargar" class="mt-3">
      <div v-if="faltanPenales" class="mb-2">
        <label :for="`penales-${partido.id}`" class="form-label small fw-bold mb-1">Terminó igualado: ¿quién ganó por penales?</label>
        <select :id="`penales-${partido.id}`" v-model="penales" class="form-select campo-filtro shadow-none">
          <option value="" disabled>Elegir</option>
          <option value="local">{{ nombreLugar(partido.local) }}</option>
          <option value="visitante">{{ nombreLugar(partido.visitante) }}</option>
        </select>
      </div>
      <div class="d-flex flex-wrap gap-2 justify-content-end">
        <button v-if="estado === 'terminado'" type="button" class="btn btn-light border btn-sm rounded-pill fw-bold px-3" :disabled="guardando" @click="confirmarBorrado">Borrar resultado</button>
        <button type="button" class="btn btn-danger btn-sm rounded-pill fw-bold px-3" :disabled="guardando || !hayCambios" @click="guardarResultado">
          <span v-if="guardando" class="spinner-border spinner-border-sm me-1"></span>{{ guardando ? 'Guardando...' : 'Guardar resultado' }}
        </button>
      </div>
    </div>

    <template v-else>
      <p v-if="!partido.local || !partido.visitante" class="small text-muted mt-2 mb-0">Los equipos salen de la pestaña Cruces.</p>
      <form v-if="editandoHora" class="d-flex flex-wrap align-items-end gap-2 mt-3" @submit.prevent="guardarHora">
        <div>
          <label :for="`hora-${partido.id}`" class="form-label small fw-bold mb-1">Hora de Argentina</label>
          <input :id="`hora-${partido.id}`" v-model="inicio" type="datetime-local" class="form-control campo-filtro shadow-none" required>
        </div>
        <button type="button" class="btn btn-light border btn-sm rounded-pill fw-bold px-3" :disabled="guardando" @click="editandoHora = false">Cancelar</button>
        <button type="submit" class="btn btn-danger btn-sm rounded-pill fw-bold px-3" :disabled="guardando">{{ guardando ? 'Guardando...' : 'Confirmar' }}</button>
      </form>
      <button v-else type="button" class="btn btn-light border btn-sm rounded-pill fw-bold px-3 mt-3" @click="editandoHora = true">
        <i class="bi bi-clock me-1" aria-hidden="true"></i>{{ partido.hora_confirmada ? 'Cambiar horario' : 'Confirmar horario' }}
      </button>
    </template>
  </TarjetaPartido>
</template>

<script setup>
import { ref, computed, inject } from 'vue'
import { api } from '@/api/api'
import CasillasGoles from '@/components/comunes/prode/CasillasGoles.vue'
import TarjetaPartido from '@/components/comunes/prode/TarjetaPartido.vue'
import { estadoActual, golesValidos, nombreLugar } from '@/utils/prode'

const props = defineProps({
  partido: { type: Object, required: true },
  ahora: { type: String, required: true }
})
const emit = defineEmits(['guardado'])
const toast = inject('toast')
const notificar = inject('notificar')

const ESTADOS = {
  definir: { texto: 'Sin habilitar', clase: 'estado-gris' },
  abierto: { texto: 'Abierto', clase: 'estado-azul' },
  jugando: { texto: 'Falta el resultado', clase: 'estado-ambar' },
  terminado: { texto: 'Cargado', clase: 'estado-verde' }
}
const estado = computed(() => estadoActual(props.partido, props.ahora))
// También si no se llegó a confirmar la hora: de ese resultado salen los cruces que siguen
const puedeCargar = computed(() => props.partido.local && props.partido.visitante && props.partido.inicio <= props.ahora)

const guardados = [props.partido.goles_local, props.partido.goles_visitante].map(g => (g === null ? '' : String(g)))
const goles = ref([...guardados])
const penales = ref(props.partido.penales || '')
const numeros = computed(() => goles.value.map(golesValidos))
const faltanPenales = computed(() => props.partido.sin_empate && numeros.value[0] !== null && numeros.value[0] === numeros.value[1])
const hayCambios = computed(() => goles.value.join() !== guardados.join() || (faltanPenales.value && penales.value !== (props.partido.penales || '')))

const guardando = ref(false)
const enviar = async (action, payload, titulo) => {
  guardando.value = true
  const res = await api.post({ entity: 'prode_admin', action, payload: { id_partido: props.partido.id, ...payload } })
  guardando.value = false
  if (!res.ok) return toast({ titulo: 'No se guardó', mensaje: res.message || 'Probá de nuevo.', tipo: 'danger' })
  toast({ titulo, mensaje: `${nombreLugar(props.partido.local || props.partido.local_ref)} - ${nombreLugar(props.partido.visitante || props.partido.visitante_ref)}`, tipo: 'success' })
  emit('guardado')
}

const guardarResultado = () => {
  if (numeros.value.includes(null)) return toast({ titulo: 'Falta un número', mensaje: 'Cargá los goles de los dos equipos.', tipo: 'warning' })
  if (faltanPenales.value && !penales.value) return toast({ titulo: 'Faltan los penales', mensaje: 'Elegí quién ganó por penales.', tipo: 'warning' })
  enviar('guardarResultadoProde', { goles_local: numeros.value[0], goles_visitante: numeros.value[1], penales: faltanPenales.value ? penales.value : null }, 'Resultado guardado')
}
const confirmarBorrado = () => notificar({
  titulo: 'Borrar el resultado',
  mensaje: 'Se descuentan los puntos que sumó este partido. Los pronósticos no se borran.',
  tipo: 'warning',
  alConfirmar: () => enviar('guardarResultadoProde', { goles_local: null, goles_visitante: null }, 'Resultado borrado')
})

const editandoHora = ref(false)
const inicio = ref(props.partido.inicio.slice(0, 16).replace(' ', 'T'))
const guardarHora = () => enviar('guardarHorarioProde', { inicio: inicio.value.replace('T', ' ') }, 'Horario confirmado')
</script>
