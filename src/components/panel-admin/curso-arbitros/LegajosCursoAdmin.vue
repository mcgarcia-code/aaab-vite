<template>
  <div class="full-screen-wrapper px-3 px-md-4">
    <div class="admin-panel animate__animated animate__fadeIn">

      <div class="card shadow border-0 w-100 mx-auto bg-white mb-4 radio-12 overflow-hidden">

        <!-- HEADER RESPONSIVO -->
        <div class="card-header bg-white py-3 d-flex flex-column flex-md-row justify-content-between align-items-md-center border-bottom gap-3">
          <p class="seccion-descripcion">
            Inscriptos del curso · Total: {{ legajosFiltrados.length }} inscriptos
            <template v-for="(cantidad, estado) in resumenEstados" :key="estado">
              <span v-if="cantidad" class="estado-pill ms-1" :class="ESTADOS_CURSO[estado].clase">{{ cantidad }} {{ ESTADOS_CURSO[estado].etiqueta.toLowerCase() }}</span>
            </template>
          </p>

          <div class="d-flex flex-wrap gap-2 align-items-center justify-content-center mt-2 mt-md-0">
            <BotonHerramienta tipo="filtros" class="d-md-none" :solo-icono-en-celular="false" @click="mostrarFiltrosMobile = !mostrarFiltrosMobile" />
            <BotonHerramienta tipo="actualizar" :cargando="cargando" @click="cargarDatos" />
            <BotonHerramienta tipo="limpiar" @click="limpiarFiltros" />
            <BotonHerramienta tipo="nuevo" texto="Nuevo inscripto" icono="bi-person-plus" @click="abrirNuevo" />
            <BotonHerramienta tipo="excel" :disabled="!legajosFiltrados.length" @click="exportarExcel" />
          </div>
        </div>

        <!-- FILTROS (Solo Móvil) -->
        <div :class="['bg-light p-3 border-bottom', mostrarFiltrosMobile ? 'd-block' : 'd-none']">
          <div class="d-flex justify-content-between align-items-center mb-3">
            <span class="small fw-bold text-dark text-uppercase">Filtrar Inscriptos</span>
            <button @click="mostrarFiltrosMobile = false" class="btn-close btn-sm" aria-label="Cerrar filtros"></button>
          </div>
          <div class="row g-2">
            <div class="col-6"><input aria-label="Apellido" v-model="filtros.apellido" class="form-control form-control-sm shadow-none" placeholder="APELLIDO..."></div>
            <div class="col-6"><input aria-label="Nombre" v-model="filtros.nombre" class="form-control form-control-sm shadow-none" placeholder="NOMBRE..."></div>
            <div class="col-6"><input aria-label="Dni" v-model="filtros.dni" class="form-control form-control-sm shadow-none" placeholder="DNI..."></div>
            <div class="col-6">
              <select v-model="filtros.anio_curso" class="form-select form-select-sm shadow-none text-uppercase text-dark" aria-label="Año">
                <option value="">AÑO: TODOS</option>
                <option v-for="a in aniosLegajos" :key="'m-' + a" :value="String(a)">{{ a }}</option>
              </select>
            </div>
            <div class="col-6">
              <select aria-label="Filtrar por estado" v-model="filtros.estado" class="form-select form-select-sm shadow-none text-uppercase text-dark">
                <option value="">ESTADO</option>
                <option v-for="(e, clave) in ESTADOS_CURSO" :key="clave" :value="clave">{{ e.etiqueta.toUpperCase() }}</option>
              </select>
            </div>
            <div class="col-12 mt-2">
              <button @click="mostrarFiltrosMobile = false" class="btn btn-danger rounded-pill w-100 btn-sm fw-bold shadow-sm py-2">Aplicar Filtros</button>
            </div>
          </div>
        </div>

        <!-- Pestañas del grupo (Alumnos / Clases y mini) -->
        <PestanasGrupoCurso />

        <div class="card-body p-0 p-md-3 bg-white">
          <EstadoCargando v-if="cargando" texto="Cargando inscriptos" />

          <template v-else>
            <!-- TABLA (Escritorio) -->
            <div class="d-none d-md-block table-responsive border rounded shadow-sm tabla-container">
              <table class="table table-hover align-middle mb-0 text-nowrap tabla-fija texto-075">
                <thead class="table-light">
                  <tr>
                    <th class="py-3 ps-3 text-uppercase text-muted col-fija col-id">ID</th>
                    <th class="py-3 text-center text-uppercase text-muted col-fija col-acciones">Acciones</th>
                    <th class="py-3 text-uppercase text-muted col-fija col-apellido">Apellido</th>
                    <th class="py-3 text-uppercase text-muted col-fija col-nombre">Nombre</th>
                    <th v-for="c in COLUMNAS" :key="c.id" class="py-3 text-uppercase text-muted" :class="{ 'text-center': c.centro }">{{ c.label }}</th>
                  </tr>
                  <tr class="bg-light">
                    <td class="p-2 border-bottom border-2 col-fija col-id"></td>
                    <td class="p-2 border-bottom border-2 col-fija col-acciones"></td>
                    <td class="p-2 border-bottom border-2 col-fija col-apellido"><input aria-label="Filtrar por apellido" v-model="filtros.apellido" class="form-control form-control-sm shadow-none" placeholder="FILTRAR.."></td>
                    <td class="p-2 border-bottom border-2 col-fija col-nombre"><input aria-label="Filtrar por nombre" v-model="filtros.nombre" class="form-control form-control-sm shadow-none" placeholder="FILTRAR.."></td>
                    <td v-for="c in COLUMNAS" :key="'f-' + c.id" class="p-2 border-bottom border-2">
                      <select v-if="c.id === 'anio_curso'" v-model="filtros.anio_curso" class="form-select form-select-sm shadow-none text-uppercase text-dark" aria-label="Año">
                        <option value="">TODOS</option>
                        <option v-for="a in aniosLegajos" :key="'fa-' + a" :value="String(a)">{{ a }}</option>
                      </select>
                      <select :aria-label="`Filtrar por ${c.label.toLowerCase()}`" v-else-if="c.opciones" v-model="filtros[c.id]" class="form-select form-select-sm shadow-none text-uppercase text-dark">
                        <option value="">TODOS</option>
                        <option v-for="o in c.opciones" :key="o.valor" :value="o.valor">{{ o.etiqueta }}</option>
                      </select>
                      <input :aria-label="`Filtrar por ${c.label.toLowerCase()}`" v-else-if="c.filtro !== false" v-model="filtros[c.id]" class="form-control form-control-sm shadow-none">
                    </td>
                  </tr>
                </thead>
                <tbody>
                  <tr v-for="l in legajosPaginados" :key="l.id" :class="{ 'fila-baja': l.estado === 'baja' }">
                    <td class="ps-3 text-muted fw-bold font-monospace col-fija col-id">{{ l.id }}</td>
                    <td class="text-center col-fija col-acciones">
                      <div class="d-flex justify-content-center gap-1">
                        <button @click="abrirEditar(l)" class="btn btn-light btn-sm border shadow-sm rounded p-1 text-dark" title="Editar" aria-label="Editar">
                          <i class="bi bi-pencil texto-16px"></i>
                        </button>
                        <button @click="abrirEstado(l)" class="btn btn-light btn-sm border shadow-sm rounded p-1 text-danger" title="Cambiar estado" aria-label="Cambiar estado">
                          <i class="bi bi-arrow-left-right texto-16px"></i>
                        </button>
                        <button @click="abrirHistorial(l)" class="btn btn-light btn-sm border shadow-sm rounded p-1 text-warning" title="Historial" aria-label="Historial">
                          <i class="bi bi-clock-history texto-16px"></i>
                        </button>
                      </div>
                    </td>
                    <td class="text-dark fw-bold text-uppercase col-fija col-apellido"><button type="button" class="boton-nombre" title="Ver ficha" @click="abrirFicha(l)">{{ l.apellido }}</button></td>
                    <td class="text-dark fw-bold text-uppercase col-fija col-nombre">{{ l.nombre }}</td>
                    <td v-for="c in COLUMNAS" :key="c.id" class="text-dark" :class="{ 'text-center': c.centro }">
                      <span v-if="c.id === 'estado'" class="estado-pill" :class="ESTADOS_CURSO[l.estado]?.clase || 'estado-gris'">{{ ESTADOS_CURSO[l.estado]?.etiqueta || l.estado }}</span>
                      <span v-else-if="c.largo" class="d-inline-block text-truncate" style="max-width: 220px; cursor: help;" :title="valorColumna(l, c.id)">{{ valorColumna(l, c.id) }}</span>
                      <template v-else>{{ valorColumna(l, c.id) }}</template>
                    </td>
                  </tr>
                  <tr v-if="!legajosPaginados.length">
                    <td :colspan="COLUMNAS.length + 4" class="text-center py-5 text-muted bg-white border-0">
                      <i class="bi bi-search d-block fs-1 mb-2 opacity-50"></i>
                      <span class="fw-bold">No se encontraron inscriptos.</span>
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>

            <!-- TARJETAS (Móvil) -->
            <div class="d-md-none p-3 bg-light">
              <div v-for="l in legajosPaginados" :key="'m-' + l.id" class="card shadow-sm mb-3 border-light-subtle rounded-3" :class="{ 'border-danger border-2': l.estado === 'baja' }">
                <div class="card-header bg-white border-bottom-0 pb-1 px-3 pt-3 d-flex justify-content-between align-items-start rounded-top-3">
                  <button type="button" class="boton-nombre text-dark fw-bold text-uppercase texto-105" @click="abrirFicha(l)">{{ l.apellido }}, {{ l.nombre }} <i class="bi bi-chevron-right small"></i></button>
                  <span class="estado-pill" :class="ESTADOS_CURSO[l.estado]?.clase || 'estado-gris'">{{ ESTADOS_CURSO[l.estado]?.etiqueta || l.estado }}</span>
                </div>
                <div class="card-body pt-0 px-3 pb-3 small text-dark">
                  <div><strong>DNI:</strong> {{ l.dni }} · <strong>Cel:</strong> {{ l.celular }}</div>
                  <div class="text-truncate"><strong>Email:</strong> {{ l.email }}</div>
                  <div v-if="l.es_jugador === 'SI'"><strong>Juega:</strong> {{ l.club_jugador }} ({{ textoCategorias(l.categorias_jugador) }})</div>
                  <div v-if="l.es_dt === 'SI'"><strong>DT:</strong> {{ textoDtClubes(l.dt_clubes) }}</div>
                  <div class="text-truncate"><strong>Usuario:</strong> {{ l.usuario }}</div>
                  <div v-if="l.motivo_estado" :class="{ 'text-danger': l.estado === 'baja' }"><strong>Motivo:</strong> {{ l.motivo_estado }}</div>
                  <div class="d-flex gap-2 mt-3">
                    <button @click="abrirEditar(l)" class="btn btn-sm btn-outline-secondary flex-fill fw-bold"><i class="bi bi-pencil me-1"></i> Editar</button>
                    <button @click="abrirEstado(l)" class="btn btn-sm btn-outline-danger flex-fill fw-bold">
                      <i class="bi bi-arrow-left-right me-1"></i> Estado
                    </button>
                    <button @click="abrirHistorial(l)" class="btn btn-sm btn-outline-warning flex-fill fw-bold">
                      <i class="bi bi-clock-history me-1"></i> Historial
                    </button>
                  </div>
                </div>
              </div>
              <EstadoVacio v-if="!legajosPaginados.length" :error="errorCarga" @reintentar="cargarDatos" icono="bi-search" titulo="No se encontraron inscriptos" />
            </div>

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
        <FormularioCursoArbitro
          v-model="form"
          :errores="errores"
          :mostrar-errores="intentoGuardar"
          :provincias="provincias"
          :localidades="localidades"
          prefijo="leg-curso"
          :password-obligatoria="false"
          :ayuda-password="form.id ? 'Dejala vacía para mantener la contraseña actual.' : 'Si la dejás vacía, la contraseña inicial es el DNI.'"
          @error="mensaje => notificar({ titulo: 'Error', mensaje, tipo: 'danger' })"
        />
      </form>
      <template #footer="{ cerrar }">
        <button type="button" @click="cerrar" class="btn btn-light rounded-pill px-4 fw-bold border w-100 mb-2 mb-sm-0">CANCELAR</button>
        <button type="submit" form="formLegajoCurso" class="btn btn-danger rounded-pill px-4 fw-bold shadow-sm w-100" :disabled="guardando">
          <span v-if="guardando" class="spinner-border spinner-border-sm me-1"></span>
          {{ guardando ? 'GUARDANDO...' : 'GUARDAR' }}
        </button>
      </template>
    </ModalBase>

    <!-- FICHA DEL ALUMNO (el historial es una de sus pestañas) -->
    <FichaAlumnoCurso :id-alumno="ficha.id" :pestana-inicial="ficha.pestana" @close="ficha = { id: null, pestana: 'resumen' }" />

    <!-- MODAL CAMBIO DE ESTADO -->
    <ModalBase
      :show="mostrarModalEstado"
      :hay-cambios="hayCambiosEstado"
      @close="mostrarModalEstado = false"
      icono="swap_horiz"
      colorIcono="bg-danger-subtle text-danger"
      maxWidth="540px"
    >
      <template #header>
        <span class="fw-bold fs-5">Cambiar estado</span>
      </template>
      <div v-if="legajoEstado" class="text-start">
        <p class="mb-3 text-dark">
          <strong class="text-uppercase">{{ legajoEstado.apellido }}, {{ legajoEstado.nombre }}</strong>
          <span class="text-muted"> · DNI {{ legajoEstado.dni }}</span>
        </p>
        <p class="small mb-3">
          Estado actual:
          <span class="estado-pill" :class="ESTADOS_CURSO[legajoEstado.estado]?.clase || 'estado-gris'">{{ ESTADOS_CURSO[legajoEstado.estado]?.etiqueta || legajoEstado.estado }}</span>
          <span v-if="legajoEstado.motivo_estado" class="text-muted"> · {{ legajoEstado.motivo_estado }}</span>
        </p>
        <label for="nuevo-estado" class="form-label small fw-bold text-dark">Nuevo estado *</label>
        <select id="nuevo-estado" v-model="nuevoEstado" class="form-select mb-3">
          <option v-for="(e, clave) in ESTADOS_CURSO" :key="clave" :value="clave">{{ e.etiqueta }}</option>
        </select>
        <div v-if="nuevoEstado === 'aprobado'" class="alert alert-info small py-2">
          Al pasar a <strong>árbitro aprobado</strong> va a ver en su panel el acceso para completar el registro de árbitros con su email personal.
        </div>
        <div v-if="nuevoEstado === 'reinscripcion'" class="alert alert-info small py-2">
          La reinscripción lo pasa al curso de este año ({{ anioActual }}).
        </div>
        <div v-if="nuevoEstado !== legajoEstado.estado" class="small text-muted mb-2">
          <i class="bi bi-envelope me-1"></i> Se le va a avisar por email a {{ legajoEstado.email }}.
        </div>
        <label for="motivo-estado" class="form-label small fw-bold text-dark">Motivo {{ requiereMotivo ? '*' : '(opcional)' }}</label>
        <textarea id="motivo-estado" v-model.trim="motivoEstado" rows="3" maxlength="500" class="form-control" :class="{ 'is-invalid': intentoEstado && requiereMotivo && motivoEstado.length < 3 }" :placeholder="nuevoEstado === 'baja' ? 'Ej: dejó de asistir, motivos personales...' : nuevoEstado === 'rechazado' ? 'Ej: documentación incompleta, no cumple la edad mínima...' : ''"></textarea>
        <div class="invalid-feedback">Indicá el motivo de la baja.</div>
      </div>
      <template #footer="{ cerrar }">
        <button type="button" @click="cerrar" class="btn btn-light rounded-pill px-4 fw-bold border w-100 mb-2 mb-sm-0">CANCELAR</button>
        <button type="button" @click="confirmarEstado" class="btn btn-danger rounded-pill px-4 fw-bold shadow-sm w-100" :disabled="guardandoEstado">
          <span v-if="guardandoEstado" class="spinner-border spinner-border-sm me-1"></span>
          GUARDAR ESTADO
        </button>
      </template>
    </ModalBase>
  </div>
