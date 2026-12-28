<template>
  <div class="full-screen-wrapper carga-partidos px-3 px-md-4">
    <div class="admin-panel animate__animated animate__fadeIn">

      <div class="card shadow border-0 w-100 mx-auto bg-white mb-4 radio-12 overflow-hidden">

        <div class="card-header bg-white py-3 d-flex flex-column flex-md-row justify-content-between align-items-md-center border-bottom gap-3">
          <p class="seccion-descripcion">Cargá y asigná partidos · Total: {{ designaciones.length }} partidos
              <template v-if="totalSinMatch > 0">
                · <button type="button" @click="abrirModalPendientes('sin_match')" class="btn-contador text-warning-emphasis fw-bold" title="Ver lista de árbitros sin coincidencia">{{ totalSinMatch }} árbitros sin coincidencia</button>
              </template>
              <template v-if="totalSinCancha > 0">
                · <button type="button" @click="abrirModalPendientes('sin_cancha')" class="btn-contador text-danger fw-bold" title="Ver lista de partidos sin cancha"><i class="bi bi-geo-alt-fill"></i> {{ totalSinCancha }} sin cancha</button>
              </template>
              <template v-if="partidosSinCategoria.length > 0">
                · <button type="button" @click="abrirModalPendientes('sin_categoria')" class="btn-contador text-danger fw-bold" title="Ver lista de partidos con la categoría sin reconocer"><i class="bi bi-tag-fill"></i> {{ partidosSinCategoria.length }} sin categoría</button>
              </template>
              <template v-if="totalConflictos > 0">
                · <button type="button" @click="abrirModalPendientes('aviso_todos')" class="btn-contador text-danger fw-bold" title="Ver lista de partidos con avisos"><i class="bi bi-exclamation-triangle-fill"></i> {{ totalConflictos }} {{ totalConflictos === 1 ? 'conflicto' : 'conflictos' }}</button>
              </template></p>

          <div class="d-flex flex-wrap gap-2 align-items-center justify-content-center mt-2 mt-md-0">
            <BotonHerramienta tipo="actualizar" :cargando="cargando" @click="actualizar" />
            <BotonHerramienta tipo="enlace" texto="Cargar Excel" icono="bi-file-earmark-arrow-up" @click="abrirModalCarga" />

            <BotonHerramienta tipo="nuevo" texto="Publicar" icono="bi-cloud-upload" :disabled="designaciones.length === 0" @click="abrirModalPublicar" />

            <div class="dropdown">
              <BotonHerramienta tipo="enlace" texto="Descargar" icono="bi-download" class="dropdown-toggle"
                                data-bs-toggle="dropdown" aria-expanded="false"
                                :cargando="descargandoArchivo" :disabled="designaciones.length === 0" />
              <ul class="dropdown-menu dropdown-menu-end shadow">
                <li>
                  <button class="dropdown-item d-flex align-items-center gap-2" @click="abrirModalDescarga('pdf')">
                    <i class="bi bi-file-earmark-pdf fs-6 text-danger"></i>
                    <span class="small fw-bold">PDF</span>
                  </button>
                </li>
                <li>
                  <button class="dropdown-item d-flex align-items-center gap-2" @click="abrirModalDescarga('excel')">
                    <i class="bi bi-table fs-6 text-success"></i>
                    <span class="small fw-bold">Excel</span>
                  </button>
                </li>
              </ul>
            </div>
          </div>
        </div>

        <div class="card-body p-2 p-md-3 bg-light">

          <div class="d-flex justify-content-between align-items-center gap-2 mb-3">
            <button
              @click="semanaAnterior"
              class="btn btn-outline-secondary btn-sm shadow-sm d-flex align-items-center gap-1"
              :disabled="cargando"
            >
              <i class="bi bi-chevron-left"></i>
              <span class="fw-bold small">Semana anterior</span>
            </button>

            <!-- Cada fecha entera en su renglón (en el celular no se corta "27-12-26" a la mitad) -->
            <span class="text-muted small fw-bold text-center">
              <template v-for="(parte, i) in String(labelSemana || '').split(' al ')" :key="i">
                <span class="text-nowrap">{{ i ? 'al ' + parte : parte }}</span>{{ ' ' }}
              </template>
            </span>

            <button
              @click="semanaSiguiente"
              class="btn btn-outline-secondary btn-sm shadow-sm d-flex align-items-center gap-1"
              :disabled="cargando || (semanaAtras <= 0 && !hayPosteriores)"
            >
              <span class="fw-bold small">Semana siguiente</span>
              <i class="bi bi-chevron-right"></i>
            </button>
          </div>

          <EstadoCargando v-if="cargando" texto="Cargando designaciones" />

          <EstadoVacio v-else-if="designaciones.length === 0" icono="bi-file-earmark-arrow-up" titulo="No hay designaciones cargadas" mensaje="Usá el botón «Cargar Excel» para importar la planilla de partidos." />

          <template v-else>
            <!-- Partidos sin ningún árbitro -->
            <div v-if="totalADesignar" class="alert alert-danger small py-2 px-3 d-flex flex-wrap align-items-center gap-2 mb-3">
              <i class="bi bi-exclamation-circle-fill"></i>
              <span class="flex-grow-1">
                <strong>{{ totalADesignar }} {{ totalADesignar === 1 ? 'partido' : 'partidos' }} sin designar.</strong>
                {{ totalADesignar === 1 ? 'Todavía no tiene árbitros y no se publica.' : 'Todavía no tienen árbitros y no se publican.' }}
              </span>
              <button type="button" class="btn btn-sm btn-light border rounded-pill fw-bold px-3" title="Ver lista de partidos sin designar" @click="abrirModalPendientes('a_designar')">Ver</button>
            </div>

            <!-- Publicados que se modificaron: nadie los ve hasta publicarlos de nuevo -->
            <div v-if="partidosSinPublicar.length" class="alert alert-warning small py-2 px-3 d-flex flex-wrap align-items-center gap-2 mb-3">
              <i class="bi bi-cloud-slash-fill"></i>
              <span class="flex-grow-1">
                <strong>{{ partidosSinPublicar.length }} {{ partidosSinPublicar.length === 1 ? 'partido' : 'partidos' }} con cambios sin publicar.</strong>
                Hasta que los publiques, los designados no {{ partidosSinPublicar.length === 1 ? 'lo' : 'los' }} ven en su panel.
              </span>
              <button type="button" class="btn btn-sm btn-light border rounded-pill fw-bold px-3" @click="abrirModalPendientes('sin_publicar')">Ver</button>
              <button type="button" class="btn btn-sm btn-danger rounded-pill fw-bold px-3" :disabled="publicando" @click="publicarCambios">
                <span v-if="publicando" class="spinner-border spinner-border-sm me-1"></span>Publicar cambios
              </button>
            </div>

            <RecordarConfirmaciones />

            <!-- Pestañas por día (una sola línea, con scroll si no entran) -->
            <PestanasSeccion v-model="fechaSeleccionada" :pestanas="pestanasFechas" class="mb-3" />

            <!-- Barra de estado: filtros por estado + buscador -->
            <div class="d-flex flex-column flex-lg-row align-items-lg-center gap-2 mb-3 px-3 py-2 bg-white border rounded shadow-sm">
              <span class="text-muted small fw-bold text-uppercase flex-shrink-0 espaciado-05">Estado:</span>

              <div class="d-flex flex-wrap align-items-center gap-2 flex-grow-1">
                <button
                  @click="filtroEstado = ''"
                  class="chip-estado"
                  :class="{ 'chip-activo': filtroEstado === '' }"
                >
                  <span class="leyenda-muestra muestra-todos"></span>
                  Todos
                </button>
                <button
                  @click="toggleFiltroEstado('a_designar')"
                  class="chip-estado"
                  :class="{ 'chip-activo': filtroEstado === 'a_designar' }"
                >
                  <span class="leyenda-muestra muestra-a-designar"></span>
                  Sin designar
                </button>
                <button
                  @click="toggleFiltroEstado('designado')"
                  class="chip-estado"
                  :class="{ 'chip-activo': filtroEstado === 'designado' }"
                >
                  <span class="leyenda-muestra muestra-designado"></span>
                  Designado
                </button>
                <button
                  @click="toggleFiltroEstado('publicado')"
                  class="chip-estado"
                  :class="{ 'chip-activo': filtroEstado === 'publicado' }"
                >
                  <span class="leyenda-muestra muestra-publicado"></span>
                  Publicado
                </button>
                <button
                  @click="toggleFiltroEstado('sin_confirmar')"
                  class="chip-estado"
                  :class="{ 'chip-activo': filtroEstado === 'sin_confirmar' }"
                  title="Partidos publicados donde alguien todavía no confirmó"
                >
                  <i class="bi bi-hourglass-split text-warning"></i>
                  Sin confirmar
                </button>
                <button
                  @click="toggleFiltroEstado('confirmado')"
                  class="chip-estado"
                  :class="{ 'chip-activo': filtroEstado === 'confirmado' }"
                  title="Partidos publicados donde confirmaron todos"
                >
                  <i class="bi bi-check-circle-fill text-success"></i>
                  Confirmado
                </button>
                <span class="small text-muted d-inline-flex flex-wrap align-items-center gap-2 ms-lg-2">
                  <span><i class="bi bi-check-circle-fill text-success"></i> confirmó</span>
                  <span><i class="bi bi-eye-fill text-info"></i> la vio</span>
                  <span><i class="bi bi-hourglass-split text-warning"></i> no la vio</span>
                </span>
              </div>

              <div class="input-group input-group-sm shadow-sm buscador-grupo flex-shrink-0" style="min-width: 260px; max-width: 380px;">
                <span class="input-group-text bg-white border-end-0"><i class="bi bi-search text-muted"></i></span>
                <input aria-label="Buscar partido"
                  v-model="filtroBusqueda"
                  type="text"
                  class="form-control campo-filtro border-start-0 shadow-none"
                  :class="{ 'border-end-0': filtroBusqueda.length > 0 }"
                  placeholder="Buscar cancha, equipo, delegado o árbitro"
                >
                <button
                  v-if="filtroBusqueda.length > 0"
                  @click="filtroBusqueda = ''"
                  class="btn border border-start-0 bg-white text-muted d-flex align-items-center px-2 shadow-none"
                  type="button"
                  title="Limpiar búsqueda"
                >
                  <i class="bi bi-x-lg"></i>
                </button>
              </div>
            </div>

            <!-- Leyenda de avisos por color: cada chip abre la lista de partidos de ese tipo -->
            <div
              v-if="totalConflictos > 0"
              class="d-flex flex-column flex-lg-row align-items-lg-center gap-2 mb-3 px-3 py-2 bg-white border rounded shadow-sm"
            >
              <span class="text-muted small fw-bold text-uppercase flex-shrink-0 espaciado-05">Avisos:</span>
              <div class="d-flex flex-wrap align-items-center gap-2 flex-grow-1">
                <button
                  v-for="t in TIPOS_AVISO"
                  :key="t.color"
                  type="button"
                  @click="abrirModalPendientes('aviso_' + t.color)"
                  class="chip-estado"
                  :class="{ 'opacity-50': cantidadAvisosPorColor[t.color] === 0 }"
                  :disabled="cantidadAvisosPorColor[t.color] === 0"
                  :title="t.descripcion"
                >
                  <span class="aviso-barra aviso-muestra" :class="'aviso-' + t.color"></span>
                  {{ t.titulo }}
                  <span class="badge bg-light text-dark border">{{ cantidadAvisosPorColor[t.color] }}</span>
                </button>
              </div>
            </div>

            <EstadoVacio v-if="canchas.length === 0" icono="bi-search" titulo="No se encontraron partidos con ese filtro" />

            <!-- Vista escritorio: tabla tipo Excel -->
            <TablaPartidosEscritorio
              v-else
              :canchas="canchas"
              :fecha-seleccionada="fechaSeleccionada"
              :puede-editar="puedeEditarPartido"
              :partido-resaltado="partidoResaltado"
              :avisos-map="avisosMap"
              @editar="abrirModalEditar"
              @suspender="toggleSuspendido"
              @arbitro="abrirSelectorArbitro"
              @color="abrirSelectorColor"
              @mesa="abrirModalMesa"
              @avisos="mostrarAvisosPartido"
              @borrar="borrarPartido"
            />


            <!-- Vista celular: tarjetas por cancha -->
            <TarjetasPartidosCelular
              :canchas="canchas"
              :fecha-seleccionada="fechaSeleccionada"
              :puede-editar="puedeEditarPartido"
              :partido-resaltado="partidoResaltado"
              :avisos-map="avisosMap"
              @editar="abrirModalEditar"
              @suspender="toggleSuspendido"
              @arbitro="abrirSelectorArbitro"
              @color="abrirSelectorColor"
              @mesa="abrirModalMesa"
              @avisos="mostrarAvisosPartido"
              @borrar="borrarPartido"
            />

          </template>

        </div>
      </div>
    </div>

    <div v-if="hayCambios || estadoGuardado" class="barra-cambios shadow-lg">
      <div class="d-flex align-items-center gap-2">
        <template v-if="estadoGuardado === 'guardando'">
          <span class="spinner-border spinner-border-sm text-white"></span>
          <span class="text-white small fw-bold">Guardando...</span>
        </template>
        <template v-else-if="estadoGuardado === 'guardado'">
          <i class="bi bi-check-circle-fill text-success"></i>
          <span class="text-white small fw-bold">Guardado</span>
        </template>
        <template v-else-if="estadoGuardado === 'error'">
          <i class="bi bi-exclamation-triangle-fill text-warning"></i>
          <span class="text-white small fw-bold">No se pudo guardar</span>
          <button @click="guardarAhora" class="btn btn-sm btn-outline-light rounded-pill px-3 fw-bold ms-1">Reintentar</button>
        </template>
        <template v-else>
          <i class="bi bi-pencil-square text-white-50"></i>
          <span class="text-white small fw-bold">Cambios sin guardar</span>
        </template>
      </div>
    </div>

    <ModalSelectorColor
      :show="mostrarSelectorColor"
      :titulo="tituloSelectorColor"
      :opciones="OPCIONES_COLOR"
      @close="cerrarSelectorColor"
      @elegir="asignarColor"
    />

    <ModalSelectorArbitro
      v-model:busqueda="busquedaArbitro"
      v-model:pestana="pestanaSelector"
      v-model:grupo="grupoSelector"
      v-model:tipo-merito="tipoMerito"
      :show="mostrarSelectorArbitro"
      :titulo="tituloSelector"
      :z-index="zIndexSelector"
      :arbitros="arbitrosFiltrados"
      :secciones="seccionesSelector"
      :pestanas="pestanasSelector"
      :grupos="gruposSelector"
      :mes="mesSelector"
      :asamblea="asambleaSelector"
      :cargando="cargandoSelector"
      :error="errorSelector"
      :permite-sin-arbitro="permiteSinArbitro"
      :permite-externo="permiteExterno"
      :texto-sin-arbitro="SIN_ARBITRO"
      :segundo-delegado="opcionSegundoDelegado"
      :tipo-delegado="tipoDelegado"
      :repeticiones="repeticionesSelector"
      @close="cerrarSelectorArbitro"
      @asignar="asignarArbitro"
      @sin-arbitro="asignarSinArbitro"
      @externo="asignarArbitroLibre"
      @segundo-delegado="elegirSegundoDelegado"
      @delegado-principal="volverADelegadoPrincipal"
      @quitar-segundo-delegado="quitarSegundoDelegado"
      @tipo-delegado="cambiarTipoDelegado"
    />
    <ModalAvisos
      :show="!!preguntaDesignacion"
      :titulo="preguntaDesignacion?.titulo"
      :pregunta="preguntaDesignacion?.pregunta"
      :texto="preguntaDesignacion?.texto"
      :texto-si="preguntaDesignacion?.textoSi"
      :texto-no="preguntaDesignacion?.textoNo"
      con-confirmacion
      :z-index="1060"
      @close="responderPregunta(false)"
      @confirmar="responderPregunta(true)"
    />

    <ModalAvisos
      :show="mostrarModalAvisosPartido"
      :texto="textoAvisosPartidoActual"
      @close="mostrarModalAvisosPartido = false"
    />
    <ModalCargaExcel
      :show="mostrarModalCarga"
      :archivo="archivoExcel"
      :subiendo="subiendoExcel"
      @close="cerrarModalCarga"
      @seleccionar="seleccionarArchivoExcel"
      @confirmar="confirmarCargaExcel"
    />
    <ModalMesaControl
      :show="mostrarModalMesa"
      :partido="partidoMesa"
      @close="cerrarModalMesa"
      @elegir="abrirSelectorMesa"
    />
    <!-- Lápiz de cada fila: cancha, fecha, horario, categoría y equipos -->
    <ModalEditarPartido
      :show="mostrarModalEditar"
      :partido="partidoEditar"
      :campos-juego="camposJuego"
      :categorias="categoriasPartido"
      :cargando-categorias="cargandoCategorias"
      :guardando="guardandoEdicion"
      @close="cerrarModalEditar"
      @confirmar="confirmarEdicion"
    />
    <ModalPublicar
      :show="mostrarModalPublicar"
      :fechas="pestanasFechas"
      :fechas-seleccionadas="fechasSeleccionadas"
      :cantidad-a-publicar="cantidadPartidosAPublicar"
      :hay-cambios="hayCambios"
      :total-a-designar="totalADesignarEnSeleccion"
      :total-sin-match="totalSinMatch"
      :publicando="publicando"
      @close="mostrarModalPublicar = false"
      @toggle-fecha="toggleFechaSeleccionada"
      @publicar="publicarDesignaciones"
    />

    <!-- Elegir qué estados incluir al descargar PDF/Excel -->
    <ModalDescarga
      :show="mostrarModalDescarga"
      :formato="formatoDescarga"
      :opciones="OPCIONES_ESTADO_DESCARGA"
      :estados="estadosDescarga"
      :descargando="descargandoArchivo"
      @close="mostrarModalDescarga = false"
      @toggle-estado="toggleEstadoDescarga"
      @confirmar="confirmarDescarga"
    />

    <!-- Navegación: partidos sin designar / sin cancha / árbitros sin coincidencia / avisos -->
    <ModalPendientes
      :show="mostrarModalPendientes"
      :titulo="tituloModalPendientes"
      :icono="iconoModalPendientes"
      :color-icono="colorIconoModalPendientes"
      :tipo="tipoPendientes"
      :es-avisos="esModalAvisos"
      :tipo-aviso="tipoAvisoModal"
      :grupos="gruposModalPendientes"
      @close="mostrarModalPendientes = false"
      @ir="irAPartido"
    />

  </div>
