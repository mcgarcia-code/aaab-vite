<template>
  <div class="full-screen-wrapper px-3 px-md-4">
    <div class="admin-panel animate__animated animate__fadeIn">

      <div class="card shadow border-0 w-100 mx-auto bg-white mb-4 radio-12 overflow-hidden">

        <!-- HEADER RESPONSIVO -->
        <div class="card-header bg-white py-3 d-flex flex-column flex-md-row justify-content-between align-items-md-center border-bottom gap-3">
          <p class="seccion-descripcion">Seguimiento de las observaciones · Total: {{ observacionesFiltradas.length }} registros</p>

          <div class="d-flex flex-wrap gap-2 align-items-center justify-content-center mt-2 mt-md-0">
            <!-- Botón Recargar -->
            <BotonHerramienta tipo="actualizar" :cargando="cargando" @click="obtenerObservaciones" />

            <!-- Botón Filtros (Solo Móvil) -->
            <BotonHerramienta tipo="filtros" class="d-md-none" :solo-icono-en-celular="false" @click="mostrarFiltrosMobile = !mostrarFiltrosMobile" />

            <BotonHerramienta tipo="limpiar" @click="limpiarFiltros" />

            <BotonHerramienta tipo="nuevo" texto="Nueva observación" icono="bi-plus-square" @click="abrirModalCarga" />

            <BotonHerramienta tipo="excel" @click="exportarExcel" />
          </div>
        </div>

        <!-- PANEL DE FILTROS UNIFICADO -->
        <div :class="['bg-light p-3 border-bottom', mostrarFiltrosMobile ? 'd-block' : 'd-none d-md-block']">
          <div class="d-flex justify-content-between align-items-center d-md-none mb-3">
            <span class="small fw-bold text-dark text-uppercase">Filtrar Observaciones</span>
            <button type="button" aria-label="Cerrar filtros" title="Cerrar filtros" @click="mostrarFiltrosMobile = false" class="btn-close btn-sm"></button>
          </div>

          <div class="row g-2 flex-md-nowrap">
            <div class="col-6 col-md-2">
              <input aria-label="Observador" v-model="filtros.nombre_observador" class="form-control form-control-sm shadow-none" placeholder="OBSERVADOR...">
            </div>
            <div class="col-6 col-md-3">
              <input aria-label="Árbitros observados" v-model="filtros.arbitros" class="form-control form-control-sm shadow-none" placeholder="ÁRBITROS OBSERVADOS...">
            </div>
            <div class="col-6 col-md-2">
              <input aria-label="Competencia" v-model="filtros.competencia" class="form-control form-control-sm shadow-none" placeholder="COMPETENCIA...">
            </div>
            <div class="col-6 col-md-2">
              <input aria-label="Categoría" v-model="filtros.categoria" class="form-control form-control-sm shadow-none" placeholder="CATEGORÍA...">
            </div>
            <div class="col-12 col-md-1">
              <select aria-label="Filtrar por estado" v-model="filtros.estado" class="form-select form-select-sm shadow-none text-uppercase text-dark">
                <option value="">ESTADO</option>
                <option value="pendiente">PENDIENTE</option>
                <option value="aprobada">APROBADA</option>
                <option value="rechazada">RECHAZADA</option>
                <option value="anulada">ANULADA</option>
                <option v-if="esCoordinacion" value="respuesta">RESPONDIÓ EL OBSERVADOR</option>
              </select>
            </div>
            <div class="col-6 col-md-1">
              <select v-model="filtros.mes" class="form-select form-select-sm shadow-none text-uppercase text-dark" aria-label="Filtrar por mes">
                <option value="">MES</option>
                <option v-for="m in MESES" :key="m.valor" :value="m.valor">{{ m.nombre }}</option>
              </select>
            </div>
            <div class="col-6 col-md-1">
              <select aria-label="Filtrar por año" v-model="filtros.anio" class="form-select form-select-sm shadow-none text-uppercase text-dark">
                <option value="">AÑO</option>
                <option v-for="anio in aniosDisponibles" :key="anio" :value="anio">{{ anio }}</option>
              </select>
            </div>
            <div class="col-12 d-md-none mt-2">
              <button @click="mostrarFiltrosMobile = false" class="btn btn-danger rounded-pill w-100 btn-sm fw-bold shadow-sm py-2">Aplicar Filtros</button>
            </div>
          </div>
        </div>

        <div class="card-body p-0 p-md-3 bg-white">

          <!-- SPINNER DE CARGA -->
          <EstadoCargando v-if="cargando" texto="Cargando observaciones" />

          <template v-else>
            <!-- TABLA (Solo Escritorio) -->
            <div class="d-none d-md-block table-responsive border rounded shadow-sm tabla-sin-lineas">
              <table class="table table-hover align-middle mb-0 text-nowrap tabla-fija solo-escritorio texto-075 tabla-layout-fijo">
                <thead class="table-light">
                  <tr>
                    <th class="py-3 text-center text-uppercase text-muted col-fija col-id" style="width: 50px;">ID</th>
                    <th class="py-3 text-center text-uppercase text-muted col-fija col-acciones" style="width: 110px;">Acciones</th>
                    <th class="py-3 text-center text-uppercase text-muted col-fija col-fecha" style="width: 110px;">Fecha</th>
                    <th class="py-3 text-uppercase text-muted" style="width: 180px;">Observador</th>
                    <th class="py-3 text-uppercase text-muted" style="width: 220px;">Árbitros Observados</th>
                    <th class="py-3 text-uppercase text-muted" style="width: 180px;">Competencia</th>
                    <th class="py-3 text-uppercase text-muted" style="width: 130px;">Categoría</th>
                    <th class="py-3 text-uppercase text-muted" style="width: 220px;">Partido</th>
                    <th class="py-3 text-center text-uppercase text-muted" style="width: 120px;">Estado</th>
                    <th class="py-3 text-center pe-3 text-uppercase text-muted" style="width: 140px;">Cargado</th>
                  </tr>
                </thead>
                <tbody>
                  <tr v-for="o in observacionesPaginadas" :key="o.id">
                    <td class="text-center text-muted fw-bold font-monospace col-fija col-id">{{ o.id }}</td>
                    <td class="text-center col-fija col-acciones">
                      <div class="d-flex justify-content-center gap-1">
                        <button @click="abrirModalGestion(o)" class="btn btn-light btn-sm border shadow-sm rounded p-1 text-dark" title="Gestionar / Modificar">
                          <i class="bi bi-pencil texto-16px"></i>
                        </button>
                        <button @click="verDetalle(o)" class="btn btn-light btn-sm border shadow-sm rounded p-1 text-secondary" title="Ver detalle" :disabled="cargandoDetalleId === o.id">
                          <span v-if="cargandoDetalleId === o.id" class="spinner-border spinner-border-sm"></span>
                          <i v-else class="bi bi-eye texto-16px"></i>
                        </button>
                        <button @click="verHistorial(o)" class="btn btn-light btn-sm border shadow-sm rounded p-1 text-warning" title="Historial de estos árbitros">
                          <i class="bi bi-search texto-16px"></i>
                        </button>
                      </div>
                    </td>
                    <td class="text-center fw-bold col-fija col-fecha">{{ formatearFecha(o.fecha_partido) }}</td>
                    <td class="text-dark text-truncate" :title="o.nombre_observador" style="max-width: 180px;">{{ o.nombre_observador }}</td>
                    <td class="fw-bold text-uppercase text-dark text-truncate" :title="nombresArbitros(o)" style="max-width: 220px;">{{ nombresArbitros(o) }}</td>
                    <td class="text-dark text-truncate" :title="nombreTorneo(o)" style="max-width: 180px;">{{ nombreTorneo(o) }}</td>
                    <td class="text-dark text-truncate" :title="categoriaObs(o)" style="max-width: 130px;">{{ categoriaObs(o) }}</td>
                    <td class="text-dark text-truncate" :title="`${o.equipo_local} vs ${o.equipo_visitante}`" style="max-width: 220px;">
                      {{ o.equipo_local }} vs {{ o.equipo_visitante }}
                    </td>
                    <td class="text-center">
                      <span :class="badgeEstado(o.estado)">{{ etiquetaEstado(o.estado) }}</span>
                      <i v-if="o.comentario_estado" class="bi bi-chat-left-text-fill text-danger ms-1" title="Tiene comentarios de la revisión"></i>
                      <i v-if="esCoordinacion && respondioObservador(o)" class="bi bi-chat-dots-fill text-primary ms-1" title="El observador respondió y espera tu respuesta" aria-label="El observador respondió"></i>
                    </td>
                    <td class="text-center pe-3 text-muted">{{ formatearFechaHora(o.creado_en) }}</td>
                  </tr>
                  <tr v-if="observacionesPaginadas.length === 0">
                    <td colspan="10" class="py-5 text-center text-muted border-0 bg-white">
                      <i class="bi bi-clipboard-x d-block fs-1 mb-2"></i>
                      <p class="m-0 fw-bold">No hay ninguna observación registrada.</p>
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>

            <!-- CARDS (Solo Celular) -->
            <div class="d-md-none p-3 bg-light">
              <div v-for="o in observacionesPaginadas" :key="'mob-'+o.id" class="card shadow-sm mb-3 border-light-subtle rounded-3">

                <div class="card-header bg-white border-bottom-0 pb-1 px-3 pt-3 d-flex justify-content-between align-items-start rounded-top-3">
                  <div class="text-dark fw-bold text-uppercase texto-105 lh-12">
                    {{ o.arb1 }} - {{ o.arb2 }}
                    <span v-if="!o.arb1">{{ o.arbitros }}</span>
                  </div>
                  <div class="small text-muted fw-bold text-end">
                    #{{ o.id }}<br>
                    {{ formatearFecha(o.fecha_partido) }}
                    <div class="mt-1 d-flex align-items-center justify-content-end gap-1">
                      <i v-if="o.comentario_estado" class="bi bi-chat-left-text-fill text-danger" title="Tiene comentarios de la revisión"></i>
                      <i v-if="esCoordinacion && respondioObservador(o)" class="bi bi-chat-dots-fill text-primary" title="El observador respondió y espera tu respuesta" aria-label="El observador respondió"></i>
                      <span :class="badgeEstado(o.estado)">{{ etiquetaEstado(o.estado) }}</span>
                    </div>
                  </div>
                </div>

                <div class="card-body pt-0 px-3 pb-3">
                  <div class="bg-light p-2 rounded border mt-2 border-light-subtle">
                    <p class="m-0 text-dark small"><strong class="text-muted">Obs:</strong> {{ o.nombre_observador }}</p>
                    <p class="m-0 text-dark small mt-1"><strong class="text-muted">Competencia:</strong> {{ nombreTorneo(o) }}</p>
                    <p class="m-0 text-dark small mt-1">
                      <strong class="text-muted">Partido:</strong> {{ o.equipo_local }} vs {{ o.equipo_visitante }}
                      <span class="badge bg-secondary ms-1">{{ categoriaObs(o) }}</span>
                    </p>
                    <div class="d-flex justify-content-end mt-2 border-top border-secondary-subtle pt-2">
                      <span class="text-muted small">Cargado: {{ formatearFechaHora(o.creado_en) }}</span>
                    </div>
                  </div>

                  <div class="d-flex gap-2 mt-3">
                    <button @click="abrirModalGestion(o)" class="btn btn-sm btn-outline-secondary flex-grow-1 shadow-sm d-flex justify-content-center align-items-center gap-1 fw-bold">
                      <i class="bi bi-pencil texto-18px"></i> Gestionar
                    </button>
                    <button @click="verDetalle(o)" class="btn btn-sm btn-outline-secondary shadow-sm px-3 d-flex justify-content-center align-items-center" title="Ver detalle" :disabled="cargandoDetalleId === o.id">
                      <span v-if="cargandoDetalleId === o.id" class="spinner-border spinner-border-sm"></span>
                      <i v-else class="bi bi-eye texto-18px"></i>
                    </button>
                    <button @click="verHistorial(o)" class="btn btn-sm btn-outline-warning shadow-sm px-3 d-flex justify-content-center align-items-center" title="Ver historial">
                      <i class="bi bi-search texto-18px"></i>
                    </button>
                  </div>
                </div>
              </div>

              <EstadoVacio v-if="observacionesPaginadas.length === 0" :error="errorCarga" @reintentar="obtenerObservaciones" icono="bi-clipboard-x" titulo="No hay observaciones registradas" />
            </div>

            <!-- PAGINACIÓN -->
            <BarraPaginacion v-model="paginaActual" :total="totalPaginas" class="mt-4 mb-3" />
          </template>

        </div>
      </div>
    </div>

    <!-- ==========================================
         MODAL 1: GESTIONAR OBSERVACIÓN (APROBAR/ANULAR)
         ========================================== -->
    <ModalBase :show="mostrarModal" :hay-cambios="hayCambiosGestion" @close="cerrarModal" titulo="Gestionar Observación" icono="edit" colorIcono="bg-danger text-white" maxWidth="500px">
      <div class="text-center mb-3">
        <p class="text-muted small mt-1 mb-1">Observación #{{ observacionActual.id }} — {{ formatearFecha(observacionActual.fecha_partido) }}</p>
        <span :class="badgeEstado(observacionActual.estado)">Estado actual: {{ etiquetaEstado(observacionActual.estado) }}</span>
      </div>
      <div class="text-start bg-light p-3 rounded border mb-4 border-secondary-subtle">
        <p class="m-0 fw-bold small text-dark mb-1">Árbitros: <span class="text-danger">{{ nombresArbitros(observacionActual) }}</span></p>
        <p class="m-0 small text-dark"><strong class="text-muted">Observador:</strong> {{ observacionActual.nombre_observador }}</p>
        <p class="m-0 small text-dark mt-1">
          <strong class="text-muted">Partido:</strong> {{ observacionActual.equipo_local }} vs {{ observacionActual.equipo_visitante }} ({{ categoriaObs(observacionActual) }})
        </p>
        <div class="alert alert-info py-2 px-3 mt-3 mb-0 d-flex align-items-center gap-2 texto-08">
          <i class="bi bi-info-circle texto-16px"></i>
          Cargada el <strong>{{ formatearFechaHora(observacionActual.creado_en) }}</strong>.
        </div>
      </div>
      <div class="text-start">
        <label class="small fw-bold mb-1 text-dark">Torneo</label>
        <select aria-label="Torneo" v-model="torneoEditado" class="form-select shadow-none border-secondary-subtle mb-3" :disabled="cargandoTorneos">
          <option value="" disabled>{{ cargandoTorneos ? 'Cargando...' : 'Seleccione torneo' }}</option>
          <option v-for="t in torneos" :key="t.id" :value="t.id">{{ t.nombre }}</option>
        </select>

        <label class="small fw-bold mb-1 text-dark">Actualizar Estado de la Observación</label>
        <select aria-label="Actualizar Estado de la Observación" v-model="nuevoEstado" class="form-select shadow-none border-danger-subtle fw-bold">
          <option value="pendiente">Pendiente de Revisión</option>
          <option value="aprobada">Aprobar Observación</option>
          <option value="rechazada">Rechazar Observación</option>
          <!-- Anular sólo disponible mientras la observación esté pendiente -->
          <option value="anulada" :disabled="!gestionEsPendiente">Anular Observación{{ gestionEsPendiente ? '' : ' (no disponible: ya revisada)' }}</option>
        </select>
        <p v-if="!gestionEsPendiente" class="text-muted small mt-1 mb-0">
          <i class="bi bi-info-circle me-1"></i>Una observación aprobada o rechazada no puede anularse.
        </p>
        <div class="mt-3">
          <label class="small fw-bold mb-1 text-dark">
            {{ esMotivo ? (nuevoEstado === 'anulada' ? 'Motivo de anulación' : 'Motivo de rechazo') : 'Comentarios adicionales' }} (Opcional)
          </label>
          <textarea aria-label="(Opcional)" v-model="comentariosRevision" class="form-control shadow-none border-secondary-subtle" rows="3"
                    :placeholder="esMotivo ? 'Por qué se ' + (nuevoEstado === 'anulada' ? 'anula' : 'rechaza') + ' la observación...' : 'Sugerencias para que el observador mejore...'"></textarea>
          <span class="text-muted d-block mt-1 texto-075">El observador lo ve en el detalle de la observación, en Mis Observaciones.</span>
        </div>
      </div>
      <template #footer="{ cerrar }">
        <button @click="cerrar" class="btn btn-light rounded-pill px-4 fw-bold flex-grow-1">CANCELAR</button>
        <button @click="guardarCambiosGestion" class="btn btn-danger rounded-pill px-4 fw-bold shadow-sm flex-grow-1" :disabled="cargando">
          <span v-if="cargando" class="spinner-border spinner-border-sm me-1"></span> GUARDAR
        </button>
      </template>
    </ModalBase>

    <!-- ==========================================
         MODAL 2: CARGAR NUEVA OBSERVACIÓN (FORMULARIO)
         ========================================== -->
    <ModalBase :show="mostrarModalCarga" :hay-cambios="hayCambiosCarga" @close="cerrarModalCarga" titulo="Cargar Observación Manual" icono="add_box" colorIcono="bg-danger text-white" maxWidth="900px" v-slot="{ cerrar }">

      <form @submit.prevent="cargarObservacionExcel" class="text-start pb-2">
        <!-- SECCIÓN 2: PARTIDO -->
        <div class="p-3 p-md-4 border-bottom">
          <div class="d-flex align-items-center mb-3 pb-2 border-bottom border-2 border-danger">
            <i class="bi bi-clipboard-data text-danger me-2 fs-5"></i>
            <h6 class="fw-bold m-0 text-dark text-uppercase">Datos del Partido</h6>
          </div>
          <div class="row g-3 mb-3">
            <div class="col-md-6">
              <label class="form-label fw-bold text-uppercase small text-dark">Género *</label>
              <div class="btn-group w-100" role="group">
                <template v-for="opt in ['Caballeros', 'Damas']" :key="opt">
                  <input type="radio" class="btn-check" :id="'gen-' + opt" :value="opt" v-model="formulario.partido_genero">
                  <label class="btn btn-outline-danger fw-bold" :for="'gen-' + opt">{{ opt }}</label>
                </template>
              </div>
            </div>
            <div class="col-md-6">
              <label class="form-label fw-bold text-uppercase small text-dark">Categoría *</label>
              <div class="btn-group w-100" role="group">
                <template v-for="opt in ['Mayores', 'Inferiores']" :key="opt">
                  <input type="radio" class="btn-check" :id="'cat-' + opt" :value="opt" v-model="formulario.partido_categoria">
                  <label class="btn btn-outline-danger fw-bold" :for="'cat-' + opt">{{ opt }}</label>
                </template>
              </div>
            </div>
          </div>

          <div v-if="formulario.partido_categoria === 'Mayores'" class="mb-3 animate__animated animate__fadeIn">
            <label class="form-label fw-bold text-uppercase small text-dark">Competencia Mayores *</label>
            <select aria-label="Competencia Mayores" @change='seleccionarCategoria()' v-model="formulario.inf_nivel" class="form-select shadow-sm border-secondary-subtle" required>
              <option value="" disabled>Seleccione competencia</option>
              <option v-for="(div, k) in divisionesMayores" :key="k" :value="div.idCategoria">{{ div.division }}</option>
            </select>
          </div>

          <div v-if="formulario.partido_categoria === 'Inferiores'" class="row g-3 mb-3 animate__animated animate__fadeIn">
            <div class="col-md-8">
              <label class="form-label fw-bold text-uppercase small text-dark">Categoría Específica *</label>
              <select aria-label="Categoría Específica" @change='setDivisiones()' v-model="formulario.id_categoria_especifica" class="form-select shadow-sm border-secondary-subtle" required :disabled="cargandoCategorias">
                <option value="" disabled>{{ cargandoCategorias ? 'Cargando...' : 'Seleccione Categoría' }}</option>
                <option v-for="(cat, k) in listas.divisiones_categorias" :key="k" :value="k">{{ cat.categoria }}</option>
              </select>
            </div>
            <div class="col-md-4">
              <label class="form-label fw-bold text-uppercase small text-dark">Nivel *</label>
              <select aria-label="Nivel" @change='seleccionarCategoria()' v-model="formulario.inf_nivel" class="form-select shadow-sm border-secondary-subtle" required>
                <option value="" disabled>Nivel</option>
                <option v-for="opt in listas.divisiones" :key="opt.idCategoria" :value="opt.idCategoria">{{ opt.division }}</option>
              </select>
            </div>
          </div>

          <div class="mb-3 animate__animated animate__fadeIn">
            <label class="form-label fw-bold text-uppercase small text-dark">Torneo *</label>
            <select aria-label="Torneo" v-model="formulario.id_torneo" class="form-select shadow-sm border-secondary-subtle" required :disabled="cargandoTorneos">
              <option value="" disabled>{{ cargandoTorneos ? 'Cargando...' : 'Seleccione torneo' }}</option>
              <option v-for="t in torneos" :key="t.id" :value="t.id">{{ t.nombre }}</option>
            </select>
          </div>

          <div v-if="idCategoria" class="mb-3 animate__animated animate__fadeIn">
            <label class="form-label fw-bold text-uppercase small text-dark">Fecha del Partido *</label>
            <input aria-label="Fecha del Partido" type="date" @change="obtenerPartidos()" v-model="fechaPartido" class="form-control shadow-sm border-secondary-subtle" required>
          </div>

          <div v-if="fechaPartido" class="mb-2 animate__animated animate__fadeIn">
            <label class="form-label fw-bold text-uppercase small text-dark">Partido *</label>
            <select aria-label="Partido" v-model="idPartido" class="form-select shadow-sm border-secondary-subtle" required :disabled="cargandoPartidos">
              <option value="" disabled>{{ cargandoPartidos ? 'Cargando...' : (partidos.length ? 'Seleccione partido' : 'No hay partidos para esa fecha') }}</option>
              <option v-for="p in partidos" :key="p.id" :value="p.id">{{ p.local }} vs {{ p.visitante }}</option>
            </select>
          </div>
        </div>

        <!-- SECCIÓN 3: ARBITRAJE (solo lectura) -->
        <div class="p-3 p-md-4 bg-light border-bottom">
          <div class="d-flex align-items-center mb-3 pb-2 border-bottom border-2 border-danger">
            <i class="bi bi-person-badge text-danger me-2 fs-5"></i>
            <h6 class="fw-bold m-0 text-dark text-uppercase">Arbitraje Observado</h6>
          </div>

          <div v-if="!partidoSeleccionado" class="text-muted small fst-italic">
            Seleccioná un partido para ver los árbitros designados.
          </div>

          <div v-else class="row g-3">
            <div class="col-md-6">
              <div class="card shadow-sm border-light-subtle h-100">
                <div class="card-body p-3">
                  <label class="fw-bold mb-2 text-danger small text-uppercase">Árbitro 1</label>
                  <p class="form-control-plaintext fw-bold text-dark m-0">{{ partidoSeleccionado.arbitro_1 || 'Sin designar' }}</p>
                </div>
              </div>
            </div>
            <div class="col-md-6" v-if="partidoSeleccionado.arbitro_2">
              <div class="card shadow-sm border-light-subtle h-100 animate__animated animate__fadeIn">
                <div class="card-body p-3">
                  <label class="fw-bold mb-2 text-danger small text-uppercase">Árbitro 2</label>
                  <p class="form-control-plaintext fw-bold text-dark m-0">{{ partidoSeleccionado.arbitro_2 }}</p>
                </div>
              </div>
            </div>
          </div>
        </div>

        <!-- SECCIÓN 3.5: OBSERVADOR -->
        <div class="p-3 p-md-4 border-bottom">
          <div class="d-flex align-items-center mb-3 pb-2 border-bottom border-2 border-danger">
            <i class="bi bi-person-check text-danger me-2 fs-5"></i>
            <h6 class="fw-bold m-0 text-dark text-uppercase">Observador</h6>
          </div>
          <label class="form-label fw-bold text-uppercase small text-dark">Quién realizó la observación *</label>
          <select aria-label="Quién realizó la observación" v-model="formulario.id_observador" class="form-select shadow-sm border-secondary-subtle" required :disabled="cargandoArbitros">
            <option value="" disabled>{{ cargandoArbitros ? 'Cargando árbitros...' : 'Seleccione observador' }}</option>
            <option v-for="a in listaArbitros" :key="a.id" :value="a.id">{{ a.apellido }}, {{ a.nombre }}</option>
          </select>
        </div>

        <!-- SECCIÓN 4: PLANILLA DE EVALUACIÓN (EXCEL) -->
        <div class="p-3 p-md-4">
          <div class="d-flex align-items-center mb-3 pb-2 border-bottom border-2 border-danger">
            <i class="bi bi-file-earmark-spreadsheet text-danger me-2 fs-5"></i>
            <h6 class="fw-bold m-0 text-dark text-uppercase">Planilla de Evaluación</h6>
          </div>

          <div
            class="excel-dropzone"
            :class="{ 'is-dragover': arrastrandoArchivo, 'has-file': archivoObservacion }"
            @dragover.prevent="arrastrandoArchivo = true"
            @dragleave.prevent="arrastrandoArchivo = false"
            @drop.prevent="soltarArchivoObservacion"
            @click="$refs.inputArchivoObservacion.click()"
          >
            <input
              ref="inputArchivoObservacion"
              type="file"
              accept=".xlsx,.xls"
              class="d-none"
              @change="seleccionarArchivoObservacion"
            >

            <template v-if="!archivoObservacion">
              <i class="bi bi-cloud-arrow-up-fill excel-dropzone-icon"></i>
              <p class="m-0 fw-bold text-dark">Arrastrá aquí la planilla de Excel</p>
              <p class="m-0 small text-muted">o hacé clic para seleccionar un archivo (.xlsx, .xls)</p>
            </template>
            <template v-else>
              <i class="bi bi-check-circle-fill excel-dropzone-icon text-success"></i>
              <p class="m-0 fw-bold text-dark">{{ archivoObservacion.name }}</p>
              <p class="m-0 small text-muted">Archivo listo para cargar. Hacé clic para reemplazarlo.</p>
              <button type="button" class="btn btn-light btn-sm rounded-pill px-3 mt-2 border" @click.stop="quitarArchivoObservacion">
                Quitar archivo
              </button>
            </template>
          </div>

          <!-- VISTA PREVIA: cómo se verá en el detalle de la observación -->
          <VistaPreviaObservacion
            v-if="archivoObservacion"
            :preview="preview"
            :analizando="analizando"
            :error-lectura="errorLectura"
          />
        </div>

        <!-- SECCIÓN 5: CLIPS DE VIDEO (opcional): se suben a la VPS después de guardar la planilla -->
        <div v-if="OBSERVACIONES_CON_CLIPS" class="p-3 p-md-4 border-top">
          <div class="d-flex align-items-center mb-3 pb-2 border-bottom border-2 border-danger">
            <i class="bi bi-camera-video text-danger me-2 fs-5"></i>
            <h6 class="fw-bold m-0 text-dark text-uppercase">Clips de video (opcional)</h6>
          </div>
          <p class="small text-muted">Los árbitros los ven en la solapa "Recortes" cuando la observación está aprobada.</p>
          <ClipsNuevosObservacion ref="clipsCarga" v-model="clipsNuevos" :id-analisis="analisisCarga" />
        </div>

        <!-- SECCIÓN 6: ESTADÍSTICAS DEL PARTIDO (opcional): se vinculan con un análisis de AAAB TV después de guardar -->
        <div v-if="OBSERVACIONES_CON_ESTADISTICAS" class="p-3 p-md-4 border-top">
          <div class="d-flex align-items-center mb-3 pb-2 border-bottom border-2 border-danger">
            <i class="bi bi-clipboard-data text-danger me-2 fs-5"></i>
            <h6 class="fw-bold m-0 text-dark text-uppercase">Estadísticas del partido (opcional)</h6>
          </div>
          <p class="small text-muted">Elegí uno de tus análisis de AAAB TV. Los árbitros ven las estadísticas en la solapa "Estadísticas" cuando la observación está aprobada.</p>
          <EstadisticasCargaObservacion v-model="analisisCarga" />
        </div>

        <!-- Botones de Acción Formulario -->
        <div class="d-flex gap-3 mt-2 px-3 px-md-4 pb-2">
          <button type="button" @click="cerrar" class="btn btn-light rounded-pill px-4 fw-bold flex-grow-1 border">CANCELAR</button>
          <button type="submit" class="btn btn-danger rounded-pill px-4 fw-bold shadow-sm flex-grow-1" :disabled="procesandoCarga || !archivoObservacion || analizando || !previewValida">
            <span v-if="procesandoCarga" class="spinner-border spinner-border-sm me-2"></span>
            {{ procesandoCarga ? 'GUARDANDO...' : 'GUARDAR OBSERVACIÓN' }}
          </button>
        </div>
      </form>
    </ModalBase>

    <!-- ==========================================
         MODAL 3: HISTORIAL DEL ÁRBITRO
         ========================================== -->
    <ModalBase :show="mostrarModalHistorial" @close="mostrarModalHistorial = false" icono="manage_search" colorIcono="bg-warning text-dark" maxWidth="700px">
      <template #header>
        <div class="d-flex align-items-center justify-content-center gap-2">
          Historial de {{ observadorHistorialNombre }}
          <span class="badge bg-dark rounded-pill fs-6 d-flex align-items-center justify-content-center" style="min-width: 28px; min-height: 28px;">
            {{ historialSeleccionado.length }}
          </span>
        </div>
      </template>

      <!-- Historial PC -->
      <div class="d-none d-md-block table-responsive border rounded shadow-sm m-0">
        <table class="table table-sm table-hover align-middle m-0 texto-075">
          <thead class="table-light" style="border-bottom: 2px solid var(--o-borde, #e2e8f0);">
            <tr>
              <th class="py-2 ps-3 fw-bold text-uppercase texto-075">Fecha</th>
              <th class="py-2 fw-bold text-uppercase texto-075">Categoría</th>
              <th class="py-2 fw-bold text-uppercase texto-075">Partido</th>
              <th class="py-2 fw-bold text-uppercase texto-075">Competencia</th>
              <th class="py-2 fw-bold text-uppercase texto-075">Árbitros</th>
              <th class="py-2 pe-3 fw-bold text-uppercase text-center texto-075">Estado</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="h in historialSeleccionado" :key="'h-'+h.id" style="border-bottom: 1px solid var(--o-borde, #f1f5f9);">
              <td class="text-nowrap text-muted fw-bold ps-3 py-3">{{ formatearFecha(h.fecha_partido) }}</td>
              <td class="py-3"><span class="badge bg-secondary">{{ categoriaObs(h) }}</span></td>
              <td class="py-3 text-dark">
                {{ h.equipo_local }} vs {{ h.equipo_visitante }}
              </td>
              <td class="py-3 text-dark">{{ nombreTorneo(h) }}</td>
              <td class="py-3 text-dark">{{ nombresArbitros(h) }}</td>
              <td class="py-3 pe-3 text-center text-nowrap">
                <span :class="badgeEstado(h.estado)">{{ etiquetaEstado(h.estado) }}</span>
                <i v-if="h.comentario_estado" class="bi bi-chat-left-text-fill text-danger ms-1" title="Tiene comentarios de la revisión"></i>
              </td>
            </tr>
            <tr v-if="historialSeleccionado.length === 0">
              <td colspan="6" class="text-center py-4 text-muted">No hay registros previos en el historial.</td>
            </tr>
          </tbody>
        </table>
      </div>

      <!-- Historial Móvil -->
      <div class="d-md-none">
        <div v-if="historialSeleccionado.length === 0" class="text-center py-4 text-muted">
          No hay registros en el historial.
        </div>
        <div v-for="h in historialSeleccionado" :key="'hmob-'+h.id" class="border border-light-subtle rounded-3 p-3 shadow-sm bg-light mb-3">
          <div class="d-flex justify-content-between align-items-start border-bottom pb-2 mb-2">
            <div class="fw-bold lh-sm text-dark pe-2" style="font-size: 0.9rem;">
              {{ h.equipo_local }} vs {{ h.equipo_visitante }}
              <div class="text-danger mt-1 texto-075">{{ categoriaObs(h) }} • {{ formatearFecha(h.fecha_partido) }}</div>
            </div>
          </div>
          <div class="d-flex justify-content-between border-bottom pb-2 mb-2 small">
            <span class="fw-bold text-dark">Árbitros:</span>
            <span class="text-muted text-end">{{ nombresArbitros(h) }}</span>
          </div>
          <div class="d-flex justify-content-between border-bottom pb-2 mb-2 small">
            <span class="fw-bold text-dark">Competencia:</span>
            <span class="text-muted">{{ nombreTorneo(h) }}</span>
          </div>
          <div class="d-flex justify-content-between align-items-center small">
            <span class="fw-bold text-dark">Estado:</span>
            <span class="d-flex align-items-center gap-1">
              <i v-if="h.comentario_estado" class="bi bi-chat-left-text-fill text-danger" title="Tiene comentarios de la revisión"></i>
              <span :class="badgeEstado(h.estado)">{{ etiquetaEstado(h.estado) }}</span>
            </span>
          </div>
        </div>
      </div>
    </ModalBase>

    <!-- ==========================================
         MODAL 4: DETALLE DE LA OBSERVACIÓN (notas + ítems)
         ========================================== -->
    <ModalBase :show="mostrarDetalle" @close="cerrarDetalle" titulo="Detalle de la Observación" icono="visibility" colorIcono="bg-secondary text-white" maxWidth="800px">
      <div v-if="detalle" class="text-start">
        <div class="d-flex justify-content-between align-items-start flex-wrap gap-2 mb-3">
          <div>
            <p class="m-0 fw-bold small text-dark">Observación #{{ detalle.id }}</p>
            <p class="m-0 text-muted small">{{ formatearFecha(detalle.fecha_partido) }} — {{ nombreTorneo(detalle) }}</p>
          </div>
          <span class="align-self-center" :class="badgeEstado(detalle.estado)">
            {{ etiquetaEstado(detalle.estado) }}
          </span>
        </div>

        <div class="bg-light p-3 rounded border mb-3 border-secondary-subtle">
          <p class="m-0 small text-dark"><strong class="text-muted">Árbitros:</strong> {{ nombresArbitros(detalle) }}</p>
          <p class="m-0 small text-dark mt-1"><strong class="text-muted">Observador:</strong> {{ detalle.nombre_observador }}</p>
          <p class="m-0 small text-dark mt-1"><strong class="text-muted">Categoría:</strong> {{ categoriaObs(detalle) }}</p>
          <p class="m-0 small text-dark mt-1"><strong class="text-muted">Partido:</strong> {{ detalle.equipo_local }} vs {{ detalle.equipo_visitante }}</p>
          <p class="m-0 small text-dark mt-1" v-if="detalle.puntaje_final != null"><strong class="text-muted">Puntaje final:</strong> <span class="fw-bold text-danger">{{ detalle.puntaje_final }}</span></p>
        </div>

        <!-- Comentario de la revisión: motivo (anulada/rechazada) o comentarios adicionales (pendiente/aprobada) -->
        <div v-if="detalle.comentario_estado" class="alert py-2 px-3 small mb-3" :class="avisoComentario(detalle.estado).clase">
          <div class="fw-bold mb-1"><i class="bi me-1" :class="avisoComentario(detalle.estado).icono"></i>{{ avisoComentario(detalle.estado).titulo }}</div>
          <div class="texto-pre-line">{{ detalle.comentario_estado }}</div>
        </div>

        <!-- Conversación con el observador (solo coordinación general y admin) -->
        <ConversacionObservacion v-if="esCoordinacion" :id-observacion="detalle.id" como-coordinacion @cambio="c => actualizarConversacion(detalle.id, c)" />

        <!-- Tabs: Score sheet (puntajes) / Comment sheet (comentarios) -->
        <PestanasSeccion
          v-model="tabDetalle"
          class="mb-2"
          :pestanas="pestanasDetalle"
        />

        <!-- TAB RECORTES: clips de video (ver, editar comentario, sugerir cambios, borrar) -->
        <div v-if="OBSERVACIONES_CON_CLIPS && tabDetalle === 'recortes'" class="border rounded p-3">
          <ClipsObservacion :id-evaluacion="detalle.id" />
        </div>
        <!-- Estadísticas: el análisis de AAAB TV vinculado a la observación -->
        <div v-if="OBSERVACIONES_CON_ESTADISTICAS && tabDetalle === 'estadisticas'" class="border rounded p-3">
          <EstadisticasObservacion :id-evaluacion="detalle.id" :observador="detalle.nombre_observador || ''" />
        </div>

        <!-- TAB PUNTAJES (Score sheet) -->
        <div v-show="tabDetalle === 'puntajes'" class="border rounded overflow-hidden">
          <table class="table table-sm table-hover align-middle mb-0" style="font-size: 0.8rem;">
            <thead class="table-light">
              <tr>
                <th class="py-2 ps-3 text-uppercase text-muted">Categoría / Ítem</th>
                <th class="py-2 text-center text-uppercase text-muted" style="width: 150px;">Valoración</th>
                <th class="py-2 text-center text-uppercase text-muted" style="width: 90px;">Puntaje</th>
              </tr>
            </thead>
            <tbody>
              <template v-for="it in (detalle.items || [])" :key="'it-' + it.id">
                <tr v-if="it.tipo === 'categoria'" class="table-light">
                  <td class="fw-bold text-dark ps-3">{{ it.categoria }}</td>
                  <td></td>
                  <td class="text-center fw-bold text-danger">{{ it.puntaje ?? '-' }}</td>
                </tr>
                <tr v-else>
                  <td class="text-dark ps-4">{{ it.item }}</td>
                  <td class="text-center text-muted">{{ it.valoracion || '-' }}</td>
                  <td class="text-center">{{ it.puntaje ?? '-' }}</td>
                </tr>
              </template>
              <tr v-if="!detalle.items || detalle.items.length === 0">
                <td colspan="3" class="text-center py-3 text-muted">Sin ítems cargados.</td>
              </tr>
            </tbody>
          </table>
        </div>

        <!-- TAB COMENTARIOS (Comment sheet) -->
        <div v-show="tabDetalle === 'comentarios'" class="border rounded p-3">
          <!-- Comentario por categoría -->
          <div v-if="comentariosPorCategoria.length">
            <div v-for="(c, idx) in comentariosPorCategoria" :key="'com-' + idx" class="mb-3">
              <div class="fw-bold small text-dark">{{ c.categoria }}</div>
              <div class="small text-muted texto-pre-line">{{ c.comentario }}</div>
            </div>
          </div>

          <!-- Prioridades de mejora -->
          <div v-if="detalle.prioridad_mejora_1 || detalle.prioridad_mejora_2 || detalle.prioridad_mejora_resto" class="mt-2 pt-2 border-top">
            <div class="fw-bold small text-dark mb-1">Prioridades de mejora</div>
            <div v-if="detalle.prioridad_mejora_1" class="small text-muted mb-1"><strong>1.</strong> {{ detalle.prioridad_mejora_1 }}</div>
            <div v-if="detalle.prioridad_mejora_2" class="small text-muted mb-1"><strong>2.</strong> {{ detalle.prioridad_mejora_2 }}</div>
            <div v-if="detalle.prioridad_mejora_resto" class="small text-muted mb-1 texto-pre-line">{{ detalle.prioridad_mejora_resto }}</div>
          </div>

          <!-- Influencia en el resultado -->
          <div v-if="detalle.influencia_resultado_comentarios" class="mt-2 pt-2 border-top">
            <div class="fw-bold small text-dark mb-1">Influencia en el resultado</div>
            <div class="small text-muted texto-pre-line">{{ detalle.influencia_resultado_comentarios }}</div>
          </div>

          <div v-if="!tieneComentarios" class="text-center py-3 text-muted small">
            Esta observación no tiene comentarios cargados.
          </div>
        </div>

        <!-- Acciones (dentro del cuerpo para que se vean también en mobile) -->
        <div class="d-flex flex-column flex-sm-row gap-2 mt-4">
          <button @click="descargarObservacionExcel(detalle)" class="btn btn-success rounded-pill px-4 fw-bold shadow-sm order-1 order-sm-2 flex-sm-grow-1 d-flex align-items-center justify-content-center gap-2" :disabled="descargandoId === detalle.id">
            <span v-if="descargandoId === detalle.id" class="spinner-border spinner-border-sm"></span>
            <i v-else class="bi bi-file-earmark-excel"></i>
            DESCARGAR EXCEL
          </button>
          <button @click="cerrarDetalle" class="btn btn-light border rounded-pill px-4 fw-bold order-2 order-sm-1 flex-sm-grow-1">CERRAR</button>
        </div>
      </div>
      <div v-else class="text-center py-4">
        <span class="spinner-border text-danger"></span>
      </div>
    </ModalBase>

  </div>
