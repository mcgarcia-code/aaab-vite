<template>
  <div class="full-screen-wrapper px-3 px-md-4">
    <div class="admin-panel animate__animated animate__fadeIn">

      <div class="card shadow border-0 w-100 mx-auto bg-white mb-4 radio-12 overflow-hidden">

        <div class="card-header bg-white py-3 d-flex flex-column flex-md-row justify-content-between align-items-md-center border-bottom gap-3">
          <p class="seccion-descripcion">Orden de mérito de tu grupo · {{ delGrupo.length }} árbitros · {{ parejas.length }} parejas</p>

          <div class="d-flex flex-wrap gap-2 align-items-center justify-content-center mt-2 mt-md-0">
            <BotonHerramienta tipo="excel" :disabled="!unidades.length" @click="exportarExcel" />
            <BotonHerramienta
              v-if="!esAutomatico(pestana)"
              tipo="enlace"
              texto="Orden automático"
              icono="bi-arrow-repeat"
              :solo-icono-en-celular="false"
              @click="volverAutomatico"
            />
            <BotonHerramienta
              tipo="nuevo"
              texto="Guardar orden"
              icono="bi-floppy"
              :solo-icono-en-celular="false"
              :cargando="guardando"
              :disabled="!hayCambios(pestana) || guardando"
              @click="guardar"
            />
          </div>
        </div>

        <div class="card-body p-2 p-md-3 bg-white">
          <EstadoCargando v-if="cargando && !grupos.length" texto="Cargando orden de mérito" />

          <EstadoVacio v-else-if="!grupos.length" icono="bi-people" titulo="No tenés grupos a cargo" mensaje="Cuando te asignen un grupo vas a ver acá a sus árbitros." />

          <template v-else>
            <PestanasSeccion v-model="pestana" :pestanas="PESTANAS_MERITO" llenar class="mb-3" />

            <div class="row g-2 align-items-end mb-3">
              <div class="col-12 col-md-4">
                <label for="merito-grupo" class="form-label small fw-bold text-muted mb-1">Grupo</label>
                <select id="merito-grupo" class="form-select form-select-sm shadow-none" :value="idGrupo" :disabled="cargando" @change="cambiarFiltro('grupo', Number($event.target.value), $event)">
                  <option v-for="g in grupos" :key="g.id" :value="g.id">{{ nombreGrupo(g) }}</option>
                </select>
              </div>
              <div v-if="pestana === 'nivel'" class="col-12 col-md-3">
                <label for="merito-anio" class="form-label small fw-bold text-muted mb-1">Observaciones de</label>
                <select id="merito-anio" v-model="anioObservaciones" class="form-select form-select-sm shadow-none">
                  <option v-for="anio in aniosObservaciones" :key="anio" :value="anio">{{ anio }}</option>
                </select>
              </div>
              <div v-if="pestana === 'notas'" class="col-12 col-md-5">
                <label for="merito-asamblea" class="form-label small fw-bold text-muted mb-1">Notas de</label>
                <select id="merito-asamblea" class="form-select form-select-sm shadow-none" :value="idAsamblea" :disabled="cargando || !asambleas.length" @change="cambiarFiltro('asamblea', Number($event.target.value), $event)">
                  <option v-if="!asambleas.length" :value="null">No hay asambleas cargadas</option>
                  <option v-for="a in asambleas" :key="a.id" :value="a.id">{{ a.titulo }} ({{ fechaArg(a.fecha) }}) y su recuperatorio</option>
                </select>
              </div>
              <div class="col-12 col-md-auto ms-md-auto d-flex gap-2">
                <div class="btn-group btn-group-sm flex-grow-1" role="group" aria-label="Ver por">
                  <button type="button" class="btn" :class="vista === 'individual' ? 'btn-dark' : 'btn-outline-secondary'" :aria-pressed="vista === 'individual'" @click="vista = 'individual'">
                    <i class="bi bi-person me-1"></i>Individual
                  </button>
                  <button type="button" class="btn" :class="vista === 'parejas' ? 'btn-dark' : 'btn-outline-secondary'" :aria-pressed="vista === 'parejas'" @click="vista = 'parejas'">
                    <i class="bi bi-people me-1"></i>Parejas
                  </button>
                </div>
                <button type="button" class="btn btn-sm btn-outline-danger fw-bold text-nowrap" @click="mostrarModalParejas = true">
                  <i class="bi bi-pencil me-1"></i>Editar parejas
                </button>
              </div>
            </div>

            <div class="alert alert-light border small py-2 px-3 mb-3 d-flex gap-2">
              <i class="bi bi-info-circle text-muted"></i>
              <span>{{ textoAviso }}</span>
            </div>

            <div v-if="tramosLeyenda.length" class="d-flex flex-wrap gap-1 mb-3">
              <span v-for="t in tramosLeyenda" :key="t.texto" class="badge rounded-pill border" :class="t.clase">{{ t.texto }}</span>
            </div>

            <EstadoCargando v-if="cargando" texto="Cargando árbitros" />

            <EstadoVacio v-else-if="!unidades.length" icono="bi-person-x" titulo="El grupo no tiene árbitros activos" />

            <template v-else>
              <!-- Celular: tarjetas -->
              <ol class="list-unstyled d-md-none d-flex flex-column gap-2 mb-0">
                <li
                  v-for="(u, i) in unidades"
                  :key="u.join('-')"
                  class="tarjeta-merito d-flex gap-2 align-items-center border rounded-3 p-2"
                  :class="{ 'es-pareja': u.length > 1, 'movida': esMovida(u) }"
                >
                  <span class="puesto" :class="{ 'puesto-top': i < 3 }">{{ i + 1 }}</span>
                  <div class="flex-grow-1 min-w-0 d-flex flex-column gap-2">
                    <span v-if="vista === 'parejas'" class="badge rounded-pill align-self-start" :class="u.length > 1 ? 'text-bg-primary' : 'text-bg-light border'">
                      {{ u.length > 1 ? 'Pareja' : 'Sin pareja' }}
                    </span>
                    <div v-for="id in u" :key="id" class="miembro d-flex flex-column gap-1">
                      <span class="fw-bold small text-break">{{ nombreArbitro(porId[id]) }}</span>
                      <div class="d-flex flex-wrap gap-1">
                        <span v-if="porId[id].externo" class="badge rounded-pill text-bg-light border">Otro grupo: {{ porId[id].grupo || '—' }}</span>
                        <span v-if="porId[id].suspension" class="badge rounded-pill text-bg-danger"><i class="bi bi-slash-circle me-1"></i>{{ textoSuspension(porId[id].suspension) }}</span>
                        <span v-if="porId[id].licencia" class="badge rounded-pill text-bg-warning"><i class="bi bi-calendar-x me-1"></i>{{ textoLicencia(porId[id].licencia) }}</span>
                      </div>
                      <div class="d-flex flex-wrap gap-1 align-items-center texto-075 text-muted">
                        <template v-if="pestana === 'disponibilidad'">
                          <span class="badge rounded-pill border" :class="TRAMOS_DISPONIBILIDAD[tramoDisponibilidad(porId[id])].clase">{{ TRAMOS_DISPONIBILIDAD[tramoDisponibilidad(porId[id])].texto }}</span>
                          <span>Sáb <span class="badge rounded-pill border" :class="claseDia(porId[id].sabado)">{{ textoDia(porId[id].sabado) }}</span></span>
                          <span>Dom <span class="badge rounded-pill border" :class="claseDia(porId[id].domingo)">{{ textoDia(porId[id].domingo) }}</span></span>
                        </template>
                        <template v-else-if="pestana === 'notas'">
                          <span class="badge rounded-pill border" :class="TRAMOS_NOTAS[tramoNotas(porId[id])].clase">{{ TRAMOS_NOTAS[tramoNotas(porId[id])].texto }}</span>
                          <span>T {{ textoExamen(porId[id].teorico) }}</span>
                          <span>F {{ textoExamen(porId[id].fisico) }}</span>
                        </template>
                        <template v-else>
                          <span class="fw-bold text-body">Promedio {{ textoPromedio(resumenDe(porId[id])) }}</span>
                          <span v-if="resumenDe(porId[id]).cantidad">· {{ resumenDe(porId[id]).cantidad }} {{ resumenDe(porId[id]).cantidad === 1 ? 'observación' : 'observaciones' }}</span>
                          <span v-if="resumenDe(porId[id]).ultima">· Última {{ textoUltimaObservacion(resumenDe(porId[id])) }}</span>
                        </template>
                      </div>
                    </div>
                  </div>
                  <div class="d-flex flex-column gap-1">
                    <button type="button" class="btn btn-sm btn-light border btn-flecha" :disabled="i === 0" :aria-label="'Subir a ' + nombreUnidad(u)" @click="mover(i, -1)"><i class="bi bi-chevron-up"></i></button>
                    <button type="button" class="btn btn-sm btn-light border btn-flecha" :disabled="i === unidades.length - 1" :aria-label="'Bajar a ' + nombreUnidad(u)" @click="mover(i, 1)"><i class="bi bi-chevron-down"></i></button>
                  </div>
                </li>
              </ol>

              <!-- Computadora: tabla -->
              <div class="d-none d-md-block table-responsive border rounded shadow-sm">
                <table class="table align-middle mb-0 texto-08">
                  <thead class="table-light">
                    <tr>
                      <th class="text-uppercase text-muted text-center" style="width: 56px;">#</th>
                      <th class="text-uppercase text-muted">Árbitro</th>
                      <template v-if="pestana === 'nivel'">
                        <th class="text-uppercase text-muted text-center">Promedio</th>
                        <th class="text-uppercase text-muted text-center">Observaciones</th>
                        <th class="text-uppercase text-muted">Última</th>
                      </template>
                      <th v-else class="text-uppercase text-muted">Tramo</th>
                      <template v-if="pestana === 'notas'">
                        <th class="text-uppercase text-muted">Teórico</th>
                        <th class="text-uppercase text-muted">Físico</th>
                      </template>
                      <template v-if="pestana === 'disponibilidad'">
                        <th class="text-uppercase text-muted text-center">Sábado</th>
                        <th class="text-uppercase text-muted text-center">Domingo</th>
                        <th class="text-uppercase text-muted text-center">Horas</th>
                      </template>
                      <th v-if="pestana !== 'nivel'" class="text-uppercase text-muted text-center" title="Puesto del árbitro en la pestaña Nivel. Desempata cuando dos árbitros quedan iguales.">
                        Puesto nivel <i class="bi bi-question-circle"></i>
                      </th>
                      <th class="text-uppercase text-muted text-center" style="width: 90px;">Mover</th>
                    </tr>
                  </thead>
                  <tbody>
                    <template v-for="(u, i) in unidades" :key="u.join('-')">
                      <tr
                        v-for="(id, k) in u"
                        :key="id"
                        :class="{ 'fila-pareja': u.length > 1, 'pareja-primera': u.length > 1 && k === 0, 'movida': esMovida(u) }"
                      >
                        <td v-if="k === 0" :rowspan="u.length" class="text-center"><span class="puesto" :class="{ 'puesto-top': i < 3 }">{{ i + 1 }}</span></td>
                        <td>
                          <div class="fw-bold">{{ nombreArbitro(porId[id]) }}</div>
                          <div class="d-flex flex-wrap gap-1 mt-1">
                            <span v-if="u.length > 1 && k === 0" class="badge rounded-pill text-bg-primary"><i class="bi bi-people me-1"></i>Pareja</span>
                            <span v-if="porId[id].externo" class="badge rounded-pill text-bg-light border">Otro grupo: {{ porId[id].grupo || '—' }}</span>
                            <span v-if="porId[id].suspension" class="badge rounded-pill text-bg-danger"><i class="bi bi-slash-circle me-1"></i>{{ textoSuspension(porId[id].suspension) }}</span>
                            <span v-if="porId[id].licencia" class="badge rounded-pill text-bg-warning"><i class="bi bi-calendar-x me-1"></i>{{ textoLicencia(porId[id].licencia) }}</span>
                          </div>
                        </td>
                        <td v-if="pestana === 'notas'"><span class="badge rounded-pill border" :class="TRAMOS_NOTAS[tramoNotas(porId[id])].clase">{{ TRAMOS_NOTAS[tramoNotas(porId[id])].texto }}</span></td>
                        <td v-if="pestana === 'disponibilidad'"><span class="badge rounded-pill border" :class="TRAMOS_DISPONIBILIDAD[tramoDisponibilidad(porId[id])].clase">{{ TRAMOS_DISPONIBILIDAD[tramoDisponibilidad(porId[id])].texto }}</span></td>
                        <template v-if="pestana === 'nivel'">
                          <td class="text-center fw-bold">{{ textoPromedio(resumenDe(porId[id])) }}</td>
                          <td class="text-center">{{ resumenDe(porId[id]).cantidad }}</td>
                          <td>{{ textoUltimaObservacion(resumenDe(porId[id])) }}</td>
                        </template>
                        <template v-if="pestana === 'notas'">
                          <td>{{ textoExamen(porId[id].teorico) }}</td>
                          <td>{{ textoExamen(porId[id].fisico) }}</td>
                        </template>
                        <template v-if="pestana === 'disponibilidad'">
                          <td class="text-center"><span class="badge rounded-pill border" :class="claseDia(porId[id].sabado)">{{ textoDia(porId[id].sabado) }}</span></td>
                          <td class="text-center"><span class="badge rounded-pill border" :class="claseDia(porId[id].domingo)">{{ textoDia(porId[id].domingo) }}</span></td>
                        </template>
                        <td v-if="pestana === 'disponibilidad'" class="text-center">{{ Math.round(horasDisponibles(porId[id])) }} h</td>
                        <td v-if="pestana !== 'nivel'" class="text-center">{{ porId[id].externo ? '—' : puestoNivel(id) + 1 }}</td>
                        <td v-if="k === 0" :rowspan="u.length" class="text-center">
                          <div class="d-inline-flex gap-1">
                            <button type="button" class="btn btn-sm btn-light border btn-flecha" :disabled="i === 0" :aria-label="'Subir a ' + nombreUnidad(u)" @click="mover(i, -1)"><i class="bi bi-chevron-up"></i></button>
                            <button type="button" class="btn btn-sm btn-light border btn-flecha" :disabled="i === unidades.length - 1" :aria-label="'Bajar a ' + nombreUnidad(u)" @click="mover(i, 1)"><i class="bi bi-chevron-down"></i></button>
                          </div>
                        </td>
                      </tr>
                    </template>
                  </tbody>
                </table>
              </div>

              <p class="small text-muted mt-3 mb-0 d-flex align-items-center gap-2">
                <i class="bi bi-clock-history"></i>{{ textoGuardado }}
              </p>
            </template>
          </template>
        </div>
      </div>
    </div>

    <ModalParejas
      :show="mostrarModalParejas"
      :parejas="parejas"
      :arbitros-grupo="delGrupo"
      :por-id="porId"
      @close="mostrarModalParejas = false"
      @cambio="cargar({ conservarOrdenes: true })"
    />
  </div>
