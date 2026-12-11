<template>
  <div class="full-screen-wrapper px-3 px-md-4">
    <div class="admin-panel animate__animated animate__fadeIn">
      <div class="card shadow border-0 w-100 mx-auto bg-white mb-4 radio-12 overflow-hidden">

        <div class="card-header bg-white py-3 d-flex flex-column flex-md-row justify-content-between align-items-md-center gap-3 border-bottom">
          <p class="seccion-descripcion">
            {{ DESCRIPCION_VISTA[vista] }}
            <template v-if="vista === 'autorizar'"> · {{ pendientes }} {{ pendientes === 1 ? 'pendiente' : 'pendientes' }} de revisión</template>
          </p>
          <PestanasSeccion :model-value="vista" :pestanas="pestanas" llenar aria-label="AAAB TV" @update:model-value="irA" />
        </div>

        <div class="card-body p-3 p-md-4">
          <!-- ======================= ESTUDIO ======================= -->
          <EstudioAaabTv v-if="vista === 'estudio'" @publicado="alPublicar" />

          <!-- ======================= AAAB TV: el portal completo, todos los canales ======================= -->
          <PortalAaabTv v-else-if="vista === 'tv'" modo-admin @ir-estudio="irA('estudio')" />

          <!-- ======================= COLECCIONES OFICIALES ======================= -->
          <ColeccionesAaabTv v-else-if="vista === 'colecciones'" />

          <!-- ======================= ESTADÍSTICAS ======================= -->
          <template v-else-if="vista === 'estadisticas'">
            <EstadoCargando v-if="cargandoModeracion && !clipsModeracion.length" texto="Cargando estadísticas" />
            <EstadisticasAaabTv v-else :clips="clipsModeracion" />
          </template>

          <!-- ======================= PERSONAS AUTORIZADAS A COMENTAR ======================= -->
          <AutorizadosComentarAaabTv v-else-if="vista === 'autorizados'" />

          <!-- ======================= AUTORIZAR ======================= -->
          <template v-else>
          <div class="input-group shadow-sm buscador mb-3">
            <span class="input-group-text bg-white control-barra"><i class="bi bi-search" aria-hidden="true"></i></span>
            <input v-model="busqueda" type="search" class="form-control border-start-0 control-barra" aria-label="Buscar clips" placeholder="Título, partido, autor o canal">
          </div>

          <!-- Filtro por estado -->
          <PestanasSeccion v-model="filtro" :pestanas="pestanasFiltro" class="mb-3" aria-label="Filtrar por estado" />

          <p class="small text-muted mb-3">
            <i class="bi bi-info-circle" aria-hidden="true"></i>
            Cada canal se autoriza por separado. <strong>Autorizado:</strong> se ve en ese canal (el público lo ven todos; el de un grupo, sus integrantes).
            <strong>No autorizado:</strong> no se ve en ese canal.
          </p>

          <EstadoCargando v-if="cargandoModeracion && !clipsModeracion.length" texto="Cargando clips" />

          <EstadoVacio v-else-if="errorCarga && !clipsModeracion.length" icono="bi-exclamation-circle" titulo="No se pudieron cargar los clips"
                       :mensaje="errorCarga" />

          <EstadoVacio v-else-if="!clipsFiltrados.length" icono="bi-camera-reels"
                       :titulo="filtro === 'pendiente' ? 'No hay clips pendientes' : 'No hay clips'"
                       mensaje="Los clips que publiquen coordinadores y observadores aparecen acá." />

          <ul v-else class="list-unstyled m-0">
            <li v-for="c in paginados" :key="c.id" class="card shadow-sm border-light-subtle rounded-3 p-3 mb-3 d-flex flex-row flex-wrap align-items-start gap-2 fila" :style="{ '--color-tag': colorTag(c.color).solido }">
              <div class="flex-grow-1 min-w-0">
                <div class="d-flex flex-wrap align-items-center gap-1 mb-1">
                  <span class="estado-pill text-white" :style="{ background: colorTag(c.color).solido }">{{ c.etiqueta }}</span>
                  <span v-if="DECISIONES[c.decision]" class="estado-pill" :class="DECISIONES[c.decision].clase">
                    <i :class="['bi', DECISIONES[c.decision].icono]" aria-hidden="true"></i> {{ DECISIONES[c.decision].etiqueta }}
                  </span>
                </div>
                <h6 class="fw-bold text-dark mb-1 text-truncate">{{ c.titulo }}</h6>
                <p class="small text-muted mb-0">
                  <template v-if="c.origen === 'externo'">Video externo<template v-if="c.partido"> · {{ c.partido }}</template> · {{ fechaArg(c.fecha) }}</template>
                  <template v-else>{{ c.partido }} · {{ fechaArg(c.fecha) }} · min. {{ formatearTiempo(c.inicio + (c.fin - c.inicio) / 2) }}</template>
                  <template v-if="c.autor"> · Publicó {{ c.autor }}</template>
                </p>

                <!-- Un renglón por canal: su estado y los botones para autorizar o no -->
                <ul class="list-unstyled m-0 mt-2 d-flex flex-column gap-2">
                  <li v-for="d in c.destinos" :key="claveCanal(d.idGrupo)" class="d-flex flex-wrap align-items-center gap-2 pt-2 border-top">
                    <span class="small fw-bold text-secondary nombre-canal">
                      <i :class="['bi', d.idGrupo === null ? 'bi-globe2' : 'bi-people-fill']" aria-hidden="true"></i> {{ d.nombre }}
                    </span>
                    <span class="estado-pill" :class="ESTADOS_DESTINO[d.estado].clase">
                      <i :class="['bi', ESTADOS_DESTINO[d.estado].icono]" aria-hidden="true"></i> {{ ESTADOS_DESTINO[d.estado].etiqueta }}
                    </span>
                    <span class="d-flex flex-wrap gap-2 ms-md-auto acciones-destino">
                      <button v-if="d.estado !== 'autorizado'" type="button" class="btn btn-sm btn-success fw-bold"
                              :disabled="ocupado === claveOcupado(c, d)" @click="cambiar(c, d, 'autorizado')">
                        <i class="bi bi-check-lg" aria-hidden="true"></i> Autorizar
                      </button>
                      <button v-if="d.estado !== 'no_autorizado'" type="button" class="btn btn-sm btn-dark fw-bold"
                              :disabled="ocupado === claveOcupado(c, d)" @click="pedirNoAutorizar(c, d)">
                        <i class="bi bi-x-lg" aria-hidden="true"></i> No autorizar
                      </button>
                    </span>
                    <span v-if="d.estado === 'no_autorizado' && d.motivo" class="small text-muted w-100">
                      <i class="bi bi-chat-left-text" aria-hidden="true"></i> Motivo: {{ d.motivo }}
                    </span>
                  </li>
                </ul>
              </div>
              <div class="d-flex flex-wrap gap-2 acciones">
                <button type="button" class="btn btn-sm btn-light border fw-bold" @click="abrir(c)">
                  <i class="bi bi-pencil-square" aria-hidden="true"></i> Revisar y comentar
                </button>
              </div>
            </li>
          </ul>
          <BarraPaginacion v-if="totalPaginas > 1" v-model="paginaActual" :total="totalPaginas" class="mt-3" />
          </template>
        </div>
      </div>
    </div>

    <!-- ============ REVISAR / EDITAR / COMENTAR ============ -->
    <ModalBase :show="!!editando" titulo="Revisar clip" icono="bi-camera-reels" color-icono="bg-danger-subtle text-danger"
               max-width="820px" :hay-cambios="hayCambios" @close="editando = null">
      <template v-if="editando">
        <form id="form-clip-admin" novalidate @submit.prevent="guardar">
          <ReproductorClip ref="reproductor" v-bind="tramoDe(editando)" :comentarios="comentariosClip" :anotaciones="editando.anotaciones || []" puede-anotar
                           :guardando="guardandoDibujo" @guardar-anotaciones="guardarDibujos" />

          <div class="d-flex flex-wrap gap-2 align-items-center small text-muted mt-3">
            <SituacionClip :clip="editando" moderar @cambiado="c => editando = c" />
            <span v-if="editando.origen === 'externo'">Video externo</span>
            <span>{{ editando.partido ? `${editando.partido} · ` : '' }}{{ fechaArg(editando.fecha) }}</span>
            <span v-if="editando.autor">· Publicó {{ editando.autor }}</span>
          </div>

          <label for="clip-admin-titulo" class="form-label small fw-bold mt-3">Título *</label>
          <input id="clip-admin-titulo" v-model="form.titulo" type="text" maxlength="100" class="form-control"
                 :class="{ 'is-invalid': intento && !form.titulo.trim() }">
          <div class="invalid-feedback">El clip necesita un título.</div>

          <label for="clip-admin-desc" class="form-label small fw-bold mt-2">Descripción</label>
          <textarea id="clip-admin-desc" v-model="form.descripcion" rows="3" maxlength="600" class="form-control"></textarea>

          <div class="row g-2 mt-1">
            <div class="col-12 col-md-5">
              <label for="clip-admin-decision" class="form-label small fw-bold">Decisión arbitral</label>
              <select id="clip-admin-decision" v-model="form.decision" class="form-select">
                <option :value="null">Sin valorar</option>
                <option v-for="(d, clave) in DECISIONES" :key="clave" :value="clave">{{ d.etiqueta }}</option>
              </select>
            </div>
            <div class="col-12 col-md-7">
              <span class="form-label small fw-bold d-block">Árbitros involucrados</span>
              <SelectorArbitros id="clip-admin-arbitros" v-model="form.arbitros" />
            </div>
          </div>
          <DatosJugada id="clip-admin-jugada" v-model="form.jugada" :arbitros="form.arbitros" />

          <span class="form-label small fw-bold d-block mt-3">Autorización por canal</span>
          <div v-for="d in form.destinos" :key="claveCanal(d.idGrupo)" class="d-flex flex-wrap align-items-center justify-content-between gap-2 py-2 border-bottom">
            <span class="small fw-bold text-secondary nombre-canal">
              <i :class="['bi', d.idGrupo === null ? 'bi-globe2' : 'bi-people-fill']" aria-hidden="true"></i> {{ d.nombre }}
            </span>
            <div class="btn-group btn-group-sm" role="radiogroup" :aria-label="`Autorización en ${d.nombre}`">
              <button v-for="(e, clave) in ESTADOS_DESTINO" :key="clave" type="button" role="radio" :aria-checked="d.estado === clave"
                      class="btn" :class="d.estado === clave ? CLASE_BOTON[clave] : 'btn-outline-secondary'" @click="d.estado = clave">
                {{ e.etiqueta }}
              </button>
            </div>
            <button v-if="editarCanales && form.destinos.length > 1" type="button" class="btn btn-sm btn-light border text-danger"
                    :aria-label="`Quitar el clip de ${d.nombre}`" title="Quitar de este canal" @click="quitarCanal(d)">
              <i class="bi bi-x-lg" aria-hidden="true"></i>
            </button>
            <template v-if="AAAB_TV_MOTIVO_RECHAZO && d.estado === 'no_autorizado'">
              <label :for="`motivo-${claveCanal(d.idGrupo)}`" class="visually-hidden">Motivo en {{ d.nombre }}</label>
              <input :id="`motivo-${claveCanal(d.idGrupo)}`" v-model="d.motivo" type="text" maxlength="500" class="form-control form-control-sm w-100"
                     placeholder="Motivo (opcional): lo ve quien lo publicó">
            </template>
          </div>
          <!-- Agregar otro canal (por ejemplo, si se autorizó en el canal equivocado): entra autorizado -->
          <div v-if="editarCanales && canalesParaAgregar.length" class="d-flex flex-wrap align-items-center gap-2 pt-2">
            <label for="clip-admin-canal-nuevo" class="small fw-bold text-secondary m-0">Agregar canal</label>
            <select id="clip-admin-canal-nuevo" v-model="canalNuevo" class="form-select form-select-sm w-auto">
              <option value="" disabled>Elegí un canal</option>
              <option v-for="c in canalesParaAgregar" :key="c.clave" :value="c.clave">{{ c.nombre }}</option>
            </select>
            <button type="button" class="btn btn-sm btn-dark fw-bold" :disabled="!canalNuevo" @click="agregarCanal">
              <i class="bi bi-plus-lg" aria-hidden="true"></i> Agregar autorizado
            </button>
          </div>
        </form>

        <!-- Quién vio el clip -->
        <VistasClip :id-clip="editando.id" :cantidad="editando.cantidadVistas || 0" class="mt-3" />

        <ComentariosClip :id-clip="editando.id" :clip="editando" moderar
                         @ir-a="s => reproductor?.irA(s)" @cambiaron="l => comentariosClip = l"
                         @decision-final="alDecidir" @reabierto="editando = { ...editando, comentariosCerrados: false }" />
      </template>

      <template #footer>
        <div class="d-flex gap-2 justify-content-end w-100 flex-wrap">
          <button v-if="AAAB_TV_BORRAR_ADMIN" type="button" class="btn btn-light border text-danger rounded-pill px-3 fw-bold me-auto"
                  :disabled="guardando" @click="confirmarBorrar">
            <i class="bi bi-trash3" aria-hidden="true"></i> Borrar clip
          </button>
          <button type="button" class="btn btn-light border rounded-pill px-4 fw-bold" @click="editando = null">Cancelar</button>
          <button type="submit" form="form-clip-admin" class="btn btn-danger rounded-pill px-4 fw-bold" :disabled="guardando">
            <span v-if="guardando" class="spinner-border spinner-border-sm me-1" aria-hidden="true"></span>
            {{ guardando ? 'Guardando...' : 'Guardar' }}
          </button>
        </div>
      </template>
    </ModalBase>

    <!-- ============ NO AUTORIZAR: motivo para el autor ============ -->
    <ModalBase :show="!!rechazo" titulo="No autorizar" icono="bi-x-circle" color-icono="bg-secondary-subtle text-secondary"
               max-width="460px" :z-index="1050" @close="rechazo = null">
      <form v-if="rechazo" id="form-rechazo" novalidate @submit.prevent="confirmarNoAutorizar">
        <p class="small text-muted">"{{ rechazo.clip.titulo }}" no se va a ver en <strong>{{ rechazo.destino.nombre }}</strong>.</p>
        <label for="motivo-rechazo" class="form-label small fw-bold">Motivo (opcional)</label>
        <textarea id="motivo-rechazo" v-model="rechazo.motivo" rows="3" maxlength="500" class="form-control"
                  placeholder="Ej: la jugada no se ve bien; elegí otro ángulo"></textarea>
        <div class="form-text">Le llega a quien lo publicó.</div>
      </form>
      <template #footer>
        <button type="button" class="btn btn-light border rounded-pill px-4 fw-bold" @click="rechazo = null">Cancelar</button>
        <button type="submit" form="form-rechazo" class="btn btn-dark rounded-pill px-4 fw-bold">No autorizar</button>
      </template>
    </ModalBase>
  </div>