</template>

<script setup>
import EstadoCargando from '@/components/comunes/EstadoCargando.vue'
import EstadoVacio from '@/components/comunes/EstadoVacio.vue'
import BotonHerramienta from '@/components/comunes/BotonHerramienta.vue'
import RecordarConfirmaciones from '@/components/panel-admin/designaciones/RecordarConfirmaciones.vue'
import PestanasSeccion from '@/components/comunes/PestanasSeccion.vue'
import { onMounted, inject } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useHead } from '@unhead/vue'
import ModalAvisos from '@/components/panel-admin/designaciones/carga-partidos/ModalAvisos.vue'
import ModalCargaExcel from '@/components/panel-admin/designaciones/carga-partidos/ModalCargaExcel.vue'
import ModalEditarPartido from '@/components/panel-admin/designaciones/carga-partidos/ModalEditarPartido.vue'
import ModalPublicar from '@/components/panel-admin/designaciones/carga-partidos/ModalPublicar.vue'
import ModalDescarga from '@/components/panel-admin/designaciones/carga-partidos/ModalDescarga.vue'
import ModalSelectorColor from '@/components/panel-admin/designaciones/carga-partidos/ModalSelectorColor.vue'
import ModalSelectorArbitro from '@/components/panel-admin/designaciones/carga-partidos/ModalSelectorArbitro.vue'
import ModalMesaControl from '@/components/panel-admin/designaciones/carga-partidos/ModalMesaControl.vue'
import ModalPendientes from '@/components/panel-admin/designaciones/carga-partidos/ModalPendientes.vue'
import TablaPartidosEscritorio from '@/components/panel-admin/designaciones/carga-partidos/TablaPartidosEscritorio.vue'
import TarjetasPartidosCelular from '@/components/panel-admin/designaciones/carga-partidos/TarjetasPartidosCelular.vue'
import { SIN_ARBITRO, semanasAtrasDe } from '@/components/panel-admin/designaciones/carga-partidos/ayudasPartido'
import { useCargaPartidos, TIPOS_AVISO } from '@/composables/useCargaPartidos'
import { useDesignacionPartido, OPCIONES_COLOR } from '@/composables/useDesignacionPartido'
import { useSelectorArbitro } from '@/composables/useSelectorArbitro'
import { usePublicarDesignaciones, OPCIONES_ESTADO_DESCARGA } from '@/composables/usePublicarDesignaciones'

