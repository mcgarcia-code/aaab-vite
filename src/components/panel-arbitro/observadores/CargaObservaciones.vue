<template>
  <div class="full-screen-wrapper px-3 px-md-4">
    <div class="panel-personal animate__animated animate__fadeIn">
      <div class="card shadow border-0 w-100 mx-auto bg-white mb-4 radio-12 overflow-hidden">

        <!-- ── Header ── -->
        <div class="card-header bg-white py-3 border-bottom">
          <p class="seccion-descripcion">Cargá observaciones de partidos</p>
        </div>

        <div class="card-body p-0 bg-white">

          <!-- ══════════════════════════════════════════════════
               DATOS DEL PARTIDO (se mantiene de la planilla original)
               ══════════════════════════════════════════════════ -->
          <div class="p-3 p-md-4 border-bottom">
            <div class="d-flex align-items-center mb-3 pb-2 border-bottom border-2 border-danger">
              <i class="bi bi-clipboard-data text-danger me-2 fs-5"></i>
              <h6 class="fw-bold m-0 text-dark text-uppercase">Datos del Partido</h6>
            </div>

            <div class="row g-3 mb-3">
              <div class="col-12 col-md-6">
                <label class="form-label fw-bold text-uppercase small text-dark">Género *</label>
                <div class="btn-group w-100" role="group">
                  <template v-for="opt in ['Caballeros', 'Damas']" :key="opt">
                    <input type="radio" class="btn-check" :id="'gen-' + opt"
                      :value="opt" v-model="formulario.partido_genero">
                    <label class="btn btn-outline-danger fw-bold" :for="'gen-' + opt">{{ opt }}</label>
                  </template>
                </div>
              </div>

              <div class="col-12 col-md-6">
                <label class="form-label fw-bold text-uppercase small text-dark">Categoría *</label>
                <div class="btn-group w-100" role="group">
                  <template v-for="opt in ['Mayores', 'Inferiores']" :key="opt">
                    <input type="radio" class="btn-check" :id="'cat-' + opt"
                      :value="opt" v-model="formulario.partido_categoria">
                    <label class="btn btn-outline-danger fw-bold" :for="'cat-' + opt">{{ opt }}</label>
                  </template>
                </div>
              </div>
            </div>

            <div v-if="formulario.partido_categoria === 'Mayores'" class="mb-3 animate__animated animate__fadeIn">
              <label class="form-label fw-bold text-uppercase small text-dark">Competencia Mayores *</label>
              <select aria-label="Competencia Mayores" @change='seleccionarCategoria()' v-model="formulario.inf_nivel" class="form-select shadow-none" required>
                <option value="" disabled>Seleccione competencia</option>
                <option v-for="(div, k) in divisionesMayores" :key="k" :value="div.idCategoria">{{ div.division }}</option>
              </select>
            </div>

            <div v-if="formulario.partido_categoria === 'Inferiores'" class="row g-3 mb-3 animate__animated animate__fadeIn">
              <div class="col-12 col-md-8">
                <label class="form-label fw-bold text-uppercase small text-dark">Categoría Específica *</label>
                <select aria-label="Categoría Específica" @change='setDivisiones()' v-model="formulario.id_categoria_especifica" class="form-select shadow-none" required :disabled="cargandoCategorias">
                  <option value="" disabled>{{ cargandoCategorias ? 'Cargando...' : 'Seleccione Categoría' }}</option>
                  <option v-for="(cat, k) in listas.divisiones_categorias" :key="k" :value="k">{{ cat.categoria }}</option>
                </select>
              </div>
              <div class="col-12 col-md-4">
                <label class="form-label fw-bold text-uppercase small text-dark">Nivel *</label>
                <select aria-label="Nivel" @change='seleccionarCategoria()' v-model="formulario.inf_nivel" class="form-select shadow-none" required>
                  <option value="" disabled>Nivel</option>
                  <option v-for="opt in listas.divisiones" :key="opt.idCategoria" :value="opt.idCategoria">{{ opt.division }}</option>
                </select>
              </div>
            </div>

            <div class="mb-3 animate__animated animate__fadeIn">
              <label class="form-label fw-bold text-uppercase small text-dark">Torneo *</label>
              <select aria-label="Torneo" v-model="formulario.id_torneo" class="form-select shadow-none" required :disabled="cargandoTorneos">
                <option value="" disabled>{{ cargandoTorneos ? 'Cargando...' : 'Seleccione torneo' }}</option>
                <option v-for="t in torneos" :key="t.id" :value="t.id">{{ t.nombre }}</option>
              </select>
            </div>

            <div v-if="idCategoria" class="mb-3 animate__animated animate__fadeIn">
              <label class="form-label fw-bold text-uppercase small text-dark">Fecha del Partido *</label>
              <input aria-label="Fecha del Partido" type="date" @change="obtenerPartidos()" v-model="fechaPartido" class="form-control shadow-none" required>
            </div>

            <div v-if="fechaPartido" class="mb-3 animate__animated animate__fadeIn">
              <label class="form-label fw-bold text-uppercase small text-dark">Partido *</label>
              <select aria-label="Partido" v-model="idPartido" class="form-select shadow-none" required :disabled="cargandoPartidos">
                <option :value="null" disabled>{{ cargandoPartidos ? 'Cargando...' : (errorPartidos ? 'No se pudieron cargar' : partidos.length ? 'Seleccione partido' : 'No hay partidos para esa fecha') }}</option>
                <option v-for="p in partidos" :key="p.id" :value="p.id">{{ p.local }} vs {{ p.visitante }}</option>
              </select>
              <AvisoReintentar v-if="errorPartidos && !cargandoPartidos" mensaje="No se pudieron cargar los partidos." class="mt-2" @reintentar="obtenerPartidos" />
            </div>
          </div>

          <!-- ══════════════════════════════════════════════════
               ARBITRAJE (solo lectura, se obtiene del partido seleccionado)
               ══════════════════════════════════════════════════ -->
          <div class="p-3 p-md-4 bg-light border-bottom">
            <div class="d-flex align-items-center mb-3 pb-2 border-bottom border-2 border-danger">
              <i class="bi bi-person-badge text-danger me-2 fs-5"></i>
              <h6 class="fw-bold m-0 text-dark text-uppercase">Arbitraje Observado</h6>
            </div>

            <div v-if="!partidoSeleccionado" class="text-muted small fst-italic">
              Seleccioná un partido para ver los árbitros designados.
            </div>

            <div v-else class="row g-3">
              <div class="col-12 col-md-6">
                <div class="card shadow-sm border-light-subtle h-100">
                  <div class="card-body p-3">
                    <label class="fw-bold mb-2 text-danger small text-uppercase">Árbitro 1</label>
                    <p class="form-control-plaintext fw-bold text-dark m-0">{{ partidoSeleccionado.arbitro_1 || 'Sin designar' }}</p>
                  </div>
                </div>
              </div>

              <div class="col-12 col-md-6" v-if="partidoSeleccionado.arbitro_2">
                <div class="card shadow-sm border-light-subtle h-100 animate__animated animate__fadeIn">
                  <div class="card-body p-3">
                    <label class="fw-bold mb-2 text-danger small text-uppercase">Árbitro 2</label>
                    <p class="form-control-plaintext fw-bold text-dark m-0">{{ partidoSeleccionado.arbitro_2 }}</p>
                  </div>
                </div>
              </div>
            </div>

            <!-- ── Advertencia: verificar que los árbitros coincidan ── -->
            <div v-if="partidoSeleccionado" class="alert alert-warning border-warning-subtle text-dark d-flex align-items-start gap-2 mt-3 mb-0 rounded-3 animate__animated animate__fadeIn texto-085" role="alert">
              <i class="bi bi-exclamation-triangle-fill text-warning mt-1 flex-shrink-0 fs-6"></i>
              <span>
                <strong>Importante:</strong> Verificá que los árbitros que figuran arriba coincidan con los de la observación que vas a cargar.
                Si <strong>no coinciden</strong>, por favor <strong>no cargues la observación</strong> y comunicate con el
                <strong>coordinador de desarrollo</strong> o los <strong>encargados de sistema</strong>, indicando el
                <strong>día</strong> y el <strong>partido</strong> en cuestión, y cuáles serían los <strong>árbitros correctos</strong>.
              </span>
            </div>
          </div>

          <!-- ══════════════════════════════════════════════════
               PLANILLA DE EVALUACIÓN (Excel)
               ══════════════════════════════════════════════════ -->
          <div class="p-3 p-md-4">
            <div class="d-flex align-items-center mb-3 pb-2 border-bottom border-2 border-danger">
              <i class="bi bi-file-earmark-spreadsheet text-danger me-2 fs-5"></i>
              <h6 class="fw-bold m-0 text-dark text-uppercase">Planilla de Evaluación</h6>
            </div>

            <div
              class="excel-dropzone"
              :class="{ 'is-dragover': arrastrandoArchivo, 'has-file': archivoObservacion }"
              @dragover.prevent="arrastrandoArchivo = true"
              @dragleave.prevent="arrastrandoArchivo = false"
              @drop.prevent="soltarArchivoObservacion"
              @click="$refs.inputArchivoObservacion.click()"
            >
              <input
                ref="inputArchivoObservacion"
                type="file"
                accept=".xlsx,.xls"
                class="d-none"
                @change="seleccionarArchivoObservacion"
              >

              <template v-if="!archivoObservacion">
                <i class="bi bi-cloud-arrow-up-fill excel-dropzone-icon"></i>
                <p class="m-0 fw-bold text-dark">Arrastrá aquí la planilla de Excel</p>
                <p class="m-0 small text-muted">o hacé clic para seleccionar un archivo (.xlsx, .xls)</p>
              </template>
              <template v-else>
                <i class="bi bi-check-circle-fill excel-dropzone-icon text-success"></i>
                <p class="m-0 fw-bold text-dark">{{ archivoObservacion.name }}</p>
                <p class="m-0 small text-muted">Archivo listo para cargar. Hacé clic para reemplazarlo.</p>
                <button type="button" class="btn btn-light btn-sm rounded-pill px-3 mt-2 border" @click.stop="quitarArchivoObservacion">
                  Quitar archivo
                </button>
              </template>
            </div>

            <!-- ══════════════════════════════════════════════════
                 VISTA PREVIA (cómo se verá en el detalle de la observación)
                 ══════════════════════════════════════════════════ -->
            <VistaPreviaObservacion
              v-if="archivoObservacion"
              :preview="preview"
              :analizando="analizando"
              :error-lectura="errorLectura"
            />
          </div>

          <!-- ══════════════════════════════════════════════════
               CLIPS DE VIDEO (opcional): se suben a la VPS después de guardar la planilla
               ══════════════════════════════════════════════════ -->
          <div v-if="OBSERVACIONES_CON_CLIPS" class="p-3 p-md-4 border-top">
            <div class="d-flex align-items-center mb-3 pb-2 border-bottom border-2 border-danger">
              <i class="bi bi-camera-video text-danger me-2 fs-5"></i>
              <h6 class="fw-bold m-0 text-dark text-uppercase">Clips de video (opcional)</h6>
            </div>
            <p class="small text-muted">Los árbitros los ven en la solapa "Recortes" cuando la observación está aprobada.</p>
            <ClipsNuevosObservacion ref="clipsCarga" v-model="clipsNuevos" :id-analisis="analisisCarga" />
          </div>

          <!-- ESTADÍSTICAS DEL PARTIDO (opcional): se vinculan con un análisis de AAAB TV después de guardar -->
          <div v-if="OBSERVACIONES_CON_ESTADISTICAS" class="p-3 p-md-4 border-top">
            <div class="d-flex align-items-center mb-3 pb-2 border-bottom border-2 border-danger">
              <i class="bi bi-clipboard-data text-danger me-2 fs-5"></i>
              <h6 class="fw-bold m-0 text-dark text-uppercase">Estadísticas del partido (opcional)</h6>
            </div>
            <p class="small text-muted">Elegí el análisis que hiciste de este partido en AAAB TV. Los árbitros ven las estadísticas en la solapa "Estadísticas" cuando la observación está aprobada.</p>
            <EstadisticasCargaObservacion v-model="analisisCarga" />
          </div>

          <div class="p-3 p-md-4 pt-0">
            <div class="d-grid d-sm-flex justify-content-sm-center mt-4">
              <button type="button" class="btn btn-danger rounded-pill fw-bold px-4 py-2 shadow-sm"
                :disabled="procesandoCarga || !archivoObservacion || analizando || !previewValida" @click="cargarObservacionExcel">
                <span v-if="procesandoCarga" class="spinner-border spinner-border-sm me-2"></span>
                {{ procesandoCarga ? 'Guardando...' : 'Guardar observación' }}
              </button>
            </div>
          </div>

          <!-- ── Alerta de soporte ── -->
          <div class="alert alert-warning border-warning-subtle text-dark d-flex align-items-start gap-2 m-3 m-md-4 rounded-3 texto-085">
            <i class="bi bi-info-circle-fill text-dark mt-1 flex-shrink-0"></i>
            <span>
              <strong>Recordá:</strong> adjuntá la planilla de Excel completa de la observación. Se sube junto con los datos del partido y de los árbitros cargados arriba.
              La planilla <strong>debe tener nota final e inicial</strong> para poder cargarse correctamente.
              Verificá que el Excel esté correcto antes de subirlo.
            </span>
          </div>

        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, reactive, computed, watch, inject, onMounted } from 'vue'
