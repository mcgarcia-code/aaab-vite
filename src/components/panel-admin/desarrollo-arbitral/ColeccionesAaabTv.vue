<template>
  <div>
    <div class="d-flex flex-column flex-md-row justify-content-between align-items-md-center gap-2 mb-3">
      <p class="small text-muted m-0">
        <i class="bi bi-info-circle" aria-hidden="true"></i>
        Las colecciones oficiales agrupan clips de un canal (por ejemplo, "Criterios 2026 · Juego pasivo").
        Las ve todo el que entra a ese canal, en el orden que elijas.
        <template v-if="libres">Podés sumar clips de cualquier canal o subir uno externo: al guardar, quedan autorizados en el canal de la colección.</template>
      </p>
      <button type="button" class="btn btn-danger rounded-pill fw-bold flex-shrink-0" @click="abrir(null)">
        <i class="bi bi-plus-lg" aria-hidden="true"></i> Nueva colección
      </button>
    </div>

    <EstadoVacio v-if="!coleccionesAdmin.length" icono="bi-bookmark-star" titulo="Todavía no hay colecciones"
                 mensaje="Creá la primera con “Nueva colección”." />
    <ul v-else class="list-unstyled m-0 d-flex flex-column gap-2">
      <li v-for="c in coleccionesAdmin" :key="c.id" class="card shadow-sm border-light-subtle rounded-3 py-2 px-3 d-flex flex-row align-items-center gap-2">
        <div class="flex-grow-1 min-w-0">
          <div class="fw-bold text-truncate">{{ c.nombre }}</div>
          <div class="small text-muted">
            <i :class="['bi', c.idGrupo === null ? 'bi-globe2' : 'bi-people-fill']" aria-hidden="true"></i> {{ c.nombreCanal }}
            · {{ c.idsClips.length }} {{ c.idsClips.length === 1 ? 'clip' : 'clips' }}
          </div>
          <div v-if="c.descripcion" class="small text-muted text-truncate">{{ c.descripcion }}</div>
        </div>
        <div class="d-flex gap-1">
          <button type="button" class="btn btn-sm btn-light border fw-bold" @click="abrir(c)">
            <i class="bi bi-pencil-square" aria-hidden="true"></i> Editar
          </button>
          <button type="button" class="btn btn-sm btn-light border text-danger" :aria-label="`Borrar ${c.nombre}`" @click="confirmarBorrar(c)">
            <i class="bi bi-trash3" aria-hidden="true"></i>
          </button>
        </div>
      </li>
    </ul>

    <!-- ============ NUEVA / EDITAR ============ -->
    <ModalBase :show="mostrar" :titulo="form.id ? 'Editar colección' : 'Nueva colección'" icono="bi-bookmark-star"
               color-icono="bg-danger-subtle text-danger" max-width="820px" :hay-cambios="hayCambios" @close="mostrar = false">
      <form id="form-coleccion" novalidate @submit.prevent="guardar">
        <div class="row g-2">
          <div class="col-12 col-md-7">
            <label for="col-nombre" class="form-label small fw-bold">Nombre *</label>
            <input id="col-nombre" v-model="form.nombre" type="text" maxlength="80" class="form-control"
                   :class="{ 'is-invalid': intento && !form.nombre.trim() }" placeholder="Ej: Criterios 2026 · Juego pasivo">
            <div class="invalid-feedback">La colección necesita un nombre.</div>
          </div>
          <div class="col-12 col-md-5">
            <label for="col-canal" class="form-label small fw-bold">Canal *</label>
            <select id="col-canal" v-model="form.canal" class="form-select">
              <option v-for="c in opcionesCanal" :key="c.clave" :value="c.clave">{{ c.nombre }}</option>
            </select>
          </div>
          <div class="col-12">
            <label for="col-desc" class="form-label small fw-bold">Descripción</label>
            <input id="col-desc" v-model="form.descripcion" type="text" maxlength="200" class="form-control" placeholder="Para qué sirve esta colección">
          </div>
        </div>

        <!-- Clips elegidos, en orden -->
        <h6 class="fw-bold text-dark text-uppercase small mt-3 mb-2 pb-2 border-bottom border-2 border-danger">Clips de la colección ({{ form.idsClips.length }})</h6>
        <p v-if="intento && !form.idsClips.length" class="small text-danger mb-2" role="alert">Agregá al menos un clip.</p>
        <p v-else-if="!form.idsClips.length" class="small text-muted mb-2">Agregalos desde la lista de abajo.</p>
        <ol v-else class="list-unstyled m-0 d-flex flex-column gap-1 mb-2">
          <li v-for="(id, i) in form.idsClips" :key="id" class="card shadow-sm border-light-subtle rounded-3 py-1 px-2 d-flex flex-row align-items-center gap-2">
            <span class="badge rounded-pill bg-dark flex-shrink-0">{{ i + 1 }}</span>
            <span class="flex-grow-1 min-w-0 text-truncate small fw-semibold">{{ tituloDe(id) }}</span>
            <button type="button" class="btn btn-sm btn-light border" :disabled="i === 0" :aria-label="`Subir ${tituloDe(id)}`" @click="mover(i, -1)">
              <i class="bi bi-arrow-up" aria-hidden="true"></i>
            </button>
            <button type="button" class="btn btn-sm btn-light border" :disabled="i === form.idsClips.length - 1" :aria-label="`Bajar ${tituloDe(id)}`" @click="mover(i, 1)">
              <i class="bi bi-arrow-down" aria-hidden="true"></i>
            </button>
            <button type="button" class="btn btn-sm btn-light border text-danger" :aria-label="`Quitar ${tituloDe(id)}`" @click="quitar(id)">
              <i class="bi bi-x-lg" aria-hidden="true"></i>
            </button>
          </li>
        </ol>

        <!-- Clips disponibles: autorizados en el canal elegido (o, con colecciones libres, en cualquier canal) -->
        <h6 class="fw-bold text-dark text-uppercase small mt-3 mb-2 pb-2 border-bottom border-2 border-danger">
          {{ libres ? 'Agregar clips de cualquier canal' : `Agregar clips autorizados en ${nombreCanalElegido}` }}
        </h6>
        <input v-model="busqueda" type="search" class="form-control form-control-sm shadow-sm mb-2" aria-label="Buscar clips para agregar" placeholder="Buscar por título, situación o partido">
        <p v-if="!disponibles.length" class="small text-muted m-0">{{ libres ? 'No hay más clips autorizados.' : 'No hay más clips autorizados en este canal.' }}</p>
        <ul v-else class="list-unstyled m-0 d-flex flex-column gap-1 disponibles">
          <li v-for="c in disponibles" :key="c.id" class="card shadow-sm border-light-subtle rounded-3 py-1 px-2 d-flex flex-row align-items-center gap-2">
            <span class="flex-grow-1 min-w-0">
              <span class="d-block small fw-semibold text-truncate">{{ c.titulo }}</span>
              <span class="d-block small text-muted text-truncate">{{ c.etiqueta }} · {{ c.partido || 'Video externo' }} · {{ fechaArg(c.fecha) }}</span>
              <span v-if="libres" class="d-block small text-truncate" :class="autorizadoEn(c, form.canal) ? 'text-muted' : 'text-warning-emphasis'">
                <i class="bi bi-broadcast" aria-hidden="true"></i> {{ canalesDe(c) }}
                <template v-if="!autorizadoEn(c, form.canal)"> · se autoriza en {{ nombreCanalElegido }} al guardar</template>
              </span>
            </span>
            <button type="button" class="btn btn-sm btn-dark fw-bold flex-shrink-0" @click="form.idsClips = [...form.idsClips, c.id]">
              <i class="bi bi-plus-lg" aria-hidden="true"></i> Agregar
            </button>
          </li>
        </ul>
      </form>

      <!-- Subir un clip externo directo a la colección: se publica autorizado en el canal de la colección -->
      <div class="mt-3">
        <button type="button" class="btn btn-sm btn-light border fw-bold" :aria-expanded="subirExterno" @click="subirExterno = !subirExterno">
          <i :class="['bi', subirExterno ? 'bi-chevron-up' : 'bi-cloud-arrow-up']" aria-hidden="true"></i>
          {{ subirExterno ? 'Cerrar' : 'Subir un clip externo a la colección' }}
        </button>
        <div v-if="subirExterno" class="card card-body shadow-sm border-light-subtle rounded-3 p-3 mt-2">
          <p class="small text-muted mb-2">Se publica en {{ nombreCanalElegido }} y se agrega al final de la colección.</p>
          <SubirVideoExterno :canal-fijo="form.canal" @publicado="agregarSubido" />
        </div>
      </div>

      <template #footer>
        <div class="d-flex gap-2 justify-content-end w-100">
          <button type="button" class="btn btn-light border rounded-pill px-4 fw-bold" @click="mostrar = false">Cancelar</button>
          <button type="submit" form="form-coleccion" class="btn btn-danger rounded-pill px-4 fw-bold" :disabled="guardando">
            <span v-if="guardando" class="spinner-border spinner-border-sm me-1" aria-hidden="true"></span> Guardar
          </button>
        </div>
      </template>
    </ModalBase>
  </div>