useHead({
  title: 'Carga de Designaciones | AAAB',
  meta: [
    { name: 'description', content: 'Cargá, editá y publicá las designaciones de árbitros para los partidos del fin de semana.' },
    { property: 'og:title', content: 'Carga de Designaciones | AAAB' },
    { property: 'og:description', content: 'Cargá, editá y publicá las designaciones de árbitros para los partidos del fin de semana.' },
    { property: 'og:image', content: 'https://arbitroshandball.com.ar/logo.png' },
    { property: 'og:type', content: 'website' }
  ],
})

const toast = inject('toast')
const notificar = inject('notificar')


// La lógica vive en los composables; acá solo se arma la pantalla.
//  - useCargaPartidos: semana, días, filtros, canchas, avisos, guardado, Excel y pendientes
//  - useDesignacionPartido: árbitros, marcas, mesa, observador/delegado, cancha, horario, suspender y borrar
//  - usePublicarDesignaciones: publicar y descargar
const carga = useCargaPartidos({ toast, notificar })
const {
  designaciones, labelSemana, cargando, semanaAtras, hayPosteriores, camposJuego,
  iniciar, actualizar, semanaAnterior, semanaSiguiente,
  avisosMap, totalConflictos, cantidadAvisosPorColor,
  mostrarModalAvisosPartido, textoAvisosPartidoActual, mostrarAvisosPartido,
  pestanasFechas, fechaSeleccionada, filtroBusqueda, filtroEstado, toggleFiltroEstado, canchas,
  totalADesignar, totalSinMatch, totalSinCancha, partidosSinCategoria, partidosSinPublicar,
  estadoGuardado, guardarAhora, hayCambios,
  mostrarModalCarga, subiendoExcel, archivoExcel, abrirModalCarga, cerrarModalCarga, seleccionarArchivoExcel, confirmarCargaExcel,
  mostrarModalPendientes, tipoPendientes, partidoResaltado, esModalAvisos, tipoAvisoModal,
  tituloModalPendientes, iconoModalPendientes, colorIconoModalPendientes, gruposModalPendientes,
  abrirModalPendientes, irAPartido
} = carga

