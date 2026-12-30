<template>
  <div class="full-screen-wrapper px-3 px-md-4">
    <div class="admin-panel animate__animated animate__fadeIn">

      <div class="card shadow border-0 w-100 mx-auto bg-white mb-4 radio-12 overflow-hidden">

        <div class="card-header bg-white py-3 d-flex flex-column flex-md-row justify-content-between align-items-md-center border-bottom gap-3">
          <p class="seccion-descripcion">Quién puede dirigir cada fecha · Total: {{ arbitrosFiltrados.length }} árbitros<template v-if="semanaDesignados"> · Designados de la semana {{ semanaDesignados }}</template></p>

          <div class="d-flex flex-wrap gap-2 align-items-center justify-content-center mt-2 mt-md-0">
            <BotonHerramienta tipo="limpiar" :disabled="!hayFiltros" @click="limpiarFiltros" />

            <BotonHerramienta tipo="limpiar" texto="Limpiar tildes" icono="bi-square" class="d-none d-md-inline-flex" @click="solicitarLimpiarChecks" />

            <!-- Botón Recargar -->
            <BotonHerramienta tipo="actualizar" :cargando="cargando" @click="cargarDatos" />

            <BotonDescargar :accion="exportarExcel" />
          </div>
        </div>

        <div class="card-body p-3 bg-white">
          <AvisoReintentar v-if="avisoIncompleto && !cargando" :mensaje="avisoIncompleto" class="mb-3" @reintentar="cargarDatos" />

          <!-- SPINNER DE CARGA -->
          <EstadoCargando v-if="cargando" texto="Cargando árbitros" />

          <template v-else>
          <div class="barra-filtros mb-3">
              <input v-model="filtros.busqueda" type="search" class="form-control campo-filtro shadow-none" placeholder="Buscar por nombre, grupo, zona o club" aria-label="Buscar por nombre, grupo, zona o club">
              <select v-model="filtros.grupo" class="form-select campo-filtro shadow-none" aria-label="Filtrar por grupo">
                <option value="">Todos los grupos</option>
                <option v-for="g in opcionesGrupo" :key="g" :value="g">{{ g }}</option>
              </select>
              <BotonHerramienta tipo="filtros" texto="Más filtros" :cantidad="filtrosActivos" :solo-icono-en-celular="false" :aria-expanded="mostrarFiltros" @click="mostrarFiltros = !mostrarFiltros" />
            </div>

            <CajaFiltros v-if="mostrarFiltros" v-model:filtros="filtros" :secciones="seccionesFiltros" prefijo="filtro-disponibilidad" class="mb-3" />

            <PestanasSeccion v-model="filtros.licencia" :pestanas="pestanas" class="mb-3" />

            <div class="d-none d-md-block table-responsive border rounded shadow-sm tabla-container">
            <table class="table table-hover align-middle mb-0 text-nowrap tabla-fija texto-075">
              <thead class="table-light">
                <tr>
                  <th class="py-3 text-uppercase text-muted col-fija col-apellido">Apellido</th>
                  <th class="py-3 text-uppercase text-muted col-fija col-nombre">Nombre</th>
                  <th class="py-3 text-center text-uppercase text-muted col-fija col-sab">SÁB</th>
                  <th class="py-3 text-center text-uppercase text-muted col-fija col-dom">DOM</th>
                  <th class="py-3 text-center text-uppercase text-muted col-fija col-licencia">Licencia / Sanción</th>
                  <th class="py-3 text-center text-uppercase text-muted">WS</th>
                  <th class="py-3 text-center text-uppercase text-muted">Activo</th>
                  <th class="py-3 text-center text-uppercase text-muted">Apto</th>
                  <th class="py-3 text-center text-uppercase text-muted">Grupo</th>
                  <th class="py-3 text-center text-uppercase text-muted">Sub</th>
                  <th class="py-3 text-center text-uppercase text-muted">Zona</th>
                  <th class="py-3 text-center text-uppercase text-muted">Movilidad</th>
                  <th class="py-3 text-center text-uppercase text-muted">Sab</th>
                  <th class="py-3 text-uppercase text-muted">Desde</th>
                  <th class="py-3 text-uppercase text-muted">Hasta</th>
                  <th class="py-3 text-center text-uppercase text-muted">Dom</th>
                  <th class="py-3 text-uppercase text-muted">Desde</th>
                  <th class="py-3 text-uppercase text-muted">Hasta</th>
                  <th class="py-3 text-center text-uppercase text-muted">Juega</th>
                  <th class="py-3 text-center text-uppercase text-muted">Club</th>
                  <th class="py-3 text-center text-uppercase text-muted">Cat</th>
                  <th class="py-3 text-center text-uppercase text-muted">Familiares / DT</th>
                  <th class="py-3 text-center text-uppercase text-muted">Detalle Familiares / DT</th>
                  <th class="py-3 text-center text-uppercase text-muted">Observaciones</th>
                </tr>
              </thead>
              <tbody>
                <tr v-for="a in arbitrosPaginados" :key="a.id" :class="obtenerClaseFila(a)">
                  <td class="text-dark fw-bold text-uppercase col-fija col-apellido">{{ a.apellido }}</td>
                  <td class="text-dark fw-bold text-uppercase col-fija col-nombre">{{ a.nombre }}</td>
                  <td class="text-center col-fija col-sab">
                    <input type="checkbox" :checked="estaDesignado(a.id, 'S')" :disabled="a.disponibilidad_sabado === 'NO' || partidosDe(a.id, 'S') > 0" :title="tituloTilde(a.id, 'S')" @change="toggleDesignacion(a.id, 'S')" class="form-check-input cursor-pointer" style="transform: scale(1.3);">
                  </td>
                  <td class="text-center col-fija col-dom">
                    <input type="checkbox" :checked="estaDesignado(a.id, 'D')" :disabled="a.disponibilidad_domingo === 'NO' || partidosDe(a.id, 'D') > 0" :title="tituloTilde(a.id, 'D')" @change="toggleDesignacion(a.id, 'D')" class="form-check-input cursor-pointer" style="transform: scale(1.3);">
                  </td>
                  <td class="text-center text-dark col-fija col-licencia texto-07" style="white-space: nowrap;">{{ obtenerTextoLicencia(a) }}</td>
                  <td class="text-center">
                    <button v-if="a.celular" @click="abrirWhatsApp(a.celular)" class="btn btn-success btn-sm p-1" title="Enviar WhatsApp">
                      <i class="bi bi-whatsapp texto-14px"></i>
                    </button>
                    <span v-else class="text-muted">-</span>
                  </td>
                  <td class="text-center">
                    <i v-if="a.es_activo" class="bi bi-check-circle text-success texto-18px" title="Activo"></i>
                    <i v-else class="bi bi-x-circle text-danger texto-18px" title="Inactivo"></i>
                  </td>
                  <td class="text-center">
                    <i v-if="a.apto_medico" class="bi bi-check-circle text-success texto-18px" title="Apto Físico"></i>
                    <i v-else class="bi bi-x-circle text-danger texto-18px" title="No Apto Físico"></i>
                  </td>
                  <td class="text-center text-dark">{{ a.grupo }}</td>
                  <td class="text-center text-dark">{{ a.subgrupo }}</td>
                  <td class="text-dark">{{ a.zona }}</td>
                  <td class="text-dark">{{ a.movilidad }}</td>
                  <td class="text-center text-dark">{{ a.disponibilidad_sabado }}</td>
                  <td class="text-dark">{{ a.disponibilidad_sabado_desde }}</td>
                  <td class="text-dark">{{ a.disponibilidad_sabado_hasta }}</td>
                  <td class="text-center text-dark">{{ a.disponibilidad_domingo }}</td>
                  <td class="text-dark">{{ a.disponibilidad_domingo_desde }}</td>
                  <td class="text-dark">{{ a.disponibilidad_domingo_hasta }}</td>
                  <td class="text-center text-dark">{{ a.juega_handball }}</td>
                  <td class="text-dark">{{ a.donde_juega }}</td>
                  <td class="text-dark">{{ a.categoria_handball }}</td>
                  <td class="text-center text-dark">{{ a.tiene_familiares }}</td>
                  <td class="text-dark">
                    <span class="d-inline-block text-truncate" style="max-width: 260px; cursor: help;" :title="a.familiares_texto">{{ a.familiares_texto || '-' }}</span>
                  </td>

                  <td class="text-dark position-relative">
                    <span class="d-inline-block text-truncate observacion-texto" style="max-width: 300px;">
                      {{ a.observaciones || '-' }}
                    </span>
                    <div v-if="a.observaciones" class="observacion-tooltip">{{ a.observaciones }}</div>
                  </td>
                </tr>

                <tr v-if="arbitrosPaginados.length === 0">
                  <td colspan="24" class="border-0 bg-white"><EstadoVacio icono="bi-search" titulo="No se encontraron registros" /></td>
                </tr>
              </tbody>
            </table>
          </div>

          <div class="d-md-none">
            <div v-for="a in arbitrosPaginados" :key="'mob-'+a.id" class="card shadow-sm mb-3 rounded-3 border-light-subtle" :class="obtenerClaseFila(a)">

              <div class="card-header bg-white border-bottom-0 pb-1 px-3 pt-3 d-flex justify-content-between align-items-start rounded-top-3">
                <div class="text-dark fw-bold text-uppercase d-flex align-items-center gap-2 texto-105">
                  <span class="status-dot" :class="a.es_activo == 1 ? 'bg-success' : 'bg-danger'"></span>
                  {{ a.apellido }}, {{ a.nombre }}
                </div>
                <div class="small text-muted fw-bold font-monospace">#{{ a.id }}</div>
              </div>

              <div class="card-body pt-0 px-3 pb-3">
                <div class="d-flex justify-content-between align-items-center mb-3 text-dark">
                  <span class="small"><strong>Gr:</strong> {{ a.grupo || '-' }}<template v-if="a.subgrupo">/{{ a.subgrupo }}</template></span>
                  <span class="small"><strong>Zona:</strong> {{ a.zona || '-' }}</span>
                </div>

                <div v-if="obtenerTextoLicencia(a) !== '-'" class="alert py-2 px-3 small fw-bold mb-3 d-flex align-items-center gap-2"
                     :class="((Number(a.tiene_aprobada) > 0) || (Number(a.licencia_indeterminada) > 0) || a.sancion_vigente) ? 'alert-danger border-danger-subtle text-danger' : 'alert-warning border-warning-subtle text-warning-emphasis'">
                     <i class="bi bi-exclamation-triangle-fill fs-5"></i>
                     <span class="text-break text-wrap" style="line-height: 1.3;">{{ obtenerTextoLicencia(a) }}</span>
                </div>

                <div class="bg-white p-2 rounded border small mb-3 border-light-subtle d-flex justify-content-between align-items-center">
                  <span class="text-dark d-flex align-items-center gap-1">
                    <strong>Apto: </strong>
                    <i v-if="a.apto_medico" class="bi bi-check-circle text-success texto-16px"></i>
                    <i v-else class="bi bi-x-circle text-danger texto-16px"></i>
                  </span>
                  <span class="text-dark"><strong>Juega:</strong> {{ a.juega_handball }}</span>
                </div>

                <div class="mb-3 text-dark small bg-white p-2 rounded border border-light-subtle">
                  <p class="mb-1"><strong>Sáb:</strong> {{ a.disponibilidad_sabado }} <span v-if="a.disponibilidad_sabado === 'SI' || a.disponibilidad_sabado === 'OTROS'">({{ a.disponibilidad_sabado_desde }}-{{ a.disponibilidad_sabado_hasta }})</span></p>
                  <p class="m-0"><strong>Dom:</strong> {{ a.disponibilidad_domingo }} <span v-if="a.disponibilidad_domingo === 'SI' || a.disponibilidad_domingo === 'OTROS'">({{ a.disponibilidad_domingo_desde }}-{{ a.disponibilidad_domingo_hasta }})</span></p>
                </div>

                <div class="d-flex gap-2 mt-3 pt-3 border-top border-secondary-subtle">
                  <div class="flex-grow-1 bg-white p-2 rounded border shadow-sm d-flex flex-column align-items-center justify-content-center">
                    <label class="small fw-bold text-dark mb-2" :for="'sab-'+a.id">Designar SÁB</label>
                    <div class="form-check form-switch m-0">
                      <input class="form-check-input shadow-none cursor-pointer" type="checkbox" role="switch" :id="'sab-'+a.id" :checked="estaDesignado(a.id, 'S')" :disabled="a.disponibilidad_sabado === 'NO' || partidosDe(a.id, 'S') > 0" :title="tituloTilde(a.id, 'S')" @change="toggleDesignacion(a.id, 'S')" style="transform: scale(1.3);">
                    </div>
                  </div>
                  <div class="flex-grow-1 bg-white p-2 rounded border shadow-sm d-flex flex-column align-items-center justify-content-center">
                    <label class="small fw-bold text-dark mb-2" :for="'dom-'+a.id">Designar DOM</label>
                    <div class="form-check form-switch m-0">
                      <input class="form-check-input shadow-none cursor-pointer" type="checkbox" role="switch" :id="'dom-'+a.id" :checked="estaDesignado(a.id, 'D')" :disabled="a.disponibilidad_domingo === 'NO' || partidosDe(a.id, 'D') > 0" :title="tituloTilde(a.id, 'D')" @change="toggleDesignacion(a.id, 'D')" style="transform: scale(1.3);">
                    </div>
                  </div>
                </div>

                <button v-if="a.celular" @click="abrirWhatsApp(a.celular)" class="btn btn-sm w-100 fw-bold shadow-sm mt-3 text-white d-flex align-items-center justify-content-center gap-2" style="background: #25d366;">
                  <i class="bi bi-whatsapp fs-6"></i> WhatsApp
                </button>
              </div>
            </div>

            <EstadoVacio v-if="arbitrosPaginados.length === 0" :error="errorCarga" @reintentar="cargarDatos" icono="bi-search" titulo="No se encontraron registros" />
          </div>

          <BarraPaginacion v-model="paginaActual" :total="totalPaginas" class="mt-4 mb-3" />
          </template>

        </div>
      </div>
    </div>

  </div>