</template>

<script setup>
import PestanasGrupoCurso from '@/components/panel-admin/curso-arbitros/PestanasGrupoCurso.vue'
import EstadoCargando from '@/components/comunes/EstadoCargando.vue'
import EstadoVacio from '@/components/comunes/EstadoVacio.vue'
import BotonHerramienta from '@/components/comunes/BotonHerramienta.vue'
import { ref, reactive, computed, watch, onMounted, inject } from 'vue'
import BarraPaginacion from '@/components/comunes/BarraPaginacion.vue'
import { usePaginacion } from '@/composables/usePaginacion'
import { useHead } from '@unhead/vue'
import { crearPlanillaExcel, pintarCabeceraExcel, descargarLibroExcel } from '@/composables/useExcelPlanilla'
import { api } from '@/api/api'
import ModalBase from '@/components/ModalBase.vue'
import FichaAlumnoCurso from '@/components/panel-admin/curso-arbitros/ficha/FichaAlumnoCurso.vue'
import { useCambiosSinGuardar } from '@/composables/useCambiosSinGuardar'
import FormularioCursoArbitro from '@/components/FormularioCursoArbitro.vue'
import {
  ESTADOS_CURSO, GENEROS_CURSO, MODALIDADES_CURSO, formularioCursoVacio, formularioDesdeLegajo, validarFormularioCurso, payloadCurso, textoDtClubes,
} from '@/composables/useCursoArbitro'
import { fechaHoraDMA } from '@/utils/fechas'
import { anioActual as anioEnCurso, conAnioActual } from '@/utils/anios'
import { normalizarTexto } from '@/utils/texto'