const {
  seleccionArbitro, parejas, mostrarSelectorArbitro, busquedaArbitro, tituloSelector, arbitrosFiltrados, permiteSinArbitro, permiteExterno, zIndexSelector, repeticionesSelector,
  abrirSelectorArbitro, cerrarSelectorArbitro, asignarArbitro, asignarSinArbitro, asignarArbitroLibre,
  opcionSegundoDelegado, elegirSegundoDelegado, volverADelegadoPrincipal, quitarSegundoDelegado, tipoDelegado, cambiarTipoDelegado,
  preguntaDesignacion, responderPregunta, cargarParejas, textoPersonasAvisadas,
  mostrarModalMesa, partidoMesa, abrirModalMesa, cerrarModalMesa, abrirSelectorMesa,
  mostrarSelectorColor, tituloSelectorColor, abrirSelectorColor, cerrarSelectorColor, asignarColor,
  puedeEditarPartido, mostrarModalEditar, partidoEditar, guardandoEdicion, categoriasPartido, cargandoCategorias,
  abrirModalEditar, cerrarModalEditar, confirmarEdicion,
  toggleSuspendido, borrarPartido
} = useDesignacionPartido({ carga, toast, notificar })

const {
  pestanaSelector, pestanasSelector, tipoMerito, mesSelector, asambleaSelector, grupoSelector, gruposSelector, seccionesSelector, cargandoSelector, errorSelector
} = useSelectorArbitro({ designaciones, arbitros: carga.arbitros, arbitrosFiltrados, seleccionArbitro, busquedaArbitro, parejas })