</template>

<script setup>
import { ref, reactive, computed, inject, onMounted, watch } from 'vue'
import ModalBase from '@/components/ModalBase.vue'
import EstadoVacio from '@/components/comunes/EstadoVacio.vue'
import SubirVideoExterno from '@/components/panel-arbitro/aaab-tv/SubirVideoExterno.vue'
import { useAaabTv, claveCanal, idGrupoDeClave } from '@/composables/useAaabTv'
import { NOMBRE_CANAL_PUBLICO } from '@/api/aaabTvClips'
import { AAAB_TV_COLECCIONES_LIBRES } from '@/api/aaabTvEventos'
import { normalizarTexto } from '@/utils/texto'
import { fechaArg } from '@/utils/fechas'

// Colecciones oficiales de AAAB TV: las arma el coordinador general para un canal.
// Sin colecciones libres, solo admite clips autorizados en ese canal (si después se desautoriza uno, el portal lo oculta).
// Con colecciones libres (VITE_AAAB_TV_COLECCIONES_LIBRES), admite clips autorizados en cualquier canal:
// al guardar, el Go los autoriza en el canal de la colección.
const toast = inject('toast')
const notificar = inject('notificar')
const {
  clipsModeracion, coleccionesAdmin, cargarColeccionesAdmin, guardarColeccion, borrarColeccion,
  gruposPublicacion, cargarGruposPublicacion
} = useAaabTv()