import { api, listaDe } from '@/api/api'
import AvisoReintentar from '@/components/comunes/AvisoReintentar.vue'
import { auth } from '@/api/auth'
import { useHead } from '@unhead/vue'
import VistaPreviaObservacion from '@/components/VistaPreviaObservacion.vue'
import { useVistaPreviaObservacion } from '@/composables/useVistaPreviaObservacion'
import ClipsNuevosObservacion from '@/components/observaciones/ClipsNuevosObservacion.vue'
import { OBSERVACIONES_CON_CLIPS } from '@/api/observacionesClips'
import EstadisticasCargaObservacion from '@/components/observaciones/EstadisticasCargaObservacion.vue'
import { OBSERVACIONES_CON_ESTADISTICAS, vincularAnalisis } from '@/api/observacionesEstadisticas'

useHead({
  title: 'Observación Arbitral | AAAB',
  meta: [
    { name: 'description', content: 'Carga de observaciones arbitrales para partidos de handball.' }
  ]
})

const toast = inject('toast')

const procesandoCarga = ref(false)
// Clips de video que se suben a la VPS una vez guardada la planilla
const clipsNuevos = ref([])
const clipsCarga = ref(null)
const cargandoCategorias = ref(false)

// Observador tomado de la sesión iniciada (no se pide en el formulario)
const observador = ref(auth.getUser() || {})

