<template>
  <div class="full-screen-wrapper px-3 px-md-4">
    <div class="admin-panel animate__animated animate__fadeIn">
      <div class="card shadow border-0 w-100 mx-auto bg-white mb-4 radio-12 overflow-hidden">

        <div class="card-header bg-white py-3 d-flex flex-column flex-md-row justify-content-between align-items-md-center border-bottom gap-3">
          <p class="seccion-descripcion">Aptos médicos · Temporada {{ temporada || '' }} · {{ esCurso ? 'alumnos del curso' : 'árbitros' }}</p>
          <div class="d-flex flex-wrap gap-2 align-items-center justify-content-center">
            <select v-model.number="temporada" class="form-select shadow-sm border-secondary-subtle fw-semibold text-dark control-barra" style="width: 110px;" aria-label="Temporada" @change="cargar">
              <option v-for="a in temporadas" :key="a" :value="a">{{ a }}</option>
            </select>
            <BotonHerramienta tipo="actualizar" :cargando="cargando" @click="actualizar" />
            <BotonHerramienta v-if="puedeRecordar" tipo="enlace" texto="Recordar" icono="bi-bell" :cantidad="sinApto.length" :solo-icono-en-celular="false" @click="mostrarRecordar = true" />
            <BotonDescargar :cargando="exportando" :disabled="!cargado || (!aptos.length && !sinApto.length)" :accion="exportar" />
          </div>
        </div>

        <div class="px-3 pt-3 bg-white">
          <PestanasSeccion v-model="pestana" :pestanas="pestanasConCantidad" class="mb-3" />
          <div class="barra-filtros mb-3">
            <input v-model.trim="busqueda" type="search" class="form-control campo-filtro shadow-none" placeholder="Buscar por apellido, nombre o DNI" aria-label="Buscar por apellido, nombre o DNI">
          </div>
        </div>

        <div class="card-body bg-white p-3 pt-0">
          <EstadoCargando v-if="cargando && (actualizando || !cargado)" texto="Cargando aptos médicos" />
          <EstadoVacio v-else-if="!filas.length" :error="errorCarga" icono="bi-heart-pulse" :titulo="VACIO[pestana]" @reintentar="cargar" />

          <p v-else-if="pestana === 'sin_apto'" class="small text-muted">
            {{ esCurso ? `Alumnos del curso ${temporada} que siguen cursando` : 'Árbitros activos' }} sin el apto aprobado ni uno en revisión.
            <template v-if="puedeRecordar">Con «Recordar» les podés avisar a todos o a quienes elijas.</template>
          </p>

          <ul v-if="filas.length && !actualizando" class="list-group list-group-flush border rounded-3">
            <li v-for="f in filas" :key="pestana === 'sin_apto' ? f.tipo + f.id_persona : f.id" class="list-group-item py-3">
              <div class="d-flex flex-column flex-md-row align-items-md-center gap-2 gap-md-3">
                <div class="flex-grow-1 min-w-0">
                  <button v-if="esCurso" type="button" class="boton-nombre fw-bold text-dark text-uppercase" title="Ver ficha del alumno" @click="fichaId = f.id_persona">{{ f.apellido }}, <span class="text-capitalize">{{ f.nombre?.toLowerCase() }}</span> <i class="bi bi-chevron-right small"></i></button>
                  <div v-else class="fw-bold text-dark text-uppercase">{{ f.apellido }}, <span class="text-capitalize">{{ f.nombre?.toLowerCase() }}</span></div>
                  <div class="small text-muted d-flex flex-wrap gap-2 align-items-center mt-1">
                    <span>DNI {{ f.dni || '-' }}</span>
                    <span v-if="f.grupo">· {{ f.grupo }}</span>
                    <span v-if="pestana === 'sin_apto' && puedeRecordar && f.recordadoHace != null">· Recordado {{ textoHace(f.recordadoHace) }}</span>
                    <span v-if="f.fecha_subida">· Subido el {{ f.fecha_subida }}</span>
                    <span v-if="f.fecha_revision && f.estado !== 'pendiente'">· Revisado el {{ f.fecha_revision }}</span>
                  </div>
                  <div v-if="f.estado === 'rechazado' && f.motivo_rechazo" class="small text-danger mt-1">Motivo: {{ f.motivo_rechazo }}</div>
                </div>
                <div v-if="pestana !== 'sin_apto'" class="d-flex gap-2 flex-shrink-0">
                  <button v-if="f.estado === 'pendiente'" type="button" class="btn btn-danger btn-sm fw-bold rounded-pill px-3 boton-tactil flex-fill" @click="abrir(f)">
                    <i class="bi bi-eye me-1"></i>Revisar
                  </button>
                  <button v-else type="button" class="btn btn-outline-dark btn-sm fw-bold rounded-pill px-3 boton-tactil flex-fill" @click="abrir(f)">
                    <i :class="['bi', f.es_pdf ? 'bi-file-earmark-pdf' : 'bi-image', 'me-1']"></i>Ver
                  </button>
                </div>
              </div>
            </li>
          </ul>
        </div>
      </div>
    </div>

    <!-- REVISAR / VER -->
    <VisorArchivo
      :show="!!seleccionado"
      :id="seleccionado?.id || 0"
      entity="aptos_medicos"
      accion="verAptoMedico"
      icono="bi-heart-pulse"
      :nombre="`apto-medico-${seleccionado?.temporada || ''}`"
      :titulo="seleccionado ? `${seleccionado.apellido}, ${seleccionado.nombre}` : ''"
      @close="seleccionado = null"
    >
      <template #encabezado>
        <div class="d-flex flex-wrap justify-content-center align-items-center gap-2 mb-3 small text-muted">
          <span>DNI {{ seleccionado?.dni }}</span>
          <span v-if="seleccionado?.grupo">· {{ seleccionado.grupo }}</span>
          <span>· Temporada {{ seleccionado?.temporada }}</span>
          <span class="estado-pill" :class="'estado-' + seleccionado?.estado">{{ ESTADOS[seleccionado?.estado] }}</span>
        </div>
      </template>
      <template v-if="seleccionado?.estado !== 'rechazado'" #acciones>
        <template v-if="seleccionado?.estado === 'pendiente'">
          <button type="button" class="btn btn-outline-danger fw-bold rounded-pill px-4 boton-tactil" :disabled="guardando" @click="abrirRechazo">
            <i class="bi bi-x-circle me-1"></i>Rechazar
          </button>
          <button type="button" class="btn btn-success fw-bold rounded-pill px-4 boton-tactil" :disabled="guardando" @click="aprobar">
            <span v-if="guardando" class="spinner-border spinner-border-sm me-1" aria-hidden="true"></span>
            <i v-else class="bi bi-check-circle me-1"></i>Aprobar
          </button>
        </template>
        <button v-else type="button" class="btn btn-outline-danger fw-bold rounded-pill px-4 boton-tactil" :disabled="guardando" @click="abrirRechazo">
          <i class="bi bi-slash-circle me-1"></i>Anular la aprobación
        </button>
      </template>
    </VisorArchivo>

    <!-- MOTIVO DEL RECHAZO -->
    <ModalBase
      :show="mostrarRechazo"
      :titulo="seleccionado?.estado === 'aprobado' ? 'Anular la aprobación' : 'Rechazar apto médico'"
      icono="bi-x-circle"
      color-icono="bg-danger-subtle text-danger"
      max-width="480px"
      :z-index="1060"
      @close="mostrarRechazo = false"
    >
      <p class="small text-muted">El motivo le llega a {{ seleccionado?.nombre }} como aviso, para que suba uno nuevo.</p>
      <div class="d-flex flex-wrap gap-2 mb-3">
        <button v-for="m in MOTIVOS" :key="m" type="button" class="btn btn-outline-secondary btn-sm rounded-pill" @click="motivo = m">{{ m }}</button>
      </div>
      <label for="apto-motivo" class="form-label small fw-bold text-dark">Motivo *</label>
      <textarea id="apto-motivo" v-model="motivo" rows="3" maxlength="300" class="form-control" :class="{ 'is-invalid': errorMotivo }"></textarea>
      <div class="invalid-feedback">{{ errorMotivo }}</div>
      <template #footer>
        <button type="button" class="btn btn-outline-secondary fw-bold rounded-pill px-4" @click="mostrarRechazo = false">Volver</button>
        <button type="button" class="btn btn-danger fw-bold rounded-pill px-4" :disabled="guardando" @click="rechazar">
          <span v-if="guardando" class="spinner-border spinner-border-sm me-1" aria-hidden="true"></span>
          {{ seleccionado?.estado === 'aprobado' ? 'Anular' : 'Rechazar' }}
        </button>
      </template>
    </ModalBase>

    <RecordarAptoMedico :show="mostrarRecordar" :personas="sinApto" :tipo="tipo" :temporada="temporadaActual" @close="mostrarRecordar = false" @enviado="mostrarRecordar = false; cargar()" />

    <!-- FICHA DEL ALUMNO (solo aptos del curso) -->
    <FichaAlumnoCurso v-if="esCurso" :id-alumno="fichaId" @close="fichaId = null" />
  </div>
