<template>
  <div class="full-screen-wrapper px-3 px-md-4">
    <div class="admin-panel animate__animated animate__fadeIn">

      <div class="card shadow border-0 w-100 mx-auto bg-white mb-4 radio-12 overflow-hidden">

        <div class="card-header bg-white py-3 d-flex flex-column flex-md-row justify-content-between align-items-md-center border-bottom gap-3">
          <p class="seccion-descripcion">Inscriptos del curso · Total: {{ legajosFiltrados.length }} {{ legajosFiltrados.length === 1 ? 'inscripto' : 'inscriptos' }}</p>
          <div class="d-flex flex-wrap gap-2 align-items-center justify-content-center">
            <BotonHerramienta tipo="limpiar" :disabled="!hayFiltros" @click="limpiarFiltros" />
            <BotonHerramienta tipo="actualizar" :cargando="cargando" @click="cargarDatos" />
            <BotonDescargar :disabled="!legajosFiltrados.length" :accion="exportarExcel" />
            <BotonHerramienta tipo="nuevo" texto="Nuevo inscripto" icono="bi-person-plus" @click="abrirNuevo" />
          </div>
        </div>

        <!-- Pestañas del grupo (Alumnos / Clases y mini) -->
        <PestanasGrupo />

        <div class="card-body p-3 bg-white">
          <EstadoCargando v-if="cargando" texto="Cargando inscriptos" />

          <template v-else>
            <div class="barra-filtros mb-3">
              <input v-model="busqueda" type="search" class="form-control campo-filtro shadow-none" placeholder="Buscar por nombre, DNI, celular, email o usuario" aria-label="Buscar por nombre, DNI, celular, email o usuario">
              <select v-model="anio" class="form-select shadow-none w-auto" aria-label="Año del curso">
                <option value="">Todos los años</option>
                <option v-for="a in aniosLegajos" :key="a" :value="a">{{ a }}</option>
              </select>
              <select v-model="filtros.modalidad_curso" class="form-select shadow-none w-auto" aria-label="Curso anual o intensivo">
                <option value="">Anual e intensivo</option>
                <option v-for="(m, clave) in MODALIDADES_CURSO" :key="clave" :value="clave">{{ m.corta }}</option>
              </select>
              <BotonHerramienta tipo="filtros" texto="Más filtros" :cantidad="filtrosActivos" :solo-icono-en-celular="false" :aria-expanded="mostrarFiltros" @click="mostrarFiltros = !mostrarFiltros" />
            </div>

            <button v-if="anioSiguiente && anio && Number(anio) < anioSiguiente" type="button" class="btn btn-sm btn-outline-danger rounded-pill fw-bold mb-3" @click="anio = String(anioSiguiente)">
              <i class="bi bi-calendar-plus me-1"></i>Hay inscriptos al curso {{ anioSiguiente }}: ver
            </button>

            <!-- Dados de alta que todavía no son regulares -->
            <div v-if="conAlta.length" class="aviso-comienzo d-flex flex-column flex-sm-row align-items-sm-center gap-2 mb-3">
              <span class="small flex-grow-1"><b>{{ conAlta.length }} {{ conAlta.length === 1 ? 'persona dada' : 'personas dadas' }} de alta.</b> Cuando verifiques su pago, pasalas a Regular: recién ahí figuran en asistencia y exámenes. También podés hacerlo al confirmar el pago.</span>
              <button type="button" class="btn btn-danger btn-sm rounded-pill fw-bold px-3 text-nowrap" @click="mostrarComienzo = true"><i class="bi bi-person-check me-1"></i>Pasar a Regular</button>
            </div>

            <CajaFiltros v-if="mostrarFiltros" v-model:filtros="filtros" :secciones="SECCIONES_FILTROS" prefijo="filtro-curso" class="mb-3" />

            <PestanasSeccion v-model="pestana" :pestanas="pestanas" class="mb-3" />

            <ListaLegajosCurso :legajos="legajosPaginados" :error="errorCarga" @ficha="idFicha = $event.id" @editar="abrirEditar" @estado="legajoEstado = $event" @alta="confirmarAlta" @reintentar="cargarDatos" />

            <BarraPaginacion v-model="paginaActual" :total="totalPaginas" class="mt-4 mb-3" />
          </template>
        </div>
      </div>
    </div>

    <!-- MODAL NUEVO / EDITAR -->
    <ModalBase
      :show="mostrarModal"
      :hay-cambios="hayCambiosLegajo"
      @close="mostrarModal = false"
      :icono="form.id ? 'edit' : 'person_add'"
      :colorIcono="form.id ? 'bg-danger-subtle text-danger' : 'bg-success-subtle text-success'"
      maxWidth="900px"
    >
      <template #header>
        <span class="fw-bold fs-5">{{ form.id ? 'Editar inscripto' : 'Nuevo inscripto' }}</span>
      </template>
      <form id="formLegajoCurso" class="text-start" novalidate @submit.prevent="guardar">
        <!-- Al editar, el curso no se cambia con los demás datos: asistencias, notas y pagos son de cada curso -->
        <div v-if="legajoEditado" class="curso-legajo d-flex flex-column flex-sm-row align-items-sm-center justify-content-between gap-2 mb-4">
          <div>
            <div class="fw-bold text-dark"><i class="bi bi-mortarboard me-1"></i>{{ textoCurso(legajoEditado) }}</div>
            <div class="small text-muted">{{ ESTADOS_CURSO[legajoEditado.estado]?.etiqueta }}<template v-if="puedeCorregirCurso && hayCambiosLegajo"> · Guardá los cambios antes de corregir el curso</template></div>
          </div>
          <button v-if="puedeCorregirCurso" type="button" class="btn btn-light btn-sm border rounded-pill fw-bold px-3 flex-shrink-0" :disabled="hayCambiosLegajo || guardando" @click="confirmarCorregirCurso">Corregir curso</button>
        </div>
        <FormularioCursoArbitro
          v-model="form"
          :errores="errores"
          :mostrar-errores="intentoGuardar"
          :provincias="provincias"
          :localidades="localidades"
          prefijo="leg-curso"
          admin
          :elegir-modalidad="!form.id"
          :password-obligatoria="false"
          :placeholder-password="form.id ? 'Dejar vacío para no cambiarla' : 'Dejar vacío para usar el DNI'"
          :ayuda-password="form.id ? 'Dejala vacía para mantener la contraseña actual.' : 'Si la dejás vacía, la contraseña inicial es el DNI.'"
          @error="mensaje => notificar({ titulo: 'Error', mensaje, tipo: 'danger' })"
        />
      </form>
      <template #footer="{ cerrar }">
        <button type="button" @click="cerrar" class="btn btn-light rounded-pill px-4 fw-bold border w-100 mb-2 mb-sm-0">Cancelar</button>
        <button type="submit" form="formLegajoCurso" class="btn btn-danger rounded-pill px-4 fw-bold shadow-sm w-100" :disabled="guardando">
          <span v-if="guardando" class="spinner-border spinner-border-sm me-1"></span>
          {{ guardando ? 'Guardando...' : 'Guardar' }}
        </button>
      </template>
    </ModalBase>

    <!-- FICHA DEL ALUMNO (desde ahí también se puede cambiar el estado) -->
    <FichaAlumnoCurso :id-alumno="idFicha" @close="idFicha = null" @cambio="cargarDatos" />

    <ModalEstadoCurso :legajo="legajoEstado" @close="legajoEstado = null" @guardado="cargarDatos" />

    <ModalComienzoCurso :show="mostrarComienzo" :alumnos="conAlta" @close="mostrarComienzo = false" @guardado="cargarDatos" />
  </div>