</template>


<script setup>
import { hayFiltrosPuestos, pestanasPorEstado } from '@/utils/filtros'
import EstadoCargando from '@/components/comunes/EstadoCargando.vue'
import AvisoReintentar from '@/components/comunes/AvisoReintentar.vue'
import EstadoVacio from '@/components/comunes/EstadoVacio.vue'
import BotonDescargar from '@/components/comunes/BotonDescargar.vue'
import { descargarLibro } from '@/composables/useExcelPlanilla'
import BotonHerramienta from '@/components/comunes/BotonHerramienta.vue'
import { ref, onMounted, computed, reactive, watch, inject } from 'vue'
import BarraPaginacion from '@/components/comunes/BarraPaginacion.vue'
import CajaFiltros from '@/components/comunes/CajaFiltros.vue'
import PestanasSeccion from '@/components/comunes/PestanasSeccion.vue'
import { usePaginacion } from '@/composables/usePaginacion'
import { fechaArg } from '@/utils/fechas'
import { abrirWhatsApp } from '@/utils/whatsapp'
import { coincideEnTexto, normalizarTexto } from '@/utils/texto'
import { cargarExcelJS } from '@/utils/librerias'
import { api, listaDe } from '@/api/api'
import { useHead } from '@unhead/vue'
import { textoFamiliares } from '@/composables/useFamiliares'

