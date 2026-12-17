<template>
  <div class="full-screen-wrapper px-3 px-md-4">
    <div class="admin-panel animate__animated animate__fadeIn">
      <div class="card shadow border-0 w-100 mx-auto bg-white mb-4 radio-12 overflow-hidden">

        <div class="card-header bg-white py-3 d-flex flex-column flex-md-row justify-content-between align-items-md-center border-bottom gap-3">
          <p class="seccion-descripcion">Reparto de designaciones · {{ datos?.periodo || '' }} · partidos publicados, sin los suspendidos</p>
          <div class="d-flex flex-wrap gap-2 align-items-center justify-content-center">
            <select v-model.number="anio" class="form-select shadow-sm border-secondary-subtle fw-semibold text-dark control-barra" style="width: 110px;" aria-label="Año" @change="cargar">
              <option v-for="a in anios" :key="a" :value="a">{{ a }}</option>
            </select>
            <BotonHerramienta tipo="actualizar" :cargando="cargando" @click="cargar" />
            <BotonHerramienta tipo="excel" :cargando="exportando" :disabled="!filas.length" @click="exportarExcel" />
          </div>
        </div>

        <div class="px-3 pt-3 bg-white">
          <PestanasSeccion v-model="funcion" :pestanas="PESTANAS" class="mb-3" />

          <!-- RESUMEN -->
          <div v-if="datos && personas.length" class="row g-2 mb-3">
            <div v-for="r in resumen" :key="r.etiqueta" class="col-6 col-md-3">
              <div class="resumen border rounded-3 p-2 h-100">
                <div class="resumen-valor">{{ r.valor }}</div>
                <div class="small text-muted">{{ r.etiqueta }}</div>
              </div>
            </div>
          </div>

          <div class="row g-2 mb-3">
            <div class="col-12 col-md-6">
              <input v-model.trim="busqueda" type="search" class="form-control form-control-sm shadow-none" placeholder="Buscar por apellido o nombre" aria-label="Buscar por apellido o nombre">
            </div>
            <div class="col-6 col-md-3">
              <select v-model="filtroGrupo" class="form-select form-select-sm shadow-none text-dark" aria-label="Grupo">
                <option value="">Todos los grupos</option>
                <option v-for="g in grupos" :key="g" :value="g">{{ g }}</option>
              </select>
            </div>
            <div class="col-6 col-md-3">
              <select v-model="orden" class="form-select form-select-sm shadow-none text-dark" aria-label="Ordenar">
                <option value="menos">Menos partidos primero</option>
                <option value="mas">Más partidos primero</option>
                <option value="apellido">Por apellido</option>
                <option value="ultimo">Hace más que no dirige</option>
              </select>
            </div>
          </div>
        </div>

        <div class="card-body bg-white p-3 pt-0">
          <EstadoCargando v-if="cargando && !datos" texto="Calculando el reparto" />
          <EstadoVacio v-else-if="!filas.length" :error="errorCarga" icono="bi-bar-chart" :titulo="errorCarga ? 'No se pudo cargar' : 'No hay personas con partidos en este período'" @reintentar="cargar" />

          <template v-else>
            <!-- ESCRITORIO -->
            <div class="table-responsive d-none d-md-block border rounded-3">
              <table class="table table-hover align-middle mb-0 small">
                <thead class="table-light">
                  <tr>
                    <th>{{ ETIQUETA_PERSONA[funcion] }}</th>
                    <th>Grupo</th>
                    <th style="width: 26%;">Partidos</th>
                    <th>Categorías</th>
                    <th class="text-center" title="Ya publicados, de hoy en adelante">Próximos</th>
                    <th>Último jugado</th>
                    <th v-if="hayRechazos" class="text-center">Rechazos</th>
                    <th v-if="hayAusencias" class="text-center" title="Marcados en Partidos → Asistencia al partido">No se presentó</th>
                  </tr>
                </thead>
                <tbody>
                  <tr v-for="f in filas" :key="f.id" class="fila-persona" role="button" tabindex="0" @click="abrirDetalle(f)" @keydown.enter="abrirDetalle(f)">
                    <td class="fw-bold text-dark">{{ f.apellido }}, <span class="fw-normal">{{ f.nombre }}</span></td>
                    <td class="text-muted">{{ f.grupo || '—' }}</td>
                    <td>
                      <div class="d-flex align-items-center gap-2">
                        <span class="cantidad fw-bold">{{ f.partidos }}</span>
                        <div class="barra flex-grow-1" :title="`${f.partidos} partidos · promedio ${promedio}`">
                          <div class="barra-relleno" :class="claseBarra(f)" :style="{ width: anchoBarra(f) }"></div>
                          <div class="barra-promedio" :style="{ left: anchoPromedio }"></div>
                        </div>
                      </div>
                    </td>
                    <td><CategoriasPersona :categorias="f.categorias" /></td>
                    <td class="text-center">{{ f.proximos || '—' }}</td>
                    <td class="text-muted">{{ f.ultimo ? fechaCorta(f.ultimo) : '—' }}</td>
                    <td v-if="hayRechazos" class="text-center"><span v-if="f.rechazos" class="estado-pill estado-rojo">{{ f.rechazos }}</span><span v-else>—</span></td>
                    <td v-if="hayAusencias" class="text-center"><span v-if="f.noSePresento" class="estado-pill estado-rojo"><i class="bi bi-person-x-fill me-1"></i>{{ f.noSePresento }}</span><span v-else>—</span></td>
                  </tr>
                </tbody>
              </table>
            </div>

            <!-- CELULAR -->
            <ul class="list-group d-md-none">
              <li v-for="f in filas" :key="f.id" class="list-group-item py-3" role="button" tabindex="0" @click="abrirDetalle(f)" @keydown.enter="abrirDetalle(f)">
                <div class="d-flex justify-content-between align-items-start gap-2">
                  <div class="min-w-0">
                    <div class="fw-bold text-dark text-break">{{ f.apellido }}, <span class="fw-normal">{{ f.nombre }}</span></div>
                    <div class="small text-muted">{{ f.grupo || 'Sin grupo' }} · último: {{ f.ultimo ? fechaCorta(f.ultimo) : '—' }}</div>
                  </div>
                  <span class="cantidad-celular fw-bold">{{ f.partidos }}</span>
                </div>
                <div class="barra mt-2">
                  <div class="barra-relleno" :class="claseBarra(f)" :style="{ width: anchoBarra(f) }"></div>
                  <div class="barra-promedio" :style="{ left: anchoPromedio }"></div>
                </div>
                <CategoriasPersona v-if="f.categorias.length" :categorias="f.categorias" class="mt-2" />
                <div v-if="f.proximos || f.rechazos || f.noSePresento" class="d-flex flex-wrap gap-1 mt-2">
                  <span v-if="f.proximos" class="badge rounded-pill text-bg-light border">{{ f.proximos }} {{ f.proximos === 1 ? 'próximo' : 'próximos' }}</span>
                  <span v-if="f.rechazos" class="estado-pill estado-rojo">{{ f.rechazos }} {{ f.rechazos === 1 ? 'rechazo' : 'rechazos' }}</span>
                  <span v-if="f.noSePresento" class="estado-pill estado-rojo"><i class="bi bi-person-x-fill me-1"></i>No se presentó {{ f.noSePresento }}</span>
                </div>
              </li>
            </ul>
            <p class="small text-muted mt-2 mb-0">
              La línea vertical de cada barra es el promedio. Amarillo: menos de la mitad del promedio; rojo: más de una vez y media. Tocá una persona para ver su historial: dónde estuvo designada y sus rechazos.
            </p>
          </template>
        </div>
      </div>
    </div>

    <!-- DETALLE DE UNA PERSONA -->
    <ModalBase :show="!!seleccionada" :titulo="seleccionada ? `${seleccionada.apellido}, ${seleccionada.nombre}` : ''" icono="bi-bar-chart" color-icono="bg-danger-subtle text-danger" max-width="620px" @close="seleccionada = null">
      <EstadoCargando v-if="cargandoDetalle" texto="Cargando sus partidos" />
      <template v-else-if="detalle">
        <p class="small text-muted text-center">Historial · {{ seleccionada.partidos }} {{ seleccionada.partidos === 1 ? 'partido' : 'partidos' }} como {{ ETIQUETA_FUNCION[funcion] }} · {{ datos.periodo }}</p>

        <!-- BUSCADOR: club, equipo, categoría o cancha -->
        <div v-if="detalle.partidos.length || detalle.rechazos.length" class="mb-3">
          <div class="input-group input-group-sm">
            <span class="input-group-text bg-body"><i class="bi bi-search"></i></span>
            <input v-model.trim="filtroHistorial" type="search" class="form-control shadow-none" placeholder="Club, equipo, categoría o cancha" aria-label="Buscar en el historial por club, equipo, categoría o cancha">
          </div>
          <p v-if="filtroHistorial" class="small fw-bold mt-2 mb-0" aria-live="polite">
            {{ partidosFiltrados.length }} de {{ detalle.partidos.length }} {{ detalle.partidos.length === 1 ? 'partido coincide' : 'partidos coinciden' }} con «{{ filtroHistorial }}»<template v-if="detalle.rechazos.length"> · {{ rechazosFiltrados.length }} {{ rechazosFiltrados.length === 1 ? 'rechazo' : 'rechazos' }}</template>
          </p>
        </div>

        <template v-if="detalle.categorias.length">
          <template v-if="!filtroHistorial">
            <h6 class="small fw-bold text-uppercase text-muted mb-2">Por categoría</h6>
            <div v-for="c in detalle.categorias" :key="c.categoria" class="d-flex align-items-center gap-2 mb-1 small">
              <span class="categoria text-truncate" :title="c.categoria">{{ c.categoria }}</span>
              <div class="barra flex-grow-1"><div class="barra-relleno relleno-normal" :style="{ width: (100 * c.cantidad / detalle.categorias[0].cantidad) + '%' }"></div></div>
              <span class="fw-bold cantidad">{{ c.cantidad }}</span>
            </div>

            <h6 class="small fw-bold text-uppercase text-muted mt-3 mb-2">Por equipo <span class="fw-normal text-lowercase">(tocá uno para filtrar)</span></h6>
            <div class="d-flex flex-wrap gap-1">
              <button v-for="e in equiposHistorial" :key="e.equipo" type="button" class="btn btn-sm btn-outline-secondary rounded-pill py-0 px-2" @click="filtroHistorial = e.equipo">
                {{ e.equipo }} <span class="fw-bold">{{ e.cantidad }}</span>
              </button>
            </div>
          </template>

          <h6 class="small fw-bold text-uppercase text-muted mt-3 mb-2">Partidos<template v-if="filtroHistorial"> ({{ partidosFiltrados.length }})</template></h6>
          <p v-if="!partidosFiltrados.length" class="small text-muted mb-0">Ningún partido coincide con la búsqueda.</p>
          <ul v-else class="list-group list-group-flush border rounded-3 small">
            <li v-for="x in partidosFiltrados" :key="x.id" class="list-group-item">
              <div class="d-flex flex-wrap gap-2 align-items-center">
                <span class="fw-bold text-nowrap">{{ x.fecha }}{{ x.horario ? ' · ' + x.horario + ' hs' : '' }}</span>
                <span class="text-break flex-grow-1">{{ x.local }} vs. {{ x.visitante }} <span class="text-muted">({{ x.categoria || 'Sin categoría' }})</span></span>
                <span v-if="x.proximo" class="badge text-bg-light border">Próximo</span>
              </div>
              <div v-if="x.cancha" class="text-muted"><i class="bi bi-geo-alt me-1"></i>{{ x.cancha }}</div>
            </li>
          </ul>
        </template>
        <p v-else class="text-center text-muted small mb-0">No tuvo partidos publicados en este período.</p>

        <template v-if="ausenciasFiltradas.length">
          <h6 class="small fw-bold text-uppercase text-danger mt-3 mb-2"><i class="bi bi-person-x-fill me-1"></i>No se presentó ({{ ausenciasFiltradas.length }})</h6>
          <ul class="list-group list-group-flush border rounded-3 small mb-2">
            <li v-for="a in ausenciasFiltradas" :key="'aus' + a.id" class="list-group-item">
              <div class="d-flex flex-wrap gap-2 align-items-center">
                <span class="fw-bold text-nowrap">{{ a.fecha }}</span>
                <span class="text-break flex-grow-1">{{ a.local }} vs. {{ a.visitante }} <span class="text-muted">({{ a.categoria || 'Sin categoría' }})</span></span>
              </div>
              <div v-if="a.motivo" class="text-muted text-break">Motivo: {{ a.motivo }}</div>
              <div class="text-muted">Marcado por {{ a.marcado_por }}</div>
            </li>
          </ul>
        </template>

        <template v-if="rechazosFiltrados.length">
          <h6 class="small fw-bold text-uppercase text-muted mt-3 mb-2">Rechazos ({{ rechazosFiltrados.length }})</h6>
          <ul class="list-group list-group-flush border rounded-3 small">
            <li v-for="r in rechazosFiltrados" :key="r.id" class="list-group-item">
              <div class="d-flex flex-wrap gap-2 align-items-center">
                <span class="fw-bold text-nowrap">{{ r.fecha }}</span>
                <span class="text-break flex-grow-1">{{ r.local }} vs. {{ r.visitante }} <span class="text-muted">({{ r.categoria || 'Sin categoría' }})</span></span>
                <span class="estado-pill" :class="estadoRechazo(r.estado).clase">{{ estadoRechazo(r.estado).texto }}</span>
              </div>
              <div class="text-muted text-break">Motivo: {{ etiquetaMotivoRechazo(r.motivo) }}</div>
            </li>
          </ul>
        </template>
      </template>
    </ModalBase>
  </div>
