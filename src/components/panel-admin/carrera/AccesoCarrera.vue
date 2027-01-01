<template>
  <EstadoCargando v-if="cargando" texto="Cargando el acceso" />
  <EstadoError v-else-if="error" @reintentar="cargar" />
  <div v-else>
    <section class="border rounded-3 p-3 mb-4 d-flex flex-column flex-md-row justify-content-between align-items-md-center gap-3">
      <div>
        <h2 class="subtitulo-tarjeta mb-1">{{ todos ? 'Habilitado para todos' : 'En prueba' }}</h2>
        <p class="mb-0 small text-muted">{{ todos ? 'Lo ven todos los árbitros, activos e inactivos, en la sección Juegos.' : `Lo ven ${habilitados.length} árbitros, los de la lista de abajo.` }}</p>
      </div>
      <button type="button" class="btn rounded-pill fw-bold flex-shrink-0" :class="todos ? 'btn-outline-danger' : 'btn-danger'" :disabled="guardando" @click="confirmarTodos">{{ todos ? 'Volver a la lista' : 'Habilitar a todos' }}</button>
    </section>

    <p v-if="todos" class="small text-muted">La lista queda guardada: vale si volvés a limitar el juego.</p>
    <label for="buscaAcceso" class="form-label fw-bold">Habilitar a otra persona</label>
    <input id="buscaAcceso" v-model.trim="busca" type="search" class="form-control mb-2" placeholder="Apellido, nombre o ID" autocomplete="off">
    <p v-if="busca && !encontrados.length" class="small text-muted" role="status">No hay nadie sin habilitar con ese nombre o ID. Quien tiene una baja temporal no aparece, porque no puede entrar a la web.</p>
    <ul v-if="encontrados.length" class="list-unstyled d-grid gap-2 mb-3">
      <li v-for="a in encontrados" :key="a.id" class="border rounded-3 px-3 py-2 d-flex justify-content-between align-items-center gap-3">
        <span class="text-break"><strong class="d-block">{{ a.arbitro }}</strong><small class="text-muted">ID {{ a.id }} · {{ a.grupo || 'Sin grupo' }}</small></span>
        <button type="button" class="btn btn-danger rounded-pill flex-shrink-0" :disabled="guardando" @click="cambiar(a, true)">Habilitar</button>
      </li>
    </ul>

    <h2 class="subtitulo-tarjeta mt-4 mb-2">Habilitados ({{ habilitados.length }})</h2>
    <p v-if="!habilitados.length" class="text-muted">Todavía no hay nadie en la lista.</p>
    <ul class="list-unstyled d-grid gap-2 mb-0">
      <li v-for="a in habilitados" :key="a.id" class="border rounded-3 px-3 py-2 d-flex justify-content-between align-items-center gap-3">
        <span class="text-break"><strong class="d-block">{{ a.arbitro }}</strong><small class="text-muted">ID {{ a.id }} · {{ a.grupo || 'Sin grupo' }}</small></span>
        <button type="button" class="btn btn-outline-secondary rounded-pill flex-shrink-0" :disabled="guardando" @click="cambiar(a, false)">Quitar</button>
      </li>
    </ul>
  </div>
</template>

<script setup>
import { ref, computed, inject, onMounted } from 'vue'
import { api } from '@/api/api'
import EstadoCargando from '@/components/comunes/EstadoCargando.vue'
import EstadoError from '@/components/comunes/EstadoError.vue'

// Quién puede jugar: la lista de prueba o todos los árbitros, activos e inactivos
const emit = defineEmits(['cambio'])
const notificar = inject('notificar')
const toast = inject('toast')

const cargando = ref(true)
const error = ref(false)
const guardando = ref(false)
const todos = ref(false)
const arbitros = ref([]) // [{ id, arbitro, grupo, habilitado }]
const cargar = async () => {
  cargando.value = true
  const res = await api.get({ entity: 'carrera_admin', action: 'obtenerAccesoCarrera', payload: {} })
  cargando.value = false
  error.value = !res.ok
  if (!res.ok) return
  todos.value = res.payload.todos
  arbitros.value = res.payload.arbitros
}
onMounted(cargar)

const MAXIMO_VISTOS = 8
const busca = ref('')
const sinTildes = (t) => t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()
const habilitados = computed(() => arbitros.value.filter(a => a.habilitado))
const encontrados = computed(() => {
  const texto = sinTildes(busca.value)
  if (!texto) return []
  const porId = /^\d+$/.test(texto)
  return arbitros.value.filter(a => !a.habilitado && (porId ? a.id === Number(texto) : sinTildes(a.arbitro).includes(texto))).slice(0, MAXIMO_VISTOS)
})

const guardar = async (datos, titulo) => {
  guardando.value = true
  const res = await api.post({ entity: 'carrera_admin', action: 'guardarAccesoCarrera', payload: datos })
  guardando.value = false
  toast(res.ok ? { titulo, mensaje: 'Lo ve la próxima vez que entre a la web.', tipo: 'success' } : { titulo: 'No se guardó', mensaje: res.message || 'Probá de nuevo.', tipo: 'danger' })
  if (res.ok) emit('cambio')
  return res.ok
}
const cambiar = async (a, habilitado) => {
  if (!await guardar({ id_arbitro: a.id, habilitado }, habilitado ? 'Acceso habilitado' : 'Acceso quitado')) return
  a.habilitado = habilitado
  if (habilitado) busca.value = ''
}
const confirmarTodos = () => {
  const nuevo = !todos.value
  notificar({
    titulo: nuevo ? 'Habilitar a todos' : 'Volver a la lista',
    mensaje: nuevo ? 'El juego aparece en la sección Juegos de todos los árbitros, activos e inactivos. No se manda ningún aviso.' : 'Lo van a seguir viendo solo los de la lista. Nadie pierde su partida: si lo volvés a habilitar, sigue donde estaba.',
    tipo: nuevo ? 'warning' : 'danger',
    textoConfirmar: nuevo ? 'Habilitar' : 'Limitar',
    alConfirmar: async () => {
      if (await guardar({ todos: nuevo }, nuevo ? 'Habilitado para todos' : 'Limitado a la lista')) todos.value = nuevo
    }
  })
}
</script>