useHead({
  title: 'Designaciones de Árbitros| AAAB',
  meta: [
    { name: 'description', content: 'Administra y controla las designaciones de árbitros para los partidos del fin de semana.' },
    { property: 'og:title', content: 'Designaciones de Árbitros | AAAB' },
    { property: 'og:description', content: 'Administra y controla las designaciones de árbitros para los partidos del fin de semana.' },
    { property: 'og:image', content: 'https://arbitroshandball.com.ar/logo.png' },
    { property: 'og:type', content: 'website' }
  ],
})

const notificar = inject('notificar')
const toast = inject('toast')

const arbitros = ref([])
const cargando = ref(false)
const mostrarFiltros = ref(false)

const filtros = reactive({
  busqueda: '', licencia: '', es_activo: '',
  apto_medico: '',
  grupo: '', subgrupo: '', zona: '', movilidad: '',
  disponibilidad_sabado: '', disponibilidad_domingo: '',
  juega_handball: '', donde_juega: '', categoria_handball: '', observaciones: '',
  tiene_familiares: '', familiares_texto: '',
  designado_sabado: '',
  designado_domingo: '',
})

// Grupos reales (misma fuente que GruposAdmin). Las opciones de filtro
// se derivan de aca para no hardcodear cada grupo/subgrupo.
const grupos = ref([])

