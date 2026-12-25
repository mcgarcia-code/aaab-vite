<template>
  <div class="full-screen-wrapper px-3 px-md-4">
    <div class="admin-panel animate__animated animate__fadeIn">

      <div class="card shadow border-0 w-100 mx-auto bg-white mb-4 radio-12 overflow-hidden">

        <div class="card-header bg-white py-3 d-flex flex-column flex-md-row justify-content-between align-items-md-center border-bottom gap-3">
          <p class="seccion-descripcion">Quién puede dirigir cada fecha · Total: {{ arbitrosFiltrados.length }} árbitros<template v-if="semanaDesignados"> · Designados de la semana {{ semanaDesignados }}</template></p>

          <div class="d-flex flex-wrap gap-2 align-items-center justify-content-center mt-2 mt-md-0">
            <!-- Botón Recargar -->
            <BotonHerramienta tipo="actualizar" :cargando="cargando" @click="cargarDatos" />

            <BotonHerramienta tipo="filtros" class="d-md-none" :solo-icono-en-celular="false" @click="mostrarFiltrosMobile = !mostrarFiltrosMobile" />

            <BotonHerramienta tipo="limpiar" @click="limpiarFiltros" />

            <BotonHerramienta tipo="limpiar" texto="Limpiar tildes" icono="bi-square" class="d-none d-md-inline-flex" @click="solicitarLimpiarChecks" />

            <BotonHerramienta tipo="excel" @click="exportarExcel" />
          </div>
        </div>

        <div :class="['bg-light p-3 border-bottom', mostrarFiltrosMobile ? 'd-block' : 'd-none']">
          <div class="d-flex justify-content-between align-items-center mb-3">
            <span class="small fw-bold text-dark text-uppercase">Filtrar Árbitros</span>
            <button type="button" aria-label="Cerrar filtros" title="Cerrar filtros" @click="mostrarFiltrosMobile = false" class="btn-close btn-sm"></button>
          </div>

          <div class="row g-2">
            <div class="col-6"><input aria-label="Apellido" v-model="filtros.apellido" class="form-control form-control-sm shadow-none" placeholder="APELLIDO..."></div>
            <div class="col-6"><input aria-label="Nombre" v-model="filtros.nombre" class="form-control form-control-sm shadow-none" placeholder="NOMBRE..."></div>
            <div class="col-6">
              <select aria-label="Filtrar por activo" v-model="filtros.es_activo" class="form-select form-select-sm shadow-none text-uppercase text-dark">
                <option value="">ACTIVO</option><option value="1">SÓLO ACTIVOS</option><option value="0">SÓLO INACTIVOS</option>
              </select>
            </div>
            <div class="col-6">
              <select aria-label="Filtrar por licencia" v-model="filtros.licencia" class="form-select form-select-sm shadow-none text-uppercase text-dark">
                <option value="">LICENCIA</option><option value="sin_licencia">SIN LICENCIA</option><option value="aprobada">APROBADA</option><option value="indeterminada">INDETERMINADA</option><option value="rechazada">RECHAZADA</option><option value="pendiente">PENDIENTE</option><option value="sancion_vigente">SANCIÓN VIGENTE</option><option value="sancion_proceso">SANCIÓN EN PROCESO</option>
              </select>
            </div>
            <div class="col-6">
              <select aria-label="Filtrar por designado el sábado" v-model="filtros.designado_sabado" class="form-select form-select-sm shadow-none text-uppercase text-dark">
                <option value="">DESIGNADO SÁB</option><option value="1">DESIGNADOS</option><option value="0">NO DESIGNADOS</option>
              </select>
            </div>
            <div class="col-6">
              <select aria-label="Filtrar por designado el domingo" v-model="filtros.designado_domingo" class="form-select form-select-sm shadow-none text-uppercase text-dark">
                <option value="">DESIGNADO DOM</option><option value="1">DESIGNADOS</option><option value="0">NO DESIGNADOS</option>
              </select>
            </div>
            <div class="col-12 mt-2">
              <button @click="mostrarFiltrosMobile = false" class="btn btn-danger rounded-pill w-100 btn-sm fw-bold shadow-sm py-2">Aplicar Filtros</button>
            </div>
          </div>
        </div>

        <div class="card-body p-0 p-md-3 bg-white">

          <!-- SPINNER DE CARGA -->
          <EstadoCargando v-if="cargando" texto="Cargando árbitros" />

          <template v-else>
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
                <tr class="bg-light">
                  <td class="p-2 border-bottom border-2 col-fija col-apellido"><input aria-label="Filtrar por apellido" v-model="filtros.apellido" class="form-control form-control-sm shadow-none" placeholder="FILTRAR.."></td>
                  <td class="p-2 border-bottom border-2 col-fija col-nombre"><input aria-label="Filtrar por nombre" v-model="filtros.nombre" class="form-control form-control-sm shadow-none" placeholder="FILTRAR.."></td>
                  <td class="p-2 border-bottom border-2 text-center col-fija col-sab">
                    <select aria-label="Filtrar por designado el sábado" v-model="filtros.designado_sabado" class="form-select form-select-sm shadow-none text-uppercase text-dark">
                      <option value="">TODOS</option><option value="1">SI</option><option value="0">NO</option>
                    </select>
                  </td>
                  <td class="p-2 border-bottom border-2 text-center col-fija col-dom">
                    <select aria-label="Filtrar por designado el domingo" v-model="filtros.designado_domingo" class="form-select form-select-sm shadow-none text-uppercase text-dark">
                      <option value="">TODOS</option><option value="1">SI</option><option value="0">NO</option>
                    </select>
                  </td>
                  <td class="p-2 border-bottom border-2 col-fija col-licencia">
                    <select aria-label="Filtrar por licencia" v-model="filtros.licencia" class="form-select form-select-sm shadow-none text-uppercase text-dark">
                      <option value="">TODAS</option><option value="sin_licencia">SIN LIC.</option><option value="aprobada">APROBADA</option><option value="indeterminada">INDETERMINADA</option><option value="rechazada">RECHAZADA</option><option value="pendiente">PENDIENTE</option><option value="sancion_vigente">SANCIÓN VIG.</option><option value="sancion_proceso">SANC. PROC.</option>
                    </select>
                  </td>
                  <td class="p-2 border-bottom border-2"></td>
                  <td class="p-2 border-bottom border-2">
                    <select aria-label="Filtrar por activo" v-model="filtros.es_activo" class="form-select form-select-sm shadow-none text-uppercase text-dark">
                      <option value="">TODOS</option><option value="1">SÍ</option><option value="0">NO</option>
                    </select>
                  </td>
                  <td class="p-2 border-bottom border-2">
                    <select aria-label="Filtrar por apto médico" v-model="filtros.apto_medico" class="form-select form-select-sm shadow-none text-uppercase text-dark">
                      <option value="">TODOS</option><option value="1">SÍ</option><option value="0">NO</option>
                    </select>
                  </td>
                  <td class="p-2 border-bottom border-2">
                    <select aria-label="Filtrar por grupo" v-model="filtros.grupo" class="form-select form-select-sm shadow-none text-uppercase text-dark">
                      <option value="">TODOS</option>
                      <option v-for="g in opcionesGrupo" :key="g" :value="g">{{ g }}</option>
                    </select>
                  </td>
                  <td class="p-2 border-bottom border-2">
                    <select aria-label="Filtrar por subgrupo" v-model="filtros.subgrupo" class="form-select form-select-sm shadow-none text-uppercase text-dark">
                      <option value="">TODOS</option>
                      <option v-for="s in opcionesSubgrupo" :key="s" :value="s">{{ s }}</option>
                    </select>
                  </td>
                  <td class="p-2 border-bottom border-2"><input aria-label="Filtrar por zona" v-model="filtros.zona" class="form-control form-control-sm shadow-none"></td>
                  <td class="p-2 border-bottom border-2"><input aria-label="Filtrar por movilidad" v-model="filtros.movilidad" class="form-control form-control-sm shadow-none"></td>
                  <td class="p-2 border-bottom border-2"><input aria-label="Filtrar por disponibilidad del sábado" v-model="filtros.disponibilidad_sabado" class="form-control form-control-sm shadow-none"></td>
                  <td class="p-2 border-bottom border-2"></td>
                  <td class="p-2 border-bottom border-2"></td>
                  <td class="p-2 border-bottom border-2"><input aria-label="Filtrar por disponibilidad del domingo" v-model="filtros.disponibilidad_domingo" class="form-control form-control-sm shadow-none"></td>
                  <td class="p-2 border-bottom border-2"></td>
                  <td class="p-2 border-bottom border-2"></td>
                  <td class="p-2 border-bottom border-2"><input aria-label="Filtrar por si juega handball" v-model="filtros.juega_handball" class="form-control form-control-sm shadow-none"></td>
                  <td class="p-2 border-bottom border-2"><input aria-label="Filtrar por dónde juega" v-model="filtros.donde_juega" class="form-control form-control-sm shadow-none"></td>
                  <td class="p-2 border-bottom border-2"><input aria-label="Filtrar por categoría en la que juega" v-model="filtros.categoria_handball" class="form-control form-control-sm shadow-none"></td>
                  <td class="p-2 border-bottom border-2">
                    <select aria-label="Filtrar por si tiene familiares en el handball" v-model="filtros.tiene_familiares" class="form-select form-select-sm shadow-none text-uppercase text-dark">
                      <option value="">TODOS</option><option value="SI">SÍ</option><option value="NO">NO</option>
                    </select>
                  </td>
                  <td class="p-2 border-bottom border-2"><input aria-label="Filtrar por familiares" v-model="filtros.familiares_texto" class="form-control form-control-sm shadow-none"></td>
                  <td class="p-2 border-bottom border-2"><input aria-label="Filtrar por observaciones" v-model="filtros.observaciones" class="form-control form-control-sm shadow-none"></td>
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
                  <td colspan="24" class="text-center py-5 text-muted bg-white border-0">
                    <i class="bi bi-search d-block mb-2 fs-1 opacity-50"></i>
                    <p class="m-0 fw-bold">No se encontraron registros.</p>
                  </td>
                </tr>
              </tbody>
            </table>
          </div>

          <div class="d-md-none p-3 bg-light">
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
import EstadoCargando from '@/components/comunes/EstadoCargando.vue'
import EstadoVacio from '@/components/comunes/EstadoVacio.vue'
import BotonHerramienta from '@/components/comunes/BotonHerramienta.vue'
import { ref, onMounted, computed, reactive, watch, inject } from 'vue'
import BarraPaginacion from '@/components/comunes/BarraPaginacion.vue'
import { usePaginacion } from '@/composables/usePaginacion'
import { fechaArg } from '@/utils/fechas'
import { abrirWhatsApp } from '@/utils/whatsapp'
import { normalizarTexto } from '@/utils/texto'
import { cargarExcelJS } from '@/utils/librerias'
import { api } from '@/api/api'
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
const mostrarFiltrosMobile = ref(false)