</template>

<script setup>
import { ref, reactive, computed, inject, onMounted, watch } from 'vue'
import { useHead } from '@unhead/vue'
import ModalBase from '@/components/ModalBase.vue'
import EstadoVacio from '@/components/comunes/EstadoVacio.vue'
import EstadoCargando from '@/components/comunes/EstadoCargando.vue'
import ReproductorClip from '@/components/panel-arbitro/aaab-tv/ReproductorClip.vue'
import ComentariosClip from '@/components/panel-arbitro/aaab-tv/ComentariosClip.vue'
import VistasClip from '@/components/panel-arbitro/aaab-tv/VistasClip.vue'
import EstudioAaabTv from '@/components/panel-arbitro/aaab-tv/EstudioAaabTv.vue'
import PortalAaabTv from '@/components/panel-arbitro/aaab-tv/PortalAaabTv.vue'
import ColeccionesAaabTv from '@/components/panel-admin/desarrollo-arbitral/ColeccionesAaabTv.vue'
import EstadisticasAaabTv from '@/components/panel-admin/desarrollo-arbitral/EstadisticasAaabTv.vue'
import PestanasSeccion from '@/components/comunes/PestanasSeccion.vue'
import BarraPaginacion from '@/components/comunes/BarraPaginacion.vue'
import SelectorArbitros from '@/components/SelectorArbitros.vue'
import DatosJugada from '@/components/panel-arbitro/aaab-tv/DatosJugada.vue'
import SituacionClip from '@/components/panel-arbitro/aaab-tv/SituacionClip.vue'
import { useRoute, useRouter } from 'vue-router'
import {
  useAaabTv, ESTADOS_DESTINO, DECISIONES, claveCanal, estadoGeneral, colorTag, formatearTiempo
} from '@/composables/useAaabTv'
import { usePaginacion } from '@/composables/usePaginacion'
import { AAAB_TV_MOTIVO_RECHAZO, AAAB_TV_EDITAR_CANALES, AAAB_TV_BORRAR_ADMIN, AAAB_TV_COMENTARIOS_DECISION } from '@/api/aaabTvEventos'
import { NOMBRE_CANAL_PUBLICO, publicaAutorizado } from '@/api/aaabTvClips'
import AutorizadosComentarAaabTv from '@/components/panel-admin/desarrollo-arbitral/AutorizadosComentarAaabTv.vue'
import { normalizarTexto } from '@/utils/texto'
import { fechaArg } from '@/utils/fechas'