const opcionesGrupo = computed(() => {
  const vistos = []
  for (const g of grupos.value) {
    const nombre = String(g.nombre || '').trim()
    if (nombre && !vistos.includes(nombre)) vistos.push(nombre)
  }
  return vistos.sort((a, b) => a.localeCompare(b, 'es'))
})

const opcionesSubgrupo = computed(() => {
  const vistos = []
  for (const g of grupos.value) {
    const sub = String(g.subgrupo || '').trim()
    if (sub && !vistos.includes(sub)) vistos.push(sub)
  }
  return vistos.sort((a, b) => a.localeCompare(b, 'es'))
})

// "Más filtros": lo que no está a la vista
const SI_NO = [{ valor: 'SI', texto: 'Sí' }, { valor: 'NO', texto: 'No' }]
const UNO_CERO = [{ valor: '1', texto: 'Sí' }, { valor: '0', texto: 'No' }]
const DISPONIBILIDAD = [{ valor: 'FT', texto: 'Todo el día (FT)' }, { valor: 'OTROS', texto: 'Con horario (Otros)' }, { valor: 'NO', texto: 'No' }]
const seccionesFiltros = computed(() => [
  { titulo: 'Designación y disponibilidad', campos: [
    { campo: 'designado_sabado', etiqueta: 'Designado sáb.', opciones: UNO_CERO },
    { campo: 'designado_domingo', etiqueta: 'Designado dom.', opciones: UNO_CERO },
    { campo: 'disponibilidad_sabado', etiqueta: 'Disponible sáb.', opciones: DISPONIBILIDAD },
    { campo: 'disponibilidad_domingo', etiqueta: 'Disponible dom.', opciones: DISPONIBILIDAD },
    { campo: 'es_activo', etiqueta: 'Activo', opciones: UNO_CERO },
    { campo: 'apto_medico', etiqueta: 'Apto médico', opciones: UNO_CERO }
  ] },
  { titulo: 'Datos', campos: [
    { campo: 'subgrupo', etiqueta: 'Subgrupo', opciones: opcionesSubgrupo.value.map(s => ({ valor: s, texto: s })) },
    { campo: 'zona', etiqueta: 'Zona' },
    { campo: 'movilidad', etiqueta: 'Movilidad' },
    { campo: 'observaciones', etiqueta: 'Observaciones' }
  ] },
  { titulo: 'Vínculos', campos: [
    { campo: 'juega_handball', etiqueta: 'Juega', opciones: SI_NO },
    { campo: 'donde_juega', etiqueta: 'Club' },
    { campo: 'categoria_handball', etiqueta: 'Categoría' },
    { campo: 'tiene_familiares', etiqueta: 'Familiares / DT', opciones: SI_NO },
    { campo: 'familiares_texto', etiqueta: 'Detalle familiares / DT' }
  ] }
])
const filtrosActivos = computed(() => seccionesFiltros.value.flatMap(s => s.campos).filter(c => filtros[c.campo]).length)