</template>

<script setup>
import { ref, computed, watch, onMounted, inject } from 'vue'
import { useHead } from '@unhead/vue'
import { api } from '@/api/api'
import { useModulosAdmin } from '@/composables/useModulosAdmin'
import BotonDescargar from '@/components/comunes/BotonDescargar.vue'
import BotonHerramienta from '@/components/comunes/BotonHerramienta.vue'
import EstadoCargando from '@/components/comunes/EstadoCargando.vue'
import EstadoVacio from '@/components/comunes/EstadoVacio.vue'
import PestanasSeccion from '@/components/comunes/PestanasSeccion.vue'
import ModalBase from '@/components/ModalBase.vue'
import FichaAlumnoCurso from '@/components/panel-admin/curso-arbitros/ficha/FichaAlumnoCurso.vue'
import RecordarAptoMedico from '@/components/panel-admin/secretaria/RecordarAptoMedico.vue'
import { textoHace } from '@/utils/recordatorioConfirmacion'
import { crearPlanillaExcel, pintarCabeceraExcel, pintarCeldaExcel, anchosColumnasExcel, descargarLibro } from '@/composables/useExcelPlanilla'
import VisorArchivo from '@/components/comunes/VisorArchivo.vue'

// Misma pantalla para los dos: árbitros (Secretaría) y alumnos del curso (Curso de Árbitros)
const props = defineProps({
  tipo: { type: String, default: 'arbitro' }
})
// Ficha del alumno abierta (id del legajo del curso)
const fichaId = ref(null)
const esCurso = computed(() => props.tipo === 'curso')

