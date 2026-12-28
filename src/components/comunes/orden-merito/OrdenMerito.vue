<template>
  <div class="full-screen-wrapper px-3 px-md-4">
    <div class="admin-panel animate__animated animate__fadeIn">

      <div class="card shadow border-0 w-100 mx-auto bg-white mb-4 radio-12 overflow-hidden">

        <div class="card-header bg-white py-3 d-flex flex-column flex-md-row justify-content-between align-items-md-center border-bottom gap-3">
          <p class="seccion-descripcion">
            {{ esAdmin ? 'Orden de mérito por grupo' : 'Orden de mérito de tu grupo' }}<template v-if="idGrupo"> · {{ delGrupo.length }} árbitros · {{ parejas.length }} parejas · {{ sinPareja.length }} sin pareja</template>
          </p>

          <div v-if="idGrupo" class="d-flex flex-wrap gap-2 align-items-center justify-content-center mt-2 mt-md-0">
            <BotonHerramienta
              v-if="esAnioEnCurso && !esAutomatico(pestana)"
              tipo="enlace"
              texto="Orden automático"
              icono="bi-arrow-repeat"
              :solo-icono-en-celular="false"
              @click="volverAutomatico"
            />
            <BotonDescargar :disabled="!unidades.length" :accion="exportarExcel" />
            <BotonHerramienta
              v-if="esAnioEnCurso"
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

          <EstadoVacio
            v-else-if="!grupos.length"
            :error="errorCarga"
            @reintentar="cargar()"
            icono="bi-people"
            :titulo="esAdmin ? 'No hay grupos activos' : 'No tenés grupos a cargo'"
            :mensaje="esAdmin ? '' : 'Cuando te asignen un grupo vas a ver acá a sus árbitros.'"
          />

          <template v-else>
            <!-- Panel admin: primero se elige el grupo -->
            <div v-if="esAdmin" class="mb-3 selector-grupo-admin">
              <label for="merito-grupo-admin" class="form-label small fw-bold text-muted mb-1">Grupo</label>
              <SelectBuscador
                id="merito-grupo-admin"
                :model-value="idGrupo ?? ''"
                :opciones="opcionesGrupos"
                :deshabilitado="cargando"
                placeholder="Elegí un grupo"
                placeholder-busqueda="Buscar grupo..."
                texto-vacio="No hay grupos activos"
                @update:model-value="elegirGrupoAdmin"
              />
            </div>

            <EstadoVacio
              v-if="esAdmin && !idGrupo"
              icono="bi-diagram-3"
              titulo="Elegí un grupo"
              mensaje="Vas a ver y poder ajustar el orden de mérito y las parejas del grupo."
            />

            <template v-else>
            <PestanasSeccion v-model="pestana" :pestanas="pestanasVisibles" llenar class="mb-3" />

            <div class="row g-2 align-items-end mb-3">
              <div v-if="!esAdmin" class="col-12 col-md-3">
                <label for="merito-grupo" class="form-label small fw-bold text-muted mb-1">Grupo</label>
                <select id="merito-grupo" class="form-select campo-filtro shadow-none" :value="idGrupo" :disabled="cargando" @change="cambiarFiltro('grupo', Number($event.target.value), $event)">
                  <option v-for="g in grupos" :key="g.id" :value="g.id">{{ nombreGrupo(g) }}</option>
                </select>
              </div>
              <div class="col-12 col-md-2">
                <label for="merito-anio" class="form-label small fw-bold text-muted mb-1">Año</label>
                <select id="merito-anio" class="form-select campo-filtro shadow-none" :value="anio" :disabled="cargando" @change="cambiarFiltro('anio', $event.target.value, $event)">
                  <option v-for="a in anios" :key="a" :value="a">{{ a }}</option>
                </select>
              </div>
              <div v-if="pestana === 'notas'" class="col-12 col-md-4">
                <label for="merito-asamblea" class="form-label small fw-bold text-muted mb-1">Notas de</label>
                <select id="merito-asamblea" class="form-select campo-filtro shadow-none" :value="idAsamblea" :disabled="cargando || !asambleas.length" @change="cambiarFiltro('asamblea', Number($event.target.value), $event)">
                  <option v-if="!asambleas.length" :value="null">No hay asambleas en {{ anio }}</option>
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
                <button v-if="esAnioEnCurso" type="button" class="btn btn-sm btn-outline-danger fw-bold text-nowrap" @click="mostrarModalParejas = true">
                  <i class="bi bi-pencil me-1"></i>Editar parejas
                </button>
              </div>
            </div>

            <p v-if="!esAnioEnCurso" class="alert alert-warning small py-2 mb-3" role="status">
              <i class="bi bi-archive me-1"></i><strong>Orden de {{ anio }}, solo para consultar.</strong> El que cuenta es el del año en curso. Se muestra con los árbitros y las parejas que tiene hoy el grupo.
            </p>

            <!-- Árbitros del grupo sin pareja asignada -->
            <section v-if="esAnioEnCurso && !cargando && delGrupo.length" class="border rounded-3 p-3 mb-3 small" :class="sinPareja.length ? 'sueltos' : 'sueltos-ok'" aria-labelledby="titulo-sueltos">
              <div class="d-flex flex-wrap justify-content-between align-items-center gap-2">
                <h2 id="titulo-sueltos" class="h6 fw-bold mb-0 d-flex align-items-center gap-2">
                  <template v-if="sinPareja.length">
                    <i class="bi bi-person-exclamation text-warning-emphasis"></i>Sin pareja · {{ sinPareja.length }}
                  </template>
                  <template v-else>
                    <i class="bi bi-check-circle text-success"></i>Todos los árbitros del grupo tienen pareja
                  </template>
                </h2>
                <button v-if="sinPareja.length" type="button" class="btn btn-link btn-sm p-0 text-decoration-none fw-bold" @click="mostrarModalParejas = true">
                  Armar parejas
                </button>
              </div>
              <ul v-if="sinPareja.length" class="list-unstyled d-flex flex-wrap gap-1 mb-0 mt-2">
                <li v-for="a in sinPareja" :key="a.id" class="badge rounded-pill bg-warning-subtle text-warning-emphasis border border-warning-subtle fw-semibold text-wrap text-start">
                  {{ nombreArbitro(a) }}
                </li>
              </ul>
            </section>

            <section class="explicacion border rounded-3 p-3 mb-3 small" aria-labelledby="titulo-explicacion">
              <div class="d-flex justify-content-between align-items-center gap-2">
                <h2 id="titulo-explicacion" class="h6 fw-bold mb-0 d-flex align-items-center gap-2">
                  <i class="bi bi-info-circle text-danger"></i>Cómo está ordenado
                </h2>
                <button type="button" class="btn btn-link btn-sm p-0 text-decoration-none fw-bold" :aria-expanded="mostrarExplicacion" @click="mostrarExplicacion = !mostrarExplicacion">
                  {{ mostrarExplicacion ? 'Ocultar' : 'Ver' }}
                </button>
              </div>

              <div v-if="mostrarExplicacion" class="d-flex flex-column gap-2 mt-2">
                <p class="mb-0">{{ explicacion.intro }}</p>
                <ol class="mb-0 ps-3 d-flex flex-column gap-1">
                  <li v-for="c in explicacion.criterios" :key="c.texto">
                    <span v-if="c.clase" class="badge rounded-pill border me-1" :class="c.clase">{{ c.etiqueta }}</span>{{ c.texto }}
                  </li>
                </ol>
                <p v-if="explicacion.desempate" class="mb-0"><strong>Desempate:</strong> {{ explicacion.desempate }}</p>
                <ul class="mb-0 ps-3 text-muted d-flex flex-column gap-1">
                  <li v-if="!esAnioEnCurso">{{ esAutomatico(pestana) ? 'Es el orden automático.' : 'Es el orden que se guardó a mano ese año.' }}</li>
                  <li v-else-if="esAutomatico(pestana)">Podés ajustar el orden con las flechas y guardarlo.</li>
                  <li v-else class="text-body"><strong>Este orden está ajustado a mano.</strong> Si cambian los datos, no se mueve. Con «Orden automático» volvés al cálculo.</li>
                  <li v-if="esAdmin && esAnioEnCurso">Los cambios que guardes acá los ve también el coordinador del grupo.</li>
                  <li>En «Parejas», cada pareja ocupa un puesto y se mueve junta. En el orden automático va según el integrante que queda más abajo.</li>
                  <li v-if="esAnioEnCurso">Cada año empieza de cero: también el orden guardado a mano. Este es el que se usa para designar en Partidos.</li>
                  <li>Las marcas de licencia y suspensión son avisos: no cambian el orden.</li>
                </ul>
              </div>
            </section>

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
                        <span v-if="vista === 'individual' && !companero(id)" class="badge rounded-pill bg-warning-subtle text-warning-emphasis border border-warning-subtle">Sin pareja</span>
                        <span v-if="porId[id].externo" class="badge rounded-pill text-bg-light border">Otro grupo: {{ porId[id].grupo || '—' }}</span>
                        <span v-if="porId[id].suspension" class="badge rounded-pill text-bg-danger"><i class="bi bi-slash-circle me-1"></i>{{ textoSuspension(porId[id].suspension) }}</span>
                        <span v-if="porId[id].licencia" class="badge rounded-pill text-bg-warning"><i class="bi bi-calendar-x me-1"></i>{{ textoLicencia(porId[id].licencia) }}</span>
                      </div>
                      <div class="d-flex flex-wrap gap-1 align-items-center texto-075 text-muted">
                        <template v-if="pestana === 'disponibilidad'">
                          <span class="badge rounded-pill border" :class="TRAMOS_DISPONIBILIDAD[tramoDisponibilidad(porId[id])].clase">{{ TRAMOS_DISPONIBILIDAD[tramoDisponibilidad(porId[id])].texto }}</span>
                          <span>Sáb <span class="badge rounded-pill border" :class="claseDia(porId[id].sabado)">{{ textoDia(porId[id].sabado) }}</span></span>
                          <span>Dom <span class="badge rounded-pill border" :class="claseDia(porId[id].domingo)">{{ textoDia(porId[id].domingo) }}</span></span>
                          <span>· {{ Math.round(horasDisponibles(porId[id])) }} h disp.</span>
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
                  <div v-if="esAnioEnCurso" class="d-flex flex-column gap-1">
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
                        <th class="text-uppercase text-muted text-center" title="Horas disponibles entre sábado y domingo. Un día FT cuenta como 14 h; un horario, la diferencia entre desde y hasta. Desempata dentro de cada tramo.">
                          Horas disp. (sáb + dom) <i class="bi bi-question-circle"></i>
                        </th>
                      </template>
                      <th v-if="pestana !== 'nivel'" class="text-uppercase text-muted text-center" title="Puesto del árbitro en la pestaña Nivel. Desempata cuando dos árbitros quedan iguales.">
                        Puesto nivel <i class="bi bi-question-circle"></i>
                      </th>
                      <th v-if="esAnioEnCurso" class="text-uppercase text-muted text-center" style="width: 90px;">Mover</th>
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
                            <span v-if="!companero(id)" class="badge rounded-pill bg-warning-subtle text-warning-emphasis border border-warning-subtle">Sin pareja</span>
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
                        <td v-if="k === 0 && esAnioEnCurso" :rowspan="u.length" class="text-center">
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
import BotonDescargar from '@/components/comunes/BotonDescargar.vue'
import BotonHerramienta from '@/components/comunes/BotonHerramienta.vue'
import EstadoCargando from '@/components/comunes/EstadoCargando.vue'
import EstadoVacio from '@/components/comunes/EstadoVacio.vue'
import PestanasSeccion from '@/components/comunes/PestanasSeccion.vue'
import SelectBuscador from '@/components/comunes/SelectBuscador.vue'
import ModalParejas from '@/components/comunes/orden-merito/ModalParejas.vue'
import { fechaArg, fechaHoraArg } from '@/utils/fechas'
import { crearPlanillaExcel, pintarCabeceraExcel, pintarCeldaExcel, anchosColumnasExcel, descargarLibro } from '@/composables/useExcelPlanilla'
import {
  useOrdenMerito, PESTANAS_MERITO, TRAMOS_NOTAS, TRAMOS_DISPONIBILIDAD,
  tramoNotas, tramoDisponibilidad, horasDisponibles, textoExamen, textoDia, claseDia,
  textoLicencia, textoSuspension, nombreArbitro, textoPromedio, textoUltimaObservacion
} from '@/composables/useOrdenMerito'

