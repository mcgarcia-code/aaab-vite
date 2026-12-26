<template>
  <!-- Todo lo de un árbitro en un solo lugar: exámenes, asistencia a reuniones y observaciones -->
  <ModalBase :show="!!arbitro" maxWidth="860px" @close="emit('close')">
    <template #header>
      <div class="text-center w-100">
        <span class="fw-bold fs-5 text-uppercase">{{ arbitro?.apellido }}, {{ arbitro?.nombre }}</span>
        <div v-if="nombreGrupo" class="small text-muted">{{ nombreGrupo }}</div>
      </div>
    </template>

    <EstadoCargando v-if="cargando" texto="Cargando la ficha" />
    <EstadoError v-else-if="error" @reintentar="cargar" />

    <div v-else class="text-start">
      <div class="d-flex justify-content-end align-items-center gap-2 mb-3">
        <label for="ficha-anio" class="small fw-bold text-muted mb-0">Año</label>
        <select id="ficha-anio" v-model="anio" class="form-select form-select-sm shadow-none fw-semibold w-auto">
          <option v-for="a in anios" :key="a" :value="a">{{ a }}</option>
        </select>
      </div>

      <div class="row g-2 mb-4">
        <div v-for="d in resumen" :key="d.etiqueta" class="col-6 col-md">
          <div class="dato h-100">
            <div class="valor" :class="d.clase">{{ d.valor }}</div>
            <div class="etiqueta">{{ d.etiqueta }}</div>
            <div v-if="d.detalle" class="detalle">{{ d.detalle }}</div>
          </div>
        </div>
      </div>

      <template v-if="evolucion.length > 1">
        <h6 class="fw-bold">Año a año</h6>
        <div class="table-responsive mb-4">
          <table class="table table-sm align-middle small mb-0">
            <thead class="table-light">
              <tr>
                <th>Año</th>
                <th v-if="veGeneral">Teórico</th>
                <th v-if="veGeneral">Físico</th>
                <th v-if="veObservaciones">Observaciones</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="e in evolucion" :key="e.anio">
                <td class="fw-bold">{{ e.anio }}</td>
                <td v-if="veGeneral">{{ e.teorico }}</td>
                <td v-if="veGeneral">{{ e.fisico }}</td>
                <td v-if="veObservaciones">{{ e.observaciones }}</td>
              </tr>
            </tbody>
          </table>
        </div>
      </template>

      <template v-if="veGeneral">
        <h6 class="fw-bold">Exámenes {{ anio }}</h6>
        <p v-if="!examenesDelAnio.length" class="small text-muted">No tiene exámenes cargados.</p>
        <div v-for="ex in examenesDelAnio" :key="ex.id" class="fila">
          <div class="min-w-0">
            <div class="fw-semibold text-break">{{ ex.titulo }}</div>
            <div class="small text-muted">{{ ex.fecha }}</div>
          </div>
          <div class="d-flex flex-wrap justify-content-end gap-1">
            <span v-for="tipo in TIPOS_EXAMEN" :key="tipo" class="estado-pill" :class="CLASES[ex[tipo].resultado] || 'estado-gris'">
              {{ ETIQUETAS_TIPO[tipo] }}: {{ ex[tipo].texto }}
            </span>
          </div>
        </div>

        <h6 class="fw-bold mt-4">Reuniones {{ anio }}</h6>
        <p v-if="!reunionesDelAnio.length" class="small text-muted">No tiene asistencias cargadas.</p>
        <div v-for="r in reunionesDelAnio" :key="r.id" class="fila">
          <div class="min-w-0">
            <div class="fw-semibold text-break">{{ r.titulo || 'Reunión' }}</div>
            <div class="small text-muted">{{ r.fecha_formateada }}</div>
          </div>
          <span class="estado-pill" :class="r.asistencia === 'presente' ? 'estado-verde' : 'estado-naranja'">{{ r.asistencia === 'presente' ? 'Presente' : 'Ausente' }}</span>
        </div>
      </template>

      <template v-if="veObservaciones">
        <h6 class="fw-bold mt-4">Observaciones {{ anio }}</h6>
        <p v-if="!observacionesDelAnio.length" class="small text-muted">No tiene observaciones.</p>
        <div v-for="o in observacionesDelAnio" :key="o.id" class="fila">
          <div class="min-w-0">
            <div class="fw-semibold text-break">{{ o.equipo_local }} vs {{ o.equipo_visitante }}</div>
            <div class="small text-muted">{{ fechaArg(o.fecha_partido, 'Sin fecha') }}<template v-if="o.nombre_observador"> · Observó {{ o.nombre_observador }}</template></div>
            <FechasObservacion class="mt-1" :cargada="o.creado_en" :aprobada="o.aprobada_el" :estado="o.estado" />
          </div>
          <div class="d-flex align-items-center gap-2 flex-shrink-0">
            <span v-if="tienePuntaje(o)" class="fw-bold">{{ o.puntaje_final }}</span>
            <span class="estado-pill" :class="estadoObs(o) === 'aprobada' ? 'estado-verde' : 'estado-ambar'">{{ estadoObs(o) === 'aprobada' ? 'Aprobada' : 'Pendiente' }}</span>
          </div>
        </div>
      </template>
    </div>
  </ModalBase>