useHead({ title: computed(() => esCurso.value ? 'Aptos médicos del curso | Panel AAAB' : 'Aptos médicos | Panel AAAB') })

const toast = inject('toast')
const { cargarPendientes } = useModulosAdmin()

const ESTADOS = { pendiente: 'En revisión', aprobado: 'Aprobado', rechazado: 'Rechazado' }
const VACIO = {
  pendiente: 'No hay aptos para revisar',
  aprobado: 'Todavía no hay aptos aprobados',
  rechazado: 'No hay aptos rechazados',
  sin_apto: 'Todos tienen el apto presentado'
}
const MOTIVOS = ['No se lee bien', 'No es un apto médico', 'Falta la firma o el sello del médico', 'Es de otra temporada', 'Es de otra persona']

const temporada = ref(0)
const temporadaActual = ref(0)
const temporadas = ref([])
const aptos = ref([])
const sinApto = ref([])
const cargando = ref(false)
const cargado = ref(false)
// Desde el botón se muestra la carga; después de aprobar o rechazar no, para no perder el lugar en la lista
const actualizando = ref(false)
const actualizar = async () => {
  actualizando.value = true
  await cargar()
  actualizando.value = false
}
const errorCarga = ref(false)
const pestana = ref('pendiente')
const busqueda = ref('')
const seleccionado = ref(null)
const guardando = ref(false)
const mostrarRechazo = ref(false)
const motivo = ref('')
const errorMotivo = ref('')