</template>

<script setup>
import PestanasGrupo from '@/components/comunes/PestanasGrupo.vue'
import EstadoCargando from '@/components/comunes/EstadoCargando.vue'
import BotonDescargar from '@/components/comunes/BotonDescargar.vue'
import BotonHerramienta from '@/components/comunes/BotonHerramienta.vue'
import { ref, reactive, computed, watch, onMounted, inject } from 'vue'
import CajaFiltros from '@/components/comunes/CajaFiltros.vue'
import PestanasSeccion from '@/components/comunes/PestanasSeccion.vue'
import ListaLegajosCurso from '@/components/panel-admin/curso-arbitros/ListaLegajosCurso.vue'
import ModalEstadoCurso from '@/components/panel-admin/curso-arbitros/ModalEstadoCurso.vue'
import ModalComienzoCurso from '@/components/panel-admin/curso-arbitros/ModalComienzoCurso.vue'
import BarraPaginacion from '@/components/comunes/BarraPaginacion.vue'
import { usePaginacion } from '@/composables/usePaginacion'
import { useHead } from '@unhead/vue'
import { crearPlanillaExcel, pintarCabeceraExcel, descargarLibro } from '@/composables/useExcelPlanilla'
import { api } from '@/api/api'
import ModalBase from '@/components/ModalBase.vue'
import FichaAlumnoCurso from '@/components/panel-admin/curso-arbitros/ficha/FichaAlumnoCurso.vue'
import { useCambiosSinGuardar } from '@/composables/useCambiosSinGuardar'
import FormularioCursoArbitro from '@/components/FormularioCursoArbitro.vue'
import {
  ESTADOS_CURSO, GENEROS_CURSO, MODALIDADES_CURSO, formularioCursoVacio, formularioDesdeLegajo, validarFormularioCurso, payloadCurso, textoDtClubes,
} from '@/composables/useCursoArbitro'
import { fechaHoraDMA } from '@/utils/fechas'
import { anioActual, conAnioActual } from '@/utils/anios'
import { camposBuscablesCurso, coincideFiltrosCurso } from '@/utils/legajosCurso'
import { coincideBusqueda } from '@/utils/legajos'