const obtenerGrupos = async () => {
  try {
    const { payload } = await api.getCacheado({ entity: 'grupos', action: 'obtenerGrupos' })
    grupos.value = Array.isArray(payload) ? payload : []
  } catch (error) {
    console.error('Error al obtener grupos:', error)
  }
}





const designadosSabado = ref(new Set())
const designadosDomingo = ref(new Set())

const paginaActual = ref(1)
const registrosPorPagina = 8

const errorCarga = ref(false)
const avisoIncompleto = ref('') // faltan las sanciones o los tildes, el resto se cargó
const cargarDatos = async () => {
  errorCarga.value = false
  avisoIncompleto.value = ''
  cargando.value = true
  try {
    const [resArbitros, resFamiliares] = await Promise.all([
      api.get({ entity: "arbitros", action: "getArbitros" }),
      // Familiares / DT: endpoint aparte, solo para roles de administración
      api.get({ entity: "familiares", action: "obtenerFamiliaresTodos", payload: {} }).catch(() => null),
    ])
    if (!resArbitros?.ok) errorCarga.value = true
    const payload = resArbitros?.payload || []
    const familiaresPorArbitro = {}
    if (resFamiliares?.ok) {
      for (const f of resFamiliares.payload || []) familiaresPorArbitro[f.idArbitro] = f.familiares
    }

    let sancionesPayload = []
    try {
      const resSanciones = await api.get({ entity: "sanciones", action: "obtenerEstadoSanciones" })
      sancionesPayload = listaDe(resSanciones)
      if (!resSanciones?.ok) avisoIncompleto.value = 'No se pudieron cargar las sanciones: puede haber sancionados que figuren como disponibles.'
    } catch(e) {
      console.error("Error al cargar sanciones:", e)
    }

    const sancionesMap = {}
    sancionesPayload.forEach(s => {
      if (s.estado_dinamico === 1 || s.estado_dinamico === 3) {
        if (!sancionesMap[s.id_arbitro]) {
          sancionesMap[s.id_arbitro] = s
        } else {
          if (s.estado_dinamico === 1 && sancionesMap[s.id_arbitro].estado_dinamico === 3) {
            sancionesMap[s.id_arbitro] = s
          }
        }
      }
    })

    arbitros.value = payload
      ? payload.map(a => {
          const sancion = sancionesMap[a.id]
          return {
            ...a,
            apto_medico: a.apto_medico == 1,
            sancion_vigente: sancion && sancion.estado_dinamico === 1,
            sancion_proceso: sancion && sancion.estado_dinamico === 3,
            sancion_hasta: sancion ? sancion.hasta_formateada : null,
            sancion_indefinida: sancion ? sancion.es_indefinido == 1 : false,
            tiene_familiares: (familiaresPorArbitro[a.id] || []).length ? 'SI' : 'NO',
            familiares_texto: textoFamiliares(familiaresPorArbitro[a.id] || []),
          }
        })
      : []

    await cargarDesignadosSemana()
    const resChecks = await api.get({
      entity: 'designaciones',
      action: 'obtener_tildes',
    })
    if (!resChecks?.ok) avisoIncompleto.value = [avisoIncompleto.value, 'No se pudieron cargar los tildes puestos a mano.'].filter(Boolean).join(' ')
    const listaTildes = resChecks?.payload

    if (listaTildes && Array.isArray(listaTildes)) {
      designadosSabado.value.clear()
      designadosDomingo.value.clear()

      listaTildes.forEach(item => {
        if (item.dia === 'S') designadosSabado.value.add(item.idarbitro)
        if (item.dia === 'D') designadosDomingo.value.add(item.idarbitro)
      })
    }
  } catch (err) {
    console.error("Error al cargar datos:", err)
    errorCarga.value = true
  } finally {
    cargando.value = false
  }
}

// Designados en los partidos cargados de esta semana (cualquier función): quedan tildados solos.
// Los tildes a mano sirven para reservar a alguien antes de cargarle el partido
const partidosSemana = ref({}) // { 'S|idArbitro': cantidad }
const semanaDesignados = ref('')
const cargarDesignadosSemana = async () => {
  const res = await api.get({ entity: 'designaciones', action: 'obtenerDesignadosSemana', payload: {} })
  if (!res?.ok) {
    toast({ titulo: 'Atención', mensaje: 'No se pudieron leer los designados de la semana: solo se ven los tildes a mano.', tipo: 'warning' })
    return
  }
  semanaDesignados.value = res.payload.semana
  partidosSemana.value = Object.fromEntries(res.payload.designados.map(d => [`${d.dia}|${d.idArbitro}`, d.cantidad]))
}
const partidosDe = (id, dia) => partidosSemana.value[`${dia}|${id}`] || 0
const estaDesignado = (id, dia) => partidosDe(id, dia) > 0 || (dia === 'S' ? designadosSabado.value : designadosDomingo.value).has(id)
const tituloTilde = (id, dia) => {
  const cantidad = partidosDe(id, dia)
  return cantidad ? `Designado en ${cantidad} ${cantidad === 1 ? 'partido' : 'partidos'} ese día` : 'Tildar a mano'
}