// Orden de mérito compartido:
//  - modo 'coordinador': sus grupos, ordena a mano, guarda y arma parejas
//  - modo 'admin' (admin, designaciones, secretaría y coordinador general): primero elige el grupo; también ordena, guarda y arma parejas
const props = defineProps({
  modo: { type: String, default: 'coordinador', validator: v => ['coordinador', 'admin'].includes(v) }
})

const esAdmin = computed(() => props.modo === 'admin')

useHead({
  title: 'Orden de mérito | AAAB',
  meta: [{ name: 'description', content: 'Orden de mérito de los árbitros por nivel, notas y disponibilidad.' }]
})

const toast = inject('toast')
const notificar = inject('notificar')
const router = useRouter()

const {
  cargando, errorCarga, guardando, grupos, idGrupo, asambleas, idAsamblea, parejas,
  pestana, vista, infoGuardado, movidos,
  anio, anios, esAnioEnCurso, resumenDe,
  porId, delGrupo, unidades, puestoNivel, companero,
  esAutomatico, hayCambios, hayCambiosSinGuardar,
  cargar, guardar, mover, volverAutomatico
} = useOrdenMerito({ toast, modo: props.modo })

const mostrarModalParejas = ref(false)

// La disponibilidad es la de hoy: no tiene historial
const pestanasVisibles = computed(() => (esAnioEnCurso.value ? PESTANAS_MERITO : PESTANAS_MERITO.filter(p => p.clave !== 'disponibilidad')))