</template>

<script setup>
import EstadoCargando from '@/components/comunes/EstadoCargando.vue'
import PestanasSeccion from '@/components/comunes/PestanasSeccion.vue'
import EstadoVacio from '@/components/comunes/EstadoVacio.vue'
import BotonHerramienta from '@/components/comunes/BotonHerramienta.vue'
import { anioActual, conAnioActual } from '@/utils/anios'
import { ref, onMounted, computed, reactive, inject, watch } from 'vue'
import { categoriaObs, nombreDeTorneo } from '@/utils/observaciones'
import { normalizarTexto } from '@/utils/texto'
import BarraPaginacion from '@/components/comunes/BarraPaginacion.vue'
import { usePaginacion } from '@/composables/usePaginacion'
import { fechaArg, fechaHoraArg, MESES as MESES_LARGOS } from '@/utils/fechas'
import { cargarExcelJS } from '@/utils/librerias'
import { api } from '@/api/api'
import { useHead } from '@unhead/vue'
import ModalBase from '@/components/ModalBase.vue'
import { useCambiosSinGuardar } from '@/composables/useCambiosSinGuardar'
import VistaPreviaObservacion from '@/components/VistaPreviaObservacion.vue'
import { useVistaPreviaObservacion } from '@/composables/useVistaPreviaObservacion'
import ClipsNuevosObservacion from '@/components/observaciones/ClipsNuevosObservacion.vue'
import ClipsObservacion from '@/components/observaciones/ClipsObservacion.vue'
import { OBSERVACIONES_CON_CLIPS } from '@/api/observacionesClips'
import EstadisticasObservacion from '@/components/observaciones/EstadisticasObservacion.vue'
import ConversacionObservacion from '@/components/comunes/ConversacionObservacion.vue'
import { usePermisos } from '@/composables/usePermisos'
import { useRoute } from 'vue-router'
import { OBSERVACIONES_CON_ESTADISTICAS, vincularAnalisis } from '@/api/observacionesEstadisticas'
import EstadisticasCargaObservacion from '@/components/observaciones/EstadisticasCargaObservacion.vue'

