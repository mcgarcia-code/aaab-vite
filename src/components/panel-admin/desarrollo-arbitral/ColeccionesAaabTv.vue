<template>
  <div>
    <div class="d-flex flex-column flex-md-row justify-content-between align-items-md-center gap-2 mb-3">
      <p class="small text-muted m-0">
        <i class="bi bi-info-circle" aria-hidden="true"></i>
        Las colecciones oficiales juntan clips de AAAB TV, en el orden que elijas (por ejemplo, "Criterios 2026 · Juego pasivo").
        Pueden estar dirigidas a todos o a un grupo.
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
            <i :class="['bi', canalesDeColeccion(c)[0].idGrupo === null ? 'bi-globe2' : 'bi-people-fill']" aria-hidden="true"></i>
            {{ canalesDeColeccion(c).map(k => k.nombre).join(', ') }}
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

    <!-- ============ NUEVA / EDITAR: nombre → a quién está dirigida → clips ============ -->
    <ModalBase :show="mostrar" :titulo="form.id ? 'Editar colección' : 'Nueva colección'" icono="bi-bookmark-star"
               color-icono="bg-danger-subtle text-danger" max-width="820px" :hay-cambios="hayCambios" @close="mostrar = false">
      <form id="form-coleccion" novalidate @submit.prevent="guardar">
        <!-- 1. Nombre -->
        <div class="row g-2">
          <div class="col-12">
            <label for="col-nombre" class="form-label small fw-bold">Nombre *</label>
            <input id="col-nombre" v-model="form.nombre" type="text" maxlength="80" class="form-control"
                   :class="{ 'is-invalid': intento && !form.nombre.trim() }" placeholder="Ej: Criterios 2026 · Juego pasivo">
            <div class="invalid-feedback">La colección necesita un nombre.</div>
          </div>
          <div class="col-12">
            <label for="col-desc" class="form-label small fw-bold">Descripción</label>
            <input id="col-desc" v-model="form.descripcion" type="text" maxlength="200" class="form-control" placeholder="Para qué sirve esta colección">
          </div>
        </div>

        <!-- 2. A quién está dirigida -->
        <fieldset class="mt-3 pt-2 border-top">
          <legend class="form-label small fw-bold mb-2">¿A quién está dirigida? *</legend>
          <div class="d-flex flex-wrap align-items-center gap-3">
            <div class="form-check m-0">
              <input id="col-para-todos" v-model="dirigida" class="form-check-input" type="radio" value="todos">
              <label class="form-check-label" for="col-para-todos">A todos (canal público)</label>
            </div>
            <div class="form-check m-0">
              <input id="col-para-grupo" v-model="dirigida" class="form-check-input" type="radio" value="grupo">
              <label class="form-check-label" for="col-para-grupo">A uno o más grupos</label>
            </div>
          </div>
          <div v-if="dirigida === 'grupo'" class="d-flex flex-wrap gap-3 mt-2 ps-3" role="group" aria-label="Grupos">
            <div v-for="g in opcionesGrupo" :key="g.clave" class="form-check m-0">
              <input :id="`col-grupo-${g.clave}`" v-model="form.canales" class="form-check-input" type="checkbox" :value="g.clave">
              <label class="form-check-label" :for="`col-grupo-${g.clave}`">{{ g.nombre }}</label>
            </div>
          </div>
          <p v-if="intento && !form.canales.length" class="small text-danger mt-1 mb-0" role="alert">Elegí al menos un grupo.</p>
          <p v-else-if="form.canales.length > 1 && !variosGrupos" class="small text-muted mt-1 mb-0">
            Se guarda una colección por grupo, con el mismo nombre y los mismos clips.
          </p>
        </fieldset>

        <!-- 3. Clips: los elegidos, en orden -->
        <h6 class="fw-bold text-dark text-uppercase small mt-3 mb-2 pb-2 border-bottom border-2 border-danger">Clips de la colección ({{ form.idsClips.length }})</h6>
        <p v-if="intento && !form.idsClips.length" class="small text-danger mb-2" role="alert">Agregá al menos un clip.</p>
        <p v-else-if="!form.idsClips.length" class="small text-muted mb-2">Agregalos desde la lista de abajo o subí un clip externo.</p>
        <ol v-else class="list-unstyled m-0 d-flex flex-column gap-1 mb-2">
          <li v-for="(id, i) in form.idsClips" :key="id" class="card shadow-sm border-light-subtle rounded-3 py-1 px-2 d-flex flex-row align-items-center gap-2">
            <span class="badge rounded-pill bg-dark flex-shrink-0">{{ i + 1 }}</span>
            <span class="flex-grow-1 min-w-0">
              <span class="d-block text-truncate small fw-semibold">{{ tituloDe(id) }}</span>
              <span v-if="avisoDe(clipDe(id))" class="d-block small text-truncate" :class="claseAviso(clipDe(id))">{{ avisoDe(clipDe(id)) }}</span>
            </span>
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

        <!-- Todos los clips subidos a AAAB TV -->
        <h6 class="fw-bold text-dark text-uppercase small mt-3 mb-2 pb-2 border-bottom border-2 border-danger">Agregar clips de AAAB TV</h6>
        <input v-model="busqueda" type="search" class="form-control campo-filtro shadow-none mb-2" aria-label="Buscar clips para agregar" placeholder="Buscar por título, situación o partido">
        <p v-if="!disponibles.length" class="small text-muted m-0">No hay más clips en AAAB TV.</p>
        <ul v-else class="list-unstyled m-0 d-flex flex-column gap-1 disponibles">
          <li v-for="c in disponibles" :key="c.id" class="card shadow-sm border-light-subtle rounded-3 py-1 px-2 d-flex flex-row align-items-center gap-2">
            <span class="flex-grow-1 min-w-0">
              <span class="d-block small fw-semibold text-truncate">{{ c.titulo }}</span>
              <span class="d-block small text-muted text-truncate">{{ c.etiqueta }} · {{ c.partido || 'Video externo' }} · {{ fechaArg(c.fecha) }}</span>
              <span class="d-block small text-muted text-truncate">
                <i class="bi bi-broadcast" aria-hidden="true"></i> {{ canalesDe(c) || 'Sin autorizar en ningún canal' }}
              </span>
            </span>
            <button type="button" class="btn btn-sm btn-dark fw-bold flex-shrink-0" @click="form.idsClips = [...form.idsClips, c.id]">
              <i class="bi bi-plus-lg" aria-hidden="true"></i> Agregar
            </button>
          </li>
        </ul>
      </form>

      <!-- Subir un clip externo: se guarda en la VPS y se agrega al final de la colección -->
      <div class="mt-3">
        <button type="button" class="btn btn-sm btn-light border fw-bold" :aria-expanded="subirExterno" @click="subirExterno = !subirExterno">
          <i :class="['bi', subirExterno ? 'bi-chevron-up' : 'bi-cloud-arrow-up']" aria-hidden="true"></i>
          {{ subirExterno ? 'Cerrar' : 'Subir un clip externo' }}
        </button>
        <div v-if="subirExterno" class="card card-body shadow-sm border-light-subtle rounded-3 p-3 mt-2">
          <p class="small text-muted mb-2">
            Se publica para {{ textoDestino }} y se agrega al final de la colección.
            Si la colección es para grupos, elegilos arriba antes de subir.
          </p>
          <SubirVideoExterno :canales-fijos="form.canales.length ? form.canales : ['publico']" @publicado="agregarSubido" />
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
import { ref, reactive, computed, inject, onMounted } from 'vue'
import ModalBase from '@/components/ModalBase.vue'
import EstadoVacio from '@/components/comunes/EstadoVacio.vue'
import SubirVideoExterno from '@/components/panel-arbitro/aaab-tv/SubirVideoExterno.vue'
import { useAaabTv, claveCanal, idGrupoDeClave } from '@/composables/useAaabTv'
import { AAAB_TV_COLECCIONES_LIBRES, AAAB_TV_COLECCION_VARIOS_GRUPOS } from '@/api/aaabTvEventos'
import { canalesDeColeccion } from '@/api/aaabTvClips'
import { normalizarTexto } from '@/utils/texto'
import { fechaArg } from '@/utils/fechas'