// Árbitros del grupo que no tienen pareja asignada, por apellido
const sinPareja = computed(() => delGrupo.value
  .filter(a => !companero(a.id))
  .sort((a, b) => nombreArbitro(a).localeCompare(nombreArbitro(b))))

const nombreGrupo = (g) => [g.nombre, g.subgrupo].filter(Boolean).join(' · ')
const opcionesGrupos = computed(() => grupos.value.map(g => ({ valor: g.id, etiqueta: nombreGrupo(g) })))

// Panel admin: al elegir el grupo se cargan sus árbitros (si hay orden sin guardar, pregunta antes)
const elegirGrupoAdmin = (valor) => {
  if (!valor || Number(valor) === idGrupo.value) return
  const aplicar = () => {
    idGrupo.value = Number(valor)
    cargar()
  }
  if (!hayCambiosSinGuardar.value) return aplicar()
  notificar({
    titulo: '¿Descartar los cambios?',
    mensaje: 'Hay un orden sin guardar. Si seguís, se pierde.',
    tipo: 'danger',
    textoConfirmar: 'Descartar',
    alConfirmar: aplicar
  })
}
const nombreUnidad = (u) => u.map(id => nombreArbitro(porId.value[id])).join(' y ')
const esMovida = (u) => u.some(id => movidos.value.includes(id))