useHead({
  title: 'Observaciones | AAAB',
  meta: [{ name: 'description', content: 'Administración y seguimiento de observaciones arbitrales.' }],
})

const toast = inject('toast')
const route = useRoute()

// Conversación con el observador: la ven y la responden la coordinación general y el admin
const { rol } = usePermisos()
const esCoordinacion = computed(() => ['admin', 'coordinador general'].includes(String(rol.value || '').trim().toLowerCase()))
// El observador escribió último y la conversación sigue abierta: espera respuesta
const respondioObservador = (o) => o.conversacion_ultimo_emisor === 'observador' && !o.conversacion_cerrada_el
const actualizarConversacion = (id, { cantidad, ultimoEmisor, cerrada }) => {
  const fila = observaciones.value.find(o => o.id === id)
  if (!fila) return
  Object.assign(fila, {
    conversacion_mensajes: cantidad,
    conversacion_ultimo_emisor: ultimoEmisor,
    conversacion_cerrada_el: cerrada ? (fila.conversacion_cerrada_el || new Date().toISOString()) : null
  })
}

/* ====================================================
   ESTADO GLOBAL DE LA TABLA
   ==================================================== */
const observaciones = ref([])
const cargando = ref(false)

const filtros = reactive({ mes: '', anio: anioActual(), estado: '', nombre_observador: '', arbitros: '', competencia: '', categoria: '' })

