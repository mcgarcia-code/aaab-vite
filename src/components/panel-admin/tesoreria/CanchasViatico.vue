<template>
  <div class="full-screen-wrapper px-3 px-md-4">
    <div class="admin-panel animate__animated animate__fadeIn">
      <div class="card shadow border-0 w-100 mx-auto bg-white mb-4 radio-12 overflow-hidden">
        <div class="card-header bg-white py-3 d-flex flex-column flex-md-row justify-content-between align-items-md-center border-bottom gap-3">
          <p class="seccion-descripcion">Los árbitros que dirigen en estas canchas cobran un viático · Total: {{ plural(elegidas.length, 'cancha', 'canchas') }}</p>
          <div class="d-flex flex-wrap gap-2 align-items-center justify-content-center mt-2 mt-md-0">
            <BotonHerramienta tipo="limpiar" :disabled="!busqueda && !pestana" @click="limpiarFiltros" />
            <BotonHerramienta tipo="actualizar" :cargando="cargando" @click="cargar" />
          </div>
        </div>

        <div class="card-body p-3 bg-white">
          <EstadoCargando v-if="cargando" texto="Cargando canchas" />
          <EstadoError v-else-if="errorCarga" @reintentar="cargar" />
          <template v-else>
            <p class="small text-muted mb-3">
              Se carga solo al calcular los aportes: un viático por día, aunque dirijan varios partidos o vayan a dos canchas.
              <template v-if="valor !== null">Hoy vale {{ dinero(valor) }} y se cambia en Valores y porcentaje (ítem Viáticos).</template>
            </p>
            <div v-if="valor === null" class="alert alert-warning small" role="status">El ítem Viáticos no tiene valor cargado: hasta que lo cargues en Valores y porcentaje no se generan.</div>

            <PestanasSeccion v-model="pestana" :pestanas="pestanas" class="mb-3" />
            <div class="barra-filtros mb-3">
              <input v-model="busqueda" type="search" class="form-control campo-filtro shadow-none" placeholder="Buscar por cancha, club o localidad" aria-label="Buscar por cancha, club o localidad">
            </div>

            <EstadoVacio v-if="!visibles.length" icono="bi-geo-alt" :titulo="busqueda ? 'Ninguna cancha coincide con la búsqueda' : 'Todavía no elegiste canchas'" />
            <ul v-else class="lista list-unstyled border rounded-3 mb-0">
              <li v-for="c in visibles" :key="c.id" class="fila">
                <label class="d-flex align-items-center gap-3 px-3 py-2 mb-0">
                  <input v-model="elegidas" type="checkbox" class="form-check-input shadow-none flex-shrink-0 mt-0" :value="c.id">
                  <span class="min-w-0 flex-grow-1">
                    <span class="d-block fw-semibold text-break">{{ c.nombre }}</span>
                    <span v-if="c.club || c.localidad" class="d-block small text-muted text-break">{{ [c.club, c.localidad].filter(Boolean).join(' · ') }}</span>
                  </span>
                  <span v-if="cambio(c)" class="estado-pill estado-ambar flex-shrink-0">Sin guardar</span>
                  <span v-else-if="c.viatico_desde" class="small text-muted flex-shrink-0">Desde el {{ fechaArg(c.viatico_desde) }}</span>
                </label>
              </li>
            </ul>
          </template>
        </div>

        <div v-if="cambios.length" class="barra-guardar bg-white border-top p-3 d-flex flex-column flex-md-row align-items-md-end gap-3">
          <div class="flex-grow-1">
            <strong class="d-block">{{ resumen }}</strong>
            <span class="small text-muted">Lo anterior a esa fecha queda como estaba.</span>
          </div>
          <div>
            <label for="viatico-desde" class="form-label small fw-bold mb-1">Rige desde *</label>
            <input id="viatico-desde" v-model="desde" type="date" class="form-control form-control-sm shadow-none" required>
          </div>
          <div class="d-flex gap-2">
            <button type="button" class="btn btn-light border rounded-pill fw-bold px-4 flex-fill" :disabled="guardando" @click="elegidas = guardadas()">Descartar</button>
            <button type="button" class="btn btn-danger rounded-pill fw-bold px-4 flex-fill" :disabled="guardando" @click="guardar">
              <span v-if="guardando" class="spinner-border spinner-border-sm me-1"></span>{{ guardando ? 'Guardando...' : 'Guardar' }}
            </button>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, onMounted, inject } from 'vue'