const mostrarExplicacion = ref(false)

// Explicación de cada pestaña: criterios en orden (con el color del tramo) y desempate
const DESCRIPCION_TRAMOS = {
  notas: [
    'Aprobó el teórico y el físico.',
    'Aprobó solo el teórico.',
    'Aprobó solo el físico.',
    'Desaprobó los dos.',
    'No tiene nota cargada o estuvo ausente.'
  ],
  disponibilidad: [
    'Full time (FT) el sábado y el domingo.',
    'FT un día y un horario el otro.',
    'FT un solo día.',
    'Un horario el sábado y otro el domingo.',
    'Un horario un solo día.',
    'No cargó disponibilidad para el fin de semana.'
  ]
}

const explicacion = computed(() => {
  if (pestana.value === 'nivel') {
    return {
      intro: `Se usa el puntaje final de las observaciones aprobadas de ${anio.value} (las pendientes, rechazadas y anuladas no cuentan). Cada observación cuenta para los dos árbitros del partido.`,
      criterios: [
        { texto: 'Primero los que tienen observaciones ese año, del mayor promedio al menor.' },
        { texto: 'Al final, los que no tienen observaciones aprobadas ese año.' }
      ],
      desempate: 'a igual promedio, va primero el que tiene más observaciones; si también empatan, por apellido. Este orden se usa además para desempatar Notas y Disponibilidad (columna «Puesto nivel»).'
    }
  }
  if (pestana.value === 'notas') {
    return {
      intro: 'Se usa la asamblea elegida y su recuperatorio. En cada examen (teórico y físico) vale el recuperatorio si lo aprobó ahí.',
      criterios: TRAMOS_NOTAS.map((t, i) => ({ etiqueta: t.texto, clase: t.clase, texto: DESCRIPCION_TRAMOS.notas[i] })),
      desempate: 'dentro de cada tramo, mayor nota del teórico, después mayor nivel del físico y después el puesto en Nivel.'
    }
  }
  return {
    intro: 'Se usa la disponibilidad que cargó cada árbitro para el sábado y el domingo.',
    criterios: TRAMOS_DISPONIBILIDAD.map((t, i) => ({ etiqueta: t.texto, clase: t.clase, texto: DESCRIPCION_TRAMOS.disponibilidad[i] })),
    desempate: 'dentro de cada tramo, más horas disponibles en el fin de semana (un día FT cuenta como 14 h) y después el puesto en Nivel.'
  }
})

