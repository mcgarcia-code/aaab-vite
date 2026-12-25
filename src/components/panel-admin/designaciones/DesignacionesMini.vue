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
            <div class="dropdown">
              <BotonHerramienta tipo="enlace" texto="Descargar" icono="bi-download" class="dropdown-toggle" data-bs-toggle="dropdown" aria-expanded="false" :cargando="descargando" :disabled="!mini" />
              <ul class="dropdown-menu dropdown-menu-end shadow">
                <li><button type="button" class="dropdown-item d-flex align-items-center gap-2" @click="descargarPdf"><i class="bi bi-file-earmark-pdf fs-6 text-danger"></i><span class="small fw-bold">PDF</span></button></li>
                <li><button type="button" class="dropdown-item d-flex align-items-center gap-2" @click="descargar"><i class="bi bi-table fs-6 text-success"></i><span class="small fw-bold">Excel de la federación</span></button></li>
              </ul>
            </div>
            <BotonHerramienta tipo="nuevo" texto="Cargar Excel" icono="bi-upload" @click="abrirCarga" />
          </div>
        </div>

        <div class="card-body bg-white p-3">
          <EstadoCargando v-if="cargando" texto="Cargando mini" />
          <EstadoVacio v-else-if="!mini" :error="errorCarga" icono="bi-calendar-x" titulo="Todavía no hay fechas de mini" mensaje="Cargá el Excel que manda la federación." @reintentar="cargarFechas()" />

          <template v-else>
            <!-- Mismos carteles que en Partidos -->
            <div v-if="sinDesignar" class="alert alert-danger small py-2 px-3 d-flex flex-wrap align-items-center gap-2 mb-3" role="status">
              <i class="bi bi-exclamation-circle-fill"></i>
              <span class="flex-grow-1">
                <strong>{{ sinDesignar }} {{ sinDesignar === 1 ? 'sede' : 'sedes' }} sin designar.</strong>
                {{ sinDesignar === 1 ? 'No tiene árbitro o hay un rechazo para reemplazar.' : 'No tienen árbitro o hay un rechazo para reemplazar.' }}
              </span>
              <button type="button" class="btn btn-sm btn-light border rounded-pill fw-bold px-3" title="Ver solo las sedes sin designar" @click="ver('designar')">Ver</button>
              <button v-if="vacias.length" type="button" class="btn btn-sm btn-danger rounded-pill fw-bold px-3" :disabled="guardando" @click="abrirPropuesta"><i class="bi bi-magic me-1"></i>Proponer árbitros</button>
            </div>
            <div v-if="mini.sinPublicar" class="alert alert-warning small py-2 px-3 d-flex flex-wrap align-items-center gap-2 mb-3" role="status">
              <i class="bi bi-cloud-slash-fill"></i>
              <span class="flex-grow-1">
                <strong>{{ mini.sinPublicar }} {{ mini.sinPublicar === 1 ? 'cambio' : 'cambios' }} sin publicar.</strong>
                Hasta que {{ mini.sinPublicar === 1 ? 'lo' : 'los' }} publiques, los árbitros no {{ mini.sinPublicar === 1 ? 'lo' : 'los' }} ven en su panel.
              </span>
              <button v-if="mini.sedes.some(FILTROS_SEDE.publicar)" type="button" class="btn btn-sm btn-light border rounded-pill fw-bold px-3" title="Ver solo las sedes sin publicar" @click="ver('publicar')">Ver</button>
              <button type="button" class="btn btn-sm btn-danger rounded-pill fw-bold px-3" :disabled="guardando" @click="publicar">Publicar cambios</button>
            </div>

            <RecordarConfirmaciones :version="mini" />

            <ResumenMini v-model:filtro="filtro" :fecha="mini.fecha" :sedes="mini.sedes" />
            <div class="input-group my-3">
              <span class="input-group-text bg-white"><i class="bi bi-search"></i></span>
              <input v-model="buscado" type="search" class="form-control campo-filtro shadow-none" placeholder="Buscar sede, club o árbitro" aria-label="Buscar sede, club o árbitro">
            </div>

            <TransitionGroup v-if="visibles.length" name="lista" tag="ul" class="sedes">
              <FilaSedeMini
                v-for="s in visibles"
                :key="s.id"
                :sede="s"
                :guardando="guardando"
                :mostrar-equipos="tieneEquipo(s, textoBuscado)"
                @editar="sedeEditada = s"
                @designar="(a) => abrirSelector(s, a)"
                @sacar="(a) => sacar(s, a)"
              />
            </TransitionGroup>
            <p v-else class="text-center text-muted py-4 mb-0">
              Ninguna sede coincide.
              <button type="button" class="btn btn-link btn-sm align-baseline p-0" @click="limpiar">Ver todas</button>
            </p>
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
    <ModalPropuestaMini :show="mostrarPropuesta" :cargando="cargandoPropuesta" :guardando="guardando" :sedes="vacias" :arbitros="arbitros" :datos="datosPropuesta" @close="mostrarPropuesta = false" @confirmar="confirmarPropuesta" />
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
import RecordarConfirmaciones from '@/components/panel-admin/designaciones/RecordarConfirmaciones.vue'
import ModalSelectorArbitro from '@/components/panel-admin/designaciones/carga-partidos/ModalSelectorArbitro.vue'
import FilaSedeMini from '@/components/panel-admin/designaciones/mini/FilaSedeMini.vue'
import ResumenMini from '@/components/panel-admin/designaciones/mini/ResumenMini.vue'
import ModalCargaMini from '@/components/panel-admin/designaciones/mini/ModalCargaMini.vue'
import ModalPropuestaMini from '@/components/panel-admin/designaciones/mini/ModalPropuestaMini.vue'
import ModalSedeMini from '@/components/panel-admin/designaciones/mini/ModalSedeMini.vue'
import { useDesignacionesMini } from '@/composables/useDesignacionesMini'
import { FILTROS_SEDE, cumpleFiltro, tieneEquipo, coincideSede } from '@/utils/sedesMini'
import { normalizarTexto } from '@/utils/texto'
import { fechaArg } from '@/utils/fechas'