const toggleDesignacion = async (id, dia) => {
  const set = dia === 'S' ? designadosSabado.value : designadosDomingo.value
  const nuevoValor = !set.has(id)

  if (nuevoValor) set.add(id); else set.delete(id)

  try {
    const res = await api.post({
      entity: 'designaciones',
      action: 'actualizar_tilde',
      payload: { id_arbitro: id, dia: dia, checked: nuevoValor }
    })
    if (!res?.ok) throw new Error(res?.message)
  } catch (err) {
    console.error("Error al guardar tilde:", err)
    if (nuevoValor) set.delete(id); else set.add(id)
    toast({ titulo: 'Error', mensaje: 'No se pudo guardar la designación.', tipo: 'danger' })
  }
}

const solicitarLimpiarChecks = () => {
  notificar({
    titulo: 'Limpiar Designaciones',
    mensaje: 'Se limpian los tildes puestos a mano. Los de quienes ya tienen partido esta semana quedan. Esta acción no se puede deshacer.',
    tipo: 'warning',
    alConfirmar: () => limpiarChecks()
  })
}

const limpiarChecks = async () => {
  try {
    const res = await api.post({
      entity: 'designaciones',
      action: 'limpiarTildesDesignaciones',
      payload: {}
    })

    if (res.ok || res.success) {
      designadosSabado.value.clear()
      designadosDomingo.value.clear()
      toast({ titulo: 'Éxito', mensaje: 'Se limpiaron los tildes puestos a mano.', tipo: 'success' })
    } else {
      throw new Error("Error del servidor")
    }
  } catch (err) {
    console.error("Error al limpiar tildes en BE:", err)
    toast({ titulo: 'Error', mensaje: 'Hubo un problema al limpiar las designaciones.', tipo: 'danger' })
  }
}

const obtenerClaseFila = (a) => {
  const tieneAprobada = Number(a.tiene_aprobada) > 0 || Number(a.licencia_indeterminada) > 0
  const tieneRechazada = Number(a.tiene_rechazada) > 0
  const tienePendiente = Number(a.tiene_pendiente) > 0
  const esInactivo = a.es_activo == 0

  const tildadoSabado = estaDesignado(a.id, 'S')
  const tildadoDomingo = estaDesignado(a.id, 'D')

  if ((tildadoSabado && tildadoDomingo) || esInactivo || tieneAprobada || a.sancion_vigente) {
    return 'fila-roja'
  }

  if (tieneRechazada || tienePendiente || a.sancion_proceso) return 'fila-amarilla'

  if (tildadoSabado || tildadoDomingo) return 'fila-des'
  return ''
}

const hayFiltros = computed(() => hayFiltrosPuestos(filtros))
const limpiarFiltros = () => Object.keys(filtros).forEach(k => filtros[k] = '')

const mostrarFechaArg = (fecha) => fechaArg(fecha)


const obtenerTextoLicencia = (a) => {
  let textos = []

  const formatearVariasFechas = (cadenaFechas) => {
    if (!cadenaFechas) return ''
    return cadenaFechas
      .split(',')
      .map(f => f.trim())
      .sort((fechaA, fechaB) => new Date(fechaA.split(' al ')[0]) - new Date(fechaB.split(' al ')[0]))
      .map(f => f.split(' al ').map(x => mostrarFechaArg(x.trim())).join(' al '))
      .join(', ')
  }

  if (a.sancion_vigente) {
    const textoHasta = a.sancion_indefinida ? 'Indefinida' : a.sancion_hasta
    textos.push(`SANCIONADO (Hasta: ${textoHasta || '-'})`)
  } else if (a.sancion_proceso) {
    textos.push(`SANC. EN PROCESO`)
  }

  if (Number(a.licencia_indeterminada) > 0) {
    textos.push('APR: Tiempo indeterminado')
  }
  if (Number(a.tiene_aprobada) > 0 && a.fecha_licencia_aprobada) {
    textos.push(`APR: ${formatearVariasFechas(a.fecha_licencia_aprobada)}`)
  }
  if (Number(a.tiene_pendiente) > 0 && a.fecha_licencia_pendiente) {
    textos.push(`PEN: ${formatearVariasFechas(a.fecha_licencia_pendiente)}`)
  }
  if (Number(a.tiene_rechazada) > 0 && a.fecha_licencia_rechazada) {
    textos.push(`REC: ${formatearVariasFechas(a.fecha_licencia_rechazada)}`)
  }

  return textos.length > 0 ? textos.join(' | ') : '-'
}


