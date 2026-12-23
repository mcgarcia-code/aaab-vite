<template>
  <div>
    <!-- Filtros: estado (con cantidades), canal, quién publicó y búsqueda -->
    <div class="d-flex flex-wrap align-items-end gap-2 mb-3">
      <PestanasSeccion :model-value="filtro" :pestanas="pestanasFiltro" aria-label="Filtrar por estado" @update:model-value="cambiarFiltro" />
      <div class="d-flex flex-wrap gap-2 ms-lg-auto">
        <label class="small text-muted d-flex flex-column">
          Canal
          <select v-model="canal" class="form-select form-select-sm control-filtro">
            <option value="">Todos</option>
            <option v-for="n in nombresCanal" :key="n" :value="n">{{ n }}</option>
          </select>
        </label>
        <label class="small text-muted d-flex flex-column">
          Publicó
          <select v-model="autor" class="form-select form-select-sm control-filtro">
            <option value="">Todos</option>
            <option v-for="n in autores" :key="n" :value="n">{{ n }}</option>
          </select>
        </label>
        <label class="small text-muted d-flex flex-column">
          Buscar
          <input v-model="busqueda" type="search" class="form-control form-control-sm control-filtro" placeholder="Título, partido o situación">
        </label>
      </div>
    </div>

    <EstadoCargando v-if="cargando && !clips.length" texto="Cargando clips" />

    <EstadoVacio v-else-if="error && !clips.length" icono="bi-exclamation-circle" titulo="No se pudieron cargar los clips" :mensaje="error" />

    <EstadoVacio v-else-if="!lista.length" icono="bi-camera-reels"
                 :titulo="filtro === 'pendiente' ? 'No hay clips pendientes' : 'No hay clips'"
                 :mensaje="hayFiltros ? 'Probá con otros filtros.' : 'Los clips que publiquen coordinadores y observadores aparecen acá.'" />

    <div v-else ref="bandeja" class="bandeja border rounded-3 overflow-hidden d-flex" :class="{ 'con-detalle': abiertoEnCelular && seleccionado }">
      <!-- ============ LISTA ============ -->
      <div class="lista border-end" aria-label="Clips">
        <p v-if="filtro === 'pendiente'" class="small text-muted px-3 py-2 m-0 border-bottom bg-light">Del más viejo al más nuevo</p>
        <ul class="list-unstyled m-0">
          <li v-for="c in visibles" :key="c.id">
            <button type="button" class="fila w-100 text-start border-0 border-bottom px-3 py-3"
                    :class="{ actual: seleccionado?.id === c.id }" :aria-current="seleccionado?.id === c.id"
                    :style="{ '--color-tag': colorTag(c.color).solido }" @click="elegir(c)">
              <span class="d-flex align-items-center gap-2 mb-1">
                <span class="cuadro-color" aria-hidden="true"></span>
                <span class="small fw-semibold text-secondary text-truncate">{{ c.etiqueta }}<template v-if="c.origen !== 'externo'"> · min {{ formatearTiempo(c.inicio + (c.fin - c.inicio) / 2) }}</template></span>
                <span class="edad ms-auto" :class="{ vieja: esViejo(c) }">{{ hace(c) }}</span>
              </span>
              <span class="d-block fw-semibold text-dark text-truncate">{{ c.titulo }}</span>
              <span class="d-block small text-muted text-truncate">{{ c.partido || 'Video externo' }}<template v-if="c.autor"> · {{ c.autor }}</template></span>
              <span class="d-flex align-items-center gap-1 mt-2">
                <span v-for="d in c.destinos" :key="claveCanal(d.idGrupo)" class="punto" :class="`punto-${d.estado}`"
                      :title="`${d.nombre}: ${ESTADOS_DESTINO[d.estado].etiqueta}`"></span>
                <span class="small fw-medium ms-1" :class="estadoGeneral(c) === 'pendiente' ? 'texto-pendiente' : 'text-secondary'">{{ resumen(c) }}</span>
                <span class="visually-hidden">: {{ c.destinos.map(d => `${d.nombre} ${ESTADOS_DESTINO[d.estado].etiqueta}`).join(', ') }}</span>
              </span>
            </button>
          </li>
        </ul>
        <div v-if="lista.length > visibles.length" class="p-2 text-center">
          <button type="button" class="btn btn-sm btn-light border fw-bold" @click="limite += PASO_LISTA">
            Mostrar más ({{ lista.length - visibles.length }})
          </button>
        </div>
      </div>

      <!-- ============ CLIP ELEGIDO ============ -->
      <section v-if="seleccionado" class="detalle p-3 p-md-4" :class="{ abierto: abiertoEnCelular }" aria-label="Clip elegido">
        <button type="button" class="btn btn-light border fw-bold mb-3 d-md-none" @click="abiertoEnCelular = false">
          <i class="bi bi-arrow-left" aria-hidden="true"></i> Volver a la lista
        </button>

        <div v-if="aviso" class="alert alert-success d-flex align-items-center gap-2 py-2 small" role="status">
          <i class="bi bi-check2-circle" aria-hidden="true"></i> {{ aviso }}
        </div>

        <ReproductorClip :key="seleccionado.id" v-bind="tramoDe(seleccionado)" :error-proceso="!!seleccionado.errorProceso" :autoplay="false" />

        <div class="d-flex flex-wrap align-items-center gap-1 mt-3">
          <span class="estado-pill text-white" :style="{ background: colorTag(seleccionado.color).solido }">{{ seleccionado.etiqueta }}</span>
          <span v-if="DECISIONES[seleccionado.decision]" class="estado-pill" :class="DECISIONES[seleccionado.decision].clase">
            <i :class="['bi', DECISIONES[seleccionado.decision].icono]" aria-hidden="true"></i> {{ DECISIONES[seleccionado.decision].etiqueta }}
          </span>
        </div>
        <h3 class="h5 fw-bold mt-2 mb-1">{{ seleccionado.titulo }}</h3>
        <p class="small text-muted mb-0">
          <template v-if="seleccionado.origen === 'externo'">Video externo<template v-if="seleccionado.partido"> · {{ seleccionado.partido }}</template> · {{ fechaArg(seleccionado.fecha) }}</template>
          <template v-else>{{ seleccionado.partido }} · {{ fechaArg(seleccionado.fecha) }} · min {{ formatearTiempo(seleccionado.inicio + (seleccionado.fin - seleccionado.inicio) / 2) }}</template>
          <template v-if="seleccionado.autor"> · Publicó {{ seleccionado.autor }}</template> · {{ hace(seleccionado) }}
        </p>
        <p v-if="seleccionado.descripcion" class="small mt-2 mb-0">{{ seleccionado.descripcion }}</p>

        <h4 class="small fw-bold text-uppercase text-secondary mt-4 mb-2">Autorización por canal · {{ resumen(seleccionado) }}</h4>
        <ul class="list-unstyled border rounded-3 m-0">
          <li v-for="(d, i) in seleccionado.destinos" :key="claveCanal(d.idGrupo)" class="d-flex flex-wrap align-items-center gap-2 px-3 py-2" :class="{ 'border-top': i > 0 }">
            <span class="small fw-bold text-secondary nombre-canal">
              <i :class="['bi', d.idGrupo === null ? 'bi-globe2' : 'bi-people-fill']" aria-hidden="true"></i> {{ d.nombre }}
            </span>
            <span class="estado-pill" :class="ESTADOS_DESTINO[d.estado].clase">
              <i :class="['bi', ESTADOS_DESTINO[d.estado].icono]" aria-hidden="true"></i> {{ ESTADOS_DESTINO[d.estado].etiqueta }}
            </span>
            <span v-if="pidiendoMotivo !== claveCanal(d.idGrupo)" class="d-flex flex-wrap gap-2 ms-md-auto acciones-destino">
              <button v-if="d.estado !== 'autorizado'" type="button" class="btn btn-sm btn-success fw-bold"
                      :disabled="ocupado" @click="decidir(seleccionado, [d], 'autorizado')">
                <i class="bi bi-check-lg" aria-hidden="true"></i> Autorizar
              </button>
              <button v-if="d.estado !== 'no_autorizado'" type="button" class="btn btn-sm btn-outline-dark fw-bold"
                      :disabled="ocupado" @click="pedirNoAutorizar(d)">
                <i class="bi bi-x-lg" aria-hidden="true"></i> No autorizar
              </button>
            </span>
            <span v-if="d.estado === 'no_autorizado' && d.motivo" class="small text-muted w-100">
              <i class="bi bi-chat-left-text" aria-hidden="true"></i> Motivo: {{ d.motivo }}
            </span>
            <!-- Motivo del "No autorizar", acá mismo (le llega a quien publicó) -->
            <form v-if="pidiendoMotivo === claveCanal(d.idGrupo)" class="w-100 d-flex flex-wrap align-items-end gap-2 bg-light rounded-3 p-2" novalidate
                  @submit.prevent="decidir(seleccionado, [d], 'no_autorizado', motivo)">
              <label :for="`motivo-${claveCanal(d.idGrupo)}`" class="small fw-bold flex-grow-1 m-0">
                Motivo (opcional, lo ve quien lo publicó)
                <input :id="`motivo-${claveCanal(d.idGrupo)}`" ref="campoMotivo" v-model="motivo" type="text" maxlength="500"
                       class="form-control form-control-sm mt-1 fw-normal" placeholder="Ej: la jugada no se ve bien; elegí otro ángulo">
              </label>
              <button type="button" class="btn btn-sm btn-light border fw-bold" @click="pidiendoMotivo = null">Cancelar</button>
              <button type="submit" class="btn btn-sm btn-dark fw-bold" :disabled="ocupado">No autorizar</button>
            </form>
          </li>
        </ul>

        <div class="d-flex flex-wrap align-items-center gap-2 mt-3">
          <button v-if="pendientesDe(seleccionado).length" type="button" class="btn btn-success rounded-pill px-4 fw-bold" :disabled="ocupado"
                  @click="decidir(seleccionado, pendientesDe(seleccionado), 'autorizado')">
            <span v-if="ocupado" class="spinner-border spinner-border-sm me-1" aria-hidden="true"></span>
            {{ pendientesDe(seleccionado).length > 1 ? `Autorizar los ${pendientesDe(seleccionado).length} canales pendientes` : 'Autorizar' }}
          </button>
          <button type="button" class="btn btn-light border rounded-pill px-4 fw-bold" @click="emit('abrir', seleccionado)">
            <i class="bi bi-pencil-square" aria-hidden="true"></i> Revisar y comentar
          </button>
          <span class="small text-muted ms-auto d-none d-lg-inline">
            Atajos: <kbd>A</kbd> autorizar · <kbd>X</kbd> no autorizar · <kbd>↑</kbd> <kbd>↓</kbd> otro clip
          </span>
        </div>
        <p class="small text-muted mt-3 mb-0">
          <i class="bi bi-info-circle" aria-hidden="true"></i>
          Cada canal se autoriza por separado: el público lo ven todos; el de un grupo, sus integrantes.
        </p>
      </section>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, watch, inject, nextTick, onMounted, onUnmounted } from 'vue'