</template>

<script setup>
import { ref, computed, inject, onMounted } from 'vue'
import { onBeforeRouteLeave, useRouter } from 'vue-router'
import { useHead } from '@unhead/vue'
import BotonHerramienta from '@/components/comunes/BotonHerramienta.vue'
import EstadoCargando from '@/components/comunes/EstadoCargando.vue'
import EstadoVacio from '@/components/comunes/EstadoVacio.vue'
import PestanasSeccion from '@/components/comunes/PestanasSeccion.vue'
import ModalParejas from '@/components/panel-arbitro/coordinadores/orden-merito/ModalParejas.vue'
import { fechaArg, fechaHoraArg } from '@/utils/fechas'
import { crearPlanillaExcel, pintarCabeceraExcel, pintarCeldaExcel, anchosColumnasExcel, descargarLibroExcel } from '@/composables/useExcelPlanilla'
import {
  useOrdenMerito, PESTANAS_MERITO, TRAMOS_NOTAS, TRAMOS_DISPONIBILIDAD,
  tramoNotas, tramoDisponibilidad, horasDisponibles, textoExamen, textoDia, claseDia,
  textoLicencia, textoSuspension, nombreArbitro, textoPromedio, textoUltimaObservacion
} from '@/composables/useOrdenMerito'

useHead({
  title: 'Orden de mérito | AAAB',
  meta: [{ name: 'description', content: 'Orden de mérito de los árbitros de tu grupo por nivel, notas y disponibilidad.' }]
})