// Pestañas: licencia o sanción en la semana elegida
const LICENCIAS = [
  { clave: 'sin_licencia', etiqueta: 'Sin licencia' },
  { clave: 'aprobada', etiqueta: 'Aprobada' },
  { clave: 'indeterminada', etiqueta: 'Indeterminada', soloSiHay: true },
  { clave: 'pendiente', etiqueta: 'Pendiente' },
  { clave: 'rechazada', etiqueta: 'Rechazada', soloSiHay: true },
  { clave: 'sancion_vigente', etiqueta: 'Sanción vigente', soloSiHay: true },
  { clave: 'sancion_proceso', etiqueta: 'Sanción en proceso', soloSiHay: true }
]
const tiene = (cantidad) => Number(cantidad || 0) > 0
const enLicencia = (a, clave) => ({
  aprobada: tiene(a.tiene_aprobada),
  indeterminada: tiene(a.licencia_indeterminada),
  rechazada: tiene(a.tiene_rechazada),
  pendiente: tiene(a.tiene_pendiente),
  sancion_vigente: a.sancion_vigente === true,
  sancion_proceso: a.sancion_proceso === true,
  sin_licencia: ![a.tiene_aprobada, a.tiene_rechazada, a.tiene_pendiente, a.licencia_indeterminada].some(tiene)
}[clave])

const APARTE = ['busqueda', 'licencia', 'apto_medico', 'designado_sabado', 'designado_domingo']
const EXACTOS = ['grupo', 'subgrupo', 'tiene_familiares', 'juega_handball', 'disponibilidad_sabado', 'disponibilidad_domingo']
const arbitrosBuscados = computed(() => {
  const filtrados = arbitros.value.filter(a => {
    if (!coincideEnTexto([a.apellido, a.nombre, a.grupo, a.subgrupo, a.zona, a.donde_juega], filtros.busqueda)) return false
    const cumpleTexto = Object.keys(filtros).every(key => {
      if (!filtros[key] || APARTE.includes(key)) return true
      if (key === 'es_activo') return String(a[key]) === filtros[key]
      // Los que se eligen de una lista: comparación exacta
      if (EXACTOS.includes(key)) return normalizarTexto(a[key]) === normalizarTexto(filtros[key])
      return normalizarTexto(a[key]).includes(normalizarTexto(filtros[key]))
    })

    let cumpleApto = true
    if (filtros.apto_medico !== '') {
      const valorFiltro = filtros.apto_medico === '1'
      cumpleApto = a.apto_medico === valorFiltro
    }

    let cumpleDesignadoSab = true
    if (filtros.designado_sabado !== '') {
      cumpleDesignadoSab = (filtros.designado_sabado === '1') === estaDesignado(a.id, 'S')
    }

    let cumpleDesignadoDom = true
    if (filtros.designado_domingo !== '') {
      cumpleDesignadoDom = (filtros.designado_domingo === '1') === estaDesignado(a.id, 'D')
    }

    return cumpleTexto && cumpleApto && cumpleDesignadoSab && cumpleDesignadoDom
  })

  return filtrados.sort((a, b) => {
    const compApellido = (a.apellido || '').localeCompare(b.apellido || '')
    if (compApellido === 0) return (a.nombre || '').localeCompare(b.nombre || '')
    return compApellido
  })
})

const pestanas = computed(() => pestanasPorEstado(LICENCIAS, arbitrosBuscados.value, enLicencia, filtros.licencia, 'Todos'))
const arbitrosFiltrados = computed(() => arbitrosBuscados.value.filter(a => !filtros.licencia || enLicencia(a, filtros.licencia)))

const { totalPaginas, paginados: arbitrosPaginados } = usePaginacion(arbitrosFiltrados, registrosPorPagina, paginaActual)


watch(filtros, () => { paginaActual.value = 1 }, { deep: true })



const exportarExcel = async (formato) => {
  const datos = arbitrosFiltrados.value.map(a => ({
    APELLIDO: a.apellido,
    NOMBRE: a.nombre,
    CELULAR: a.celular,
    SAB_DESIGNADO: estaDesignado(a.id, 'S') ? 'SI' : 'NO',
    DOM_DESIGNADO: estaDesignado(a.id, 'D') ? 'SI' : 'NO',
    LICENCIA_O_SANCION: obtenerTextoLicencia(a),
    ACTIVO: a.es_activo == 1 ? 'SI' : 'NO',
    ZONA: a.zona,
    MOVILIDAD: a.movilidad,
    SAB_DISP: a.disponibilidad_sabado,
    SAB_HORA: `${a.disponibilidad_sabado_desde} a ${a.disponibilidad_sabado_hasta}`,
    DOM_DISP: a.disponibilidad_domingo,
    DOM_HORA: `${a.disponibilidad_domingo_desde} a ${a.disponibilidad_domingo_hasta}`,
    JUEGA: a.juega_handball,
    CLUB: a.donde_juega,
    CATEGORIA: a.categoria_handball,
    FAMILIARES_DT: a.tiene_familiares,
    DETALLE_FAMILIARES_DT: a.familiares_texto,
    OBS: a.observaciones
  }))

  const wb = new (await cargarExcelJS()).Workbook()
  const ws = wb.addWorksheet('Designaciones')

  // Definir columnas a partir de las claves del primer objeto
  const claves = Object.keys(datos[0] || {})
  ws.columns = claves.map(clave => ({
    header: clave,
    key: clave,
    width: 18
  }))

  // Agregar filas
  datos.forEach(fila => ws.addRow(fila))

  // Header en negrita
  ws.getRow(1).font = { bold: true }

  // Generar y descargar
  await descargarLibro(wb, 'Planilla_Designaciones_AAAB.xlsx', formato)
}

