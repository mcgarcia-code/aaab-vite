<template>
  <div class="full-screen-wrapper px-3 px-md-4">
    <div class="admin-panel animate__animated animate__fadeIn">
      <div class="card shadow border-0 w-100 mx-auto bg-white mb-4 radio-12 overflow-hidden">
        <div class="card-header bg-white py-3 d-flex flex-column flex-md-row justify-content-between align-items-md-center border-bottom gap-3">
          <p class="seccion-descripcion">Encuentros de mini: cargá el Excel de la federación, designá y publicá. No generan aportes.</p>
          <div class="d-flex flex-wrap gap-2 align-items-center justify-content-center">
            <select v-if="fechas.length" v-model="idFecha" class="form-select shadow-sm border-secondary-subtle fw-semibold text-dark w-auto" aria-label="Fecha" @change="cargarMini">
              <option v-for="f in fechas" :key="f.id" :value="f.id">{{ fechaArg(f.fecha) }}</option>
            </select>
            <BotonHerramienta tipo="actualizar" :cargando="cargando" @click="cargarFechas()" />
            <BotonHerramienta tipo="excel" texto="Descargar Excel" :cargando="descargando" :disabled="!mini" @click="descargar" />
            <BotonHerramienta tipo="nuevo" texto="Cargar Excel" icono="bi-upload" @click="abrirCarga" />
          </div>
        </div>

        <div class="card-body bg-white p-3">
          <EstadoCargando v-if="cargando && !mini" texto="Cargando mini" />
          <EstadoVacio v-else-if="!mini" :error="errorCarga" icono="bi-calendar-x" titulo="Todavía no hay fechas de mini" mensaje="Cargá el Excel que manda la federación." @reintentar="cargarFechas()" />

          <template v-else>
            <div v-if="mini.sinPublicar" class="alert alert-warning d-flex flex-wrap align-items-center justify-content-between gap-2 py-2 px-3" role="status">
              <span><i class="bi bi-exclamation-triangle-fill me-1"></i><strong>{{ mini.sinPublicar }} {{ mini.sinPublicar === 1 ? 'cambio' : 'cambios' }} sin publicar.</strong> Los árbitros todavía no lo saben.</span>
              <button type="button" class="btn btn-sm btn-dark fw-bold rounded-pill px-3" :disabled="guardando" @click="publicar">Publicar</button>
            </div>
            <div v-if="sinArbitro.length" class="alert alert-danger d-flex flex-wrap align-items-center justify-content-between gap-2 py-2 px-3" role="status">
              <span><i class="bi bi-person-x-fill me-1"></i><strong>{{ sinArbitro.length }} {{ sinArbitro.length === 1 ? 'sede' : 'sedes' }} sin árbitro.</strong></span>
              <button type="button" class="btn btn-sm btn-outline-danger fw-bold rounded-pill px-3" @click="soloSinArbitro = !soloSinArbitro">{{ soloSinArbitro ? 'Ver todas' : 'Ver solo esas' }}</button>
            </div>

            <ul class="list-group">
              <li v-for="s in visibles" :key="s.id" class="list-group-item py-3" :class="{ suspendida: s.suspendida }">
                <div class="row g-3">
                  <div class="col-12 col-md-4">
                    <div class="d-flex justify-content-between align-items-start gap-2">
                      <span class="fw-bold text-dark text-break">{{ s.sede }}</span>
                      <button type="button" class="btn btn-sm btn-light border flex-shrink-0" :aria-label="`Editar ${s.sede}`" title="Horario, cancha o suspender" @click="sedeEditada = s"><i class="bi bi-pencil"></i></button>
                    </div>
                    <span v-if="s.suspendida" class="estado-pill estado-rojo">Suspendida</span>
                    <div class="small text-muted"><i class="bi bi-clock me-1"></i>{{ s.desde ? [s.desde, s.hasta].filter(Boolean).join(' a ') : 'Sin horario' }}</div>
                    <div v-if="s.cancha" class="small text-muted text-break"><i class="bi bi-geo-alt me-1"></i>{{ [s.cancha, s.direccion].filter(Boolean).join(' · ') }}</div>
                    <button v-else type="button" class="btn btn-link btn-sm p-0" @click="sedeEditada = s"><i class="bi bi-geo-alt me-1"></i>Elegir la cancha</button>
                  </div>

                  <div class="col-12 col-md-4 small">
                    <div v-for="(e, i) in s.equipos" :key="i" class="text-break">{{ e.nombre }} <span class="text-muted">{{ ramasEquipo(e) }}</span><span v-if="e.sinClub" class="text-warning-emphasis" title="No se encontró en los clubes del sistema: no se revisa si el árbitro tiene vínculo"> · club sin identificar</span></div>
                  </div>

                  <div class="col-12 col-md-4">
                    <div v-for="a in s.arbitros" :key="a.id" class="mb-2">
                      <div class="d-flex align-items-center gap-1">
                        <button type="button" class="btn btn-sm btn-light border text-start text-dark fw-semibold flex-grow-1 text-break" title="Cambiar" :disabled="guardando" @click="abrirSelector(s, a)">{{ a.nombre }}</button>
                        <button type="button" class="btn btn-sm btn-light border" :aria-label="`Sacar a ${a.nombre}`" title="Sacar" :disabled="guardando" @click="sacar(s, a)"><i class="bi bi-x-lg"></i></button>
                      </div>
                      <span class="small" :class="estadoDe(a).clase"><i class="bi me-1" :class="estadoDe(a).icono"></i>{{ estadoDe(a).texto }}</span>
                      <div v-for="t in a.avisos" :key="t" class="small text-danger">{{ t }}</div>
                    </div>
                    <button v-if="rechazadaDe(s)" type="button" class="btn btn-sm btn-outline-danger fw-bold w-100" :disabled="guardando" @click="abrirSelector(s, rechazadaDe(s))">
                      <i class="bi bi-arrow-repeat me-1"></i>Reemplazar a {{ rechazadaDe(s).nombre }}
                    </button>
                    <button v-else type="button" class="btn btn-sm w-100" :class="s.arbitros.length ? 'btn-link' : 'btn-outline-danger fw-bold'" :disabled="guardando" @click="abrirSelector(s)">
                      <i class="bi bi-person-plus me-1"></i>{{ s.arbitros.length ? 'Sumar otro' : 'Designar' }}
                    </button>
                  </div>
                </div>
              </li>
            </ul>
            <div class="text-end mt-3">
              <button type="button" class="btn btn-sm btn-outline-danger" :disabled="guardando" @click="eliminar"><i class="bi bi-trash me-1"></i>Eliminar esta fecha</button>
            </div>
          </template>
        </div>
      </div>
    </div>

    <ModalCargaMini
      :show="mostrarCarga"
      :leyendo="leyendo"
      :guardando="guardando"
      :error="errorArchivo"
      :leido="leido"
      @close="mostrarCarga = false"
      @archivo="leerArchivo"
      @confirmar="confirmarCarga"
    />
    <ModalSedeMini :sede="sedeEditada" :canchas="canchas" :guardando="guardando" @close="sedeEditada = null" @guardar="guardarSede" />
    <ModalSelectorArbitro
      v-model:busqueda="busqueda"
      v-model:pestana="pestanaSelector"
      v-model:grupo="grupoSelector"
      v-model:tipo-merito="tipoMerito"
      :show="!!seleccion"
      :titulo="seleccion ? `Mini · ${seleccion.sede.sede}` : ''"
      :arbitros="arbitrosFiltrados"
      :secciones="seccionesSelector"
      :pestanas="pestanasSelector"
      :grupos="gruposSelector"
      :mes="mesSelector"
      :asamblea="asambleaSelector"
      :cargando="cargandoSelector"
      :error="errorSelector"
      @close="cerrarSelector"
      @asignar="asignar"
    />
  </div>