const toast = inject('toast')
const notificar = inject('notificar')
const router = useRouter()

const {
  cargando, guardando, grupos, idGrupo, asambleas, idAsamblea, parejas,
  pestana, vista, infoGuardado, movidos,
  anioObservaciones, aniosObservaciones, resumenDe,
  porId, delGrupo, unidades, puestoNivel,
  esAutomatico, hayCambios, hayCambiosSinGuardar,
  cargar, guardar, mover, volverAutomatico
} = useOrdenMerito({ toast })

const mostrarModalParejas = ref(false)

const nombreGrupo = (g) => [g.nombre, g.subgrupo].filter(Boolean).join(' · ')
const nombreUnidad = (u) => u.map(id => nombreArbitro(porId.value[id])).join(' y ')
const esMovida = (u) => u.some(id => movidos.value.includes(id))

const tramosLeyenda = computed(() => {
  if (pestana.value === 'notas') return TRAMOS_NOTAS
  if (pestana.value === 'disponibilidad') return TRAMOS_DISPONIBILIDAD.filter((t, i) => i !== 2)
  return []
})

const textoAviso = computed(() => {
  const parejasTexto = vista.value === 'parejas' ? ' Cada pareja ocupa un puesto y se mueve junta.' : ''
  const bases = {
    nivel: 'Ordenado por el promedio del puntaje final de las observaciones aprobadas del año elegido. Este orden desempata Notas y Disponibilidad.',
    notas: 'Ordenado por la asamblea elegida y su recuperatorio: en cada examen vale el recuperatorio si lo aprobó ahí.',
    disponibilidad: 'Ordenado por la disponibilidad que cargó cada árbitro.'
  }
  const base = bases[pestana.value]
  const ajuste = esAutomatico(pestana.value)
    ? ' Podés ajustarlo con las flechas y guardarlo.'
    : ' Lo ajustaste a mano: si cambian los datos tu orden no se toca. Con «Orden automático» volvés al cálculo.'
  return base + ajuste + parejasTexto
})