const filtros = reactive({
  apellido: '', nombre: '', licencia: '', es_activo: '',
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
const cargarDatos = async () => {
  errorCarga.value = false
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
      sancionesPayload = resSanciones.payload || []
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
    const listaTildes = resChecks.payload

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


const arbitrosFiltrados = computed(() => {
  const filtrados = arbitros.value.filter(a => {
    const cumpleTexto = Object.keys(filtros).every(key => {
      if (!filtros[key] || key === 'licencia' || key === 'apto_medico' || key === 'designado_sabado' || key === 'designado_domingo') return true
      if (key === 'es_activo') return String(a[key]) === filtros[key]
      // Grupo y subgrupo salen de un select: comparacion exacta.
      if (key === 'grupo' || key === 'subgrupo' || key === 'tiene_familiares') return normalizarTexto(a[key]) === normalizarTexto(filtros[key])
      return normalizarTexto(a[key]).includes(normalizarTexto(filtros[key]))
    })

    let cumpleLicencia = true
    if (filtros.licencia === 'aprobada') cumpleLicencia = Number(a.tiene_aprobada || 0) > 0
    else if (filtros.licencia === 'indeterminada') cumpleLicencia = Number(a.licencia_indeterminada || 0) > 0
    else if (filtros.licencia === 'rechazada') cumpleLicencia = Number(a.tiene_rechazada || 0) > 0
    else if (filtros.licencia === 'pendiente') cumpleLicencia = Number(a.tiene_pendiente || 0) > 0
    else if (filtros.licencia === 'sancion_vigente') cumpleLicencia = a.sancion_vigente === true
    else if (filtros.licencia === 'sancion_proceso') cumpleLicencia = a.sancion_proceso === true
    else if (filtros.licencia === 'sin_licencia') {
      cumpleLicencia = Number(a.tiene_aprobada || 0) === 0 &&
                       Number(a.tiene_rechazada || 0) === 0 &&
                       Number(a.tiene_pendiente || 0) === 0 &&
                       Number(a.licencia_indeterminada || 0) === 0
    }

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

    return cumpleTexto && cumpleLicencia && cumpleApto && cumpleDesignadoSab && cumpleDesignadoDom
  })

  return filtrados.sort((a, b) => {
    const compApellido = (a.apellido || '').localeCompare(b.apellido || '')
    if (compApellido === 0) return (a.nombre || '').localeCompare(b.nombre || '')
    return compApellido
  })
})

const { totalPaginas, paginados: arbitrosPaginados } = usePaginacion(arbitrosFiltrados, registrosPorPagina, paginaActual)


watch(filtros, () => { paginaActual.value = 1 }, { deep: true })



const exportarExcel = async () => {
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
  const buffer = await wb.xlsx.writeBuffer()
  const blob = new Blob([buffer], {
    type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
  })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = 'Planilla_Designaciones_AAAB.xlsx'
  link.click()
  URL.revokeObjectURL(url)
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