const divisionesMayores = ref([])

const listas = reactive({
  divisiones_categorias: [],
  divisiones: []
})

// -------------------- ESTADO --------------------
const formulario = reactive({
  partido_genero: '',
  partido_categoria: '',
  inf_nivel: '',
  id_categoria_especifica: '',
  categoria: '',
  id_torneo: ''
})

// Torneos (reemplazan a la competencia que venía del Excel)
const torneos = ref([])
const cargandoTorneos = ref(false)

const obtenerTorneos = async () => {
  cargandoTorneos.value = true
  try {
    const res = await api.getCacheado({ entity: 'observaciones', action: 'obtenerTorneos' })
    if (res && res.ok && Array.isArray(res.payload)) torneos.value = res.payload
  } catch (error) {
    console.error('Error pidiendo torneos:', error)
  } finally {
    cargandoTorneos.value = false
  }
}

const idCategoria = ref(null)

const fechaPartido = ref('')
const cargandoPartidos = ref(false)
const partidos = ref([])
const idPartido = ref(null)

// Partido completo seleccionado: de ahí se leen los árbitros designados (solo lectura)
const partidoSeleccionado = computed(() => partidos.value.find(p => p.id === idPartido.value) || null)

const archivoObservacion = ref(null)
const arrastrandoArchivo = ref(false)
const ACEPTA_EXCEL = /\.(xlsx|xls)$/i