const MESES = MESES_LARGOS
  .map((nombre, i) => ({ valor: String(i + 1).padStart(2, '0'), nombre }))
const mostrarFiltrosMobile = ref(false)

const paginaActual = ref(1)
const registrosPorPagina = 10

// Filtros y Paginación

const formatearFecha = (fecha) => fechaArg(fecha, 'S/F')

const formatearFechaHora = (fechaHora) => fechaHoraArg(fechaHora, '-')

// Árbitros observados: prioriza los nombres reales (arb1/arb2, que salen de ref1_id/ref2_id);
// si no hay ids cargados, cae al texto libre del Excel (o.arbitros).
const nombresArbitros = (o) => {
  const partes = [o.arb1, o.arb2].filter(n => n && n.trim() && n !== ', ')
  if (partes.length) return partes.join(' - ')
  return o.arbitros || '-'
}

// Categoría del partido: usa la categoría del partido (o.categoria) y cae a la
// categoría de edad del Excel (categoria_edad) si aquella no está.

const etiquetaEstado = (estado) => {
  const e = (estado || 'pendiente').toLowerCase()
  if (e === 'aprobada') return 'APROBADA'
  if (e === 'rechazada') return 'RECHAZADA'
  if (e === 'anulada') return 'ANULADA'
  return 'PENDIENTE'
}