import PestanasSeccion from '@/components/comunes/PestanasSeccion.vue'
import EstadoVacio from '@/components/comunes/EstadoVacio.vue'
import EstadoCargando from '@/components/comunes/EstadoCargando.vue'
import ReproductorClip from '@/components/panel-arbitro/aaab-tv/ReproductorClip.vue'
import {
  useAaabTv, ESTADOS_DESTINO, DECISIONES, claveCanal, estadoGeneral, colorTag, formatearTiempo
} from '@/composables/useAaabTv'
import { AAAB_TV_MOTIVO_RECHAZO } from '@/api/aaabTvEventos'
import { normalizarTexto } from '@/utils/texto'
import { fechaArg } from '@/utils/fechas'

// Bandeja de revisión: lista de clips a la izquierda y el clip elegido a la derecha (en el celular, a pantalla completa).
// Al decidir el último canal pendiente de un clip pasa solo al siguiente pendiente.
const props = defineProps({
  clips: { type: Array, default: () => [] },
  cargando: { type: Boolean, default: false },
  error: { type: String, default: '' },
  filtro: { type: String, default: 'pendiente' },
  // Con una ventana abierta (Revisar y comentar) los atajos no corren
  bloquearAtajos: { type: Boolean, default: false }
})
const emit = defineEmits(['update:filtro', 'abrir'])