</template>

<script setup>
import { ref, computed, watch } from 'vue'
import { api, listaDe } from '@/api/api'
import ModalBase from '@/components/ModalBase.vue'
import EstadoCargando from '@/components/comunes/EstadoCargando.vue'
import EstadoError from '@/components/comunes/EstadoError.vue'
import { useReglasExamen } from '@/composables/useReglasExamen'
import { anioActual, conAnioActual } from '@/utils/anios'
import { fechaArg, fechaATimestamp } from '@/utils/fechas'
import FechasObservacion from '@/components/observaciones/FechasObservacion.vue'
import { formatoPromedio, promedioPuntajes, tienePuntaje } from '@/utils/observaciones'
import { TIPOS_EXAMEN, indiceNotas, indiceAsistencias, resultadoExamen } from '@/utils/examenesArbitros'

const props = defineProps({
  arbitro: { type: Object, default: null },       // { id, apellido, nombre, grupo, subgrupo }; null: cerrada
  modo: { type: String, default: 'admin' },
  veGeneral: { type: Boolean, default: true },    // exámenes y reuniones
  veObservaciones: { type: Boolean, default: true }
})
const emit = defineEmits(['close'])

const ETIQUETAS_TIPO = { teorico: 'Teórico', fisico: 'Físico' }
const CLASES = { aprobado: 'estado-verde', desaprobado: 'estado-rojo', ausente: 'estado-naranja' }
const TEXTOS = { aprobado: 'Aprobado', desaprobado: 'Desaprobado', ausente: 'Ausente', 'no lo hizo': 'No lo hizo' }

const { cargar: cargarReglas, porcentajeTeorico } = useReglasExamen()

const nombreGrupo = computed(() => [props.arbitro?.grupo || props.arbitro?.nombre_grupo, props.arbitro?.subgrupo].filter(Boolean).join(' '))

// ============ CARGA ============
const cargando = ref(false)
const error = ref(false)
const anio = ref(anioActual())
const notas = ref([])
const eventos = ref([])
const evaluaciones = ref([])
const reuniones = ref([])
const asistencias = ref({})

const pedir = async (consulta) => {
  const res = await consulta
  if (!res?.ok) throw new Error(res?.message)
  return listaDe(res)
}

let ultimoPedido = 0
const cargar = async () => {
  const idArbitro = props.arbitro?.id
  if (!idArbitro) return
  const pedido = ++ultimoPedido
  cargando.value = true
  error.value = false
  const payload = { anio: Number(anio.value) }
  try {
    const [n, e, r, a, o] = await Promise.all([
      ...(props.veGeneral
        ? [
            pedir(api.get({ entity: 'examenes', action: 'obtenerExamenesArbitro', payload: { idArbitro } })),
            pedir(api.get({ entity: 'eventos', action: 'obtenerEventosParaExamen' })),
            pedir(api.get({ entity: 'reuniones', action: 'obtenerReuniones', payload })),
            pedir(api.get({ entity: 'reuniones', action: 'obtenerAsistenciasPlanilla', payload })),
          ]
        : [[], [], [], []]),
      props.veObservaciones
        ? pedir(api.get({ entity: 'observaciones', action: props.modo === 'coordinador' ? 'obtenerEvaluacionesCoordinador' : 'obtenerEvaluaciones', payload: {} }))
        : [],
      cargarReglas(),
    ])
    if (pedido !== ultimoPedido) return
    notas.value = n
    eventos.value = e
    reuniones.value = r
    asistencias.value = indiceAsistencias(a)
    evaluaciones.value = o
  } catch (e) {
    console.error('FichaArbitro:', e)
    if (pedido === ultimoPedido) error.value = true
  } finally {
    if (pedido === ultimoPedido) cargando.value = false
  }
}
watch([() => props.arbitro?.id, anio], cargar, { immediate: true })

// ============ EXÁMENES Y REUNIONES ============
const anioDe = (fecha) => {
  const ts = fechaATimestamp(fecha)
  return ts ? String(new Date(ts).getFullYear()) : ''
}