const badgeEstado = (estado) => {
  const e = (estado || 'pendiente').toLowerCase()
  if (e === 'aprobada') return 'estado-pill estado-aprobada'
  if (e === 'rechazada') return 'estado-pill estado-rechazada'
  if (e === 'anulada') return 'estado-pill estado-anulada'
  return 'estado-pill estado-pendiente'
}

// Cómo se muestra el comentario de la revisión según el estado:
// anulada/rechazada -> motivo; pendiente/aprobada -> comentarios adicionales para el observador.
const avisoComentario = (estado) => {
  const e = (estado || 'pendiente').toLowerCase()
  if (e === 'anulada')   return { titulo: 'Motivo de anulación', clase: 'alert-secondary', icono: 'bi-slash-circle' }
  if (e === 'rechazada') return { titulo: 'Motivo de rechazo', clase: 'alert-danger', icono: 'bi-x-circle' }
  if (e === 'aprobada')  return { titulo: 'Comentarios adicionales', clase: 'alert-success', icono: 'bi-chat-left-text' }
  return { titulo: 'Comentarios adicionales', clase: 'alert-warning', icono: 'bi-chat-left-text' }
}

const aniosDisponibles = computed(() => {
  const anios = new Set()
  observaciones.value.forEach(o => {
    const anio = (o.fecha_partido || '').substring(0, 4)
    if (anio) anios.add(anio)
  })
  return conAnioActual(anios)
})