useHead({ title: 'Inscripciones y legajos del curso | AAAB' })

const notificar = inject('notificar')
const toast = inject('toast', (m) => notificar(m))

// ─── Columnas del Excel (después de ID / Apellido / Nombre) ──
const COLUMNAS = [
  { id: 'estado', label: 'Estado' },
  { id: 'modalidad_curso', label: 'Curso' },
  { id: 'anio_curso', label: 'Año' },
  { id: 'dni', label: 'DNI' },
  { id: 'usuario', label: 'Usuario' },
  { id: 'genero', label: 'Género' },
  { id: 'email', label: 'Email' },
  { id: 'celular', label: 'Celular' },
  { id: 'fecha_nacimiento', label: 'F. Nacimiento' },
  { id: 'nombre_provincia', label: 'Provincia' },
  { id: 'nombre_localidad', label: 'Localidad' },
  { id: 'zona', label: 'Zona' },
  { id: 'direccion', label: 'Dirección' },
  { id: 'telefonocontacto', label: 'Tel. Contacto' },
  { id: 'parentescocontacto', label: 'Parentesco' },
  { id: 'es_jugador', label: 'Jugador' },
  { id: 'club_jugador', label: 'Club Jugador' },
  { id: 'categorias_jugador', label: 'Cat. Jugador' },
  { id: 'es_dt', label: 'DT' },
  { id: 'dt_detalle', label: 'Clubes y Cat. DT' },
  { id: 'motivo_estado', label: 'Motivo Estado' },
  { id: 'fecha_estado', label: 'F. Estado' },
  { id: 'fecha_registro', label: 'F. Inscripción' },
  { id: 'observaciones', label: 'Observaciones' },
]