// Vista previa (lectura del Excel en el navegador)
const { analizando, preview, previewValida, errorLectura, analizarArchivo, limpiarPreview } = useVistaPreviaObservacion()

const asignarArchivoObservacion = (file) => {
  if (!file) return
  if (!ACEPTA_EXCEL.test(file.name)) {
    toast({ titulo: 'Archivo inválido', mensaje: 'Seleccioná un archivo de Excel (.xlsx o .xls).', tipo: 'warning' })
    return
  }
  archivoObservacion.value = file
  analizarArchivo(file)
}

const seleccionarArchivoObservacion = (event) => {
  asignarArchivoObservacion(event.target.files[0] || null)
  event.target.value = ''
}

const soltarArchivoObservacion = (event) => {
  arrastrandoArchivo.value = false
  asignarArchivoObservacion(event.dataTransfer.files[0] || null)
}

const quitarArchivoObservacion = () => { archivoObservacion.value = null; limpiarPreview() }

// -------------------- CARGA DE CATÁLOGOS (igual a la planilla original) --------------------
const pedirCategoriasEspecificas = async () => {
  if (!formulario.partido_genero || !formulario.partido_categoria) return
  cargandoCategorias.value = true
  listas.divisiones = []
  formulario.id_categoria_especifica = ''
  try {
    const res = await api.get({
      entity: 'observaciones',
      action: 'obtenerCategorias',
      payload: { genero: formulario.partido_genero, tipo: formulario.partido_categoria }
    })
    if (res.ok) {
      if (formulario.partido_categoria === 'Mayores') {
        divisionesMayores.value = res.payload[0]?.divisiones || []
      } else {
        listas.divisiones_categorias = res.payload
      }
    }
  } catch (error) {
    console.error('Error pidiendo listado:', error)
  } finally {
    cargandoCategorias.value = false
  }
}