onMounted(() => {
  cargarDatos()
  obtenerGrupos()
})
</script>


<style scoped>
/* ====================================================
   ESTILOS GENERALES
   ==================================================== */

/* ====================================================
   TABLA CON COLUMNAS FIJAS
   ==================================================== */
.tabla-container {
  overflow-x: auto;
  max-height: 75vh;
}

/* Base de columnas fijas */
.col-fija {
  position: sticky;
  background-color: inherit;
}

/* THEAD: Cabecera por encima de todo (z-index: 12) para tapar datos al scrollear hacia abajo */
.tabla-fija thead .col-fija {
  background-color: var(--o-superficie, #f8f9fa) !important;
  z-index: 12 !important;
}

/* TBODY: Datos por debajo de la cabecera (z-index: 10) */
.tabla-fija tbody .col-fija {
  background-color: var(--o-tarjeta, #ffffff);
  z-index: 10 !important;
}

/* Respetamos el color si la fila está coloreada dinámicamente */
.tabla-fija tbody tr.fila-roja .col-fija { background-color: var(--o-rojo-fuerte, #fca5a5) !important; }
.tabla-fija tbody tr.fila-amarilla .col-fija { background-color: var(--o-ambar-fondo, #fef08a) !important; }
.tabla-fija tbody tr.fila-des .col-fija { background-color: var(--o-verde-fuerte, #93e2ab) !important; }

/* Posiciones EXACTAS de las columnas (Sin z-index extra) */
.col-apellido {
  left: 0;
  min-width: 140px;
}

.col-nombre {
  left: 140px;
  min-width: 140px;
}

.col-sab {
  left: 280px;
  min-width: 50px;
  width: 50px;
}

.col-dom {
  left: 330px;
  min-width: 50px;
  width: 50px;
}

.col-licencia {
  left: 380px;
  min-width: 160px;
}

/* Sombra visual en el borde derecho de la última columna fija */
.col-licencia::after {
  content: '';
  position: absolute;
  top: 0;
  right: 0;
  bottom: 0;
  width: 2px;
  background: linear-gradient(to right, rgba(0, 0, 0, 0.15), transparent);
}

/* ====================================================
   TOOLTIP OBSERVACIONES (Hover sin romper fila)
   ==================================================== */
.observacion-texto {
  cursor: help;
}

td:hover .observacion-tooltip {
  display: block;
}

.observacion-tooltip {
  display: none;
  position: absolute;
  bottom: 100%;
  left: 50%;
  transform: translateX(-50%);
  background-color: #1f2937;
  color: white;
  padding: 8px 12px;
  border-radius: 8px;
  white-space: normal;
  max-width: 300px;
  z-index: 1000;
  font-size: 0.75rem;
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.3);
  margin-bottom: 5px;
}

.observacion-tooltip::after {
  content: '';
  position: absolute;
  top: 100%;
  left: 50%;
  transform: translateX(-50%);
  border: 6px solid transparent;
  border-top-color: #1f2937;
}

/* ====================================================
   COLORES DE FILAS DINAMICAS
   ==================================================== */
.fila-roja td,
.fila-roja .col-fija {
  background-color: var(--o-rojo-fuerte, #fca5a5) !important;
  color: var(--o-texto, #000) !important;
}

.fila-amarilla td,
.fila-amarilla .col-fija {
  background-color: var(--o-ambar-fondo, #fef08a) !important;
  color: var(--o-texto, #000) !important;
}

.fila-des td,
.fila-des .col-fija {
  background-color: var(--o-verde-fuerte, #93e2ab) !important;
  color: var(--o-texto, #000) !important;
}

/* Vista móvil: aplicar el mismo estado a la card completa */
.card.fila-roja,
.card.fila-roja .card-header,
.card.fila-roja .card-body,
.card.fila-roja .bg-white {
  background-color: var(--o-rojo-fuerte, #fca5a5) !important;
  color: var(--o-texto, #000) !important;
}

.card.fila-amarilla,
.card.fila-amarilla .card-header,
.card.fila-amarilla .card-body,
.card.fila-amarilla .bg-white {
  background-color: var(--o-ambar-fondo, #fef08a) !important;
  color: var(--o-texto, #000) !important;
}

.card.fila-des,
.card.fila-des .card-header,
.card.fila-des .card-body,
.card.fila-des .bg-white {
  background-color: var(--o-verde-fuerte, #93e2ab) !important;
  color: var(--o-texto, #000) !important;
}
</style>