useHead({ title: 'Designaciones de mini | AAAB' })

const toast = inject('toast')
const notificar = inject('notificar')

const {
  fechas, idFecha, mini, arbitros, canchas, cargando, errorCarga, guardando, iniciar, cargarFechas, cargarMini,
  mostrarCarga, leyendo, errorArchivo, leido, abrirCarga, leerArchivo, confirmarCarga,
  seleccion, busqueda, arbitrosFiltrados, selector, abrirSelector, cerrarSelector, asignar, sacar,
  mostrarPropuesta, cargandoPropuesta, datosPropuesta, vacias, abrirPropuesta, confirmarPropuesta,
  sedeEditada, guardarSede, publicar, eliminar, descargar, descargarPdf, descargando
} = useDesignacionesMini({ toast, notificar })

const {
  pestanaSelector, pestanasSelector, tipoMerito, mesSelector, asambleaSelector,
  grupoSelector, gruposSelector, seccionesSelector, cargandoSelector, errorSelector
} = selector

const filtro = ref('') // clave de FILTROS_SEDE
const buscado = ref('')
const textoBuscado = computed(() => normalizarTexto(buscado.value.trim()))
const visibles = computed(() => (mini.value?.sedes || []).filter(s => cumpleFiltro(s, filtro.value) && coincideSede(s, textoBuscado.value)))
const limpiar = () => {
  filtro.value = ''
  buscado.value = ''
}
const ver = (clave) => {
  limpiar()
  filtro.value = clave
}
const sinDesignar = computed(() => (mini.value?.sedes || []).filter(FILTROS_SEDE.designar).length)
watch(idFecha, limpiar)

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
.sedes { display: grid; gap: 8px; margin: 0; padding: 0; list-style: none; }
.lista-move { transition: transform 0.25s; }
@media (prefers-reduced-motion: reduce) {
  .lista-move { transition: none; }
}
</style>