const normalizar = (texto) => String(texto ?? '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase()

const coincide = (f) => {
  const q = normalizar(busqueda.value)
  return !q || normalizar(`${f.apellido} ${f.nombre} ${f.dni}`).includes(q)
}

const porPestana = computed(() => ({
  pendiente: aptos.value.filter(a => a.estado === 'pendiente'),
  aprobado: aptos.value.filter(a => a.estado === 'aprobado'),
  rechazado: aptos.value.filter(a => a.estado === 'rechazado'),
  sin_apto: sinApto.value
}))

const pestanasConCantidad = computed(() => [
  { clave: 'pendiente', etiqueta: 'Para revisar', icono: 'bi-hourglass-split', cantidad: porPestana.value.pendiente.length },
  { clave: 'aprobado', etiqueta: 'Aprobados', icono: 'bi-check-circle', cantidad: porPestana.value.aprobado.length },
  { clave: 'rechazado', etiqueta: 'Rechazados', icono: 'bi-x-circle', cantidad: porPestana.value.rechazado.length },
  { clave: 'sin_apto', etiqueta: 'Sin apto', icono: 'bi-exclamation-triangle', cantidad: porPestana.value.sin_apto.length }
])

const filas = computed(() => porPestana.value[pestana.value].filter(coincide))

const cargar = async () => {
  cargando.value = true
  errorCarga.value = false
  const res = await api.get({ entity: 'aptos_medicos', action: 'obtenerAptosMedicos', payload: { tipo: props.tipo, temporada: temporada.value || undefined } })
  cargando.value = false
  if (!res?.ok || !res.payload) {
    errorCarga.value = true
    aptos.value = []
    sinApto.value = []
    return
  }
  cargado.value = true
  temporada.value = res.payload.temporada
  temporadaActual.value = res.payload.temporadaActual
  temporadas.value = res.payload.temporadas
  aptos.value = res.payload.aptos
  sinApto.value = res.payload.sinApto
}

// Se recuerda solo el de la temporada en curso
const mostrarRecordar = ref(false)
const puedeRecordar = computed(() => cargado.value && temporada.value === temporadaActual.value && sinApto.value.length > 0)

// Excel de la temporada elegida: todos, estén en la pestaña que estén (respeta el buscador)
const exportando = ref(false)
const COLOR_EXCEL = { Aprobado: 'verde', Rechazado: 'roja', 'Sin apto': 'roja', 'En revisión': 'gris' }
const exportar = async (formato) => {
  exportando.value = true
  try {
    const { libro, hoja } = await crearPlanillaExcel(`Aptos ${temporada.value}`)
    hoja.addRow(['Apellido y nombre', 'DNI', esCurso.value ? 'Curso' : 'Grupo', 'Estado', 'Subido', 'Revisado', 'Motivo del rechazo'])
    pintarCabeceraExcel(hoja, 28)
    const nombre = (f) => `${f.apellido}, ${f.nombre}`
    const lista = [...aptos.value.map(f => [f, ESTADOS[f.estado]]), ...sinApto.value.map(f => [f, 'Sin apto'])]
      .filter(([f]) => coincide(f))
      .sort(([a], [b]) => nombre(a).localeCompare(nombre(b), 'es'))
    for (const [f, estado] of lista) {
      const fila = hoja.addRow([nombre(f), f.dni || '', f.grupo || '', estado, f.fecha_subida || '', f.fecha_revision || '', f.motivo_rechazo || ''])
      fila.eachCell({ includeEmpty: true }, (celda, col) => pintarCeldaExcel(celda, col === 4 ? COLOR_EXCEL[estado] : '', { izquierda: col === 1 || col === 7, ajustar: col === 7 }))
    }
    anchosColumnasExcel(hoja, [34, 14, 22, 14, 18, 18, 40])
    await descargarLibro(libro, `Aptos_medicos_${esCurso.value ? 'curso' : 'arbitros'}_${temporada.value}.xlsx`, formato)
  } catch (error) {
    console.error('Excel de aptos médicos', error)
    toast({ titulo: 'No se pudo descargar', mensaje: 'Intentá de nuevo.', tipo: 'danger' })
  } finally {
    exportando.value = false
  }
}

const abrir = (fila) => {
  seleccionado.value = fila
}

// Después de aprobar o rechazar: se recarga la lista y el contador de pendientes del menú
const terminar = async (mensaje) => {
  toast({ titulo: mensaje, tipo: 'success' })
  mostrarRechazo.value = false
  seleccionado.value = null
  await Promise.all([cargar(), cargarPendientes()])
}

const aprobar = async () => {
  if (guardando.value) return
  guardando.value = true
  const res = await api.post({ entity: 'aptos_medicos', action: 'aprobarAptoMedico', payload: { id: seleccionado.value.id } })
  guardando.value = false
  if (!res?.ok) {
    toast({ titulo: 'No se pudo aprobar', mensaje: res?.message, tipo: 'danger' })
    return
  }
  await terminar('Apto médico aprobado')
}

const abrirRechazo = () => {
  motivo.value = ''
  errorMotivo.value = ''
  mostrarRechazo.value = true
}

const rechazar = async () => {
  const texto = motivo.value.trim()
  if (texto.length < 5) {
    errorMotivo.value = 'Escribí el motivo (al menos 5 letras).'
    return
  }
  errorMotivo.value = ''
  guardando.value = true
  const anulando = seleccionado.value.estado === 'aprobado'
  const res = await api.post({ entity: 'aptos_medicos', action: 'rechazarAptoMedico', payload: { id: seleccionado.value.id, motivo: texto } })
  guardando.value = false
  if (!res?.ok) {
    toast({ titulo: anulando ? 'No se pudo anular' : 'No se pudo rechazar', mensaje: res?.message, tipo: 'danger' })
    return
  }
  await terminar(anulando ? 'Aprobación anulada' : 'Apto médico rechazado')
}

onMounted(cargar)

// Secretaría y Curso usan esta misma pantalla: al pasar de una a otra el router la reutiliza,
// así que al cambiar el tipo se vacía todo y se vuelve a cargar
watch(() => props.tipo, () => {
  seleccionado.value = null
  mostrarRechazo.value = false
  mostrarRecordar.value = false
  aptos.value = []
  sinApto.value = []
  temporada.value = 0
  busqueda.value = ''
  pestana.value = 'pendiente'
  cargado.value = false
  cargar()
})
</script>

<style scoped>
/* Nombre del alumno: abre su ficha */
.boton-nombre { background: none; border: none; padding: 0; color: inherit; font: inherit; text-transform: inherit; text-align: left; cursor: pointer; }
.boton-nombre:hover { text-decoration: underline; }

.boton-tactil {
  min-height: 44px;
}

.min-w-0 {
  min-width: 0;
}
</style>