onMounted(() => {
  cargarColeccionesAdmin()
  if (!gruposPublicacion.value.length) cargarGruposPublicacion()
})

const opcionesCanal = computed(() => [
  { clave: claveCanal(null), nombre: NOMBRE_CANAL_PUBLICO },
  ...gruposPublicacion.value.map(g => ({ clave: claveCanal(g.idGrupo), nombre: g.nombre }))
])

const formVacio = () => ({ id: null, nombre: '', descripcion: '', canal: 'publico', idsClips: [] })
const form = reactive(formVacio())
let original = ''
const mostrar = ref(false)
const intento = ref(false)
const guardando = ref(false)
const busqueda = ref('')

const libres = AAAB_TV_COLECCIONES_LIBRES
const nombreCanalElegido = computed(() => opcionesCanal.value.find(c => c.clave === form.canal)?.nombre || '')
const autorizadoEn = (clip, canal) => clip.destinos.some(d => claveCanal(d.idGrupo) === canal && d.estado === 'autorizado')
const autorizadoEnAlguno = (clip) => clip.destinos.some(d => d.estado === 'autorizado')
const canalesDe = (clip) => clip.destinos.filter(d => d.estado === 'autorizado').map(d => d.nombre).join(', ')
// Los clips subidos desde la colección todavía no están en la lista de moderación: se guarda su título acá
const subidos = ref({})
const tituloDe = (id) => clipsModeracion.value.find(c => String(c.id) === String(id))?.titulo ||
  subidos.value[id] || 'Clip que ya no existe'