useHead({ title: 'AAAB TV · Desarrollo Arbitral | AAAB' })

const toast = inject('toast')
const notificar = inject('notificar')
const {
  clipsModeracion, cargandoModeracion, cargarClipsModeracion, cambiarEstadoDestino, editarClip, tramoDe, guardarAnotaciones, borrarClipPublicado,
  gruposPublicacion, cargarGruposPublicacion
} = useAaabTv()

const CLIPS_POR_PAGINA = 15
const DESCRIPCION_VISTA = {
  autorizar: 'Clips por autorizar',
  tv: 'AAAB TV: todos los canales, todos los clips y tus listas',
  colecciones: 'Colecciones oficiales de cada canal',
  estadisticas: 'Estadísticas de AAAB TV',
  autorizados: 'Personas autorizadas a comentar los clips',
  estudio: 'Analizá partidos y subí videos a AAAB TV'
}

const errorCarga = ref('')
const recargar = async () => {
  const res = await cargarClipsModeracion()
  errorCarga.value = res?.ok ? '' : (res?.message || 'Intentá de nuevo en un rato.')
}
onMounted(recargar)

// ─── Pestañas: Autorizar / AAAB TV / Colecciones / Estadísticas / Estudio (quedan en la URL: ?vista=...) ───
// El coordinador general también ve el portal entero, analiza y sube videos
const route = useRoute()
const router = useRouter()
// "Autorizados" (quiénes comentan): solo con los comentarios para decidir y para la coordinación general
const conAutorizados = AAAB_TV_COMENTARIOS_DECISION && publicaAutorizado()
const VISTAS = ['autorizar', 'tv', 'colecciones', 'estadisticas', ...(conAutorizados ? ['autorizados'] : []), 'estudio']
const vista = computed(() => (VISTAS.includes(route.query.vista) ? route.query.vista : 'autorizar'))
const irA = (destino) => router.replace({ query: destino === 'autorizar' ? {} : { vista: destino } })
const pestanas = computed(() => [
  { clave: 'autorizar', etiqueta: 'Autorizar', icono: 'bi-check2-square', cantidad: pendientes.value || null },
  { clave: 'tv', etiqueta: 'AAAB TV', icono: 'bi-play-btn' },
  { clave: 'colecciones', etiqueta: 'Colecciones', icono: 'bi-bookmark-star' },
  { clave: 'estadisticas', etiqueta: 'Estadísticas', icono: 'bi-bar-chart' },
  ...(conAutorizados ? [{ clave: 'autorizados', etiqueta: 'Autorizados', icono: 'bi-person-check' }] : []),
  { clave: 'estudio', etiqueta: 'Estudio', icono: 'bi-camera-reels' }
])