const setDivisiones = () => {
  listas.divisiones = listas.divisiones_categorias[formulario.id_categoria_especifica].divisiones
}

const seleccionarCategoria = async () => {
  idCategoria.value = formulario.inf_nivel
  fechaPartido.value = ''
  partidos.value = []
  idPartido.value = null
}

const errorPartidos = ref(false)
const obtenerPartidos = async () => {
  errorPartidos.value = false
  partidos.value = []
  idPartido.value = null
  if (!fechaPartido.value || !idCategoria.value) return
  cargandoPartidos.value = true
  try {
    const r = await api.get({
      entity: 'designaciones',
      action: 'obtenerPartidos',
      payload: {
        fecha: fechaPartido.value,
        idCategoria: idCategoria.value
      }
    })
    errorPartidos.value = !r?.ok
    partidos.value = listaDe(r)
  } catch (error) {
    console.error('Error pidiendo partidos:', error)
    errorPartidos.value = true
  } finally {
    cargandoPartidos.value = false
  }
}

watch(() => [formulario.partido_genero, formulario.partido_categoria], () => {
  pedirCategoriasEspecificas()
})

onMounted(obtenerTorneos)

// -------------------- ARMADO DE DATOS DEL PARTIDO --------------------
const armarDatosPartido = () => {
  const datos = { ...formulario }
  // El observador es un árbitro en actividad: usamos los datos de su sesión
  datos.id_arbitro = observador.value.id ?? null
  datos.observador = `${observador.value.apellido ?? ''}, ${observador.value.nombre ?? ''}`.trim()
  if (formulario.partido_categoria === 'Mayores') {
    datos.categoria = 'Mayores'
  } else if (formulario.id_categoria_especifica !== '') {
    datos.categoria = listas.divisiones_categorias[formulario.id_categoria_especifica].categoria
  }
  datos.id_categoria = idCategoria.value
  // El torneo lo elige el usuario; el back guarda id + nombre. Se descarta la competencia del Excel.
  datos.id_torneo = formulario.id_torneo
  datos.fecha_partido = fechaPartido.value
  datos.id_partido = idPartido.value
  // Los árbitros son de solo lectura: se extraen del partido designado
  datos.id_arb1 = partidoSeleccionado.value?.id_arb1 ?? null
  datos.id_arb2 = partidoSeleccionado.value?.id_arb2 ?? null
  return datos
}

const reiniciarFormulario = () => {
  Object.assign(formulario, {
    partido_genero: '', partido_categoria: '', inf_nivel: '', id_categoria_especifica: '',
    categoria: '', id_torneo: ''
  })
  idCategoria.value = null
  fechaPartido.value = ''
  partidos.value = []
  idPartido.value = null
  archivoObservacion.value = null
  arrastrandoArchivo.value = false
  limpiarPreview()
}

// Con la observación ya guardada, sube sus clips. Si alguno falla, se avisa: se reintenta desde Mis observaciones
const subirClipsDeLaCarga = async (idEvaluacion) => {
  if (!OBSERVACIONES_CON_CLIPS || !clipsNuevos.value.length) return
  if (!idEvaluacion) {
    toast({ titulo: 'Clips sin subir', mensaje: 'La observación se guardó, pero no se pudieron subir los clips. Agregalos desde Mis observaciones.', tipo: 'warning' })
    return
  }
  const res = await clipsCarga.value.subir(idEvaluacion)
  if (res.fallidos.length) {
    toast({ titulo: 'Algunos clips no se subieron', mensaje: `${res.fallidos.length} de ${res.fallidos.length + res.subidos} no se subieron. Agregalos desde Mis observaciones mientras esté pendiente.`, tipo: 'warning' })
  } else {
    toast({ titulo: 'Clips subidos', mensaje: 'Se están procesando: en un rato se pueden ver.', tipo: 'success' })
  }
  clipsNuevos.value = []
}

