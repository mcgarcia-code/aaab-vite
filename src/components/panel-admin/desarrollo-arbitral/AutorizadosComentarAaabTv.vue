<template>
  <div>
    <p class="text-muted small mb-3">
      Las personas tildadas pueden comentar los clips de AAAB TV que ven, para ayudar a llegar a una decisión.
      Además comentan siempre quien publicó el clip y el coordinador de cada grupo donde se publicó.
      La coordinación general cierra cada conversación con la decisión final.
    </p>

    <div class="row g-2 align-items-center mb-3">
      <div class="col-12 col-md-6">
        <label for="autorizados-buscar" class="visually-hidden">Buscar árbitro</label>
        <div class="input-group">
          <span class="input-group-text bg-white"><i class="bi bi-search" aria-hidden="true"></i></span>
          <input id="autorizados-buscar" v-model="busqueda" type="search" class="form-control campo-filtro shadow-none" placeholder="Buscar por apellido o nombre" autocomplete="off">
        </div>
      </div>
      <div class="col-12 col-md-6">
        <PestanasSeccion v-model="filtro" :pestanas="pestanas" llenar aria-label="Filtrar árbitros" />
      </div>
    </div>

    <EstadoCargando v-if="cargando" texto="Cargando árbitros" />
    <p v-else-if="error" class="small text-danger" role="alert">{{ error }}</p>
    <EstadoVacio v-else-if="!filtrados.length" icono="bi-person-check"
                 :titulo="filtro === 'autorizados' && !busqueda ? 'Todavía no hay personas autorizadas' : 'No hay árbitros con esa búsqueda'"
                 :mensaje="filtro === 'autorizados' && !busqueda ? 'Tildá árbitros en la pestaña Todos.' : ''" />

    <template v-else>
      <ul class="list-group shadow-sm">
        <li v-for="a in paginados" :key="a.id" class="list-group-item d-flex align-items-center gap-2 py-2">
          <input :id="`autorizado-${a.id}`" class="form-check-input m-0 casilla" type="checkbox"
                 :checked="estaAutorizado(a.id)" :disabled="guardandoId === a.id" @change="alternar(a, $event.target.checked)">
          <label :for="`autorizado-${a.id}`" class="flex-grow-1 min-w-0 small fw-semibold text-truncate mb-0 py-1">
            {{ a.apellido }}, {{ a.nombre }}
          </label>
          <span v-if="guardandoId === a.id" class="spinner-border spinner-border-sm text-secondary" role="status">
            <span class="visually-hidden">Guardando</span>
          </span>
          <span v-else-if="estaAutorizado(a.id)" class="estado-pill estado-verde">Autorizado</span>
        </li>
      </ul>
      <BarraPaginacion v-if="totalPaginas > 1" v-model="paginaActual" :total="totalPaginas" class="mt-3" />
    </template>
  </div>
</template>

<script setup>
import { ref, computed, inject, onMounted, watch } from 'vue'
import { api } from '@/api/api'
import EstadoCargando from '@/components/comunes/EstadoCargando.vue'
import EstadoVacio from '@/components/comunes/EstadoVacio.vue'
import PestanasSeccion from '@/components/comunes/PestanasSeccion.vue'
import BarraPaginacion from '@/components/comunes/BarraPaginacion.vue'
import { useAaabTv } from '@/composables/useAaabTv'
import { usePaginacion } from '@/composables/usePaginacion'
import { normalizarTexto } from '@/utils/texto'

// Personas autorizadas a comentar en AAAB TV (las elige la coordinación general).
// Cada casilla se guarda al tocarla
const toast = inject('toast')
const { listarAutorizadosComentar, cambiarAutorizadoComentar } = useAaabTv()

const arbitros = ref([])
const autorizados = ref([])
const cargando = ref(false)
const error = ref('')
const busqueda = ref('')
const filtro = ref('todos')
const guardandoId = ref(null)

const estaAutorizado = (id) => autorizados.value.includes(Number(id))

const pestanas = computed(() => [
  { clave: 'todos', etiqueta: 'Todos' },
  { clave: 'autorizados', etiqueta: 'Autorizados', cantidad: autorizados.value.length || null }
])

const filtrados = computed(() => {
  const q = normalizarTexto(busqueda.value.trim())
  return arbitros.value.filter(a =>
    (filtro.value === 'todos' || estaAutorizado(a.id)) &&
    (!q || normalizarTexto(`${a.apellido} ${a.nombre} ${a.nombre} ${a.apellido}`).includes(q)))
})
const { paginaActual, totalPaginas, paginados } = usePaginacion(filtrados, 20)
watch([busqueda, filtro], () => { paginaActual.value = 1 })

const alternar = async (arbitro, autorizado) => {
  guardandoId.value = arbitro.id
  try {
    const res = await cambiarAutorizadoComentar(arbitro.id, autorizado)
    if (!res?.ok) {
      toast({ tipo: 'danger', titulo: 'No se pudo guardar', mensaje: res?.message || 'Intentá de nuevo.' })
      return
    }
    autorizados.value = Array.isArray(res.payload)
      ? res.payload.map(Number)
      : (autorizado ? [...autorizados.value, Number(arbitro.id)] : autorizados.value.filter(id => id !== Number(arbitro.id)))
  } finally {
    guardandoId.value = null
  }
}

onMounted(async () => {
  cargando.value = true
  try {
    const [resArbitros, resAutorizados] = await Promise.all([
      api.getCacheado({ entity: 'arbitros', action: 'getArbitrosBasico', payload: { soloActivos: true } }, { ttl: 60 * 1000 }),
      listarAutorizadosComentar()
    ])
    if (!resAutorizados?.ok) {
      error.value = resAutorizados?.message || 'No se pudieron cargar las personas autorizadas.'
      return
    }
    autorizados.value = resAutorizados.payload.map(Number)
    arbitros.value = (resArbitros?.payload || [])
      .map(a => ({ ...a, id: Number(a.id) }))
      .sort((x, y) => `${x.apellido} ${x.nombre}`.localeCompare(`${y.apellido} ${y.nombre}`))
  } finally {
    cargando.value = false
  }
})
</script>

<style scoped>
.min-w-0 { min-width: 0; }
/* Casilla más grande: se toca cómodo en el celular */
.casilla { width: 1.25rem; height: 1.25rem; flex-shrink: 0; }
</style>