// ─── Más filtros ─────────────────────────────────────────────────
const SI_NO = [{ valor: 'SI', texto: 'Sí' }, { valor: 'NO', texto: 'No' }]
const SECCIONES_FILTROS = [
  { titulo: 'Datos e inscripción', campos: [
    { campo: 'genero', etiqueta: 'Género', opciones: GENEROS_CURSO.map(g => ({ valor: g.valor, texto: g.etiqueta })) },
    { campo: 'fecha_nacimiento', etiqueta: 'Fecha de nacimiento', ejemplo: '2004' },
    { campo: 'fecha_registro', etiqueta: 'Fecha de inscripción', ejemplo: '03/2026' },
    { campo: 'fecha_estado', etiqueta: 'Fecha del estado', ejemplo: '11/2026' },
    { campo: 'motivo_estado', etiqueta: 'Motivo del estado' },
  ] },
  { titulo: 'Ubicación y contacto', campos: [
    { campo: 'nombre_provincia', etiqueta: 'Provincia' },
    { campo: 'nombre_localidad', etiqueta: 'Localidad' },
    { campo: 'zona', etiqueta: 'Zona' },
    { campo: 'direccion', etiqueta: 'Dirección' },
    { campo: 'telefonocontacto', etiqueta: 'Tel. de contacto' },
    { campo: 'parentescocontacto', etiqueta: 'Parentesco' },
  ] },
  { titulo: 'Handball', campos: [
    { campo: 'es_jugador', etiqueta: 'Juega', opciones: SI_NO },
    { campo: 'club_jugador', etiqueta: 'Club donde juega' },
    { campo: 'categorias_jugador', etiqueta: 'Categoría en que juega' },
    { campo: 'es_dt', etiqueta: 'Es DT', opciones: SI_NO },
    { campo: 'dt_detalle', etiqueta: 'Club o categoría como DT' },
    { campo: 'observaciones', etiqueta: 'Observaciones' },
  ] },
]

// ─── Estado ──────────────────────────────────────────────────────
const legajos = ref([])
const provincias = ref([])
const localidades = ref([])
const cargando = ref(false)
const errorCarga = ref(false)
const paginaActual = ref(1)

// ─── Helpers ─────────────────────────────────────────────────────
const mostrarFechaArg = (fecha) => fechaHoraDMA(fecha)
const textoCategorias = (texto) => String(texto || '').split('|').map(c => c.trim()).filter(Boolean).join('; ')
const etiquetaGenero = (g) => GENEROS_CURSO.find(x => x.valor === g)?.etiqueta || ''

const valorColumna = (l, id) => {
  if (id === 'fecha_nacimiento' || id === 'fecha_estado' || id === 'fecha_registro') return mostrarFechaArg(l[id])
  if (id === 'dt_detalle') return textoDtClubes(l.dt_clubes)
  if (id === 'genero') return etiquetaGenero(l.genero)
  if (id === 'modalidad_curso') return MODALIDADES_CURSO[l.modalidad_curso]?.corta || ''
  if (id === 'categorias_jugador') return textoCategorias(l[id])
  return l[id] ?? ''
}

// ─── Filtrado y paginación ───────────────────────────────────────
const busqueda = ref('')
const anio = ref(anioActual()) // arranca en el año en curso, como el resto de los filtros de año
const pestana = ref('todos')
const mostrarFiltros = ref(false)
// modalidad_curso está a la vista, fuera de "Más filtros"
const filtrosVacios = () => ({ modalidad_curso: '', ...Object.fromEntries(SECCIONES_FILTROS.flatMap(s => s.campos.map(c => [c.campo, '']))) })
const filtros = reactive(filtrosVacios())

// Las cantidades de las pestañas acompañan a la búsqueda y a los filtros. Solo se muestran los estados que tienen a alguien
const coincidentes = computed(() => legajos.value.filter(l => coincideBusqueda(l, busqueda.value) && coincideFiltrosCurso(l, filtros)))
const pestanas = computed(() => [
  { clave: 'todos', etiqueta: 'Todos', cantidad: coincidentes.value.length },
  ...Object.entries(ESTADOS_CURSO)
    .map(([clave, e]) => ({ clave, etiqueta: e.etiqueta, cantidad: coincidentes.value.filter(l => l.estado === clave).length }))
    .filter(p => p.cantidad || p.clave === 'inscripto' || p.clave === pestana.value),
])
const legajosFiltrados = computed(() => (pestana.value === 'todos' ? coincidentes.value : coincidentes.value.filter(l => l.estado === pestana.value)))
const { totalPaginas, paginados: legajosPaginados } = usePaginacion(legajosFiltrados, 25, paginaActual)

const filtrosActivos = computed(() => Object.entries(filtros).filter(([campo, valor]) => campo !== 'modalidad_curso' && valor).length)
const hayFiltros = computed(() => !!busqueda.value.trim() || filtrosActivos.value > 0 || !!filtros.modalidad_curso || pestana.value !== 'todos' || anio.value !== anioActual())
const limpiarFiltros = () => {
  busqueda.value = ''
  pestana.value = 'todos'
  anio.value = anioActual()
  Object.assign(filtros, filtrosVacios())
}