</template>

<script setup>
import { ref, computed, inject, onMounted, watch } from 'vue'
import { useRoute } from 'vue-router'
import { useHead } from '@unhead/vue'
import BotonHerramienta from '@/components/comunes/BotonHerramienta.vue'
import EstadoCargando from '@/components/comunes/EstadoCargando.vue'
import EstadoVacio from '@/components/comunes/EstadoVacio.vue'
import ModalSelectorArbitro from '@/components/panel-admin/designaciones/carga-partidos/ModalSelectorArbitro.vue'
import ModalCargaMini from '@/components/panel-admin/designaciones/mini/ModalCargaMini.vue'
import ModalSedeMini from '@/components/panel-admin/designaciones/mini/ModalSedeMini.vue'
import { useDesignacionesMini } from '@/composables/useDesignacionesMini'
import { ramasEquipo } from '@/utils/designacionesMini'
import { etiquetaMotivo } from '@/utils/motivosRechazo'
import { fechaArg } from '@/utils/fechas'

useHead({ title: 'Designaciones de mini | AAAB' })

const toast = inject('toast')
const notificar = inject('notificar')

const {
  fechas, idFecha, mini, canchas, cargando, errorCarga, guardando, iniciar, cargarFechas, cargarMini,
  mostrarCarga, leyendo, errorArchivo, leido, abrirCarga, leerArchivo, confirmarCarga,
  seleccion, busqueda, arbitrosFiltrados, selector, abrirSelector, cerrarSelector, asignar, sacar,
  sedeEditada, guardarSede, publicar, eliminar, descargar, descargando
} = useDesignacionesMini({ toast, notificar })