const observacionesFiltradas = computed(() => {
  return observaciones.value.filter(o => {
    const matchMes = !filtros.mes || (o.fecha_partido || '').substring(5, 7) === filtros.mes
    const matchAnio = !filtros.anio || (o.fecha_partido || '').substring(0, 4) === filtros.anio
    const matchEstado = !filtros.estado || (filtros.estado === 'respuesta'
      ? respondioObservador(o)
      : (o.estado || 'pendiente').toLowerCase() === filtros.estado)
    const matchObs = normalizarTexto(o.nombre_observador).includes(normalizarTexto(filtros.nombre_observador))
    const matchArb = normalizarTexto(nombresArbitros(o)).includes(normalizarTexto(filtros.arbitros))
    const matchComp = normalizarTexto(nombreTorneo(o)).includes(normalizarTexto(filtros.competencia))
    const matchCat = normalizarTexto(categoriaObs(o)).includes(normalizarTexto(filtros.categoria))

    return matchMes && matchAnio && matchEstado && matchObs && matchArb && matchComp && matchCat
  })
})

const { totalPaginas, paginados: observacionesPaginadas } = usePaginacion(observacionesFiltradas, registrosPorPagina, paginaActual)


watch(filtros, () => { paginaActual.value = 1 }, { deep: true })

const errorCarga = ref(false)
const obtenerObservaciones = async () => {
  errorCarga.value = false
  cargando.value = true
  try {
    const res = await api.get({ entity: 'observaciones', action: 'obtenerEvaluaciones' })
    if (res && res.ok) {
      observaciones.value = (res.payload || []).sort((a, b) => b.id - a.id)
    } else {
      observaciones.value = []
      errorCarga.value = true
    }
  } catch {
    errorCarga.value = true
  } finally {
    cargando.value = false
  }
}

/* ====================================================
   ESTADO MODAL 1: GESTIONAR (Aprobar/Anular)
   ==================================================== */
const mostrarModal = ref(false)
const observacionActual = ref({})
const nuevoEstado = ref('')
const comentariosRevision = ref('')
const torneoEditado = ref('')

// La opción "anular" en el modal sólo se habilita si la observación sigue pendiente.
const gestionEsPendiente = computed(() => (observacionActual.value.estado || 'pendiente').toLowerCase() === 'pendiente')

// Anulada / rechazada: el comentario es el motivo. Pendiente / aprobada: comentarios adicionales.
const esMotivo = computed(() => ['anulada', 'rechazada'].includes(nuevoEstado.value))

const abrirModalGestion = (obs) => {
  observacionActual.value = { ...obs }
  nuevoEstado.value = (obs.estado || 'pendiente').toLowerCase()
  // Se precarga el comentario actual: al guardar, el back reemplaza comentario_estado con lo que haya acá
  comentariosRevision.value = obs.comentario_estado || ''
  torneoEditado.value = obs.id_torneo || ''
  mostrarModal.value = true
}

const cerrarModal = () => { mostrarModal.value = false }

const { hayCambios: hayCambiosGestion } = useCambiosSinGuardar(
  () => [nuevoEstado.value, comentariosRevision.value, torneoEditado.value],
  mostrarModal
)

const guardarCambiosGestion = async () => {
  cargando.value = true
  try {
    // Recordatorio: NO enviar puntaje_final, se calcula dinámicamente.
    // Se envía el torneo por si el admin lo corrigió (el back guarda id + nombre).
    const payload = {
      id: observacionActual.value.id,
      estado: nuevoEstado.value,
      comentarios: comentariosRevision.value,
      id_torneo: torneoEditado.value
    }
    const res = await api.post({ entity: 'observaciones', action: 'actualizarEstado', payload: payload })

    if (res && res.ok) {
      // Mismo criterio que el back: avisa si queda resuelta y cambió el estado o los comentarios
      const estadoAnterior = (observacionActual.value.estado || '').toLowerCase()
      const comentarioAnterior = (observacionActual.value.comentario_estado || '').trim()
      const notificaObservador = ['aprobada', 'rechazada', 'anulada'].includes(nuevoEstado.value) &&
        (nuevoEstado.value !== estadoAnterior || comentariosRevision.value.trim() !== comentarioAnterior)
      toast({
        titulo: 'Actualizado',
        mensaje: notificaObservador
          ? 'Observación modificada. Se le avisó por mail al observador.'
          : 'Observación modificada con éxito.',
        tipo: 'success'
      })
      await obtenerObservaciones()
      cerrarModal()
    } else {
      toast({ titulo: 'No se pudo actualizar', mensaje: res?.message || 'El cambio de estado fue rechazado.', tipo: 'danger' })
    }
  } catch{
    toast({ titulo: 'Error', mensaje: 'Ocurrió un problema al guardar los cambios.', tipo: 'danger' })
  } finally {
    cargando.value = false
  }
}

/* ====================================================
   ESTADO MODAL 2: CARGAR NUEVA OBSERVACIÓN MANUAL
   ==================================================== */
const mostrarModalCarga = ref(false)
const procesandoCarga = ref(false)
const cargandoCategorias = ref(false)
const cargandoArbitros = ref(false)

const divisionesMayores = ref([])
const listaArbitros = ref([])

const listas = reactive({
  divisiones_categorias: [], divisiones: []
})

const formulario = reactive({
  partido_genero: '', partido_categoria: '', inf_nivel: '',
  id_categoria_especifica: '', categoria: '', id_observador: '', id_torneo: ''
})

// Torneos: se usa en el select de carga/gestión y para resolver id -> nombre en las tablas.
const torneos = ref([])
const cargandoTorneos = ref(false)