// Lo que publica el coordinador general sale autorizado: se ve en Autorizar, filtro "Autorizados"
const alPublicar = () => {
  filtro.value = 'autorizado'
  irA('autorizar')
  recargar()
}

// Estado de conjunto: pendiente si algún canal espera revisión; si no, autorizado si se ve en algún canal
const FILTROS = [
  { clave: 'pendiente', etiqueta: 'Pendientes' },
  { clave: 'autorizado', etiqueta: 'Autorizados' },
  { clave: 'no_autorizado', etiqueta: 'No autorizados' },
  { clave: 'todos', etiqueta: 'Todos' }
]
// Color del botón elegido en la autorización por canal
const CLASE_BOTON = { pendiente: 'btn-warning', autorizado: 'btn-success', no_autorizado: 'btn-dark' }

const filtro = ref('pendiente')
// Pestañas de estado con la cantidad de clips de cada una
const pestanasFiltro = computed(() => FILTROS.map(f => ({ ...f, cantidad: cantidadPor(f.clave) })))
const busqueda = ref('')

const cantidadPor = (clave) => (clave === 'todos'
  ? clipsModeracion.value.length
  : clipsModeracion.value.filter(c => estadoGeneral(c) === clave).length)
const pendientes = computed(() => cantidadPor('pendiente'))

