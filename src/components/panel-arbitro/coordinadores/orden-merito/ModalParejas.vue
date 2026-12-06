<template>
  <ModalBase
    :show="show"
    titulo="Parejas arbitrales"
    icono="group"
    colorIcono="bg-danger text-white"
    maxWidth="560px"
    @close="emit('close')"
  >
    <h3 class="h6 fw-bold mb-2">Armar una pareja</h3>
    <p class="small text-muted mb-3">El compañero puede ser de otro grupo: la pareja la ven los coordinadores de los dos.</p>

    <div class="row g-2 mb-2">
      <div class="col-12 col-md-6">
        <label for="pareja-arbitro" class="form-label small fw-bold mb-1">Árbitro de tu grupo</label>
        <SelectBuscador
          id="pareja-arbitro"
          v-model="idArbitro1"
          :opciones="opcionesGrupo"
          placeholder="Elegí el árbitro"
          placeholder-busqueda="Buscar por apellido o nombre..."
          texto-vacio="El grupo no tiene árbitros activos"
        />
      </div>
      <div class="col-12 col-md-6">
        <label for="pareja-companero" class="form-label small fw-bold mb-1">Compañero</label>
        <SelectBuscador
          id="pareja-companero"
          v-model="idArbitro2"
          :opciones="opcionesCompanero"
          :cargando="cargandoArbitros"
          placeholder="Elegí el compañero"
          placeholder-busqueda="Buscar por apellido, nombre o grupo..."
          texto-vacio="No hay árbitros activos"
        />
      </div>
    </div>

    <div v-if="avisoReemplazo" class="alert alert-warning small py-2 mb-2">
      <i class="bi bi-exclamation-triangle me-1"></i>{{ avisoReemplazo }}
    </div>

    <button
      type="button"
      class="btn btn-danger rounded-pill px-4 fw-bold w-100 mb-4"
      :disabled="!puedeArmar || guardando"
      @click="armarPareja"
    >
      <span v-if="guardando" class="spinner-border spinner-border-sm me-2"></span>
      <i v-else class="bi bi-people me-1"></i>Guardar pareja
    </button>

    <h3 class="h6 fw-bold mb-2">Parejas de tu grupo · {{ parejas.length }}</h3>
    <ul v-if="parejas.length" class="list-group">
      <li v-for="p in parejas" :key="p.id" class="list-group-item d-flex align-items-center gap-2">
        <div class="flex-grow-1 min-w-0">
          <div v-for="id in p.ids" :key="id" class="small text-break">
            <span class="fw-semibold">{{ nombre(id) }}</span>
            <span v-if="porId[id]?.externo" class="badge rounded-pill text-bg-light border ms-1">{{ porId[id].grupo || 'Otro grupo' }}</span>
          </div>
        </div>
        <template v-if="parejaPorSeparar === p.id">
          <button type="button" class="btn btn-sm btn-light border" :disabled="guardando" @click="parejaPorSeparar = null">No</button>
          <button type="button" class="btn btn-sm btn-danger fw-bold text-nowrap" :disabled="guardando" @click="separar(p.id)">Sí, separar</button>
        </template>
        <button v-else type="button" class="btn btn-sm btn-outline-danger text-nowrap" :disabled="guardando" @click="parejaPorSeparar = p.id">
          <i class="bi bi-scissors me-1"></i>Separar
        </button>
      </li>
    </ul>
    <p v-else class="small text-muted fst-italic mb-0">Todavía no hay parejas armadas.</p>

    <template #footer>
      <button type="button" class="btn btn-light rounded-pill px-4 fw-bold border w-100" @click="emit('close')">Cerrar</button>
    </template>
  </ModalBase>
</template>

<script setup>
import { ref, computed, watch, inject } from 'vue'
import ModalBase from '@/components/ModalBase.vue'
import SelectBuscador from '@/components/comunes/SelectBuscador.vue'
import { api } from '@/api/api'
import { nombreArbitro } from '@/composables/useOrdenMerito'

// Armar y separar parejas arbitrales. Al guardar, avisa con "cambio" para recargar el orden.
const props = defineProps({
  show: { type: Boolean, default: false },
  parejas: { type: Array, default: () => [] },
  arbitrosGrupo: { type: Array, default: () => [] },
  porId: { type: Object, default: () => ({}) }
})

