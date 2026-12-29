<template>
  <ModalBase :show="mostrar" titulo="Clips del análisis" icono="bi-camera-reels" color-icono="bg-danger-subtle text-danger"
             max-width="720px" :z-index="1080" @close="cerrar">
    <template v-if="mostrar">
      <p class="small text-muted mb-3">
        Elegí los clips de tu análisis de AAAB TV. Se recortan en tu computadora del video que usaste y se suman a la observación
        con el comentario que les pusiste (lo podés cambiar después).
      </p>

      <!-- 1. El análisis -->
      <EstadoCargando v-if="cargandoLista" texto="Buscando tus análisis" />
      <p v-else-if="errorLista" class="small text-danger mb-3">{{ errorLista }}</p>
      <p v-else-if="!analisis.length" class="small text-muted mb-0">No tenés análisis con situaciones marcadas.</p>
      <template v-else>
        <label for="clips-analisis-evento" class="form-label small fw-bold mb-1">Análisis</label>
        <select id="clips-analisis-evento" v-model="idEvento" class="form-select form-select-sm mb-3" :disabled="recortando">
          <option value="" disabled>Elegí un análisis…</option>
          <option v-for="a in analisis" :key="a.id" :value="a.id">
            {{ a.partido || 'Sin nombre' }}{{ a.modo === MODO_UNIFICADO ? ' (partido completo)' : '' }}{{ a.fecha ? ' · ' + fechaArg(a.fecha) : '' }}
          </option>
        </select>
      </template>

      <EstadoCargando v-if="cargandoEvento" texto="Abriendo el análisis" />
      <p v-else-if="errorEvento" class="small text-danger mb-0">{{ errorEvento }}</p>

      <template v-else-if="evento">
        <p v-if="!clips.length" class="small text-muted mb-0">Este análisis no tiene clips sincronizados con el video.</p>
        <template v-else>
          <!-- 2. Los clips -->
          <div class="d-flex flex-wrap align-items-center gap-2 mb-2">
            <span class="small fw-bold text-muted text-uppercase">Clips · {{ elegidos.length }} de {{ clips.length }}</span>
            <button type="button" class="btn btn-link btn-sm p-0 fw-semibold text-decoration-none ms-auto" :disabled="recortando" @click="elegirTodos">Elegir todos</button>
            <button v-if="hayComentados" type="button" class="btn btn-link btn-sm p-0 fw-semibold text-decoration-none" :disabled="recortando" @click="elegirComentados">Solo los comentados</button>
            <button type="button" class="btn btn-link btn-sm p-0 fw-semibold text-decoration-none text-muted" :disabled="recortando" @click="elegidos = []">Quitar todos</button>
          </div>
          <p v-if="elegidos.length > lugar" class="small text-danger fw-semibold mb-2" role="alert">
            La observación puede tener hasta {{ MAX_CLIPS }} clips: podés sumar {{ lugar }} más.
          </p>
          <ul class="list-unstyled d-flex flex-column gap-1 mb-3 lista-clips">
            <li v-for="t in clips" :key="t.id">
              <label class="d-flex align-items-center gap-2 border rounded-3 px-2 py-1 fila-clip" :class="{ 'border-danger': elegidos.includes(t.id) }">
                <input v-model="elegidos" class="form-check-input m-0 flex-shrink-0" type="checkbox" :value="t.id" :disabled="recortando">
                <span class="estado-pill estado-gris fw-bold flex-shrink-0">Clip {{ numeros[t.id] }}</span>
                <span class="small text-muted flex-shrink-0 minuto">{{ momentoTexto(t) }}</span>
                <span class="estado-pill flex-shrink-0" :style="{ background: colorTag(t.color).fondo, color: colorTag(t.color).texto }">{{ t.nombre }}</span>
                <span v-if="esClipUnido(t)" class="estado-pill estado-azul flex-shrink-0">{{ t.unidos.length }} unidos</span>
                <span class="small text-truncate flex-grow-1">{{ t.titulo && t.titulo !== t.nombre ? t.titulo : '' }}</span>
                <i v-if="t.comentario" class="bi bi-chat-left-text text-muted flex-shrink-0" title="Tiene comentario" aria-label="Tiene comentario"></i>
                <span v-if="t.decision" class="estado-pill flex-shrink-0" :class="DECISIONES[t.decision].clase">{{ DECISIONES[t.decision].etiqueta }}</span>
              </label>
            </li>
          </ul>

          <!-- 3. Los videos de donde se recortan -->
          <div v-if="videosNecesarios.length" class="border-top pt-3">
            <span class="small fw-bold text-muted text-uppercase d-block mb-2">{{ videosNecesarios.length === 1 ? 'Video' : 'Videos' }}</span>
            <ul class="list-unstyled d-flex flex-column gap-2 mb-0">
              <li v-for="v in videosNecesarios" :key="v.clave" class="d-flex flex-wrap align-items-center gap-2 small">
                <span class="fw-semibold">{{ v.nombre }}</span>
                <template v-if="archivos[v.clave]">
                  <span class="text-success fw-semibold"><i class="bi bi-check-circle-fill" aria-hidden="true"></i> {{ archivos[v.clave].name }}</span>
                </template>
                <template v-else>
                  <button v-if="recordados[v.clave]" type="button" class="btn btn-sm btn-outline-dark fw-bold py-0" :disabled="recortando" @click="abrirVideo(v.clave)">
                    <i class="bi bi-folder2-open" aria-hidden="true"></i> Abrir {{ recordados[v.clave].nombre }}
                  </button>
                  <label class="btn btn-sm btn-light border fw-bold py-0 mb-0" :class="{ disabled: recortando }">
                    <i class="bi bi-film" aria-hidden="true"></i> {{ recordados[v.clave] ? 'Otro video' : 'Elegir el video' }}
                    <input type="file" accept="video/*" class="d-none" :disabled="recortando" @change="elegirVideo(v.clave, $event)">
                  </label>
                </template>
              </li>
            </ul>
            <p class="small text-muted mt-2 mb-0">El mismo video que usaste en el análisis: los clips salen de ahí, sin subirlo entero.</p>
          </div>
        </template>
      </template>

      <div v-if="recortando" class="d-flex align-items-center gap-2 small fw-semibold mt-3" role="status">
        <span class="spinner-border spinner-border-sm" aria-hidden="true"></span> {{ progreso }}
      </div>
    </template>

    <template #footer>
      <div class="d-flex justify-content-end gap-2 w-100">
        <button type="button" class="btn btn-light border rounded-pill px-4 fw-bold" :disabled="recortando" @click="cerrar">Cancelar</button>
        <button type="button" class="btn btn-danger rounded-pill px-4 fw-bold" :disabled="!puedeAgregar" @click="agregar">
          <span v-if="recortando" class="spinner-border spinner-border-sm me-1" aria-hidden="true"></span>
          Agregar {{ elegidos.length ? (elegidos.length === 1 ? '1 clip' : `${elegidos.length} clips`) : 'clips' }}
        </button>
      </div>
    </template>
  </ModalBase>