const examenes = computed(() => {
  const id = props.arbitro?.id
  const datos = { notas: indiceNotas(notas.value), asistencias: asistencias.value }
  return eventos.value
    .filter(ev => ['asamblea', 'recuperatorio'].includes(ev.categoria))
    .map(ev => {
      const ts = fechaATimestamp(ev.fecha_evento)
      const examen = { id: ev.id, titulo: ev.titulo || 'Examen', fecha: ev.fecha_formato, anio: anioDe(ev.fecha_evento), ts }
      for (const tipo of TIPOS_EXAMEN) {
        const resultado = resultadoExamen(datos, ev.id, id, tipo, porcentajeTeorico('arbitros', ts))
        const nota = String(datos.notas[`${ev.id}|${id}|${tipo}`]?.calificacion ?? '').trim()
        const conNota = nota && ['aprobado', 'desaprobado'].includes(resultado)
        examen[tipo] = { resultado, texto: [conNota ? nota : '', TEXTOS[resultado] || 'Sin cargar'].filter(Boolean).join(' · ') }
      }
      return examen
    })
    .filter(ex => TIPOS_EXAMEN.some(tipo => ex[tipo].resultado))
    .sort((a, b) => b.ts - a.ts)
})
const examenesDelAnio = computed(() => examenes.value.filter(ex => ex.anio === anio.value))

const reunionesDelAnio = computed(() => reuniones.value
  .filter(r => r.categoria === 'reunion')
  .map(r => ({ ...r, asistencia: asistencias.value[`${r.id}|${props.arbitro?.id}`] }))
  .filter(r => r.asistencia))

// ============ OBSERVACIONES ============
// Como en la planilla: no cuentan las anuladas ni las rechazadas
const estadoObs = (o) => (o.estado || 'pendiente').toLowerCase()
const observaciones = computed(() => evaluaciones.value
  .filter(o => [o.ref1_id, o.ref2_id].some(id => id && Number(id) === Number(props.arbitro?.id)))
  .filter(o => !['anulada', 'rechazada'].includes(estadoObs(o)))
  .sort((a, b) => String(b.fecha_partido || '').localeCompare(String(a.fecha_partido || ''))))
const observacionesDe = (a) => observaciones.value.filter(o => anioDe(o.fecha_partido) === a)
const observacionesDelAnio = computed(() => observacionesDe(anio.value))

const promedioDe = (lista) => formatoPromedio(promedioPuntajes(lista))

// ============ RESUMEN ============
const anios = computed(() => conAnioActual([...eventos.value.map(ev => anioDe(ev.fecha_evento)), ...observaciones.value.map(o => anioDe(o.fecha_partido))]
  .filter(a => a && Number(a) <= Number(anioActual()))))

const ultimo = (lista, tipo) => lista.find(ex => ex[tipo].resultado)?.[tipo]

const resumen = computed(() => {
  const datos = []
  if (props.veGeneral) {
    for (const tipo of TIPOS_EXAMEN) {
      const u = ultimo(examenesDelAnio.value, tipo)
      const color = u?.resultado === 'aprobado' ? 'text-success' : u?.resultado === 'desaprobado' ? 'text-danger' : ''
      datos.push({ etiqueta: `Último ${ETIQUETAS_TIPO[tipo].toLowerCase()}`, valor: u?.texto || '—', clase: color })
    }
    const total = reunionesDelAnio.value.length
    const presentes = reunionesDelAnio.value.filter(r => r.asistencia === 'presente').length
    datos.push({ etiqueta: 'Asistencia a reuniones', valor: total ? `${Math.round(presentes / total * 100)}%` : '—', detalle: total ? `${presentes} de ${total}` : '' })
  }
  if (props.veObservaciones) {
    const promedio = promedioDe(observacionesDelAnio.value)
    datos.push({ etiqueta: 'Observaciones', valor: observacionesDelAnio.value.length, detalle: promedio ? `Promedio ${promedio}` : '' })
  }
  return datos
})

const evolucion = computed(() => anios.value.map(a => {
  const delAnio = examenes.value.filter(ex => ex.anio === a)
  const lista = observacionesDe(a)
  const promedio = promedioDe(lista)
  return {
    anio: a,
    teorico: ultimo(delAnio, 'teorico')?.texto || '—',
    fisico: ultimo(delAnio, 'fisico')?.texto || '—',
    observaciones: lista.length ? `${lista.length}${promedio ? ` · promedio ${promedio}` : ''}` : '—'
  }
}))
</script>

<style scoped>
.dato { padding: 12px 8px; border: 1px solid var(--o-borde, #e2e8f0); border-radius: 12px; text-align: center; }
.valor { font-size: 1.05rem; font-weight: 800; }
.etiqueta { font-size: 0.75rem; font-weight: 600; color: var(--o-texto-medio, #475569); }
.detalle { font-size: 0.72rem; color: var(--o-texto-suave, #64748b); }
.fila { display: flex; justify-content: space-between; align-items: center; gap: 12px; padding: 8px 0; border-bottom: 1px solid var(--o-borde, #f1f5f9); font-size: 0.85rem; }
.min-w-0 { min-width: 0; }
</style>