const emit = defineEmits(['close', 'cambio'])
const toast = inject('toast')

const idArbitro1 = ref('')
const idArbitro2 = ref('')
const guardando = ref(false)
const parejaPorSeparar = ref(null)
const todos = ref([])
const cargandoArbitros = ref(false)

const nombre = (id) => nombreArbitro(props.porId[id] || todos.value.find(a => Number(a.id) === id)) || '—'

const opcionesGrupo = computed(() => props.arbitrosGrupo
  .map(a => ({ valor: a.id, etiqueta: nombreArbitro(a), detalle: props.parejas.some(p => p.ids.includes(a.id)) ? 'Ya tiene pareja' : '' }))
  .sort((a, b) => a.etiqueta.localeCompare(b.etiqueta)))

const opcionesCompanero = computed(() => todos.value
  .filter(a => Number(a.id) !== Number(idArbitro1.value))
  .map(a => ({
    valor: Number(a.id),
    etiqueta: `${a.apellido}, ${a.nombre}`,
    detalle: [a.grupo, a.id_pareja ? 'Ya tiene pareja' : ''].filter(Boolean).join(' · ')
  })))

const puedeArmar = computed(() => !!idArbitro1.value && !!idArbitro2.value && Number(idArbitro1.value) !== Number(idArbitro2.value))

const tienePareja = (id) => props.parejas.some(p => p.ids.includes(Number(id))) || !!todos.value.find(a => Number(a.id) === Number(id))?.id_pareja

const avisoReemplazo = computed(() => {
  if (!puedeArmar.value) return ''
  const conPareja = [idArbitro1.value, idArbitro2.value].filter(tienePareja)
  if (!conPareja.length) return ''
  const nombres = conPareja.map(id => nombre(Number(id))).join(' y ')
  return `${nombres} ya ${conPareja.length > 1 ? 'tienen' : 'tiene'} pareja: al guardar se separa${conPareja.length > 1 ? 'n' : ''} de la actual.`
})

const cargarArbitros = async () => {
  if (todos.value.length || cargandoArbitros.value) return
  cargandoArbitros.value = true
  try {
    const resultado = await api.get({ entity: 'orden_merito', action: 'obtenerArbitrosParaPareja', payload: {} })
    if (resultado.ok && Array.isArray(resultado.payload)) todos.value = resultado.payload
  } catch (err) {
    console.error('Error al cargar árbitros:', err)
  } finally {
    cargandoArbitros.value = false
  }
}

watch(() => props.show, (visible) => {
  if (!visible) return
  idArbitro1.value = ''
  idArbitro2.value = ''
  parejaPorSeparar.value = null
  todos.value = []
  cargarArbitros()
})

const armarPareja = async () => {
  if (!puedeArmar.value) return
  guardando.value = true
  try {
    const resultado = await api.post({
      entity: 'orden_merito',
      action: 'guardarPareja',
      payload: { idArbitro1: Number(idArbitro1.value), idArbitro2: Number(idArbitro2.value) }
    })
    if (!resultado.ok) throw new Error(resultado.message || 'No se pudo guardar la pareja.')
    toast({ titulo: 'Pareja guardada', mensaje: `${nombre(Number(idArbitro1.value))} y ${nombre(Number(idArbitro2.value))}`, tipo: 'success' })
    idArbitro1.value = ''
    idArbitro2.value = ''
    todos.value = []
    cargarArbitros()
    emit('cambio')
  } catch (err) {
    toast({ titulo: 'Error', mensaje: err.message, tipo: 'danger' })
  } finally {
    guardando.value = false
  }
}

const separar = async (idPareja) => {
  guardando.value = true
  try {
    const resultado = await api.post({ entity: 'orden_merito', action: 'separarPareja', payload: { idPareja } })
    if (!resultado.ok) throw new Error(resultado.message || 'No se pudo separar la pareja.')
    toast({ titulo: 'Pareja separada', mensaje: 'Los dos árbitros quedaron sin pareja.', tipo: 'success' })
    parejaPorSeparar.value = null
    todos.value = []
    cargarArbitros()
    emit('cambio')
  } catch (err) {
    toast({ titulo: 'Error', mensaje: err.message, tipo: 'danger' })
  } finally {
    guardando.value = false
  }
}
</script>

<style scoped>
.min-w-0 { min-width: 0; }
</style>