// Los más recientes primero
const clipsFiltrados = computed(() => {
  const q = normalizarTexto(busqueda.value)
  return clipsModeracion.value
    .filter(c => (filtro.value === 'todos' || estadoGeneral(c) === filtro.value) &&
      (!q || normalizarTexto(`${c.titulo} ${c.partido} ${c.autor} ${c.etiqueta} ${c.destinos.map(d => d.nombre).join(' ')}`).includes(q)))
    .sort((a, b) => String(b.publicadoEl || '').localeCompare(String(a.publicadoEl || '')))
})

// Paginación (vuelve a la primera página al cambiar de filtro o de búsqueda)
const { paginaActual, totalPaginas, paginados } = usePaginacion(clipsFiltrados, CLIPS_POR_PAGINA)
watch([filtro, busqueda], () => { paginaActual.value = 1 })

// Canal que se está cambiando (para no mandar dos pedidos seguidos del mismo)
const ocupado = ref(null)
const claveOcupado = (clip, destino) => `${clip.id}|${claveCanal(destino.idGrupo)}`

// "No autorizar" pide primero el motivo (opcional), si el servidor ya lo guarda
const rechazo = ref(null)   // { clip, destino, motivo }
const pedirNoAutorizar = (clip, destino) => {
  if (!AAAB_TV_MOTIVO_RECHAZO) return cambiar(clip, destino, 'no_autorizado')
  rechazo.value = { clip, destino, motivo: '' }
}
const confirmarNoAutorizar = () => {
  const { clip, destino, motivo } = rechazo.value
  rechazo.value = null
  cambiar(clip, destino, 'no_autorizado', motivo)
}