watch([busqueda, pestana, anio, filtros], () => { paginaActual.value = 1 })
watch(anio, () => cargarDatos()) // se pide al servidor solo ese año

const aniosServidor = ref([])
const aniosLegajos = computed(() => conAnioActual(aniosServidor.value))
// En diciembre ya puede haber inscriptos al curso del año que viene, y el filtro arranca en el año en curso
const anioSiguiente = computed(() => aniosServidor.value.map(Number).find(a => a > Number(anioActual())))

// ─── Cargas ──────────────────────────────────────────────────────
const cargarDatos = async () => {
  errorCarga.value = false
  cargando.value = true
  try {
    const [res, resAnios] = await Promise.all([
      api.get({ entity: 'legajos_curso_arbitro', action: 'obtenerLegajosCurso', payload: { anio: anio.value || 0 } }),
      api.get({ entity: 'legajos_curso_arbitro', action: 'obtenerAniosLegajosCurso', payload: {} }),
    ])
    if (resAnios?.ok) aniosServidor.value = resAnios.payload || []
    if (!res?.ok) throw new Error(res?.message || 'No se pudieron cargar los legajos')
    legajos.value = (res.payload || []).map(l => ({ ...l, _buscar: camposBuscablesCurso(l) }))
  } catch (e) {
    console.error('cargarDatos:', e)
    errorCarga.value = true
  } finally {
    cargando.value = false
  }
}

const cargarUbicaciones = async () => {
  try {
    const res = await api.getCacheado({ entity: 'localidades', action: 'obtenerProvinciasLocalidades', payload: {} })
    provincias.value = res?.payload?.provincias ?? []
    localidades.value = res?.payload?.localidades ?? []
  } catch (e) {
    console.error('cargarUbicaciones:', e)
  }
}

// ─── Nuevo / Editar ──────────────────────────────────────────────
const mostrarModal = ref(false)
const form = ref(formularioCursoVacio())
const errores = ref({})
const intentoGuardar = ref(false)
const guardando = ref(false)
const { hayCambios: hayCambiosLegajo } = useCambiosSinGuardar(form, mostrarModal)

const validar = () => validarFormularioCurso(form.value, { passwordObligatoria: false, admin: true })
watch(form, () => { if (intentoGuardar.value) errores.value = validar() }, { deep: true })

const legajoEditado = ref(null) // null si es nuevo
const abrirModalCon = (datos, legajo = null) => {
  legajoEditado.value = legajo
  form.value = datos
  errores.value = {}
  intentoGuardar.value = false
  mostrarModal.value = true
}
const abrirNuevo = () => abrirModalCon(formularioCursoVacio())
const abrirEditar = (l) => abrirModalCon(formularioDesdeLegajo(l), l)

// Se anotó en el curso equivocado: solo antes de empezar (el servidor revisa que no tenga nada cargado)
const textoCurso = (l) => [MODALIDADES_CURSO[l.modalidad_curso]?.etiqueta, l.anio_curso].filter(Boolean).join(' ')
const puedeCorregirCurso = computed(() => ['inscripto', 'alta'].includes(legajoEditado.value?.estado) && !legajoEditado.value.anterior)
const confirmarCorregirCurso = () => {
  const l = legajoEditado.value
  const modalidad = l.modalidad_curso === 'anual' ? 'intensivo' : 'anual'
  const nuevo = `${MODALIDADES_CURSO[modalidad].etiqueta.toLowerCase()} ${l.anio_curso}`
  notificar({
    titulo: '¿Corregir el curso?',
    mensaje: `${l.nombre} ${l.apellido} pasa del ${textoCurso(l).toLowerCase()} al ${nuevo}. Queda en su historial y le avisamos por email.`,
    tipo: 'danger',
    textoConfirmar: `Pasar al ${modalidad}`,
    alConfirmar: () => corregirCurso(l, modalidad),
  })
}
const corregirCurso = async (l, modalidad) => {
  const res = await api.post({ entity: 'legajos_curso_arbitro', action: 'cambiarModalidadCurso', payload: { id: l.id, modalidad } })
  if (!res?.ok) {
    notificar({ titulo: 'No se pudo cambiar', mensaje: res?.message || 'No se pudo cambiar el curso', tipo: 'danger' })
    return
  }
  mostrarModal.value = false
  toast({ titulo: 'Listo', mensaje: `${l.nombre} ${l.apellido} ahora está en el ${MODALIDADES_CURSO[modalidad].etiqueta.toLowerCase()}.`, tipo: 'success' })
  cargarDatos()
}