const toast = inject('toast')
const { cambiarEstadoDestino, tramoDe } = useAaabTv()

const FILTROS = [
  { clave: 'pendiente', etiqueta: 'Pendientes' },
  { clave: 'autorizado', etiqueta: 'Autorizados' },
  { clave: 'no_autorizado', etiqueta: 'No autorizados' },
  { clave: 'todos', etiqueta: 'Todos' }
]
const PASO_LISTA = 50
const DIAS_VIEJO = 3
const MS_DIA = 86400000

const busqueda = ref('')
const canal = ref('')
const autor = ref('')
const limite = ref(PASO_LISTA)
const selId = ref(null)
const abiertoEnCelular = ref(false)
const bandeja = ref(null)
const aviso = ref('')
const ocupado = ref(false)
const pidiendoMotivo = ref(null)
const motivo = ref('')
const campoMotivo = ref(null)

const cantidadPor = (clave) => (clave === 'todos' ? props.clips.length : props.clips.filter(c => estadoGeneral(c) === clave).length)
const pestanasFiltro = computed(() => FILTROS.map(f => ({ ...f, cantidad: cantidadPor(f.clave) })))
const nombresCanal = computed(() => [...new Set(props.clips.flatMap(c => c.destinos.map(d => d.nombre)))].sort((a, b) => a.localeCompare(b)))
const autores = computed(() => [...new Set(props.clips.map(c => c.autor).filter(Boolean))].sort((a, b) => a.localeCompare(b)))
const hayFiltros = computed(() => !!(busqueda.value || canal.value || autor.value))

