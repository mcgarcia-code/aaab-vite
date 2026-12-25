<template>
  <div class="full-screen-wrapper px-3 px-md-4">
    <div class="admin-panel animate__animated animate__fadeIn">

      <div class="card shadow border-0 w-100 mx-auto bg-white mb-4 radio-12 overflow-hidden">

        <div class="card-header bg-white py-3 d-flex flex-column flex-md-row justify-content-between align-items-md-center border-bottom gap-3">
          <p class="seccion-descripcion">Datos de los miembros · Total: {{ datosFiltrados.length }} {{ datosFiltrados.length === 1 ? 'registro' : 'registros' }}</p>

          <div class="d-flex flex-wrap gap-2 align-items-center justify-content-center mt-2 mt-md-0">
            <BotonHerramienta tipo="actualizar" :cargando="cargando" @click="cargarDatos" />
            <BotonHerramienta tipo="limpiar" :disabled="!hayFiltros" @click="limpiarFiltros" />
            <BotonHerramienta tipo="excel" :disabled="!datosFiltrados.length" @click="exportarExcel" />
          </div>
        </div>

        <div class="card-body p-3 bg-white">
          <EstadoCargando v-if="cargando" texto="Cargando registros" />

          <template v-else>
            <div class="row g-2 mb-3">
              <div class="col-12 col-md">
                <input v-model="busqueda" type="search" class="form-control shadow-none" placeholder="Buscar por nombre, DNI, celular, email o grupo" aria-label="Buscar por nombre, DNI, celular, email o grupo">
              </div>
              <div class="col-6 col-md-auto">
                <select v-model="filtros.grupo" class="form-select shadow-none" aria-label="Filtrar por grupo">
                  <option value="">Grupo</option>
                  <option v-for="g in opcionesGrupo" :key="g" :value="g">{{ g }}</option>
                </select>
              </div>
              <div class="col-6 col-md-auto">
                <select v-model="filtros.subgrupo" class="form-select shadow-none" aria-label="Filtrar por subgrupo">
                  <option value="">Subgrupo</option>
                  <option v-for="s in opcionesSubgrupo" :key="s" :value="s">{{ s }}</option>
                </select>
              </div>
            </div>

            <PestanasSeccion v-model="filtroRapido" :pestanas="rapidos" class="mb-3" />

            <EstadoVacio v-if="!filas.length" :error="errorCarga" icono="bi-search" titulo="No hay registros con esos filtros" @reintentar="cargarDatos" />

            <template v-else>
              <!-- Tabla (escritorio) -->
              <div class="d-none d-md-block table-responsive border rounded shadow-sm">
                <table class="table table-hover align-middle mb-0 texto-085">
                  <thead class="table-light">
                    <tr>
                      <th class="py-3 ps-3 text-uppercase text-muted texto-075">Árbitro</th>
                      <th class="py-3 text-uppercase text-muted texto-075">Grupo</th>
                      <th class="py-3 text-uppercase text-muted texto-075">Nacimiento</th>
                      <th class="py-3 text-uppercase text-muted texto-075">Celular</th>
                      <th class="py-3 text-uppercase text-muted texto-075">Email</th>
                      <th class="py-3 text-uppercase text-muted texto-075">Estado</th>
                      <th class="py-3 pe-3"><span class="visually-hidden">Acciones</span></th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr v-for="a in filas" :key="a.id">
                      <td class="ps-3">
                        <div class="d-flex align-items-center gap-2">
                          <span class="avatar" aria-hidden="true">{{ iniciales(a) }}</span>
                          <div>
                            <div class="fw-bold">{{ a.apellido }}, {{ a.nombre }}</div>
                            <div class="text-muted small">DNI {{ a.dni || '-' }}</div>
                          </div>
                        </div>
                      </td>
                      <td class="text-nowrap">{{ nombreGrupo(a) || '-' }}</td>
                      <td class="text-nowrap">{{ fechaArg(a.fecha_nacimiento) || '-' }}</td>
                      <td class="text-nowrap">{{ a.celular || '-' }}</td>
                      <td class="text-break">{{ a.email || '-' }}</td>
                      <td><span class="estado-pill" :class="a.es_activo == 1 ? 'estado-verde' : 'estado-gris'">{{ a.es_activo == 1 ? 'Activo' : 'Inactivo' }}</span></td>
                      <td class="pe-3 text-end">
                        <a v-if="a.whatsapp" :href="a.whatsapp" target="_blank" rel="noopener" class="btn btn-light btn-sm border rounded-pill fw-bold px-3 text-nowrap" :aria-label="`WhatsApp a ${a.nombre} ${a.apellido}`"><i class="bi bi-whatsapp me-1" aria-hidden="true"></i>WhatsApp</a>
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>

              <!-- Tarjetas (celular) -->
              <ul class="d-md-none list-unstyled d-flex flex-column gap-2 mb-0">
                <li v-for="a in filas" :key="`mob-${a.id}`" class="border rounded-3 p-3 bg-white">
                  <div class="d-flex justify-content-between align-items-start gap-2">
                    <div class="text-break">
                      <div class="fw-bold">{{ a.apellido }}, {{ a.nombre }}</div>
                      <div class="small text-muted">{{ [nombreGrupo(a), `DNI ${a.dni || '-'}`].filter(Boolean).join(' · ') }}</div>
                    </div>
                    <span class="estado-pill flex-shrink-0" :class="a.es_activo == 1 ? 'estado-verde' : 'estado-gris'">{{ a.es_activo == 1 ? 'Activo' : 'Inactivo' }}</span>
                  </div>
                  <div class="small mt-2 text-break">
                    <div><strong>Celular:</strong> {{ a.celular || '-' }}</div>
                    <div><strong>Email:</strong> {{ a.email || '-' }}</div>
                    <div><strong>Nacimiento:</strong> {{ fechaArg(a.fecha_nacimiento) || '-' }}</div>
                  </div>
                  <a v-if="a.whatsapp" :href="a.whatsapp" target="_blank" rel="noopener" class="btn btn-light border rounded-pill fw-bold w-100 mt-2" :aria-label="`WhatsApp a ${a.nombre} ${a.apellido}`"><i class="bi bi-whatsapp me-1" aria-hidden="true"></i>WhatsApp</a>
                </li>
              </ul>
            </template>

            <BarraPaginacion v-model="paginaActual" :total="totalPaginas" class="mt-4 mb-3" />
          </template>

        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted, computed, reactive, watch } from 'vue'
