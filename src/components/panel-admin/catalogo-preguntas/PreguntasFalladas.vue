<template>
  <div>
    <div class="d-flex flex-wrap gap-2 align-items-center px-3 py-2 border-bottom bg-light small">
      <button type="button" class="btn btn-light border btn-sm rounded-pill fw-bold" @click="emit('volver')">
        <i class="bi bi-arrow-left me-1" aria-hidden="true"></i>Reglas
      </button>
      <span class="fw-bold text-dark fs-6 me-2"><i class="bi bi-graph-down text-danger me-1" aria-hidden="true"></i>Las que más se fallan</span>
      <select v-model="quienes" class="form-select form-select-sm shadow-none w-auto" aria-label="De quiénes">
        <option value="">Árbitros y curso</option>
        <option value="arbitros">Solo árbitros</option>
        <option value="curso">Solo curso</option>
      </select>
      <select v-model="anio" class="form-select form-select-sm shadow-none w-auto" aria-label="Año">
        <option :value="0">Todos los años</option>
        <option v-for="a in datos.anios" :key="a" :value="a">{{ a }}</option>
      </select>
      <select v-model="minimo" class="form-select form-select-sm shadow-none w-auto" aria-label="Veces que salió">
        <option v-for="m in [1, 5, 10, 20]" :key="m" :value="m">{{ m === 1 ? 'Salieron al menos 1 vez' : `Salieron ${m} veces o más` }}</option>
      </select>
      <span class="text-muted text-nowrap ms-auto">{{ filas.length }} preguntas · {{ datos.examenes }} exámenes terminados</span>
    </div>

    <EstadoCargando v-if="cargando" texto="Calculando los resultados" />
    <EstadoVacio v-else-if="!filas.length" :error="error" icono="bi-graph-down" :titulo="datos.preguntas.length ? 'Ninguna pregunta salió tantas veces' : 'Todavía no hay exámenes online terminados'" @reintentar="cargar" />

    <div v-else class="p-3">
      <p class="small text-muted">Cuenta como bien solo si marcó todas las respuestas correctas y ninguna equivocada. Las prácticas del catálogo no cuentan.</p>
      <ul class="list-unstyled d-flex flex-column gap-2 mb-0">
        <li v-for="p in paginados" :key="p.id" class="border rounded-3 p-3 bg-white">
          <div class="row g-3 align-items-center">
            <div class="col-12 col-lg-7">
              <div class="d-flex flex-wrap align-items-center gap-2 mb-1">
                <span class="fw-bold text-danger">{{ numeroPregunta(p) }}</span>
                <span v-if="p.excluidaExamenes" class="badge rounded-pill bg-secondary-subtle text-secondary-emphasis">Excluida de exámenes</span>
                <span v-if="!p.correctas" class="badge rounded-pill bg-warning-subtle text-warning-emphasis">Hoy sin respuesta correcta</span>
              </div>
              <div class="small text-dark text-break">{{ p.texto }}</div>
            </div>
            <div class="col-12 col-sm-6 col-lg-3">
              <div class="fw-bold text-dark">{{ porcentajeBien(p) }}% bien</div>
              <div class="progress my-1 barra" aria-hidden="true"><div class="progress-bar" :class="claseBarra(p)" :style="{ width: porcentajeBien(p) + '%' }"></div></div>
              <div class="small text-muted">{{ p.bien }} de {{ p.veces }}<template v-if="p.sinResponder"> · {{ p.sinResponder }} sin responder</template></div>
            </div>
            <div class="col-12 col-sm-6 col-lg-2 d-flex flex-lg-column gap-2">
              <button type="button" class="btn btn-light btn-sm border rounded-pill fw-bold flex-fill" :aria-label="'Editar la pregunta ' + numeroPregunta(p)" @click="emit('editar', p)">Editar</button>
              <button type="button" class="btn btn-sm rounded-pill fw-bold flex-fill" :class="p.excluidaExamenes ? 'btn-light border' : 'btn-outline-danger'" :disabled="cambiando === p.id" :aria-label="(p.excluidaExamenes ? 'Incluir' : 'Excluir') + ' la pregunta ' + numeroPregunta(p)" @click="emit('exclusion', p)">{{ p.excluidaExamenes ? 'Incluir' : 'Excluir' }}</button>
            </div>
          </div>
        </li>
      </ul>
      <BarraPaginacion v-model="paginaActual" :total="totalPaginas" class="mt-4 mb-3" />
    </div>
  </div>
</template>

<script setup>
import { computed, onMounted, ref, watch } from 'vue'
import BarraPaginacion from '@/components/comunes/BarraPaginacion.vue'
import EstadoCargando from '@/components/comunes/EstadoCargando.vue'
import EstadoVacio from '@/components/comunes/EstadoVacio.vue'
import { useCatalogoAdmin } from '@/composables/useCatalogoAdmin'
import { usePaginacion } from '@/composables/usePaginacion'
import { numeroPregunta, ordenarPorFalladas, porcentajeBien } from '@/utils/cuestionarios'

defineProps({ cambiando: { type: Number, default: null } }) // id de la pregunta que se está excluyendo o incluyendo
const emit = defineEmits(['volver', 'editar', 'exclusion'])
const { obtenerResultados } = useCatalogoAdmin()

const quienes = ref('')
const anio = ref(0)
const minimo = ref(5) // con pocas veces el porcentaje no dice mucho
const datos = ref({ examenes: 0, anios: [], preguntas: [] })
const cargando = ref(false)
const error = ref(false)

let ultimoPedido = 0
const cargar = async () => {
  const pedido = ++ultimoPedido
  // Después de editar o excluir se actualiza sin tapar la lista, para no perder el lugar
  cargando.value = !datos.value.preguntas.length || filtrosCambiados
  filtrosCambiados = false
  try {
    const res = await obtenerResultados({ anio: anio.value, quienes: quienes.value })
    if (pedido !== ultimoPedido) return
    datos.value = res
    error.value = false
  } catch (e) {
    if (pedido !== ultimoPedido) return
    console.error('resultadosPreguntasCatalogo:', e)
    datos.value = { ...datos.value, examenes: 0, preguntas: [] }
    error.value = true
  }
  cargando.value = false
}
let filtrosCambiados = false
watch([anio, quienes], () => {
  filtrosCambiados = true
  cargar()
})
onMounted(cargar)
defineExpose({ cargar })

const filas = computed(() => ordenarPorFalladas(datos.value.preguntas.filter(p => p.veces >= minimo.value)))
const paginaActual = ref(1)
const { totalPaginas, paginados } = usePaginacion(filas, 25, paginaActual)
watch([anio, quienes, minimo], () => { paginaActual.value = 1 })

const claseBarra = (p) => (porcentajeBien(p) < 50 ? 'bg-danger' : porcentajeBien(p) < 75 ? 'bg-warning' : 'bg-success')
</script>

<style scoped>
.barra { height: 6px; }
</style>