const obtenerTorneos = async () => {
  cargandoTorneos.value = true
  try {
    const res = await api.getCacheado({ entity: 'observaciones', action: 'obtenerTorneos' })
    if (res && res.ok && Array.isArray(res.payload)) torneos.value = res.payload
  } catch (error) {
    console.error('Error pidiendo torneos:', error)
  } finally {
    cargandoTorneos.value = false
  }
}

const nombreTorneo = (o) => nombreDeTorneo(torneos.value, o)

const idCategoria = ref(null)

const fechaPartido = ref('')
const cargandoPartidos = ref(false)
const partidos = ref([])
const idPartido = ref(null)

// Partido completo seleccionado: de ahí se leen los árbitros designados (solo lectura)
const partidoSeleccionado = computed(() => partidos.value.find(p => p.id === idPartido.value) || null)

const archivoObservacion = ref(null)
const arrastrandoArchivo = ref(false)

// Vista previa (lectura del Excel en el navegador)
const { analizando, preview, previewValida, errorLectura, analizarArchivo, limpiarPreview } = useVistaPreviaObservacion()

const abrirModalCarga = () => { mostrarModalCarga.value = true; cargarArbitrosObservadores() }
const cerrarModalCarga = () => { mostrarModalCarga.value = false; reiniciarFormularioCarga() }

const { hayCambios: hayCambiosCarga } = useCambiosSinGuardar(
  () => ({ formulario, fecha: fechaPartido.value, partido: idPartido.value, archivo: archivoObservacion.value?.name ?? null }),
  mostrarModalCarga
)

// Trae todos los árbitros para el select de observador.
const cargarArbitrosObservadores = async () => {
  if (listaArbitros.value.length) return // ya cargados
  cargandoArbitros.value = true
  try {
    const res = await api.getCacheado({ entity: 'arbitros', action: 'getArbitrosBasico', payload: { soloActivos: false } }, { ttl: 60 * 1000 })
    if (res && res.ok && Array.isArray(res.payload)) {
      listaArbitros.value = res.payload
        .slice()
        .sort((a, b) => `${a.apellido} ${a.nombre}`.localeCompare(`${b.apellido} ${b.nombre}`, 'es'))
    }
  } catch (e) {
    console.error('cargarArbitrosObservadores:', e)
  } finally {
    cargandoArbitros.value = false
  }
}

const pedirCategoriasEspecíficas = async () => {
  if (!formulario.partido_genero || !formulario.partido_categoria) return
  cargandoCategorias.value = true
  listas.divisiones = []; formulario.id_categoria_especifica = ''
  try {
    const res = await api.get({
      entity: 'observaciones', action: 'obtenerCategorias',
      payload: { genero: formulario.partido_genero, tipo: formulario.partido_categoria }
    })
    if (res.ok) {
      if (formulario.partido_categoria === 'Mayores') {
        divisionesMayores.value = res.payload[0]?.divisiones || []
      } else {
        listas.divisiones_categorias = res.payload
      }
    }
  } catch (error) { console.error(error) }
  finally { cargandoCategorias.value = false }
}

const setDivisiones = () => { listas.divisiones = listas.divisiones_categorias[formulario.id_categoria_especifica].divisiones }

const seleccionarCategoria = async () => {
  idCategoria.value = formulario.inf_nivel
  fechaPartido.value = ''
  partidos.value = []
  idPartido.value = null
}

const obtenerPartidos = async () => {
  partidos.value = []
  idPartido.value = null
  if (!fechaPartido.value || !idCategoria.value) return
  cargandoPartidos.value = true
  try {
    const r = await api.get({
      entity: 'designaciones', action: 'obtenerPartidos',
      payload: { fecha: fechaPartido.value, idCategoria: idCategoria.value }
    })
    if (r.ok) partidos.value = r.payload
  } catch (error) { console.error('Error pidiendo partidos:', error) }
  finally { cargandoPartidos.value = false }
}

watch(() => [formulario.partido_genero, formulario.partido_categoria], pedirCategoriasEspecíficas)

const ACEPTA_EXCEL = /\.(xlsx|xls)$/i

const asignarArchivoObservacion = (file) => {
  if (!file) return
  if (!ACEPTA_EXCEL.test(file.name)) {
    toast({ titulo: 'Archivo inválido', mensaje: 'Seleccioná un archivo de Excel (.xlsx o .xls).', tipo: 'warning' })
    return
  }
  archivoObservacion.value = file
  analizarArchivo(file)
}

const seleccionarArchivoObservacion = (event) => {
  asignarArchivoObservacion(event.target.files[0] || null)
  event.target.value = ''
}

const soltarArchivoObservacion = (event) => {
  arrastrandoArchivo.value = false
  asignarArchivoObservacion(event.dataTransfer.files[0] || null)
}

const quitarArchivoObservacion = () => { archivoObservacion.value = null; limpiarPreview() }

const armarDatosPartido = () => {
  const datos = { ...formulario }
  if (formulario.partido_categoria === 'Mayores') {
    datos.categoria = 'Mayores'
  } else if (formulario.id_categoria_especifica !== '') {
    datos.categoria = listas.divisiones_categorias[formulario.id_categoria_especifica].categoria
  }
  datos.id_categoria = idCategoria.value
  // El torneo lo elige el usuario; el back guarda id + nombre. Se descarta la competencia del Excel.
  datos.id_torneo = formulario.id_torneo
  datos.fecha_partido = fechaPartido.value
  datos.id_partido = idPartido.value
  datos.id_arb1 = partidoSeleccionado.value?.id_arb1 ?? null
  datos.id_arb2 = partidoSeleccionado.value?.id_arb2 ?? null
  return datos
}

// Clips de video de la carga: se suben a la VPS una vez guardada la planilla.
// Si alguno falla, se agrega después desde el detalle (solapa Recortes) mientras esté pendiente
const clipsNuevos = ref([])
const clipsCarga = ref(null)
const subirClipsDeLaCarga = async (idEvaluacion) => {
  if (!OBSERVACIONES_CON_CLIPS || !clipsNuevos.value.length) return
  if (!idEvaluacion) {
    toast({ titulo: 'Clips sin subir', mensaje: 'La observación se guardó, pero no se pudieron subir los clips. Agregalos desde el detalle.', tipo: 'warning' })
    return
  }
  const res = await clipsCarga.value.subir(idEvaluacion)
  if (res.fallidos.length) {
    toast({ titulo: 'Algunos clips no se subieron', mensaje: `${res.fallidos.length} de ${res.fallidos.length + res.subidos} no se subieron. Agregalos desde el detalle, en Recortes.`, tipo: 'warning' })
  } else {
    toast({ titulo: 'Clips subidos', mensaje: 'Se están procesando: en un rato se pueden ver.', tipo: 'success' })
  }
  clipsNuevos.value = []
}

// Análisis de AAAB TV elegido para las estadísticas ('' = ninguno): se vincula una vez guardada la observación.
// Si falla, se vincula desde el detalle (solapa Estadísticas) mientras esté pendiente
const analisisCarga = ref('')
const vincularAnalisisDeLaCarga = async (idEvaluacion) => {
  if (!OBSERVACIONES_CON_ESTADISTICAS || !analisisCarga.value) return
  const res = idEvaluacion ? await vincularAnalisis(Number(idEvaluacion), analisisCarga.value) : null
  if (!res?.ok) {
    toast({ titulo: 'Estadísticas sin vincular', mensaje: `${res?.message || 'No se pudo vincular el análisis.'} Vinculalo desde el detalle, solapa Estadísticas.`, tipo: 'warning' })
  }
  analisisCarga.value = ''
}

const cargarObservacionExcel = async () => {
  if (!archivoObservacion.value) {
    toast({ titulo: 'Dato Faltante', mensaje: 'Seleccioná el archivo de Excel para continuar.', tipo: 'warning' })
    return
  }
  if (!formulario.id_observador) {
    toast({ titulo: 'Dato Faltante', mensaje: 'Seleccioná el observador que realizó la observación.', tipo: 'warning' })
    return
  }
  if (!formulario.id_torneo) {
    toast({ titulo: 'Dato Faltante', mensaje: 'Seleccioná el torneo.', tipo: 'warning' })
    return
  }
  // No se permite cargar si la planilla tiene errores o no se pudo leer el puntaje final.
  if (!previewValida.value) {
    toast({ titulo: 'Planilla con errores', mensaje: errorLectura.value || 'Revisá la vista previa: no se puede cargar hasta corregir los errores del Excel.', tipo: 'danger' })
    return
  }
  procesandoCarga.value = true
  try {
    const formData = new FormData()
    formData.append('archivo', archivoObservacion.value)
    formData.append('datos', JSON.stringify(armarDatosPartido()))

    const res = await api.postFile({ entity: 'observaciones', action: 'cargarObservacionExcel', payload: formData })

    // El back responde ok: true con { success: false, mensaje } cuando rechaza la planilla
    if (res?.ok && res.payload?.success !== false) {
      toast({ titulo: 'Guardado', mensaje: 'La observación se ha registrado.', tipo: 'success' })
      await subirClipsDeLaCarga(res.payload?.id)
      await vincularAnalisisDeLaCarga(res.payload?.id)
      await obtenerObservaciones()
      cerrarModalCarga()
    } else {
      toast({ titulo: 'Error al guardar', mensaje: res?.payload?.mensaje || res?.message || 'No se pudo procesar el envío.', tipo: 'danger' })
    }
  } catch {
    toast({ titulo: 'Error', mensaje: 'Fallo de conexión.', tipo: 'danger' })
  } finally {
    procesandoCarga.value = false
  }
}