import { api } from '@/api/api'
import EstadoCargando from '@/components/comunes/EstadoCargando.vue'
import EstadoVacio from '@/components/comunes/EstadoVacio.vue'
import BotonHerramienta from '@/components/comunes/BotonHerramienta.vue'
import BarraPaginacion from '@/components/comunes/BarraPaginacion.vue'
import PestanasSeccion from '@/components/comunes/PestanasSeccion.vue'
import { usePaginacion } from '@/composables/usePaginacion'
import { fechaArg } from '@/utils/fechas'
import { camposBuscables, coincideBusqueda, coincideFiltros, iniciales, nombreGrupo } from '@/utils/legajos'
import { linkWhatsApp } from '@/utils/whatsapp'
import { cargarExcelJS } from '@/utils/librerias'
import { useHead } from '@unhead/vue'

useHead({
  title: 'Datos Personales | AAAB',
  meta: [
    { name: 'description', content: 'Consulta de datos personales de árbitros.' },
    { property: 'og:title', content: 'Datos Personales | AAAB' },
    { property: 'og:image', content: 'https://arbitroshandball.com.ar/logo.png' },
    { property: 'og:type', content: 'website' }
  ],
})

const PESTANAS = [
  { clave: 'todos', etiqueta: 'Todos', cumple: () => true },
  { clave: 'activos', etiqueta: 'Activos', cumple: (a) => a.es_activo == 1 },
  { clave: 'inactivos', etiqueta: 'Inactivos', cumple: (a) => a.es_activo != 1 },
]