const {
  mostrarModalPublicar, publicando, fechasSeleccionadas, toggleFechaSeleccionada,
  cantidadPartidosAPublicar, totalADesignarEnSeleccion, abrirModalPublicar, publicarDesignaciones, publicarCambios,
  descargandoArchivo, mostrarModalDescarga, formatoDescarga, estadosDescarga,
  toggleEstadoDescarga, abrirModalDescarga, confirmarDescarga
} = usePublicarDesignaciones({ carga, toast, notificar, textoPersonasAvisadas })

// Desde Designaciones rechazadas ("Buscar reemplazo"): ?partido=ID&fecha=AAAA-MM-DD&puesto=1|2|delegado|delegado_2
const route = useRoute()
const router = useRouter()
onMounted(async () => {
  const { partido, fecha, puesto } = route.query
  if (partido && fecha) semanaAtras.value = semanasAtrasDe(fecha)
  cargarParejas()
  await iniciar()
  if (!partido) return
  router.replace({ query: {} })
  const p = designaciones.value.find(d => String(d.id) === String(partido))
  if (!p) {
    toast({ titulo: 'Atención', mensaje: 'No se encontró el partido del rechazo.', tipo: 'warning' })
    return
  }
  irAPartido(p)
  if (['1', '2', 'delegado', 'delegado_2'].includes(puesto)) abrirSelectorArbitro(p, Number(puesto) || puesto)
})
</script>