</template>

<script setup>
import { ref, computed, watch, onMounted, inject } from 'vue'
import { useHead } from '@unhead/vue'
import { api } from '@/api/api'
import BotonHerramienta from '@/components/comunes/BotonHerramienta.vue'
import EstadoCargando from '@/components/comunes/EstadoCargando.vue'
import EstadoVacio from '@/components/comunes/EstadoVacio.vue'
import PestanasSeccion from '@/components/comunes/PestanasSeccion.vue'
import ModalBase from '@/components/ModalBase.vue'
import CategoriasPersona from '@/components/panel-admin/designaciones/reparto/CategoriasPersona.vue'
import { etiquetaMotivoRechazo, estadoRechazo } from '@/utils/rechazosDesignacion'
import { cargarExcelJS } from '@/utils/librerias'

useHead({ title: 'Reparto de designaciones | Panel AAAB' })

const toast = inject('toast')

const PESTANAS = [
  { clave: 'arbitro', etiqueta: 'Árbitros', icono: 'bi-person-badge' },
  { clave: 'delegado', etiqueta: 'Delegados', icono: 'bi-person-check' },
  { clave: 'observador', etiqueta: 'Observadores', icono: 'bi-eye' },
  { clave: 'mesa', etiqueta: 'Mesa', icono: 'bi-table' }
]
const ETIQUETA_PERSONA = { arbitro: 'Árbitro', delegado: 'Delegado', observador: 'Observador', mesa: 'Planillero / cronometrista' }
const ETIQUETA_FUNCION = { arbitro: 'árbitro', delegado: 'delegado técnico', observador: 'observador', mesa: 'mesa de control' }