const cambiarFiltro = (clave) => emit('update:filtro', clave)

// Pendientes: del más viejo al más nuevo (que nada quede olvidado); el resto, los más recientes primero
const lista = computed(() => {
  const q = normalizarTexto(busqueda.value)
  const viejoPrimero = props.filtro === 'pendiente'
  return props.clips
    .filter(c => (props.filtro === 'todos' || estadoGeneral(c) === props.filtro) &&
      (!canal.value || c.destinos.some(d => d.nombre === canal.value)) &&
      (!autor.value || c.autor === autor.value) &&
      (!q || normalizarTexto(`${c.titulo} ${c.partido} ${c.etiqueta} ${c.descripcion || ''}`).includes(q)))
    .sort((a, b) => {
      const orden = String(a.publicadoEl || '').localeCompare(String(b.publicadoEl || ''))
      return viejoPrimero ? orden : -orden
    })
})
const visibles = computed(() => lista.value.slice(0, limite.value))

// El elegido sigue a la vista aunque ya no entre en el filtro (por ejemplo, recién autorizado y sin otro pendiente)
const seleccionado = computed(() =>
  lista.value.find(c => c.id === selId.value) ||
  (selId.value !== null ? props.clips.find(c => c.id === selId.value) : null) ||
  lista.value[0] || null)

watch([() => props.filtro, busqueda, canal, autor], () => {
  selId.value = null
  limite.value = PASO_LISTA
  aviso.value = ''
  pidiendoMotivo.value = null
})

const elegir = (clip) => {
  selId.value = clip.id
  aviso.value = ''
  pidiendoMotivo.value = null
  abiertoEnCelular.value = true
  // En el celular el clip reemplaza a la lista: se sube hasta el principio de la bandeja
  if (window.matchMedia('(max-width: 767.98px)').matches) nextTick(() => bandeja.value?.scrollIntoView({ block: 'start' }))
}

const diasDesde = (c) => (c.publicadoEl ? Math.max(0, Math.floor((Date.now() - new Date(c.publicadoEl).getTime()) / MS_DIA)) : null)
const hace = (c) => {
  const d = diasDesde(c)
  if (d === null) return ''
  return d === 0 ? 'hoy' : d === 1 ? 'ayer' : `hace ${d} días`
}
const esViejo = (c) => estadoGeneral(c) === 'pendiente' && (diasDesde(c) ?? 0) > DIAS_VIEJO
const pendientesDe = (c) => c.destinos.filter(d => d.estado === 'pendiente')
// Estado mixto a la vista: "1 de 3 canales revisados"
const resumen = (c) => {
  if (estadoGeneral(c) !== 'pendiente') return ESTADOS_DESTINO[estadoGeneral(c)].etiqueta
  const total = c.destinos.length
  return total > 1 ? `${total - pendientesDe(c).length} de ${total} canales revisados` : 'Pendiente'
}

const pedirNoAutorizar = async (destino) => {
  if (!AAAB_TV_MOTIVO_RECHAZO) return decidir(seleccionado.value, [destino], 'no_autorizado')
  motivo.value = ''
  pidiendoMotivo.value = claveCanal(destino.idGrupo)
  await nextTick()
  campoMotivo.value?.[0]?.focus()
}