</template>

<script setup>
import { ref, reactive, computed, watch, inject } from 'vue'
import ModalBase from '@/components/ModalBase.vue'
import EstadoCargando from '@/components/comunes/EstadoCargando.vue'
import { listarMisAnalisis, obtenerMiAnalisis } from '@/api/observacionesEstadisticas'
import { MAX_CLIPS } from '@/api/observacionesClips'
import { useRecorteClips } from '@/composables/useRecorteClips'
import { claveVideo, consultarRecordado, abrirRecordado } from '@/composables/useVideosRecordados'
import {
  MODO_UNIFICADO, PARTES_PARTIDO, DECISIONES, colorTag, formatearTiempo, corteDeTag, esClipUnido, situacionesDe, momentoDeTag,
  numerosDeClips, compararTags, nombreArchivoClip
} from '@/utils/aaabTv'
import { fechaArg } from '@/utils/fechas'

// Elegir clips de un análisis propio de AAAB TV para la observación: se recortan en el navegador (del video
// que se usó en el análisis, recordado o elegido de nuevo) y se devuelven como archivos con su comentario.
// Emite 'agregar' con [{ archivo: File, comentario }]
const props = defineProps({
  mostrar: { type: Boolean, default: false },
  // Cuántos clips más entran en la observación
  lugar: { type: Number, default: MAX_CLIPS },
  // Análisis propuesto (el elegido para las estadísticas, si hay)
  idAnalisis: { type: String, default: '' }
})
const emit = defineEmits(['cerrar', 'agregar'])
const toast = inject('toast')

const { recortando, progreso, recortar } = useRecorteClips()

const analisis = ref([])
const cargandoLista = ref(false)
const errorLista = ref('')
const idEvento = ref('')
const evento = ref(null)
const cargandoEvento = ref(false)
const errorEvento = ref('')
const elegidos = ref([])
// Videos: clave del video recordado → File elegido o abierto; y lo que el navegador recuerda de cada uno
const archivos = reactive({})
const recordados = reactive({})

const limpiar = (objeto) => Object.keys(objeto).forEach(k => delete objeto[k])

watch(() => props.mostrar, async (abierto) => {
  if (!abierto) return
  elegidos.value = []
  limpiar(archivos)
  limpiar(recordados)
  evento.value = null
  idEvento.value = ''
  cargandoLista.value = true
  const res = await listarMisAnalisis()
  cargandoLista.value = false
  if (!res?.ok) {
    errorLista.value = res?.message || 'No se pudieron cargar tus análisis.'
    return
  }
  errorLista.value = ''
  analisis.value = res.payload
  const propuesto = analisis.value.find(a => a.id === props.idAnalisis) || (analisis.value.length === 1 ? analisis.value[0] : null)
  if (propuesto) idEvento.value = propuesto.id
})