const cambiar = async (clip, destino, estado, motivo = null) => {
  ocupado.value = claveOcupado(clip, destino)
  try {
    const res = await cambiarEstadoDestino(clip.id, destino.idGrupo, estado, motivo)
    if (!res?.ok) {
      toast({ tipo: 'danger', titulo: 'No se pudo cambiar', mensaje: res?.message || 'Intentá de nuevo.' })
      return
    }
    toast({ tipo: 'success', titulo: ESTADOS_DESTINO[estado].etiqueta, mensaje: `"${clip.titulo}" en ${destino.nombre}.` })
  } finally {
    ocupado.value = null
  }
}

// ─── Revisar / editar ──────────────────────────────────────
const editando = ref(null)
const intento = ref(false)
const guardando = ref(false)
const form = reactive({ titulo: '', descripcion: '', decision: null, arbitros: [], jugada: null, destinos: [] })

const abrir = (clip) => {
  editando.value = clip
  Object.assign(form, {
    titulo: clip.titulo,
    descripcion: clip.descripcion || '',
    decision: clip.decision ?? null,
    arbitros: [...(clip.arbitros || [])],
    jugada: clip.jugada ? { ...clip.jugada } : null,
    destinos: clip.destinos.map(d => ({ ...d, motivo: d.motivo || '' }))
  })
  canalNuevo.value = ''
  intento.value = false
  if (editarCanales && !gruposPublicacion.value.length) cargarGruposPublicacion()
}

// Comentario final: la decisión ya quedó guardada en el clip; el formulario la toma sin marcar cambios
const alDecidir = (decision) => {
  editando.value = { ...editando.value, decision, comentariosCerrados: true }
  form.decision = decision
}

// Canales del clip: se puede agregar uno (entra autorizado) o quitar uno, siempre que quede al menos uno
const editarCanales = AAAB_TV_EDITAR_CANALES
const canalNuevo = ref('')
const todosLosCanales = computed(() => [
  { clave: claveCanal(null), idGrupo: null, nombre: NOMBRE_CANAL_PUBLICO },
  ...gruposPublicacion.value.map(g => ({ clave: claveCanal(g.idGrupo), idGrupo: g.idGrupo, nombre: g.nombre }))
])
const canalesParaAgregar = computed(() =>
  todosLosCanales.value.filter(c => !form.destinos.some(d => claveCanal(d.idGrupo) === c.clave)))