const textoGuardado = computed(() => {
  if (hayCambios(pestana.value)) return 'Cambios sin guardar'
  const info = infoGuardado.value[pestana.value]
  if (!info) return 'Orden automático.'
  return `Guardado el ${fechaHoraArg(info.fecha)} por ${info.por || '—'}`
})

// Cambiar de grupo o de asamblea recarga y descarta lo que no se guardó
const cambiarFiltro = (campo, valor, evento) => {
  const aplicar = () => {
    if (campo === 'grupo') idGrupo.value = valor
    else idAsamblea.value = valor
    cargar()
  }
  if (!hayCambiosSinGuardar.value) return aplicar()
  evento.target.value = campo === 'grupo' ? idGrupo.value : idAsamblea.value
  notificar({
    titulo: '¿Descartar los cambios?',
    mensaje: 'Hay un orden sin guardar. Si seguís, se pierde.',
    tipo: 'danger',
    textoConfirmar: 'Descartar',
    alConfirmar: aplicar
  })
}

let salirSinPreguntar = false
onBeforeRouteLeave((to) => {
  if (salirSinPreguntar || !hayCambiosSinGuardar.value) return true
  notificar({
    titulo: '¿Salir sin guardar?',
    mensaje: 'Hay un orden sin guardar. Si salís, se pierde.',
    tipo: 'danger',
    textoConfirmar: 'Salir',
    alConfirmar: () => {
      salirSinPreguntar = true
      router.push(to.fullPath)
    }
  })
  return false
})