const textoGuardado = computed(() => {
  if (hayCambios(pestana.value)) return 'Cambios sin guardar'
  const info = infoGuardado.value[pestana.value]
  if (!info) return 'Orden automático.'
  return `Guardado el ${fechaHoraArg(info.fecha)} por ${info.por || '—'}`
})

// Cambiar de grupo, de año o de asamblea recarga y descarta lo que no se guardó
const cambiarFiltro = (campo, valor, evento) => {
  const aplicar = () => {
    if (campo === 'grupo') idGrupo.value = valor
    else if (campo === 'anio') {
      anio.value = valor
      idAsamblea.value = null
      if (!pestanasVisibles.value.some(p => p.clave === pestana.value)) pestana.value = 'nivel'
    } else idAsamblea.value = valor
    cargar()
  }
  if (!hayCambiosSinGuardar.value) return aplicar()
  evento.target.value = { grupo: idGrupo, anio, asamblea: idAsamblea }[campo].value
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

const exportarExcel = async (formato) => {
  const etiqueta = PESTANAS_MERITO.find(p => p.clave === pestana.value)?.etiqueta || ''
  const { libro, hoja } = await crearPlanillaExcel(`Orden ${etiqueta}`)
  hoja.addRow(['Puesto', 'Árbitro', 'Grupo', 'Pareja', 'Tramo', `Promedio obs. ${anio.value}`, 'Observaciones', 'Teórico', 'Físico', 'Sábado', 'Domingo', 'Licencia', 'Suspensión'])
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
  await descargarLibro(libro, `Orden_merito_${etiqueta}_${grupo ? nombreGrupo(grupo).replace(/\W+/g, '_') : 'grupo'}_${anio.value}.xlsx`, formato)
}

onMounted(() => cargar())
</script>

<style scoped>
.min-w-0 { min-width: 0; }

.selector-grupo-admin {
  max-width: 420px;
}

.explicacion {
  background: var(--t-superficie, #f8fafc);
  color: var(--t-texto, #0f172a);
}

.sueltos {
  background: var(--bs-warning-bg-subtle);
  border-color: var(--bs-warning-border-subtle) !important;
}
.sueltos-ok {
  background: var(--bs-success-bg-subtle);
  border-color: var(--bs-success-border-subtle) !important;
}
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