watch(idEvento, async (id) => {
  evento.value = null
  elegidos.value = []
  if (!id) return
  cargandoEvento.value = true
  errorEvento.value = ''
  const res = await obtenerMiAnalisis(id)
  if (id !== idEvento.value) return
  cargandoEvento.value = false
  if (!res?.ok || !res.payload) {
    errorEvento.value = res?.message || 'No se pudo abrir el análisis.'
    return
  }
  evento.value = res.payload
  // Lo que el navegador recuerda de cada video (para abrirlo con un toque)
  for (const v of todosLosVideos.value) {
    const r = await consultarRecordado(v.clave)
    if (r) recordados[v.clave] = r
  }
})

const esUnificado = computed(() => evento.value?.modo === MODO_UNIFICADO)
// Solo los clips ubicados en el video (con número), en el orden del análisis
const clips = computed(() => (evento.value?.tags || []).filter(t => Number.isFinite(t.segundo)).sort(compararTags))
const numeros = computed(() => numerosDeClips(evento.value?.tags || []))
const hayComentados = computed(() => clips.value.some(t => t.comentario))

const momentoTexto = (t) => {
  const momento = momentoDeTag(t, evento.value?.sincronizacion ?? null)
  const parte = PARTES_PARTIDO[t.parte]?.corto
  return `${momento === null ? '—' : formatearTiempo(momento)}${parte ? ' · ' + parte : ''}`
}

// El video de un clip: en el partido completo, el del evento de su parte; si no, el del análisis
const videoDeClip = (t) => {
  if (!esUnificado.value) return { clave: claveVideo(evento.value.id), nombre: 'Video del partido' }
  const parte = (evento.value.reloj?.partes || []).find(p => p.parte === t.parte)
  return { clave: claveVideo(parte?.idEvento ?? `${evento.value.id}-${t.parte}`), nombre: `Video del ${PARTES_PARTIDO[t.parte]?.nombre || 'partido'}` }
}
const sinRepetir = (lista) => [...new Map(lista.map(v => [v.clave, v])).values()]
const todosLosVideos = computed(() => sinRepetir(situacionesDe(clips.value).map(videoDeClip)))
const videosNecesarios = computed(() => sinRepetir(situacionesDe(clips.value.filter(t => elegidos.value.includes(t.id))).map(videoDeClip)))

const puedeAgregar = computed(() => !recortando.value && elegidos.value.length > 0 && elegidos.value.length <= props.lugar &&
  videosNecesarios.value.every(v => archivos[v.clave]))

const elegirTodos = () => { elegidos.value = clips.value.map(t => t.id) }
const elegirComentados = () => { elegidos.value = clips.value.filter(t => t.comentario).map(t => t.id) }

// Abrir el video recordado (dentro del clic: si hace falta, el navegador pide permiso)
const abrirVideo = async (clave) => {
  const archivo = await abrirRecordado(clave)
  if (archivo) archivos[clave] = archivo
  else toast({ tipo: 'warning', titulo: 'No se pudo abrir el video', mensaje: 'Elegilo de nuevo desde tu computadora.' })
}
const elegirVideo = (clave, e) => {
  const archivo = e.target.files?.[0]
  e.target.value = ''
  if (archivo) archivos[clave] = archivo
}

const agregar = async () => {
  if (!puedeAgregar.value) return
  const lista = clips.value.filter(t => elegidos.value.includes(t.id))
  const resultado = []
  const archivosDePartes = Object.fromEntries(situacionesDe(lista).map(t => [t.parte, archivos[videoDeClip(t).clave]]))
  try {
    // Se recorta de a un video (cada parte del partido completo tiene el suyo)
    for (const v of videosNecesarios.value) {
      const archivo = archivos[v.clave]
      const delVideo = lista.filter(t => videoDeClip(t).clave === v.clave)
      const recortes = await recortar(archivo, delVideo.map(t => {
        // Un clip unido puede tener tramos de los videos de varias partes
        const corte = corteDeTag(t, 0, esUnificado.value ? archivosDePartes : null)
        return { nombre: nombreArchivoClip(numeros.value[t.id], t.titulo || t.nombre, corte.inicio), ...corte }
      }))
      recortes.forEach((r, i) => resultado.push({
        numero: numeros.value[delVideo[i].id],
        archivo: new File([r.datos], r.nombre, { type: archivo.type || 'video/mp4' }),
        comentario: delVideo[i].comentario || ''
      }))
    }
  } catch (e) {
    console.error('Recorte de clips del análisis:', e)
    toast({ tipo: 'danger', titulo: 'No se pudieron recortar los clips', mensaje: 'Revisá tu conexión (la primera vez se descarga la herramienta de recorte) y que el video sea el del análisis.' })
    return
  }
  emit('agregar', resultado.sort((a, b) => a.numero - b.numero).map(({ archivo, comentario }) => ({ archivo, comentario })))
}

const cerrar = () => {
  if (!recortando.value) emit('cerrar')
}
</script>

<style scoped>
.lista-clips { max-height: 40vh; overflow-y: auto; }
.fila-clip { cursor: pointer; }
.minuto { font-variant-numeric: tabular-nums; min-width: 4.5rem; }
</style>