<style src="@/components/panel-admin/designaciones/carga-partidos/carga-partidos-compartido.css"></style>
<style scoped>
/* ====================================================
   CHIPS DE FILTRO
   ==================================================== */

.leyenda-muestra {
  width: 16px;
  height: 16px;
  border-radius: 4px;
  border: 1px solid rgba(0, 0, 0, 0.15);
  flex-shrink: 0;
}

.muestra-a-designar {
  background-color: var(--o-rojo-fondo, #fee2e2);
  border-color: #f87171;
}

.muestra-designado {
  background-color: var(--o-ambar-fondo, #fef9c3);
  border-color: #facc15;
}

.muestra-publicado {
  background-color: var(--o-verde-fondo, #dcfce7);
  border-color: #4ade80;
}

/* Contadores clickeables del encabezado (sin designar / sin coincidencia) */
.btn-contador {
  background: none;
  border: none;
  padding: 0;
  font: inherit;
  cursor: pointer;
  text-decoration: underline;
  text-underline-offset: 2px;
  text-decoration-style: dotted;
}

.btn-contador:hover {
  text-decoration-style: solid;
}

/* ====================================================
   BARRA FLOTANTE DE CAMBIOS SIN GUARDAR
   ==================================================== */
.barra-cambios {
  position: fixed;
  bottom: 20px;
  left: 50%;
  transform: translateX(-50%);
  background-color: #1f2937;
  border-radius: 50rem;
  padding: 10px 24px;
  z-index: 1050;
  border: 1px solid rgba(255, 255, 255, 0.15);
}

/* ====================================================
   ESTILOS DEL BUSCADOR (Bordes unificados)
   ==================================================== */
.buscador-grupo {
  border-radius: var(--bs-border-radius-sm);
  transition: border-color 0.15s ease-in-out, box-shadow 0.15s ease-in-out;
}

/* Evitar que el input ponga su propio borde cuando tiene foco */
.buscador-grupo .form-control:focus {
  border-color: var(--o-borde, #dee2e6);
  box-shadow: none;
}

/* Aplicar el color celeste de Bootstrap a todos los hijos cuando el grupo tiene foco */
.buscador-grupo:focus-within > .input-group-text,
.buscador-grupo:focus-within > .form-control,
.buscador-grupo:focus-within > .btn {
  border-color: #86b7fe !important;
}

/* Sombra exterior (anillo) roja a todo el grupo */
.buscador-grupo:focus-within {
  box-shadow: 0 0 0 0.25rem rgba(220, 38, 38, 0.2) !important;
}

/* Chips de filtro por estado */
.chip-estado {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  background: var(--o-tarjeta, #fff);
  border: 1px solid var(--o-borde, #e2e8f0);
  border-radius: 50rem;
  padding: 4px 12px;
  font-size: 0.8rem;
  font-weight: 700;
  color: var(--o-texto-medio, #475569);
  cursor: pointer;
  transition: border-color 0.15s, background 0.15s;
}

.chip-estado:hover {
  border-color: var(--o-borde, #cbd5e1);
  background: var(--o-superficie, #f8fafc);
}

.chip-estado.chip-activo {
  border-color: #1f2937;
  background: #1f2937;
  color: #fff;
}

.muestra-todos {
  background: linear-gradient(135deg, var(--o-rojo-fondo, #fee2e2) 0%, var(--o-rojo-fondo, #fee2e2) 33%, var(--o-ambar-fondo, #fef9c3) 33%, var(--o-ambar-fondo, #fef9c3) 66%, var(--o-verde-fondo, #dcfce7) 66%);
}
</style>