// Cambia uno o varios canales del clip (uno por vez, como el servidor los recibe).
// Si el clip ya no tiene canales pendientes, pasa al siguiente pendiente de la lista
const decidir = async (clip, destinos, estado, motivoTexto = null) => {
  if (ocupado.value || !destinos.length) return
  const idsAntes = lista.value.map(c => c.id)
  ocupado.value = true
  try {
    for (const d of destinos) {
      const res = await cambiarEstadoDestino(clip.id, d.idGrupo, estado, estado === 'no_autorizado' ? (motivoTexto?.trim() || null) : null)
      if (!res?.ok) {
        toast({ tipo: 'danger', titulo: 'No se pudo cambiar', mensaje: res?.message || 'Intentá de nuevo.' })
        return
      }
    }
  } finally {
    ocupado.value = false
    pidiendoMotivo.value = null
  }
  const actualizado = props.clips.find(c => c.id === clip.id) || clip
  if (estadoGeneral(actualizado) === 'pendiente') {
    aviso.value = `${ESTADOS_DESTINO[estado].etiqueta} en ${destinos.map(d => d.nombre).join(', ')}.`
    return
  }
  const pos = idsAntes.indexOf(clip.id)
  const orden = pos === -1 ? idsAntes : [...idsAntes.slice(pos + 1), ...idsAntes.slice(0, pos)]
  const siguiente = orden.map(id => props.clips.find(c => c.id === id)).find(c => c && estadoGeneral(c) === 'pendiente')
  if (siguiente) {
    selId.value = siguiente.id
    aviso.value = `Listo: "${clip.titulo}" quedó revisado. Pasaste al siguiente pendiente.`
  } else {
    selId.value = clip.id
    aviso.value = 'Listo: revisaste todos los pendientes de esta lista.'
  }
}

// ─── Atajos (computadora): A autorizar, X no autorizar, ↑ ↓ otro clip ───
const moverSeleccion = (paso) => {
  const ids = visibles.value.map(c => c.id)
  if (!ids.length) return
  const pos = ids.indexOf(seleccionado.value?.id)
  const nuevo = ids[Math.min(ids.length - 1, Math.max(0, (pos === -1 ? 0 : pos + paso)))]
  selId.value = nuevo
  aviso.value = ''
  pidiendoMotivo.value = null
}
const alTeclear = (e) => {
  if (props.bloquearAtajos || e.ctrlKey || e.metaKey || e.altKey || !seleccionado.value) return
  const destino = e.target
  if (destino?.closest?.('input, textarea, select, [contenteditable="true"], .modal-overlay-custom')) return
  const tecla = e.key.toLowerCase()
  if (tecla === 'arrowdown' || tecla === 'arrowup') {
    e.preventDefault()
    moverSeleccion(tecla === 'arrowdown' ? 1 : -1)
  } else if (tecla === 'a') {
    e.preventDefault()
    decidir(seleccionado.value, pendientesDe(seleccionado.value), 'autorizado')
  } else if (tecla === 'x') {
    const d = pendientesDe(seleccionado.value)[0] || seleccionado.value.destinos.find(x => x.estado !== 'no_autorizado')
    if (!d) return
    e.preventDefault()
    pedirNoAutorizar(d)
  }
}
onMounted(() => window.addEventListener('keydown', alTeclear))
onUnmounted(() => window.removeEventListener('keydown', alTeclear))
</script>

<style scoped>
.control-filtro { min-width: 150px; }
.bandeja { min-height: 480px; }
.lista { flex: 0 0 380px; max-width: 420px; max-height: 78vh; overflow-y: auto; background: #fff; }
.detalle { flex: 1 1 auto; min-width: 0; }
.fila { background: #fff; }
.fila:hover { background: var(--bs-light); }
.fila.actual { background: #fef2f2; box-shadow: inset 4px 0 0 var(--bs-danger); }
.cuadro-color { width: 10px; height: 10px; border-radius: 3px; flex: none; background: var(--color-tag); }
.edad { font-size: .72rem; font-weight: 600; color: var(--bs-secondary-color); white-space: nowrap; flex: none; }
.edad.vieja { background: #ffedd5; color: #9a3412; padding: 1px 8px; border-radius: 999px; }
.punto { width: 9px; height: 9px; border-radius: 50%; flex: none; }
.punto-pendiente { background: #f59e0b; }
.punto-autorizado { background: #16a34a; }
.punto-no_autorizado { background: #9ca3af; }
.texto-pendiente { color: #92400e; }
.nombre-canal { min-width: 130px; }
kbd { background: var(--bs-light); color: var(--bs-body-color); border: 1px solid var(--bs-border-color); font-size: .75rem; }
@media (max-width: 767.98px) {
  /* En el celular: la lista o el clip, uno por vez (el clip en el lugar de la lista, sin tapar el encabezado ni la barra de abajo) */
  .bandeja { min-height: 0; scroll-margin-top: 90px; }
  .lista { flex: 1 1 100%; max-width: none; max-height: none; border-right: 0 !important; }
  .detalle { display: none; }
  .con-detalle .lista { display: none; }
  .detalle.abierto { display: block; background: #fff; }
  .acciones-destino { width: 100%; }
  .acciones-destino .btn { flex: 1; }
}
</style>