// Análisis de AAAB TV elegido para las estadísticas ('' = ninguno)
const analisisCarga = ref('')

// Con la observación ya guardada, vincula el análisis elegido para las estadísticas (si falla, se hace desde el detalle)
const vincularAnalisisDeLaCarga = async (idEvaluacion) => {
  if (!OBSERVACIONES_CON_ESTADISTICAS || !analisisCarga.value) return
  const res = idEvaluacion ? await vincularAnalisis(Number(idEvaluacion), analisisCarga.value) : null
  if (!res?.ok) {
    toast({ titulo: 'Estadísticas sin vincular', mensaje: `${res?.message || 'No se pudo vincular el análisis.'} Vinculalo desde el detalle de la observación, solapa Estadísticas.`, tipo: 'warning' })
  }
  analisisCarga.value = ''
}

// -------------------- SUBIR OBSERVACIÓN (Excel) --------------------
const cargarObservacionExcel = async () => {
  if (!archivoObservacion.value) {
    toast({ titulo: 'Dato Faltante', mensaje: 'Seleccioná el archivo de Excel para continuar.', tipo: 'warning' })
    return
  }
  // No se permite cargar si la planilla tiene errores o no se pudo leer el puntaje final.
  if (!previewValida.value) {
    toast({ titulo: 'Planilla con errores', mensaje: errorLectura.value || 'Revisá la vista previa: no se puede cargar hasta corregir los errores del Excel.', tipo: 'danger' })
    return
  }
  procesandoCarga.value = true
  try {
    const formData = new FormData()
    formData.append('archivo', archivoObservacion.value)
    formData.append('datos', JSON.stringify(armarDatosPartido()))

    const res = await api.postFile({
      entity: 'observaciones',
      action: 'cargarObservacionExcel',
      payload: formData
    })

    // El back responde ok: true con { success: false, mensaje } cuando rechaza la planilla
    if (res?.ok && res.payload?.success !== false) {
      toast({ titulo: '¡Observación guardada!', mensaje: 'La observación se registró correctamente.', tipo: 'success' })
      await subirClipsDeLaCarga(res.payload?.id)
      await vincularAnalisisDeLaCarga(res.payload?.id)
      reiniciarFormulario()
    } else {
      toast({ titulo: 'Error al guardar', mensaje: res?.payload?.mensaje || res?.message || 'No se pudo procesar el envío.', tipo: 'danger' })
    }
  } catch {
    toast({ titulo: 'Error', mensaje: 'Fallo de conexión con el servidor.', tipo: 'danger' })
  } finally {
    procesandoCarga.value = false
  }
}
</script>

<style scoped>
.panel-personal {
  width: 100%;
  background-color: var(--t-panel-fondo);
  min-height: 100vh;
  border-radius: 12px;
}

/* Zona de arrastrar y soltar el Excel de la observación */
.excel-dropzone {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  text-align: center;
  padding: 40px 20px;
  border: 2px dashed var(--o-borde, #cbd5e1);
  border-radius: 12px;
  background: var(--o-superficie, #f8fafc);
  cursor: pointer;
  transition: 0.2s;
}
.excel-dropzone:hover { border-color: #dc2626; background: var(--o-rojo-fondo, #fff8f8); }
.excel-dropzone.is-dragover { border-color: #dc2626; background: var(--o-rojo-fondo, #fff8f8); transform: scale(1.01); }
.excel-dropzone.has-file { border-style: solid; border-color: #198754; background: var(--o-verde-fondo, #f0fdf4); }
.excel-dropzone-icon { font-size: 42px; color: var(--o-texto-suave, #94a3b8); margin-bottom: 10px; }
.excel-dropzone.is-dragover .excel-dropzone-icon,
.excel-dropzone:hover .excel-dropzone-icon { color: var(--o-rojo-texto, #dc2626); }
.excel-dropzone.has-file .excel-dropzone-icon { color: var(--o-verde-texto, #198754); }
</style>