useHead({ title: 'Legajos del Curso | AAAB' })

const notificar = inject('notificar')
const toast = inject('toast', (m) => notificar(m))

// ─── Columnas (después de ID / Acciones / Apellido / Nombre, que son fijas) ──
const SI_NO = [{ valor: 'SI', etiqueta: 'SÍ' }, { valor: 'NO', etiqueta: 'NO' }]
const COLUMNAS = [
  { id: 'estado', label: 'Estado', centro: true, opciones: Object.entries(ESTADOS_CURSO).map(([valor, e]) => ({ valor, etiqueta: e.etiqueta.toUpperCase() })) },
  { id: 'modalidad_curso', label: 'Curso', centro: true, opciones: Object.entries(MODALIDADES_CURSO).map(([valor, m]) => ({ valor, etiqueta: m.corta.toUpperCase() })) },
  { id: 'anio_curso', label: 'Año', centro: true },
  { id: 'dni', label: 'DNI', centro: true },
  { id: 'usuario', label: 'Usuario' },
  { id: 'genero', label: 'Género', centro: true, opciones: GENEROS_CURSO.map(g => ({ valor: g.valor, etiqueta: g.etiqueta.toUpperCase() })) },
  { id: 'email', label: 'Email' },
  { id: 'celular', label: 'Celular' },
  { id: 'fecha_nacimiento', label: 'F. Nacimiento' },
  { id: 'nombre_provincia', label: 'Provincia' },
  { id: 'nombre_localidad', label: 'Localidad' },
  { id: 'zona', label: 'Zona' },
  { id: 'direccion', label: 'Dirección', largo: true },
  { id: 'telefonocontacto', label: 'Tel. Contacto' },
  { id: 'parentescocontacto', label: 'Parentesco' },
  { id: 'es_jugador', label: 'Jugador', centro: true, opciones: SI_NO },
  { id: 'club_jugador', label: 'Club Jugador' },
  { id: 'categorias_jugador', label: 'Cat. Jugador', largo: true },
  { id: 'es_dt', label: 'DT', centro: true, opciones: SI_NO },
  { id: 'dt_detalle', label: 'Clubes y Cat. DT', largo: true },
  { id: 'motivo_estado', label: 'Motivo Estado', largo: true },
  { id: 'fecha_estado', label: 'F. Estado' },
  { id: 'fecha_registro', label: 'F. Inscripción' },
  { id: 'observaciones', label: 'Observaciones', largo: true },
]
const CAMPOS_EXACTOS = ['estado', 'genero', 'es_jugador', 'es_dt', 'anio_curso', 'modalidad_curso']
const anioActual = new Date().getFullYear()