const reiniciarFormularioCarga = () => {
  clipsNuevos.value = []
  Object.assign(formulario, {
    partido_genero: '', partido_categoria: '', inf_nivel: '', id_categoria_especifica: '', categoria: '', id_observador: '', id_torneo: ''
  })
  idCategoria.value = null
  fechaPartido.value = ''
  partidos.value = []
  idPartido.value = null
  archivoObservacion.value = null
  arrastrandoArchivo.value = false
  limpiarPreview()
}

/* ====================================================
   ESTADO MODAL 4: DETALLE DE LA OBSERVACIÓN
   ==================================================== */
const mostrarDetalle = ref(false)
const detalle = ref(null)
const cargandoDetalleId = ref(null)
const tabDetalle = ref('puntajes')
// Solapas del detalle, iguales a las de Mis observaciones (Recortes solo si los clips están prendidos)
const pestanasDetalle = [
  { clave: 'puntajes', etiqueta: 'Puntajes', icono: 'bi-list-ol' },
  { clave: 'comentarios', etiqueta: 'Comentarios', icono: 'bi-chat-left-text' },
  ...(OBSERVACIONES_CON_CLIPS ? [{ clave: 'recortes', etiqueta: 'Recortes', icono: 'bi-camera-video' }] : []),
  ...(OBSERVACIONES_CON_ESTADISTICAS ? [{ clave: 'estadisticas', etiqueta: 'Estadísticas', icono: 'bi-clipboard-data' }] : [])
]
const descargandoId = ref(null)

// Descarga el Excel de una observación puntual (solo observador/coordinador/admin en el back).
const descargarObservacionExcel = async (obs) => {
  if (!obs) return
  descargandoId.value = obs.id
  try {
    await api.getFile(
      { entity: 'observaciones', action: 'descargarEvaluacionExcel', payload: { id: obs.id } },
      `observacion_${obs.id}.xlsx`
    )
  } catch (e) {
    console.error('descargarObservacionExcel:', e)
    toast({ titulo: 'Error', mensaje: 'No se pudo descargar el Excel de la observación.', tipo: 'danger' })
  } finally {
    descargandoId.value = null
  }
}

// Comentarios por categoría (Comment sheet): los ítems tipo categoría que tienen comentario.
const comentariosPorCategoria = computed(() => {
  if (!detalle.value || !Array.isArray(detalle.value.items)) return []
  return detalle.value.items
    .filter(it => it.tipo === 'categoria' && it.comentario)
    .map(it => ({ categoria: it.categoria, comentario: it.comentario }))
})

const tieneComentarios = computed(() => {
  if (!detalle.value) return false
  return comentariosPorCategoria.value.length > 0
    || !!detalle.value.prioridad_mejora_1
    || !!detalle.value.prioridad_mejora_2
    || !!detalle.value.prioridad_mejora_resto
    || !!detalle.value.influencia_resultado_comentarios
})

const verDetalle = async (obs) => {
  cargandoDetalleId.value = obs.id
  detalle.value = null
  tabDetalle.value = 'puntajes'
  try {
    const res = await api.get({ entity: 'observaciones', action: 'obtenerEvaluacion', payload: { id: obs.id } })
    if (res && res.ok && res.payload) {
      detalle.value = { ...obs, ...res.payload }
      mostrarDetalle.value = true
    } else {
      toast({ titulo: 'Error', mensaje: 'No se pudo cargar el detalle.', tipo: 'danger' })
    }
  } catch {
    toast({ titulo: 'Error', mensaje: 'Fallo al cargar el detalle.', tipo: 'danger' })
  } finally {
    cargandoDetalleId.value = null
  }
}

const cerrarDetalle = () => { mostrarDetalle.value = false; detalle.value = null }

/* ====================================================
   ESTADO MODAL 3: HISTORIAL DEL ÁRBITRO
   ==================================================== */
const mostrarModalHistorial = ref(false)
const historialSeleccionado = ref([])
const observadorHistorialNombre = ref('')

const verHistorial = (obs) => {
  // Agrupa el historial por observador: todas las observaciones que cargó
  // el mismo observador que la fila seleccionada.
  observadorHistorialNombre.value = obs.nombre_observador || 'Observador'
  historialSeleccionado.value = observaciones.value
    .filter(o => o.nombre_observador === obs.nombre_observador)
    .sort((a, b) => b.id - a.id)
  mostrarModalHistorial.value = true
}

/* ====================================================
   UTILIDADES COMPARTIDAS
   ==================================================== */
const limpiarFiltros = () => { Object.keys(filtros).forEach(key => filtros[key] = ''); filtros.anio = anioActual() }

const exportarExcel = async () => {
  if (observacionesFiltradas.value.length === 0) {
    toast({ titulo: 'Tabla Vacía', mensaje: 'No hay datos para exportar.', tipo: 'warning' }); return
  }
  const datosExportar = observacionesFiltradas.value.map(o => ({
    'ID': o.id, 'Fecha': formatearFecha(o.fecha_partido), 'Observador': o.nombre_observador, 'Árbitros': o.arbitros,
    'Competencia': nombreTorneo(o), 'Categoría': o.categoria_edad, 'Local': o.equipo_local, 'Visitante': o.equipo_visitante,
    'Estado': etiquetaEstado(o.estado), 'Cargado': o.creado_en
  }))

  const wb = new (await cargarExcelJS()).Workbook()
  const ws = wb.addWorksheet('Observaciones')

  const claves = Object.keys(datosExportar[0] || {})
  ws.columns = claves.map(clave => ({ header: clave, key: clave, width: 18 }))
  datosExportar.forEach(fila => ws.addRow(fila))
  if (claves.length) ws.getRow(1).font = { bold: true }

  const buffer = await wb.xlsx.writeBuffer()
  const blob = new Blob([buffer], {
    type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
  })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = 'Reporte_Observaciones.xlsx'
  link.click()
  URL.revokeObjectURL(url)
}

// Inicialización
onMounted(() => {
  obtenerObservaciones()
  obtenerTorneos()
  // Desde los pendientes del Inicio: las que esperan aprobación o respuesta, de cualquier año
  if (route.query.pendientes) Object.assign(filtros, { estado: 'pendiente', anio: '' })
  if (route.query.respuestas) Object.assign(filtros, { estado: 'respuesta', anio: '' })
})
</script>

<style scoped>
/* ====================================================
   ESTILOS GENERALES
   ==================================================== */

/* ====================================================
   TABLA CON COLUMNAS FIJAS Y SIN LÍNEAS
   ==================================================== */

@media (min-width: 768px) {  .col-acciones { left: 50px; min-width: 110px !important; max-width: 110px !important; }
  .col-fecha    {
    left: 160px;
    min-width: 110px !important;
    max-width: 110px !important;
    box-shadow: 4px 0 8px -4px rgba(0,0,0,0.1);
  }
}

/* ====================================================
   ESTILOS FORMULARIO (MODAL CARGA)
   ==================================================== */
.excel-dropzone {
  display: flex; flex-direction: column; align-items: center; justify-content: center; text-align: center;
  padding: 40px 20px; border: 2px dashed var(--o-borde, #cbd5e1); border-radius: 12px; background: var(--o-superficie, #f8fafc);
  cursor: pointer; transition: 0.2s;
}
.excel-dropzone:hover { border-color: #dc2626; background: var(--o-rojo-fondo, #fff8f8); }
.excel-dropzone.is-dragover { border-color: #dc2626; background: var(--o-rojo-fondo, #fff8f8); transform: scale(1.01); }
.excel-dropzone.has-file { border-style: solid; border-color: #198754; background: var(--o-verde-fondo, #f0fdf4); }
.excel-dropzone-icon { font-size: 42px; color: var(--o-texto-suave, #94a3b8); margin-bottom: 10px; }
.excel-dropzone.is-dragover .excel-dropzone-icon,
.excel-dropzone:hover .excel-dropzone-icon { color: var(--o-rojo-texto, #dc2626); }
.excel-dropzone.has-file .excel-dropzone-icon { color: var(--o-verde-texto, #198754); }

</style>