const guardar = async () => {
  intentoGuardar.value = true
  errores.value = validar()
  if (Object.keys(errores.value).length) {
    notificar({ titulo: 'Faltan datos', mensaje: Object.values(errores.value)[0], tipo: 'danger' })
    return
  }
  guardando.value = true
  try {
    const res = await api.post({ entity: 'legajos_curso_arbitro', action: 'guardarLegajoCurso', payload: payloadCurso(form.value) })
    if (!res?.ok) throw new Error(res?.message || 'No se pudo guardar el legajo')
    toast({ titulo: 'Guardado', mensaje: form.value.id ? 'El legajo se actualizó.' : 'El inscripto se creó.', tipo: 'success' })
    mostrarModal.value = false
    await cargarDatos()
  } catch (e) {
    notificar({ titulo: 'Error', mensaje: e.message, tipo: 'danger' })
  } finally {
    guardando.value = false
  }
}

// ─── Ficha y estado ──────────────────────────────────────────────
const idFicha = ref(null)
const legajoEstado = ref(null)

const confirmarAlta = (l) => {
  const curso = [MODALIDADES_CURSO[l.modalidad_curso]?.etiqueta.toLowerCase(), l.anio_curso].filter(Boolean).join(' ')
  notificar({
    titulo: '¿Dar de alta?',
    mensaje: `${l.nombre} ${l.apellido} queda dado/a de alta en el ${curso}. Le llega un email para entrar a su panel.`,
    tipo: 'success',
    textoConfirmar: 'Dar de alta',
    alConfirmar: () => darDeAlta(l),
  })
}
const darDeAlta = async (l) => {
  const res = await api.post({ entity: 'legajos_curso_arbitro', action: 'cambiarEstadoCurso', payload: { id: l.id, estado: 'alta', motivo: '' } })
  if (!res?.ok) {
    notificar({ titulo: 'Error', mensaje: res?.message || 'No se pudo dar de alta', tipo: 'danger' })
    return
  }
  toast({ titulo: 'Listo', mensaje: `${l.nombre} ${l.apellido} ya está de alta.`, tipo: 'success' })
  cargarDatos()
}

// ─── Comienzo del curso (de alta a regular, varios a la vez) ─────
const mostrarComienzo = ref(false)
const conAlta = computed(() => coincidentes.value.filter(l => l.estado === 'alta' && !l.anterior))

// ─── Excel ───────────────────────────────────────────────────────
const exportarExcel = async (formato) => {
  const columnas = [
    { id: 'id', label: 'ID' }, { id: 'apellido', label: 'Apellido' }, { id: 'nombre', label: 'Nombre' },
    ...COLUMNAS,
  ]
  const { libro, hoja } = await crearPlanillaExcel('Legajos Curso')
  hoja.columns = columnas.map(c => ({ header: c.label, key: c.id, width: 18 }))
  legajosFiltrados.value.forEach(l => {
    const fila = {}
    for (const c of columnas) fila[c.id] = c.id === 'estado' ? (ESTADOS_CURSO[l.estado]?.etiqueta || l.estado) : valorColumna(l, c.id)
    hoja.addRow(fila)
  })
  pintarCabeceraExcel(hoja, 22)
  await descargarLibro(libro, 'Legajos_Curso_AAAB.xlsx', formato)
}

onMounted(() => {
  cargarDatos()
  cargarUbicaciones()
})
</script>

<style scoped src="@/assets/css/panel-admin-curso.css"></style>

<style scoped>
.curso-legajo,
.aviso-comienzo {
  border: 1px solid var(--o-borde, #e2e8f0);
  border-radius: 12px;
  padding: 10px 14px;
  background: var(--o-chip, #f8fafc);
}
</style>