// ─── Estado ──────────────────────────────────────────────────────
const legajos = ref([])
const provincias = ref([])
const localidades = ref([])
const cargando = ref(false)
const mostrarFiltrosMobile = ref(false)
const paginaActual = ref(1)
const registrosPorPagina = 10

// El año arranca en el año en curso (como el resto de los filtros de año del sistema)
const filtrosVacios = () => ({
  ...Object.fromEntries(['apellido', 'nombre', ...COLUMNAS.map(c => c.id)].map(k => [k, ''])),
  anio_curso: anioEnCurso(),
})
const filtros = reactive(filtrosVacios())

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
const legajosFiltrados = computed(() => {
  const activos = Object.entries(filtros).filter(([, v]) => v !== '' && v !== null)
  return legajos.value.filter(l => activos.every(([campo, valor]) => {
    if (CAMPOS_EXACTOS.includes(campo)) return String(l[campo] ?? '') === String(valor)
    return normalizarTexto(valorColumna(l, campo)).includes(normalizarTexto(valor))
  }))
})

const resumenEstados = computed(() => {
  const r = Object.fromEntries(Object.keys(ESTADOS_CURSO).map(e => [e, 0]))
  for (const l of legajosFiltrados.value) if (r[l.estado] !== undefined) r[l.estado]++
  return r
})