const listaCompleta = ref([])
const cargando = ref(false)
const busqueda = ref('')
const filtroRapido = ref('todos')
const filtros = reactive({ grupo: '', subgrupo: '' })
const paginaActual = ref(1)
const registrosPorPagina = 25
const grupos = ref([])

// Opciones de filtro derivadas de los grupos reales (misma fuente que GruposAdmin),
// asi se sincronizan solos y no hay que hardcodear cada grupo/subgrupo.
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

const errorCarga = ref(false)
const cargarDatos = async () => {
  errorCarga.value = false
  cargando.value = true
  try {
    const res = await api.get({ entity: 'arbitros', action: 'getArbitros' })
    const payload = res?.payload
    if (!res?.ok) errorCarga.value = true
    if (payload) {
      listaCompleta.value = payload.map(a => ({ ...a, _buscar: camposBuscables(a) })).sort((a, b) => {
        const nombreA = `${a.apellido || ''} ${a.nombre || ''}`.trim().toLowerCase()
        const nombreB = `${b.apellido || ''} ${b.nombre || ''}`.trim().toLowerCase()
        return nombreA.localeCompare(nombreB, 'es')
      })
    }
  } catch (err) {
    console.error("Error cargando datos:", err)
    errorCarga.value = true
  } finally {
    cargando.value = false
  }
}

// Las cantidades de las pestañas acompañan a la búsqueda y a los grupos elegidos
const coincidentes = computed(() => listaCompleta.value.filter(a => coincideBusqueda(a, busqueda.value) && coincideFiltros(a, filtros)))
const rapidos = computed(() => PESTANAS.map(p => ({ clave: p.clave, etiqueta: p.etiqueta, cantidad: coincidentes.value.filter(p.cumple).length })))
const datosFiltrados = computed(() => coincidentes.value.filter(PESTANAS.find(p => p.clave === filtroRapido.value).cumple))

const { totalPaginas, paginados } = usePaginacion(datosFiltrados, registrosPorPagina, paginaActual)
const filas = computed(() => paginados.value.map(a => ({ ...a, whatsapp: linkWhatsApp(a.celular) })))

const hayFiltros = computed(() => !!busqueda.value.trim() || filtroRapido.value !== 'todos' || !!filtros.grupo || !!filtros.subgrupo)
const limpiarFiltros = () => {
  busqueda.value = ''
  filtroRapido.value = 'todos'
  Object.assign(filtros, { grupo: '', subgrupo: '' })
}

const exportarExcel = async () => {
  const datosExcel = datosFiltrados.value.map(a => ({
    'ID': a.id,
    'APELLIDO': a.apellido,
    'NOMBRE': a.nombre,
    'ACTIVO': a.es_activo == 1 ? 'SI' : 'NO',
    'GRUPO': a.grupo,
    'SUB GRUPO': a.subgrupo,
    'FECHA NACIMIENTO': fechaArg(a.fecha_nacimiento),
    'CELULAR': a.celular,
    'DNI': a.dni,
    'EMAIL': a.email
  }))

  const wb = new (await cargarExcelJS()).Workbook()
  const ws = wb.addWorksheet('Datos')

  const claves = Object.keys(datosExcel[0] || {})
  ws.columns = claves.map(clave => ({ header: clave, key: clave, width: 18 }))
  datosExcel.forEach(fila => ws.addRow(fila))
  if (claves.length) ws.getRow(1).font = { bold: true }

  const buffer = await wb.xlsx.writeBuffer()
  const blob = new Blob([buffer], {
    type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
  })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = 'Reporte_Consulta.xlsx'
  link.click()
  URL.revokeObjectURL(url)
}

watch([busqueda, filtroRapido, filtros], () => { paginaActual.value = 1 })
onMounted(() => {
  cargarDatos()
  obtenerGrupos()
})
</script>

<style scoped>
.avatar {
  display: grid;
  place-items: center;
  flex: none;
  width: 38px;
  height: 38px;
  border-radius: 50%;
  background: var(--o-chip, #eef1f5);
  color: var(--o-texto-medio, #475569);
  font-size: 0.8rem;
  font-weight: 800;
}
</style>