const agregarCanal = () => {
  const canal = todosLosCanales.value.find(c => c.clave === canalNuevo.value)
  if (!canal) return
  form.destinos = [...form.destinos, { idGrupo: canal.idGrupo, nombre: canal.nombre, estado: 'autorizado', motivo: '' }]
  canalNuevo.value = ''
}
const quitarCanal = (destino) => {
  form.destinos = form.destinos.filter(d => d !== destino)
}

const idsArbitros = (lista) => (lista || []).map(a => a.id).sort().join(',')
// Canales, estado y motivo de cada uno (sin importar el orden), para saber si cambió algo
const firmaDestinos = (lista) => (lista || [])
  .map(d => `${claveCanal(d.idGrupo)}:${d.estado}:${d.motivo || ''}`).sort().join('|')
const hayCambios = computed(() => !!editando.value && (
  form.titulo !== editando.value.titulo ||
  form.descripcion !== (editando.value.descripcion || '') ||
  form.decision !== (editando.value.decision ?? null) ||
  idsArbitros(form.arbitros) !== idsArbitros(editando.value.arbitros) ||
  JSON.stringify(form.jugada || null) !== JSON.stringify(editando.value.jugada || null) ||
  firmaDestinos(form.destinos) !== firmaDestinos(editando.value.destinos)
))

// Dibujos sobre el video: el coordinador general los guarda en cualquier clip
// Reproductor y comentarios del clip abierto: posición actual y comentarios con momento
const reproductor = ref(null)
const comentariosClip = ref([])
watch(editando, (nuevo, anterior) => {
  if (nuevo?.id === anterior?.id) return
  comentariosClip.value = []
})

const guardandoDibujo = ref(false)
const guardarDibujos = async (anotaciones) => {
  const clip = editando.value
  guardandoDibujo.value = true
  try {
    const res = await guardarAnotaciones(clip.id, anotaciones)
    if (!res?.ok) {
      toast({ tipo: 'danger', titulo: 'No se pudo guardar el dibujo', mensaje: res?.message || 'Intentá de nuevo.' })
      return
    }
    editando.value = { ...clip, ...res.payload }
  } finally {
    guardandoDibujo.value = false
  }
}

const guardar = async () => {
  intento.value = true
  if (!form.titulo.trim() || !form.destinos.length || guardando.value) return
  guardando.value = true
  try {
    const res = await editarClip(editando.value.id, {
      titulo: form.titulo,
      descripcion: form.descripcion,
      decision: form.decision,
      arbitros: form.arbitros,
      jugada: form.jugada,
      destinos: form.destinos.map(d => ({ idGrupo: d.idGrupo, estado: d.estado, motivo: d.motivo }))
    })
    if (!res?.ok) {
      toast({ tipo: 'danger', titulo: 'No se pudo guardar', mensaje: res?.message || 'Intentá de nuevo.' })
      return
    }
    toast({ tipo: 'success', titulo: 'Clip actualizado', mensaje: `Se guardaron los cambios de "${form.titulo.trim()}".` })
    editando.value = null
  } finally {
    guardando.value = false
  }
}

// Borrar un clip en cualquier estado (solo coordinación general): se va con su video, comentarios y vistas
const confirmarBorrar = () => {
  const clip = editando.value
  notificar({
    tipo: 'danger',
    titulo: 'Borrar clip',
    mensaje: `Se borra "${clip.titulo}" de AAAB TV en todos los canales, con su video, comentarios y vistas. No se puede deshacer.`,
    alConfirmar: async () => {
      guardando.value = true
      const res = await borrarClipPublicado(clip.id)
      guardando.value = false
      if (!res?.ok) return toast({ tipo: 'danger', titulo: 'No se pudo borrar', mensaje: res?.message || 'Intentá de nuevo.' })
      editando.value = null
      toast({ tipo: 'success', titulo: 'Clip borrado', mensaje: `"${clip.titulo}" ya no está en AAAB TV.` })
    }
  })
}
</script>

<style scoped>
.buscador { max-width: 340px; }
/* Borde izquierdo con el color del tag (variable: border-light-subtle y el atajo border-left pisaban el color en línea) */
.fila { border-left: 4px solid var(--color-tag) !important; }
.nombre-canal { min-width: 120px; }
@media (max-width: 767px) {
  .acciones { width: 100%; }
  .acciones .btn { flex: 1; }
  .acciones-destino { width: 100%; margin-left: 0; }
  .acciones-destino .btn { flex: 1; }
}
.min-w-0 { min-width: 0; }
</style>