const {
  pestanaSelector, pestanasSelector, tipoMerito, mesSelector, asambleaSelector,
  grupoSelector, gruposSelector, seccionesSelector, cargandoSelector, errorSelector
} = selector

const soloSinArbitro = ref(false)
const sinArbitro = computed(() => (mini.value?.sedes || []).filter(s => !s.suspendida && !s.arbitros.some(a => a.rechazo === null)))
const visibles = computed(() => (soloSinArbitro.value && sinArbitro.value.length ? sinArbitro.value : mini.value?.sedes || []))
watch(idFecha, () => { soloSinArbitro.value = false })

const rechazadaDe = (s) => s.arbitros.find(a => a.rechazo !== null)

const estadoDe = (a) => {
  if (a.rechazo !== null) return { texto: `Rechazó: ${etiquetaMotivo(a.rechazo)}`, icono: 'bi-x-octagon-fill', clase: 'text-danger fw-bold' }
  if (!a.publicada) return { texto: 'Sin publicar', icono: 'bi-pencil-square', clase: 'text-warning-emphasis' }
  if (a.confirmado) return { texto: 'Confirmó', icono: 'bi-check-circle-fill', clase: 'text-success' }
  return a.visto
    ? { texto: 'La vio, sin confirmar', icono: 'bi-eye', clase: 'text-muted' }
    : { texto: 'Publicada, no la vio', icono: 'bi-hourglass-split', clase: 'text-muted' }
}

// Desde Designaciones rechazadas ("Buscar reemplazo") se abre directo el selector de esa sede
const route = useRoute()
onMounted(async () => {
  const { fecha, sede, arbitro } = route.query
  await iniciar(Number(fecha) || '')
  const aReemplazar = mini.value?.sedes.find(s => s.id === Number(sede))
  const rechazo = aReemplazar?.arbitros.find(a => a.id === Number(arbitro) && a.rechazo !== null)
  if (rechazo) abrirSelector(aReemplazar, rechazo)
})
</script>

<style scoped>
.suspendida { opacity: 0.7; }
</style>