const exportarExcel = async () => {
  const etiqueta = PESTANAS_MERITO.find(p => p.clave === pestana.value)?.etiqueta || ''
  const { libro, hoja } = await crearPlanillaExcel(`Orden ${etiqueta}`)
  hoja.addRow(['Puesto', 'Árbitro', 'Grupo', 'Pareja', 'Tramo', `Promedio obs. ${anioObservaciones.value}`, 'Observaciones', 'Teórico', 'Físico', 'Sábado', 'Domingo', 'Licencia', 'Suspensión'])
  pintarCabeceraExcel(hoja, 30)
  unidades.value.forEach((u, i) => {
    u.forEach(id => {
      const a = porId.value[id]
      const otro = u.find(x => x !== id)
      const tramo = pestana.value === 'notas'
        ? TRAMOS_NOTAS[tramoNotas(a)].texto
        : pestana.value === 'disponibilidad' ? TRAMOS_DISPONIBILIDAD[tramoDisponibilidad(a)].texto : ''
      const fila = hoja.addRow([
        i + 1, nombreArbitro(a), a.grupo || '', otro ? nombreArbitro(porId.value[otro]) : '', tramo,
        textoPromedio(resumenDe(a)), resumenDe(a).cantidad,
        textoExamen(a.teorico), textoExamen(a.fisico), textoDia(a.sabado), textoDia(a.domingo),
        textoLicencia(a.licencia), textoSuspension(a.suspension)
      ])
      fila.eachCell({ includeEmpty: true }, (celda, columna) => pintarCeldaExcel(celda, '', { izquierda: columna > 1 }))
    })
  })
  anchosColumnasExcel(hoja, [8, 30, 18, 30, 20, 16, 14, 28, 28, 14, 14, 30, 30])
  const grupo = grupos.value.find(g => g.id === idGrupo.value)
  await descargarLibroExcel(libro, `Orden_merito_${etiqueta}_${grupo ? nombreGrupo(grupo).replace(/\W+/g, '_') : 'grupo'}.xlsx`)
}