import { useHead } from '@unhead/vue'
import { api } from '@/api/api'
import BotonHerramienta from '@/components/comunes/BotonHerramienta.vue'
import EstadoCargando from '@/components/comunes/EstadoCargando.vue'
import EstadoError from '@/components/comunes/EstadoError.vue'
import EstadoVacio from '@/components/comunes/EstadoVacio.vue'
import PestanasSeccion from '@/components/comunes/PestanasSeccion.vue'
import { dinero, nombreMes, plural } from '@/utils/aportes'
import { fechaArg } from '@/utils/fechas'
import { coincideEnTexto } from '@/utils/texto'
import { hoyISO } from '@/utils/solicitudesInstitucionales'

useHead({ title: 'Canchas con viático | AAAB' })
const toast = inject('toast')

const canchas = ref([]) // [{ id, nombre, club, localidad, viatico_desde }]
const valor = ref(null)
const ultimoCierre = ref(null)
const elegidas = ref([])
const desde = ref('')
const cargando = ref(true)
const errorCarga = ref(false)
const guardando = ref(false)

const guardadas = () => canchas.value.filter(c => c.viatico_desde).map(c => c.id)

const cargar = async () => {
  cargando.value = true
  const res = await api.get({ entity: 'canchas_viatico', action: 'obtenerCanchasViatico', payload: {} })
  errorCarga.value = !res.ok
  if (res.ok) {
    canchas.value = res.payload.canchas
    valor.value = res.payload.valor
    ultimoCierre.value = res.payload.ultimo_cierre
    elegidas.value = guardadas()
    desde.value = `${hoyISO().slice(0, 7)}-01`
  }
  cargando.value = false
}
onMounted(cargar)

const busqueda = ref('')
const pestana = ref('')
const limpiarFiltros = () => {
  busqueda.value = ''
  pestana.value = ''
}
const buscadas = computed(() => canchas.value.filter(c => coincideEnTexto([c.nombre, c.club, c.localidad], busqueda.value)))
const conViatico = (c) => elegidas.value.includes(c.id)
const pestanas = computed(() => [
  { clave: '', etiqueta: 'Todas', cantidad: buscadas.value.length },
  { clave: 'con', etiqueta: 'Con viático', cantidad: buscadas.value.filter(conViatico).length }
])
// En "Con viático" también queda a la vista la que se acaba de destildar, por si fue sin querer
const visibles = computed(() => buscadas.value.filter(c => !pestana.value || conViatico(c) || cambio(c)))

const cambio = (c) => conViatico(c) !== !!c.viatico_desde
const cambios = computed(() => canchas.value.filter(cambio))
const resumen = computed(() => {
  const agregadas = cambios.value.filter(conViatico).length
  const quitadas = cambios.value.length - agregadas
  return [agregadas && plural(agregadas, 'cancha pasa a tener viático', 'canchas pasan a tener viático'), quitadas && plural(quitadas, 'cancha deja de tenerlo', 'canchas dejan de tenerlo')].filter(Boolean).join(' · ')
})

const guardar = async () => {
  if (!desde.value) return toast({ titulo: 'Falta la fecha', mensaje: 'Indicá desde qué fecha rige.', tipo: 'warning' })
  if (ultimoCierre.value && desde.value.slice(0, 7) <= ultimoCierre.value) {
    return toast({ titulo: 'Mes cerrado', mensaje: `Elegí una fecha posterior a ${nombreMes(ultimoCierre.value)}: ese mes ya se cerró.`, tipo: 'warning' })
  }
  guardando.value = true
  try {
    const res = await api.post({ entity: 'canchas_viatico', action: 'guardarCanchasViatico', payload: { desde: desde.value, canchas: elegidas.value } })
    if (!res.ok) throw new Error(res.message || 'El servidor rechazó la solicitud.')
    toast({ titulo: 'Canchas guardadas', mensaje: `Rigen desde el ${fechaArg(desde.value)}. Se ven en Movimientos al calcular el mes.`, tipo: 'success' })
    await cargar()
  } catch (err) {
    toast({ titulo: 'No se guardaron las canchas', mensaje: err.message, tipo: 'danger' })
  } finally {
    guardando.value = false
  }
}
</script>

<style scoped>
.min-w-0 { min-width: 0; }
.fila + .fila { border-top: 1px solid var(--bs-border-color); }
.fila label { cursor: pointer; }
.barra-guardar { position: sticky; bottom: 0; z-index: 2; }
</style>