// Colecciones oficiales de AAAB TV: las arma el coordinador general en este orden: nombre, a quién está dirigida
// (todos = canal público, o uno o más grupos) y clips (cualquiera subido a AAAB TV, o uno externo).
// Con VITE_AAAB_TV_COLECCION_VARIOS_GRUPOS es una sola colección para todos los grupos marcados; sin eso
// (el Go guarda un canal por colección), se guarda una colección por grupo.
// Para que quien la recibe vea todos los clips, cada clip tiene que quedar autorizado en ese canal:
// - con colecciones libres (VITE_AAAB_TV_COLECCIONES_LIBRES), los autoriza el Go al guardar;
// - sin eso, el front autoriza antes de guardar los que ya se publicaron para ese canal (pendientes o no
//   autorizados). Los que nunca se publicaron ahí no se pueden sumar hasta que el Go lo permita (cambio 7).
const toast = inject('toast')
const notificar = inject('notificar')
const {
  clipsModeracion, coleccionesAdmin, cargarColeccionesAdmin, guardarColeccion, borrarColeccion,
  gruposPublicacion, cargarGruposPublicacion, cambiarEstadoDestino
} = useAaabTv()

onMounted(() => {
  cargarColeccionesAdmin()
  if (!gruposPublicacion.value.length) cargarGruposPublicacion()
})