// Columna «No se presentó»: solo si alguien de esta pestaña tiene alguna en el período
const hayAusencias = computed(() => filas.value.some(f => f.noSePresento))
const anioActual = new Date().getFullYear()
const anio = ref(anioActual)
const funcion = ref('arbitro')
const datos = ref(null)
const cargando = ref(false)
const errorCarga = ref(false)
const busqueda = ref('')
const filtroGrupo = ref('')
const orden = ref('menos')
const seleccionada = ref(null)
const detalle = ref(null)
const cargandoDetalle = ref(false)

const anios = computed(() => datos.value?.anios?.length ? datos.value.anios : [anioActual])
const personas = computed(() => datos.value?.personas || [])
const grupos = computed(() => [...new Set(personas.value.map(p => p.grupo).filter(Boolean))].sort((a, b) => a.localeCompare(b, 'es')))
const hayRechazos = computed(() => funcion.value === 'arbitro' || funcion.value === 'delegado')

const normalizar = (t) => String(t ?? '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase()
const filas = computed(() => {
  const q = normalizar(busqueda.value)
  const lista = personas.value.filter(p =>
    (!filtroGrupo.value || p.grupo === filtroGrupo.value) && (!q || normalizar(`${p.apellido} ${p.nombre}`).includes(q)))
  const porApellido = (a, b) => `${a.apellido} ${a.nombre}`.localeCompare(`${b.apellido} ${b.nombre}`, 'es')
  const comparar = {
    menos: (a, b) => a.partidos - b.partidos || porApellido(a, b),
    mas: (a, b) => b.partidos - a.partidos || porApellido(a, b),
    apellido: porApellido,
    ultimo: (a, b) => (a.ultimo || '').localeCompare(b.ultimo || '') || porApellido(a, b)
  }[orden.value]
  return [...lista].sort(comparar)
})

const total = computed(() => personas.value.reduce((s, p) => s + p.partidos, 0))
const promedio = computed(() => (personas.value.length ? Math.round(10 * total.value / personas.value.length) / 10 : 0))
const maximo = computed(() => Math.max(1, ...personas.value.map(p => p.partidos)))
const anchoBarra = (f) => `${(100 * f.partidos) / maximo.value}%`
const anchoPromedio = computed(() => `${Math.min(100, (100 * promedio.value) / maximo.value)}%`)
// Muy por debajo o muy por encima del promedio, en otro color
const claseBarra = (f) => (f.partidos < promedio.value * 0.5 ? 'relleno-bajo' : f.partidos > promedio.value * 1.5 ? 'relleno-alto' : 'relleno-normal')

const resumen = computed(() => {
  const sinPartidos = personas.value.filter(p => p.partidos === 0).length
  return [
    { etiqueta: 'partidos en el período', valor: total.value },
    { etiqueta: `${ETIQUETA_PERSONA[funcion.value].toLowerCase()}s con partidos`, valor: personas.value.length - sinPartidos },
    { etiqueta: 'promedio por persona', valor: promedio.value.toLocaleString('es-AR') },
    { etiqueta: 'sin partidos', valor: sinPartidos }
  ]
})

const fechaCorta = (f) => (f ? String(f).slice(0, 10).split('-').reverse().join('/') : '')

const cargar = async () => {
  cargando.value = true
  errorCarga.value = false
  const res = await api.get({ entity: 'designaciones', action: 'obtenerRepartoDesignaciones', payload: { anio: anio.value, funcion: funcion.value } })
  cargando.value = false
  if (!res?.ok || !res.payload) {
    errorCarga.value = true
    datos.value = null
    return
  }
  datos.value = res.payload
  if (filtroGrupo.value && !grupos.value.includes(filtroGrupo.value)) filtroGrupo.value = ''
}

// Historial: buscador por club, equipo, categoría o cancha (todas las palabras tienen que aparecer)
const filtroHistorial = ref('')
const coincideHistorial = (texto) => {
  const palabras = normalizar(filtroHistorial.value).split(/\s+/).filter(Boolean)
  const donde = normalizar(texto)
  return palabras.every(p => donde.includes(p))
}
const partidosFiltrados = computed(() => (detalle.value?.partidos || [])
  .filter(x => coincideHistorial(`${x.local} ${x.visitante} ${x.categoria} ${x.cancha}`)))
const ausenciasFiltradas = computed(() => (detalle.value?.ausencias || [])
  .filter(a => coincideHistorial(`${a.local} ${a.visitante} ${a.categoria}`)))
const rechazosFiltrados = computed(() => (detalle.value?.rechazos || [])
  .filter(r => coincideHistorial(`${r.local} ${r.visitante} ${r.categoria}`)))
// Equipos que más dirigió (local o visitante), para filtrar con un toque
const equiposHistorial = computed(() => {
  const cuenta = {}
  for (const x of detalle.value?.partidos || []) {
    for (const equipo of [x.local, x.visitante]) {
      const nombre = String(equipo || '').trim()
      if (nombre) cuenta[nombre] = (cuenta[nombre] || 0) + 1
    }
  }
  return Object.entries(cuenta)
    .map(([equipo, cantidad]) => ({ equipo, cantidad }))
    .sort((a, b) => b.cantidad - a.cantidad || a.equipo.localeCompare(b.equipo, 'es'))
    .slice(0, 12)
})

const abrirDetalle = async (f) => {
  seleccionada.value = f
  filtroHistorial.value = ''
  detalle.value = null
  cargandoDetalle.value = true
  const res = await api.get({ entity: 'designaciones', action: 'obtenerDetalleReparto', payload: { anio: anio.value, funcion: funcion.value, id: f.id } })
  cargandoDetalle.value = false
  detalle.value = res?.ok ? res.payload : { categorias: [], partidos: [], rechazos: [], ausencias: [] }
}

// Excel con lo que se ve (período, pestaña, grupo y búsqueda): Reparto, Partidos (historial) y Rechazos
const exportando = ref(false)
const exportarExcel = async () => {
  if (exportando.value || !filas.value.length) return
  exportando.value = true
  try {
    const res = await api.get({ entity: 'designaciones', action: 'obtenerHistorialReparto', payload: { anio: anio.value, funcion: funcion.value } })
    if (!res?.ok) throw new Error(res?.message || 'No se pudo armar el Excel')
    const ids = new Set(filas.value.map(p => p.id))
    const ExcelJS = await cargarExcelJS()
    const libro = new ExcelJS.Workbook()
    const hoja = (nombre, columnas, datos) => {
      const ws = libro.addWorksheet(nombre)
      ws.columns = columnas.map(([header, key, width]) => ({ header, key, width }))
      datos.forEach(d => ws.addRow(d))
      ws.getRow(1).font = { bold: true }
      ws.views = [{ state: 'frozen', ySplit: 1 }]
      ws.autoFilter = { from: { row: 1, column: 1 }, to: { row: 1, column: columnas.length } }
    }
    hoja('Reparto', [['Apellido', 'apellido', 20], ['Nombre', 'nombre', 20], ['Grupo', 'grupo', 14], ['Partidos', 'partidos', 10],
      ['Próximos', 'proximos', 10], ['Último jugado', 'ultimo', 14], ['Rechazos', 'rechazos', 10], ['No se presentó', 'noSePresento', 14], ['Categorías', 'categorias', 50]],
    filas.value.map(p => ({ ...p, ultimo: fechaCorta(p.ultimo), categorias: p.categorias.map(c => `${c.categoria} (${c.cantidad})`).join(', ') })))
    hoja('Partidos', [['Apellido', 'apellido', 20], ['Nombre', 'nombre', 20], ['Fecha', 'fecha', 12], ['Hora', 'horario', 8],
      ['Categoría', 'categoria', 24], ['Local', 'local', 22], ['Visitante', 'visitante', 22], ['Cancha', 'cancha', 30]],
    res.payload.partidos.filter(x => ids.has(Number(x.id_persona))))
    if (hayRechazos.value) {
      hoja('Rechazos', [['Apellido', 'apellido', 20], ['Nombre', 'nombre', 20], ['Fecha', 'fecha', 12], ['Categoría', 'categoria', 24],
        ['Local', 'local', 22], ['Visitante', 'visitante', 22], ['Motivo', 'motivo', 40], ['Estado', 'estado', 14]],
      res.payload.rechazos.filter(x => ids.has(Number(x.id_persona)))
        .map(x => ({ ...x, motivo: etiquetaMotivoRechazo(x.motivo), estado: estadoRechazo(x.estado).texto })))
    }
    const ausencias = (res.payload.ausencias || []).filter(x => ids.has(Number(x.id_persona)))
    if (ausencias.length) {
      hoja('No se presentó', [['Apellido', 'apellido', 20], ['Nombre', 'nombre', 20], ['Fecha', 'fecha', 12], ['Categoría', 'categoria', 24],
        ['Local', 'local', 22], ['Visitante', 'visitante', 22], ['Motivo', 'motivo', 40], ['Marcado por', 'marcado_por', 20]], ausencias)
    }
    const blob = new Blob([await libro.xlsx.writeBuffer()], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' })
    const url = URL.createObjectURL(blob)
    const enlace = document.createElement('a')
    enlace.href = url
    enlace.download = `Reparto_${ETIQUETA_PERSONA[funcion.value].split(' ')[0]}_${(datos.value?.periodo || '').replace(/\s+/g, '_')}.xlsx`
    enlace.click()
    URL.revokeObjectURL(url)
  } catch (err) {
    console.error('Error al exportar el reparto:', err)
    toast({ titulo: 'No se pudo descargar el Excel', mensaje: err.message, tipo: 'danger' })
  } finally {
    exportando.value = false
  }
}

watch(funcion, cargar)
onMounted(cargar)
</script>

<style scoped>
.resumen-valor {
  font-size: 1.4rem;
  font-weight: 800;
  line-height: 1.1;
  color: var(--bs-body-color);
}

.fila-persona {
  cursor: pointer;
}

.cantidad {
  min-width: 1.6rem;
  text-align: right;
}

.cantidad-celular {
  font-size: 1.4rem;
  line-height: 1;
}

.barra {
  position: relative;
  height: 10px;
  border-radius: 6px;
  background: var(--bs-secondary-bg);
  overflow: visible;
}

.barra-relleno {
  height: 100%;
  border-radius: 6px;
  min-width: 2px;
}

.relleno-normal {
  background: var(--bs-secondary);
}

.relleno-bajo {
  background: var(--bs-warning);
}

.relleno-alto {
  background: var(--bs-danger);
}

.barra-promedio {
  position: absolute;
  top: -3px;
  bottom: -3px;
  width: 2px;
  background: var(--bs-body-color);
  opacity: 0.6;
}

.categoria {
  width: 40%;
  flex-shrink: 0;
}

.min-w-0 {
  min-width: 0;
}
</style>