const subirExterno = ref(false)
const agregarSubido = (clip) => {
  if (!clip?.id) return
  subidos.value = { ...subidos.value, [clip.id]: clip.titulo }
  form.idsClips = [...form.idsClips, clip.id]
  subirExterno.value = false
}

const disponibles = computed(() => {
  const q = normalizarTexto(busqueda.value)
  return clipsModeracion.value
    .filter(c => (libres ? autorizadoEnAlguno(c) : autorizadoEn(c, form.canal)) && !form.idsClips.some(id => String(id) === String(c.id)))
    .filter(c => !q || normalizarTexto(`${c.titulo} ${c.etiqueta} ${c.partido}`).includes(q))
    .slice(0, 50)
})

// Al cambiar de canal, se sacan los clips que no están autorizados en el nuevo (con colecciones libres, quedan todos)
watch(() => form.canal, (canal) => {
  if (libres) return
  form.idsClips = form.idsClips.filter(id => {
    const clip = clipsModeracion.value.find(c => String(c.id) === String(id))
    return clip && autorizadoEn(clip, canal)
  })
})

const hayCambios = computed(() => mostrar.value && JSON.stringify(form) !== original)

const abrir = (coleccion) => {
  Object.assign(form, coleccion
    ? { id: coleccion.id, nombre: coleccion.nombre, descripcion: coleccion.descripcion || '', canal: claveCanal(coleccion.idGrupo), idsClips: [...coleccion.idsClips] }
    : formVacio())
  original = JSON.stringify(form)
  intento.value = false
  busqueda.value = ''
  subirExterno.value = false
  mostrar.value = true
}

const mover = (i, delta) => {
  const lista = [...form.idsClips]
  const [id] = lista.splice(i, 1)
  lista.splice(i + delta, 0, id)
  form.idsClips = lista
}
const quitar = (id) => { form.idsClips = form.idsClips.filter(x => x !== id) }

const guardar = async () => {
  intento.value = true
  if (!form.nombre.trim() || !form.idsClips.length || guardando.value) return
  guardando.value = true
  try {
    const res = await guardarColeccion({
      id: form.id, nombre: form.nombre, descripcion: form.descripcion, idGrupo: idGrupoDeClave(form.canal), idsClips: form.idsClips
    })
    if (!res?.ok) {
      toast({ tipo: 'danger', titulo: 'No se pudo guardar', mensaje: res?.message || 'Intentá de nuevo.' })
      return
    }
    toast({ tipo: 'success', titulo: 'Colección guardada', mensaje: `"${form.nombre.trim()}" ya se ve en ${nombreCanalElegido.value}.` })
    mostrar.value = false
  } finally {
    guardando.value = false
  }
}

const confirmarBorrar = (coleccion) => {
  notificar({
    tipo: 'danger',
    titulo: 'Borrar colección',
    mensaje: `Se borra "${coleccion.nombre}". Los clips siguen en AAAB TV.`,
    alConfirmar: async () => {
      const res = await borrarColeccion(coleccion.id)
      if (!res?.ok) toast({ tipo: 'danger', titulo: 'No se pudo borrar', mensaje: res?.message || 'Intentá de nuevo.' })
    }
  })
}
</script>

<style scoped>
.disponibles { max-height: 280px; overflow-y: auto; }
</style>