const opcionesGrupo = computed(() =>
  gruposPublicacion.value.map(g => ({ clave: claveCanal(g.idGrupo), nombre: g.nombre })))

// canales: claves de los destinos ('publico' o 'g-<id>')
const formVacio = () => ({ id: null, nombre: '', descripcion: '', canales: ['publico'], idsClips: [] })
const form = reactive(formVacio())
let original = ''
const mostrar = ref(false)
const intento = ref(false)
const guardando = ref(false)
const busqueda = ref('')

const libres = AAAB_TV_COLECCIONES_LIBRES
const variosGrupos = AAAB_TV_COLECCION_VARIOS_GRUPOS

// A quién está dirigida: 'todos' (canales = ['publico']) o 'grupo' (canales = los grupos marcados)
const dirigida = computed({
  get: () => (form.canales.includes('publico') ? 'todos' : 'grupo'),
  set: (valor) => { form.canales = valor === 'todos' ? ['publico'] : [] }
})
const nombreGrupo = (clave) => opcionesGrupo.value.find(g => g.clave === clave)?.nombre || 'un grupo'
// "todos (canal público)", "el grupo A" o "los grupos A y B"
const textoDe = (canales) => {
  if (canales.includes('publico')) return 'todos (canal público)'
  if (!canales.length) return 'los grupos que elijas'
  const nombres = canales.map(nombreGrupo)
  if (nombres.length === 1) return `el grupo ${nombres[0]}`
  return `los grupos ${nombres.slice(0, -1).join(', ')} y ${nombres[nombres.length - 1]}`
}
const textoDestino = computed(() => textoDe(form.canales))

const autorizadoEn = (clip, canal) => clip.destinos.some(d => claveCanal(d.idGrupo) === canal && d.estado === 'autorizado')
const publicadoEn = (clip, canal) => clip.destinos.some(d => claveCanal(d.idGrupo) === canal)
const canalesDe = (clip) => clip.destinos.filter(d => d.estado === 'autorizado').map(d => d.nombre).join(', ')

// Los clips subidos desde la colección todavía no están en la lista de moderación: se guardan acá
const subidos = ref({})
const clipDe = (id) => clipsModeracion.value.find(c => String(c.id) === String(id)) || subidos.value[id] || null
const tituloDe = (id) => clipDe(id)?.titulo || 'Clip que ya no existe'

// Qué pasa con un clip elegido según a quién está dirigida la colección
const noPublicadoEn = (clip) => (libres ? [] : form.canales.filter(c => !publicadoEn(clip, c)))
const sePuedeSumar = (clip) => !!clip && !noPublicadoEn(clip).length
const avisoDe = (clip) => {
  if (!clip) return ''
  const faltan = noPublicadoEn(clip)
  if (faltan.length) return `No se publicó para ${textoDe(faltan)}: todavía no se puede sumar.`
  const porAutorizar = form.canales.filter(c => !autorizadoEn(clip, c))
  return porAutorizar.length ? `Al guardar se autoriza para ${textoDe(porAutorizar)}.` : ''
}
const claseAviso = (clip) => (sePuedeSumar(clip) ? 'text-warning-emphasis' : 'text-danger')