const { totalPaginas, paginados: legajosPaginados } = usePaginacion(legajosFiltrados, registrosPorPagina, paginaActual)

watch(filtros, () => { paginaActual.value = 1 }, { deep: true })
// Al cambiar el año se vuelve a pedir al servidor solo ese año
watch(() => filtros.anio_curso, () => cargarDatos())

const aniosServidor = ref([])
const aniosLegajos = computed(() => conAnioActual(aniosServidor.value))
const requiereMotivo = computed(() => ['baja', 'rechazado'].includes(nuevoEstado.value))


const limpiarFiltros = () => Object.assign(filtros, filtrosVacios())

// ─── Cargas ──────────────────────────────────────────────────────
const errorCarga = ref(false)
const cargarDatos = async () => {
  errorCarga.value = false
  cargando.value = true
  try {
    const [res, resAnios] = await Promise.all([
      api.get({ entity: 'legajos_curso_arbitro', action: 'obtenerLegajosCurso', payload: { anio: filtros.anio_curso || 0 } }),
      api.get({ entity: 'legajos_curso_arbitro', action: 'obtenerAniosLegajosCurso', payload: {} }),
    ])
    if (resAnios?.ok) aniosServidor.value = resAnios.payload || []
    if (!res?.ok) throw new Error(res?.message || 'No se pudieron cargar los legajos')
    legajos.value = res.payload || []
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

const validar = () => validarFormularioCurso(form.value, { passwordObligatoria: false })
watch(form, () => { if (intentoGuardar.value) errores.value = validar() }, { deep: true })

const abrirModalCon = (datos) => {
  form.value = datos
  errores.value = {}
  intentoGuardar.value = false
  mostrarModal.value = true
}
const abrirNuevo = () => abrirModalCon(formularioCursoVacio())
const abrirEditar = (l) => abrirModalCon(formularioDesdeLegajo(l))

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

// ─── Cambio de estado ────────────────────────────────────────────
const mostrarModalEstado = ref(false)
const legajoEstado = ref(null)
const nuevoEstado = ref('regular')
const motivoEstado = ref('')
const intentoEstado = ref(false)
const guardandoEstado = ref(false)
const { hayCambios: hayCambiosEstado } = useCambiosSinGuardar(() => [nuevoEstado.value, motivoEstado.value], mostrarModalEstado)

const abrirEstado = (l) => {
  legajoEstado.value = l
  nuevoEstado.value = l.estado
  motivoEstado.value = l.motivo_estado || ''
  intentoEstado.value = false
  mostrarModalEstado.value = true
}

const confirmarEstado = async () => {
  const l = legajoEstado.value
  if (!l) return
  intentoEstado.value = true
  if (requiereMotivo.value && motivoEstado.value.length < 3) return
  guardandoEstado.value = true
  try {
    const res = await api.post({
      entity: 'legajos_curso_arbitro',
      action: 'cambiarEstadoCurso',
      payload: { id: l.id, estado: nuevoEstado.value, motivo: motivoEstado.value },
    })
    if (!res?.ok) throw new Error(res?.message || 'No se pudo cambiar el estado')
    toast({ titulo: 'Listo', mensaje: `Estado actualizado: ${ESTADOS_CURSO[nuevoEstado.value].etiqueta}.`, tipo: 'success' })
    mostrarModalEstado.value = false
    await cargarDatos()
  } catch (e) {
    notificar({ titulo: 'Error', mensaje: e.message, tipo: 'danger' })
  } finally {
    guardandoEstado.value = false
  }
}

// ─── Ficha del alumno ────────────────────────────────────────────
const ficha = ref({ id: null, pestana: 'resumen' })
const abrirFicha = (l, pestana = 'resumen') => { ficha.value = { id: l.id, pestana } }
const abrirHistorial = (l) => abrirFicha(l, 'historial')

// ─── Excel ───────────────────────────────────────────────────────
const exportarExcel = async () => {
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
  await descargarLibroExcel(libro, 'Legajos_Curso_AAAB.xlsx')
}

onMounted(() => {
  cargarDatos()
  cargarUbicaciones()
})
</script>

<style scoped src="@/assets/css/panel-admin-curso.css"></style>
<style scoped src="@/assets/css/acordeon-curso.css"></style>
<style scoped>
.col-acciones { left: 60px; min-width: 120px; }
.col-apellido { left: 180px; min-width: 150px; }
.col-nombre { left: 330px; min-width: 150px; }
.col-nombre::after { content: ''; position: absolute; top: 0; right: 0; bottom: 0; width: 1px; background: linear-gradient(to right, rgba(0,0,0,0.1), transparent); }

/* Nombre del alumno: abre su ficha */
.boton-nombre { background: none; border: none; padding: 0; color: inherit; font: inherit; text-transform: inherit; text-align: left; cursor: pointer; }
.boton-nombre:hover { text-decoration: underline; }
.fila-baja td, .tabla-fija tbody .fila-baja .col-fija { background-color: var(--o-rojo-fondo, #fef2f2) !important; }
</style>