onMounted(() => cargar())
</script>

<style scoped>
.min-w-0 { min-width: 0; }
.texto-075 { font-size: 0.75rem; }
.texto-08 { font-size: 0.8rem; }

.puesto {
  width: 34px;
  height: 34px;
  min-width: 34px;
  border-radius: 10px;
  background: var(--t-chip, #f1f5f9);
  color: var(--t-texto, #0f172a);
  display: inline-flex;
  align-items: center;
  justify-content: center;
  font-weight: 800;
  font-variant-numeric: tabular-nums;
}

.puesto-top {
  background: #dc2626;
  color: #fff;
}

.btn-flecha {
  width: 34px;
  height: 30px;
  padding: 0;
  display: inline-flex;
  align-items: center;
  justify-content: center;
}

.tarjeta-merito.es-pareja {
  border-color: var(--bs-primary-border-subtle) !important;
}

.tarjeta-merito .miembro + .miembro {
  border-top: 1px dashed var(--t-tarjeta-borde, #e2e8f0);
  padding-top: 8px;
}

.fila-pareja td {
  background-color: var(--t-superficie, #f8fafc);
}

.fila-pareja:not(.pareja-primera) td {
  border-top: 1px dashed var(--t-tarjeta-borde, #e2e8f0);
}

.movida,
.movida td {
  animation: destello-merito 0.9s ease-out;
}

@keyframes destello-merito {
  from { background-color: var(--bs-warning-bg-subtle); }
}

@media (prefers-reduced-motion: reduce) {
  .movida,
  .movida td { animation: none; }
}
</style>