const subirExterno = ref(false)
const agregarSubido = (clip) => {
  if (!clip?.id) return
  subidos.value = { ...subidos.value, [clip.id]: clip }
  form.idsClips = [...form.idsClips, clip.id]
  subirExterno.value = false
}

// Todos los clips subidos a AAAB TV (salvo los que no se pudieron procesar y los ya elegidos)
const disponibles = computed(() => {
  const q = normalizarTexto(busqueda.value)
  return clipsModeracion.value
    .filter(c => !c.errorProceso && !form.idsClips.some(id => String(id) === String(c.id)))
    .filter(c => !q || normalizarTexto(`${c.titulo} ${c.etiqueta} ${c.partido}`).includes(q))
    .slice(0, 50)
})

const hayCambios = computed(() => mostrar.value && JSON.stringify(form) !== original)

const abrir = (coleccion) => {
  Object.assign(form, coleccion
    ? { id: coleccion.id, nombre: coleccion.nombre, descripcion: coleccion.descripcion || '', canales: canalesDeColeccion(coleccion).map(k => claveCanal(k.idGrupo)), idsClips: [...coleccion.idsClips] }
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

// Sin colecciones libres: autoriza en cada destino los clips elegidos que ya se publicaron ahí
const autorizarElegidos = async () => {
  for (const canal of form.canales) {
    for (const id of form.idsClips) {
      const clip = clipDe(id)
      if (!clip || autorizadoEn(clip, canal)) continue
      const res = await cambiarEstadoDestino(clip.id, idGrupoDeClave(canal), 'autorizado')
      if (!res?.ok) return { ok: false, message: `No se pudo autorizar "${clip.titulo}": ${res?.message || 'intentá de nuevo.'}` }
      // Los subidos desde la colección no están en la lista de moderación: se actualiza su copia
      if (subidos.value[clip.id] && res.payload?.id) subidos.value = { ...subidos.value, [clip.id]: res.payload }
    }
  }
  return { ok: true }
}

const guardar = async () => {
  intento.value = true
  if (!form.nombre.trim() || !form.idsClips.length || !form.canales.length || guardando.value) return
  const noSePueden = form.idsClips.map(clipDe).filter(c => c && !sePuedeSumar(c))
  if (noSePueden.length) {
    toast({
      tipo: 'warning',
      titulo: 'Hay clips que no se pueden sumar',
      mensaje: `${noSePueden.map(c => `"${c.titulo}"`).join(', ')}: no se publicaron para alguno de los destinos. Sacalos o cambiá a quién está dirigida.`
    })
    return
  }
  guardando.value = true
  try {
    if (!libres) {
      const autorizados = await autorizarElegidos()
      if (!autorizados.ok) {
        toast({ tipo: 'danger', titulo: 'No se pudo guardar', mensaje: autorizados.message })
        return
      }
    }
    // Una sola colección para todos los destinos; con el Go de un canal por colección, una por destino
    // (la que se edita conserva su id y va al primero; el resto se crean)
    const tandas = variosGrupos ? [form.canales] : form.canales.map(canal => [canal])
    const guardados = []
    for (const [i, canales] of tandas.entries()) {
      const res = await guardarColeccion({
        id: i === 0 ? form.id : null,
        nombre: form.nombre,
        descripcion: form.descripcion,
        idsGrupos: canales.map(idGrupoDeClave),
        idsClips: form.idsClips
      })
      if (!res?.ok) {
        const yaGuardadas = guardados.length ? ` Ya se guardó para ${textoDe(guardados)}.` : ''
        toast({ tipo: 'danger', titulo: 'No se pudo guardar', mensaje: `${res?.message || 'Intentá de nuevo.'} (${textoDe(canales)}).${yaGuardadas}` })
        return
      }
      guardados.push(...canales)
    }
    toast({
      tipo: 'success',
      titulo: tandas.length > 1 ? 'Colecciones guardadas' : 'Colección guardada',
      mensaje: `"${form.nombre.trim()}" quedó dirigida a ${textoDe(guardados)}.`
    })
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
