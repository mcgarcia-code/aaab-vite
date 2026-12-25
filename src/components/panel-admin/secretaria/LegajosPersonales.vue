<template>
  <div class="full-screen-wrapper px-3 px-md-4">
    <div class="admin-panel animate__animated animate__fadeIn">

      <div class="card shadow border-0 w-100 mx-auto bg-white mb-4 radio-12 overflow-hidden">

        <!-- HEADER RESPONSIVO -->
        <div class="card-header bg-white py-3 d-flex flex-column flex-md-row justify-content-between align-items-md-center border-bottom gap-3">
          <p class="seccion-descripcion">Datos y disponibilidad de los árbitros · Total: {{ totalFiltrados }} {{ totalFiltrados === 1 ? 'árbitro' : 'árbitros' }}</p>

          <div class="d-flex flex-wrap gap-2 align-items-center justify-content-center mt-2 mt-md-0">
            <BotonHerramienta tipo="limpiar" :disabled="!hayFiltros" @click="limpiarFiltros" />

            <!-- Botón Recargar -->
            <BotonHerramienta tipo="actualizar" :cargando="cargandoTabla" @click="cargarDatos" />

            <!-- Botón Solicitudes -->
            <BotonHerramienta tipo="enlace" texto="Solicitudes" icono="bi-bell" :cantidad="solicitudesPendientes" @click="mostrarModalSolicitudes = true" />

            <!-- Botón Edición Global -->
            <BotonHerramienta :tipo="edicionAbierta ? 'nuevo' : 'enlace'" :texto="edicionAbierta ? 'Cerrar edición' : 'Abrir edición'"
                              :icono="edicionAbierta ? 'bi-unlock' : 'bi-lock'" @click="toggleEdicionGlobal" />

            <BotonHerramienta tipo="excel" @click="exportarExcel" />

            <BotonHerramienta tipo="nuevo" texto="Nuevo árbitro" icono="bi-person-plus" @click="crearNuevo" />
          </div>
        </div>

        <div class="card-body p-3 bg-white">

          <!-- SPINNER DE CARGA -->
          <EstadoCargando v-if="cargandoTabla" texto="Cargando árbitros" />

          <template v-else>
            <div class="d-flex flex-wrap gap-2 mb-3">
              <input v-model="busqueda" type="search" class="form-control shadow-none buscador" placeholder="Buscar por nombre, DNI, celular, email o grupo" aria-label="Buscar por nombre, DNI, celular, email o grupo">
              <BotonHerramienta tipo="filtros" texto="Más filtros" :cantidad="filtrosActivos" :solo-icono-en-celular="false" :aria-expanded="mostrarFiltros" @click="mostrarFiltros = !mostrarFiltros" />
            </div>

            <FiltrosLegajos v-if="mostrarFiltros" :filtros="filtros" :grupos="opcionesGrupo" :subgrupos="opcionesSubgrupo" :provincias="provincias" :localidades="localidadesFiltradas" class="mb-3" />

            <PestanasSeccion v-model="filtroRapido" :pestanas="rapidos" class="mb-3" />

            <ListaLegajos :arbitros="arbitrosPaginados" :error="errorCarga" @ficha="idFicha = $event" @editar="editarPorId" @reintentar="cargarDatos" />

            <!-- PAGINACIÓN -->
            <BarraPaginacion v-model="paginaActual" :total="totalPaginas" class="mt-4 mb-3" />
          </template>

        </div>
      </div>
    </div>

    <!-- ==============================================
         MODALES
         ============================================== -->

    <!-- 1. Modal Excel -->
    <ModalBase :show="mostrarModalExcel" @close="mostrarModalExcel = false" icono="description" colorIcono="bg-success-subtle text-success" maxWidth="750px">
      <template #header>
        <div class="text-center">
          <span class="fw-bold fs-5">Exportar Listado</span>
          <div class="text-muted small mt-1">Marcá las columnas que querés incluir en el Excel</div>
        </div>
      </template>
      <div class="row g-2 text-start my-2 mx-auto shadow-sm p-3 rounded-3 bg-light border border-light-subtle overflow-y-auto" style="max-height: 250px;">
        <div v-for="col in columnasExcel" :key="col.id" class="col-12 col-sm-6">
          <div class="form-check form-switch bg-white border p-2 rounded shadow-sm m-0">
            <input class="form-check-input ms-1 shadow-none cursor-pointer" type="checkbox" role="switch" v-model="col.visible" :id="'col-'+col.id">
            <label class="form-check-label ms-2 small fw-bold text-dark cursor-pointer" :for="'col-'+col.id">{{ col.label }}</label>
          </div>
        </div>
      </div>
      <template #footer>
        <button @click="mostrarModalExcel = false" class="btn btn-light rounded-pill px-4 fw-bold border w-100 mb-2 mb-sm-0">Cancelar</button>
        <button @click="ejecutarDescargaExcel" class="btn btn-success rounded-pill px-4 fw-bold shadow-sm w-100">Descargar excel</button>
      </template>
    </ModalBase>

    <!-- 2. Modal Alta / Edición -->
    <ModalBase :show="mostrarModal" :hay-cambios="hayCambiosLegajo" @close="cerrarModal" :icono="modoModal !== 'editar' ? 'person_add' : ''" :colorIcono= "modoModal !== 'editar' ? 'bg-success-subtle text-success' : ''" maxWidth="900px">
      <template #header>
        <div class="text-center">
          <img
            v-if="modoModal === 'editar'"
            :src="urlFotoModal"
            @error="(e) => e.target.src = FOTO_SIN_FOTO" alt="Foto del árbitro"
            class="perfil-img-legajo shadow-sm mb-2"
          >
          <span class="fw-bold fs-5 d-block">{{ modoModal === 'editar' ? `Editar árbitro` : 'Registrar Nuevo Árbitro' }}</span>
          <div v-if="modoModal === 'editar'" class="text-muted small">ID #{{ formModal.id }} — {{ formModal.apellido }}, {{ formModal.nombre }}</div>
          <span v-if="modoModal === 'editar' && bajaModal.desde" class="badge text-bg-danger mt-2"><i class="bi bi-lock-fill me-1"></i>Baja temporal desde el {{ fechaArg(bajaModal.desde) }}</span>
        </div>
      </template>

      <div v-if="mensajeSolicitudActiva" class="alert alert-warning border-warning-subtle text-start shadow-sm d-flex align-items-start gap-3 p-3 mb-4 rounded-3" style="background-color: var(--o-ambar-fondo, #fffbeb);">
        <i class="bi bi-clipboard-x text-warning mt-1"></i>
        <div class="w-100">
          <strong class="d-block text-dark mb-1 text-uppercase small">Solicitud del árbitro:</strong>
          <div class="text-dark text-break small texto-pre-line" style="line-height: 1.5; text-align: justify;">{{ mensajeSolicitudActiva }}</div>
        </div>
      </div>

      <form id="formArbitro" @submit.prevent="modoModal === 'editar' ? confirmarEdicion() : confirmarAlta()" class="text-start">
        <div class="row g-3 pb-3">

          <div class="col-12 border-bottom border-2 pb-1 text-uppercase fw-bold text-muted small mt-0">Datos básicos</div>
          <div class="col-md-4"><label class="small fw-bold text-dark mb-1">Apellido *</label><input aria-label="Apellido" v-model="formModal.apellido" class="form-control shadow-none border-secondary-subtle" required></div>
          <div class="col-md-4"><label class="small fw-bold text-dark mb-1">Nombre *</label><input aria-label="Nombre" v-model="formModal.nombre" class="form-control shadow-none border-secondary-subtle" required></div>
          <div class="col-md-4"><label class="small fw-bold text-dark mb-1">DNI</label><input aria-label="Dni" v-model="formModal.dni" class="form-control shadow-none border-secondary-subtle"></div>
          <div class="col-md-6"><label class="small fw-bold text-dark mb-1">Email (Usuario) *</label><input aria-label="Email (Usuario)" v-model="formModal.email" type="email" class="form-control shadow-none border-secondary-subtle" required></div>
          <div class="col-md-6" v-if="modoModal !== 'editar'">
            <label class="small fw-bold text-dark mb-1">Password *</label>
            <input aria-label="Password" v-model="formModal.password" type="text" class="form-control shadow-none border-secondary-subtle" required>
          </div>
          <div class="col-md-6" v-else>
            <label class="small fw-bold text-dark mb-1">Contraseña</label>
            <button type="button" @click="confirmarGenerarPassword" :disabled="generandoPassword || !formModal.id" class="btn btn-outline-danger w-100 fw-bold d-flex align-items-center justify-content-center gap-2">
              <span v-if="generandoPassword" class="spinner-border spinner-border-sm"></span>
              <i v-else class="bi bi-key-fill"></i>
              Generar contraseña (DNI)
            </button>
            <small class="text-muted d-block mt-1">La contraseña pasa a ser el DNI registrado, solo números.</small>
          </div>
          <div class="col-md-6">
            <label class="small fw-bold text-dark mb-1">Género</label>
            <select aria-label="Género" v-model="formModal.genero" class="form-select shadow-none border-secondary-subtle">
              <option value="">Seleccionar...</option>
              <option value="masculino">Masculino</option>
              <option value="femenino">Femenino</option>
              <option value="x">X</option>
              <option value="otro">Otro</option>
            </select>
          </div>
          <div class="col-md-6">
            <label class="small fw-bold text-dark mb-1">Fecha de Ingreso a la AAAB</label>
            <input aria-label="Fecha de Ingreso a la AAAB" type="date" v-model="formModal.fecha_ingreso" class="form-control shadow-none border-secondary-subtle">
          </div>

          <div class="col-12 border-bottom border-2 pb-1 text-uppercase fw-bold text-muted small mt-4">Clasificación</div>
          <div class="col-md-3">
            <label class="small fw-bold text-dark mb-1">Rol</label>
            <select aria-label="Rol" v-model="formModal.rol" class="form-select shadow-none border-secondary-subtle">
              <option :value="1">Árbitro</option><option :value="2">Observador</option><option :value="4">Coordinador</option><option :value="0">Ninguno</option>
            </select>
          </div>
          <div class="col-md-3">
            <label class="small fw-bold text-dark mb-1">Estado</label>
            <select aria-label="Estado" v-model="formModal.es_activo" class="form-select shadow-none border-secondary-subtle">
              <option :value="1">Activo</option><option :value="0">Inactivo</option>
            </select>
          </div>
          <div class="col-md-2">
            <label class="small fw-bold text-dark mb-1">Grupo</label>
            <select aria-label="Grupo" v-model="formModal.id_grupo" class="form-select shadow-none border-secondary-subtle">
              <option v-for="(grupo,k) in grupos" :key='k' :value="grupo.id">{{ grupo.nombre }} {{ grupo.subgrupo }}</option>
            </select>
          </div>
          <!--
          <div class="col-md-2" v-if="formModal.grupo == '3'">
            <label class="small fw-bold text-dark mb-1">Subgrupo</label>
            <select aria-label="Subgrupo" v-model="formModal.subgrupo" class="form-select shadow-none border-secondary-subtle">
              <option value="A">A</option><option value="B">B</option><option value="C">C</option>
            </select>
          </div>
          <div class="col-md-2" v-else></div>
        -->
          <div class="col-md-2">
            <label class="small fw-bold text-dark mb-1">Apto Médico</label>
            <select aria-label="Apto Médico" v-model="formModal.apto_medico" class="form-select shadow-none border-secondary-subtle">
              <option :value="true">SI</option><option :value="false">NO</option>
            </select>
          </div>
          <!-- Coordinador de grupo -->
          <div class="col-12" v-if="formModal.rol == 4">
            <label class="small fw-bold text-dark mb-1">¿Qué grupo coordina?</label>
            <div class="bg-light p-2 rounded border shadow-sm d-flex flex-wrap align-items-center gap-3 border-light-subtle">
              <div v-for="grupoItem in grupos" :key="grupoItem.id" class="form-check m-0">
                <input
                  :id="`grp-${grupoItem.id}`"
                  class="form-check-input shadow-none border-secondary-subtle"
                  type="checkbox"
                  :checked="tieneGrupoSeleccionado(grupoItem.id)"
                  @change="toggleGrupoSeleccionado(grupoItem.id, $event.target.checked)"
                >
                <label class="form-check-label small fw-bold mt-1" :for="`grp-${grupoItem.id}`">
                  {{ grupoItem.nombre }}{{ grupoItem.subgrupo ? ` ${grupoItem.subgrupo}` : '' }}
                </label>
              </div>
            </div>
          </div>

          <div class="col-12 border-bottom border-2 pb-1 text-uppercase fw-bold text-muted small mt-4">Ubicación</div>
          <div class="col-md-4"><label class="small fw-bold text-dark mb-1">Provincia</label><selProvincia v-model="formModal.provincia" :provincias="provincias" class="form-select shadow-none border-secondary-subtle" /></div>
          <div class="col-md-4"><label class="small fw-bold text-dark mb-1">Localidad</label><selLocalidad v-model="formModal.localidad" :localidades="localidades.filter(l => l.provincia_id == formModal.provincia)" class="form-select shadow-none border-secondary-subtle" /></div>
          <div class="col-md-4"><label class="small fw-bold text-dark mb-1">Zona</label><input aria-label="Zona" v-model="formModal.zona" class="form-control shadow-none border-secondary-subtle"></div>
          <div class="col-12"><label class="small fw-bold text-dark mb-1">Dirección</label><input aria-label="Dirección" v-model="formModal.direccion" class="form-control shadow-none border-secondary-subtle"></div>

          <div class="col-12 border-bottom border-2 pb-1 text-uppercase fw-bold text-muted small mt-4">Contacto y Movilidad</div>
          <div class="col-md-4"><label class="small fw-bold text-dark mb-1">Celular</label><input aria-label="Celular" v-model="formModal.celular" class="form-control shadow-none border-secondary-subtle"></div>
          <div class="col-md-4"><label class="small fw-bold text-dark mb-1">Tel. Contacto</label><input aria-label="Tel. Contacto" v-model="formModal.telefonocontacto" class="form-control shadow-none border-secondary-subtle"></div>
          <div class="col-md-4"><label class="small fw-bold text-dark mb-1">Parentesco</label><input aria-label="Parentesco" v-model="formModal.parentescocontacto" class="form-control shadow-none border-secondary-subtle"></div>
          <div class="col-md-4"><label class="small fw-bold text-dark mb-1">F. Nacimiento</label><input aria-label="F. Nacimiento" type="date" v-model="formModal.fecha_nacimiento" class="form-control shadow-none border-secondary-subtle"></div>
          <div class="col-md-8">
            <label class="small fw-bold text-dark mb-1">Movilidad</label>
            <div class="bg-light p-2 rounded border shadow-sm d-flex flex-wrap align-items-center gap-3 border-light-subtle">
              <div class="form-check m-0"><input class="form-check-input shadow-none border-secondary-subtle" type="checkbox" value="moto" v-model="movilidadArray" id="movMoto"><label class="form-check-label small fw-bold mt-1" for="movMoto">Moto</label></div>
              <div class="form-check m-0"><input class="form-check-input shadow-none border-secondary-subtle" type="checkbox" value="transporte publico" v-model="movilidadArray" id="movTrans"><label class="form-check-label small fw-bold mt-1" for="movTrans">Transporte</label></div>
              <div class="form-check m-0"><input class="form-check-input shadow-none border-secondary-subtle" type="checkbox" value="auto" v-model="movilidadArray" id="movAuto"><label class="form-check-label small fw-bold mt-1" for="movAuto">Auto</label></div>
              <div class="form-check m-0"><input class="form-check-input shadow-none border-secondary-subtle" type="checkbox" value="bici" v-model="movilidadArray" id="movBici"><label class="form-check-label small fw-bold mt-1" for="movBici">Bici</label></div>
            </div>
          </div>

          <div class="col-12 border-bottom border-2 pb-1 text-uppercase fw-bold text-muted small mt-4">Disponibilidad</div>
          <div class="col-md-2">
            <label class="small fw-bold text-dark mb-1">Sáb. Disp.</label>
            <select aria-label="Sáb. Disp." v-model="formModal.disponibilidad_sabado" class="form-select shadow-none border-secondary-subtle">
              <option value="FT">FT</option><option value="NO">NO</option><option value="OTROS">Otros</option>
            </select>
          </div>
          <div class="col-md-2"><label class="small fw-bold text-dark mb-1">Sáb. Desde</label><input aria-label="Sáb. Desde" type="time" v-model="formModal.disponibilidad_sabado_desde" class="form-control shadow-none border-secondary-subtle"></div>
          <div class="col-md-2"><label class="small fw-bold text-dark mb-1">Sáb. Hasta</label><input aria-label="Sáb. Hasta" type="time" v-model="formModal.disponibilidad_sabado_hasta" class="form-control shadow-none border-secondary-subtle"></div>
          <div class="col-md-2">
            <label class="small fw-bold text-dark mb-1">Dom. Disp.</label>
            <select aria-label="Dom. Disp." v-model="formModal.disponibilidad_domingo" class="form-select shadow-none border-secondary-subtle">
              <option value="FT">FT</option><option value="NO">NO</option><option value="OTROS">Otros</option>
            </select>
          </div>
          <div class="col-md-2"><label class="small fw-bold text-dark mb-1">Dom. Desde</label><input aria-label="Dom. Desde" type="time" v-model="formModal.disponibilidad_domingo_desde" class="form-control shadow-none border-secondary-subtle"></div>
          <div class="col-md-2"><label class="small fw-bold text-dark mb-1">Dom. Hasta</label><input aria-label="Dom. Hasta" type="time" v-model="formModal.disponibilidad_domingo_hasta" class="form-control shadow-none border-secondary-subtle"></div>

          <div class="col-12 border-bottom border-2 pb-1 text-uppercase fw-bold text-muted small mt-4">Handball</div>
          <div class="col-md-4">
            <label class="small fw-bold text-dark mb-1">Juega handball</label>
            <select aria-label="Juega handball" v-model="formModal.juega_handball" @change="cambioJuegaHandball" class="form-select shadow-none border-secondary-subtle">
              <option value="SI">SI</option><option value="NO">NO</option>
            </select>
          </div>
          <template v-if="formModal.juega_handball === 'SI'">
            <div class="col-md-4">
              <label for="modal-club" class="small fw-bold text-dark mb-1">Club *</label>
              <BuscadorClub id="modal-club" v-model="formModal.id_club_juega" :opciones="handball.clubesPorId.value" :cargando="handball.cargando.value" @elegir="formModal.ids_equipos_juega = []" />
              <div v-if="hayHandballSinMigrar" class="form-text text-warning-emphasis">
                Dato anterior: {{ formModal.donde_juega }} ({{ formModal.categoria_handball }}). Elegí el club y las categorías para actualizarlo.
              </div>
            </div>
            <div class="col-md-4">
              <span class="small fw-bold text-dark mb-1 d-block">Categorías * <span class="fw-normal text-muted">(una o más)</span></span>
              <div v-if="handball.cargando.value || handball.cargandoEquipos(formModal.id_club_juega)" class="small text-muted p-2">
                <span class="spinner-border spinner-border-sm me-1"></span> Cargando categorías...
              </div>
              <div v-else-if="!formModal.id_club_juega" class="small text-muted fst-italic p-2 bg-light rounded border">Elegí primero el club</div>
              <div v-else-if="!equiposModal.length" class="small text-muted fst-italic p-2 bg-light rounded border">El club no tiene categorías activas</div>
              <div v-else class="lista-categorias border border-secondary-subtle rounded p-2">
                <div v-for="grupo in equiposModal" :key="grupo.rama" class="mb-1">
                  <div class="text-muted text-uppercase fw-bold" style="font-size: 0.7rem;">{{ grupo.etiqueta }}</div>
                  <div v-for="c in grupo.categorias" :key="c.id" class="form-check mb-0">
                    <input :id="`modal-cat-${c.id}`" v-model="formModal.ids_equipos_juega" class="form-check-input" type="checkbox" :value="c.id">
                    <label class="form-check-label small" :for="`modal-cat-${c.id}`">{{ c.nombre }}</label>
                  </div>
                </div>
              </div>
            </div>
          </template>

          <div class="col-12 border-bottom border-2 pb-1 text-uppercase fw-bold text-muted small mt-4">Familiares o DT en clubes</div>
          <div class="col-12">
            <div v-if="!familiaresCargados" class="small text-muted">
              <span class="spinner-border spinner-border-sm me-1"></span> Cargando familiares...
            </div>
            <SeccionFamiliares
              v-else
              v-model:tiene="formModal.tieneFamiliares"
              v-model:familiares="formModal.familiares"
              :mostrar-errores="intentoGuardarModal"
              prefijo="modal-fam"
              @error="mensaje => notificar({ titulo: 'Error', mensaje, tipo: 'danger' })"
            />
          </div>

          <div class="col-12 border-bottom border-2 pb-1 text-uppercase fw-bold text-muted small mt-4">Ex-jugador o club con el que se identifica</div>
          <div class="col-12">
            <div v-if="!vinculosCargados" class="small text-muted">
              <span class="spinner-border spinner-border-sm me-1"></span> Cargando...
            </div>
            <SeccionClubesVinculados
              v-else
              v-model="formModal.vinculos"
              :mostrar-errores="intentoGuardarModal"
              prefijo="modal-vinc"
              @error="mensaje => notificar({ titulo: 'Error', mensaje, tipo: 'danger' })"
            />
          </div>

          <div class="col-12 border-bottom border-2 pb-1 text-uppercase fw-bold text-muted small mt-4">Observaciones</div>
          <div class="col-12">
            <textarea aria-label="Observaciones" v-model="formModal.observaciones" class="form-control shadow-none border-secondary-subtle" rows="3"></textarea>
          </div>

          <!-- Baja temporal: corta el acceso al panel (distinto de Inactivo). Se aplica en el momento, no con Guardar cambios -->
          <template v-if="modoModal === 'editar' && (puedeDarDeBaja || bajaModal.desde)">
            <div class="col-12 border-bottom border-2 pb-1 text-uppercase fw-bold text-muted small mt-4">Acceso al panel</div>
            <div class="col-12">
              <div v-if="bajaModal.desde" class="alert alert-danger d-flex flex-column flex-md-row align-items-md-center gap-2 gap-md-3 p-3 mb-0">
                <i class="bi bi-lock-fill fs-4 d-none d-md-block"></i>
                <div class="flex-grow-1 small">
                  <strong class="d-block">Dado de baja temporalmente desde el {{ fechaArg(bajaModal.desde) }}</strong>
                  No puede entrar a su usuario hasta que lo reactiven.
                  <span v-if="bajaModal.motivo" class="d-block texto-pre-line mt-1"><strong>Motivo:</strong> {{ bajaModal.motivo }}</span>
                </div>
                <button v-if="puedeDarDeBaja" type="button" @click="confirmarReactivar" :disabled="cambiandoBaja" class="btn btn-success fw-bold flex-shrink-0">
                  <span v-if="cambiandoBaja" class="spinner-border spinner-border-sm me-1"></span>
                  <i v-else class="bi bi-unlock-fill me-1"></i>Reactivar usuario
                </button>
              </div>
              <template v-else-if="!pidiendoBaja">
                <div class="d-flex flex-column flex-md-row align-items-md-center gap-2 gap-md-3">
                  <small class="text-muted flex-grow-1">Puede entrar a su usuario. La baja temporal le corta el acceso (aunque tenga la sesión abierta) hasta que lo reactiven. No es lo mismo que Inactivo.</small>
                  <button type="button" @click="pedirBaja" class="btn btn-outline-danger fw-bold flex-shrink-0">
                    <i class="bi bi-lock-fill me-1"></i>Dar de baja temporalmente
                  </button>
                </div>
              </template>
              <div v-else ref="cajaBaja" class="border border-danger-subtle rounded-3 p-3">
                <label for="motivo-baja" class="small fw-bold text-dark mb-1">Motivo (opcional)</label>
                <textarea id="motivo-baja" v-model="motivoBaja" maxlength="255" rows="2" class="form-control shadow-none border-secondary-subtle mb-2" placeholder="Ej.: falta de pago, sanción, pedido personal…"></textarea>
                <small class="text-muted d-block mb-2">No se le avisa al árbitro. Se aplica en el momento, sin tocar Guardar cambios.</small>
                <div class="d-flex flex-column flex-sm-row gap-2 justify-content-end">
                  <button type="button" @click="pidiendoBaja = false; motivoBaja = ''" :disabled="cambiandoBaja" class="btn btn-light border fw-bold">No dar de baja</button>
                  <button type="button" @click="cambiarBajaTemporal(true)" :disabled="cambiandoBaja" class="btn btn-danger fw-bold">
                    <span v-if="cambiandoBaja" class="spinner-border spinner-border-sm me-1"></span>
                    Confirmar baja
                  </button>
                </div>
              </div>
            </div>
          </template>

        </div>
      </form>

      <template #footer="{ cerrar }">
        <button @click="cerrar" class="btn btn-light rounded-pill px-4 fw-bold border w-100 mb-2 mb-md-0">Cancelar</button>
        <button type="submit" form="formArbitro" class="btn btn-danger rounded-pill px-4 fw-bold shadow-sm w-100" :disabled="cargando">
          <span v-if="cargando" class="spinner-border spinner-border-sm me-1"></span>
          {{ modoModal === 'editar' ? 'Guardar cambios' : 'Crear árbitro' }}
        </button>
      </template>
    </ModalBase>

    <!-- 3. Modal Solicitudes de Cambios -->
    <SolicitudesCambioDatos :show="mostrarModalSolicitudes" @close="mostrarModalSolicitudes = false" @legajo="abrirEdicionDesdeSolicitud" @pendientes="solicitudesPendientes = $event" />

    <!-- 4. Ficha del árbitro -->
    <FichaLegajo :arbitro="arbitroFicha" @close="idFicha = null" @editar="editarPorId" />

  </div>
</template>


<script setup>
import EstadoCargando from '@/components/comunes/EstadoCargando.vue'
import BotonHerramienta from '@/components/comunes/BotonHerramienta.vue'
import { ref, onMounted, computed, reactive, inject, watch, nextTick } from 'vue'
import SolicitudesCambioDatos from '@/components/panel-admin/secretaria/SolicitudesCambioDatos.vue'
import FiltrosLegajos from '@/components/panel-admin/secretaria/FiltrosLegajos.vue'
import ListaLegajos from '@/components/panel-admin/secretaria/ListaLegajos.vue'
import FichaLegajo from '@/components/panel-admin/secretaria/FichaLegajo.vue'
import PestanasSeccion from '@/components/comunes/PestanasSeccion.vue'
import BarraPaginacion from '@/components/comunes/BarraPaginacion.vue'
import { usePaginacion } from '@/composables/usePaginacion'
import { fechaArg } from '@/utils/fechas'
import { usePermisos } from '@/composables/usePermisos'
import { FOTO_SIN_FOTO, FOTO_SIN_FOTO_ROJA } from '@/utils/fotoPorDefecto'
import { FILTROS_RAPIDOS, camposBuscables, coincideBusqueda, coincideFiltros, nombreRol } from '@/utils/legajos'
import { hoyISO } from '@/utils/solicitudesInstitucionales'
import { cargarExcelJS } from '@/utils/librerias'
import { api } from '@/api/api'
import { useHead } from '@unhead/vue'
import selLocalidad from '@/components/select/selLocalidad.vue'
import selProvincia from '@/components/select/selProvincia.vue'
import ModalBase from '@/components/ModalBase.vue'
import { useCambiosSinGuardar } from '@/composables/useCambiosSinGuardar'
import { useOpcionesHandball, unirCategorias } from '@/composables/useOpcionesHandball'
import { validarFamiliares, familiaresParaEnviar, familiaresDesdeServidor, textoFamiliares } from '@/composables/useFamiliares'
import SeccionFamiliares from '@/components/SeccionFamiliares.vue'
import BuscadorClub from '@/components/BuscadorClub.vue'
import SeccionClubesVinculados from '@/components/SeccionClubesVinculados.vue'
import { clubesVinculadosVacios, validarClubesVinculados, clubesVinculadosParaEnviar, clubesVinculadosDesdeServidor } from '@/composables/useClubesVinculados'

useHead({
  title: 'Legajos | AAAB',
  meta: [{ name: 'description', content: 'Gestión de árbitros registrados en la AAAB.' }],
})

const cargandoTabla = ref(false)

const notificar = inject('notificar')
const toast = inject('toast')

const arbitros = ref([])

// "Más filtros": { campo: valor }. Escriben al instante; el filtrado usa la copia, que espera a que se deje de tipear
const filtros = reactive({ rol: '', es_activo: '', apto_medico: '', grupo: '', subgrupo: '', provincia: '', localidad: '' })
const busqueda = ref('')
const filtroRapido = ref('todos')
const mostrarFiltros = ref(false)
const aplicados = ref({ busqueda: '', filtros: {} })
let debounceTimer = null

// Colador reutilizable para ordenar (mucho más rápido que localeCompare por fila)
const collator = new Intl.Collator('es', { sensitivity: 'base' })

const cargando = ref(false)
const provincias = ref([])
const localidades = ref([])
const paginaActual = ref(1)
const registrosPorPagina = 25
const grupos = ref([])

const mostrarModal = ref(false)
const modoModal = ref('nuevo')
const movilidadArray = ref([])
const cargasPendientesModal = ref(0)

const mensajeSolicitudActiva = ref('')

const solicitudesPendientes = ref(0)
const mostrarModalSolicitudes = ref(false)


// Ficha abierta: por id, para que muestre la fila actualizada si se edita
const idFicha = ref(null)
const arbitroFicha = computed(() => arbitros.value.find(a => a.id === idFicha.value) || null)

const edicionAbierta = ref(false)

const GENEROS = { masculino: 'Masculino', femenino: 'Femenino', x: 'X', otro: 'Otro' }

const mostrarToastExito = (mensaje) => {
  toast({ mensaje, tipo: 'success' })
}

const generandoPassword = ref(false)

const confirmarGenerarPassword = () => {
  const { id, apellido, nombre } = formModal.value
  if (!id) return
  notificar({
    titulo: '¿Generar contraseña?',
    mensaje: `La contraseña de ${apellido}, ${nombre} pasará a ser su DNI registrado. La contraseña actual dejará de funcionar.`,
    tipo: 'danger',
    alConfirmar: generarPasswordDni
  })
}

const generarPasswordDni = async () => {
  generandoPassword.value = true
  try {
    const res = await api.post({
      entity: 'arbitros',
      action: 'generarPasswordDni',
      payload: { idArbitro: formModal.value.id }
    })
    if (!res?.ok) throw new Error(res?.message || 'No se pudo generar la contraseña')
    mostrarToastExito(`Contraseña generada: ${res.payload.dni}`)
  } catch (e) {
    notificar({ titulo: 'Error', mensaje: e?.message || 'No se pudo generar la contraseña', tipo: 'danger' })
  } finally {
    generandoPassword.value = false
  }
}

// ─── Baja temporal del usuario (solo admin y secretario) ──────────
// Va aparte de formModal: se aplica en el momento y no cuenta como cambio sin guardar
const { rol: rolUsuario } = usePermisos()
const puedeDarDeBaja = computed(() => ['admin', 'secretario'].includes(String(rolUsuario.value || '').trim().toLowerCase()))
const bajaModal = ref({ desde: null, motivo: null })
const pidiendoBaja = ref(false)
const motivoBaja = ref('')
const cambiandoBaja = ref(false)

const cajaBaja = ref(null)
const pedirBaja = async () => {
  pidiendoBaja.value = true
  await nextTick()
  cajaBaja.value?.scrollIntoView({ block: 'nearest' })
  cajaBaja.value?.querySelector('textarea')?.focus({ preventScroll: true })
}

const prepararBajaModal = (arbitro) => {
  bajaModal.value = { desde: arbitro?.baja_temporal_desde || null, motivo: arbitro?.baja_temporal_motivo || null }
  pidiendoBaja.value = false
  motivoBaja.value = ''
}

const confirmarReactivar = () => {
  const { apellido, nombre } = formModal.value
  notificar({
    titulo: '¿Reactivar usuario?',
    mensaje: `${apellido}, ${nombre} va a poder volver a entrar a su usuario.`,
    tipo: 'success',
    textoConfirmar: 'REACTIVAR',
    alConfirmar: () => cambiarBajaTemporal(false)
  })
}

const cambiarBajaTemporal = async (baja) => {
  const idArbitro = formModal.value.id
  if (!idArbitro) return
  const motivo = motivoBaja.value.trim()
  if (motivo.length > 255) {
    notificar({ titulo: 'Motivo muy largo', mensaje: 'El motivo puede tener hasta 255 caracteres.', tipo: 'danger' })
    return
  }
  cambiandoBaja.value = true
  try {
    const res = await api.post({
      entity: 'arbitros',
      action: 'cambiarBajaTemporal',
      payload: { idArbitro, baja, motivo }
    })
    if (!res?.ok) throw new Error(res?.message || 'No se pudo cambiar el acceso del usuario')
    const desde = res.payload?.baja_temporal_desde || null
    const motivoGuardado = res.payload?.baja_temporal_motivo || null
    bajaModal.value = { desde, motivo: motivoGuardado }
    const enLista = arbitros.value.find(a => a.id == idArbitro)
    if (enLista) Object.assign(enLista, { baja_temporal_desde: desde, baja_temporal_motivo: motivoGuardado })
    pidiendoBaja.value = false
    motivoBaja.value = ''
    mostrarToastExito(baja ? 'Usuario dado de baja temporalmente' : 'Usuario reactivado')
  } catch (e) {
    notificar({ titulo: 'Error', mensaje: e?.message || 'No se pudo cambiar el acceso del usuario', tipo: 'danger' })
  } finally {
    cambiandoBaja.value = false
  }
}

const formModalVacio = () => ({
  id: null,
  apellido: '', nombre: '', dni: '', email: '', password: '',
  rol: 1, es_activo: 1, apto_medico: false,
  provincia: '', localidad: '', zona: '', direccion: '',
  grupo: '', subgrupo: '', celular: '',
  grupos: [],
  telefonocontacto: '', parentescocontacto: '',
  fecha_nacimiento: '', movilidad: '',
  genero: '', fecha_ingreso: '',
  disponibilidad_sabado: 'FT', disponibilidad_sabado_desde: '', disponibilidad_sabado_hasta: '',
  disponibilidad_domingo: 'FT', disponibilidad_domingo_desde: '', disponibilidad_domingo_hasta: '',
  juega_handball: 'NO', donde_juega: '', categoria_handball: '',
  id_club_juega: '', ids_equipos_juega: [],
  tieneFamiliares: 'no', familiares: [],
  vinculos: clubesVinculadosVacios(),
  observaciones: '',
})

const formModal = ref(formModalVacio())
const { hayCambios: hayCambiosLegajo } = useCambiosSinGuardar(
  () => ({ form: formModal.value, movilidad: movilidadArray.value }),
  () => mostrarModal.value && cargasPendientesModal.value === 0
)

// ─── Handball: club y categoría según los equipos del club ──────────
const handball = useOpcionesHandball(
  () => formModal.value.donde_juega,
  () => formModal.value.categoria_handball,
  () => formModal.value.genero,
)

const cambioJuegaHandball = () => {
  if (formModal.value.juega_handball === 'SI') {
    handball.cargar()
  } else {
    formModal.value.donde_juega = ''
    formModal.value.categoria_handball = ''
    formModal.value.id_club_juega = ''
    formModal.value.ids_equipos_juega = []
  }
}

// Las categorías del club se piden al BE al elegirlo (o al abrir un árbitro que ya tiene club)
watch(() => formModal.value.id_club_juega, (id) => { if (id) handball.cargarEquipos(id) })

// Equipos del club elegido, agrupados por rama (según el género del árbitro)
const equiposModal = computed(() => handball.equiposDelClub(formModal.value.id_club_juega, formModal.value.genero))

// Árbitro que ya tenía club y categorías cargados por nombre y todavía no se vincularon a un equipo
const hayHandballSinMigrar = computed(() =>
  !formModal.value.id_club_juega && !formModal.value.ids_equipos_juega.length
  && !!formModal.value.donde_juega && !!formModal.value.categoria_handball
)

const validarHandballModal = () => {
  if (formModal.value.juega_handball !== 'SI') return true
  // Dato anterior sin tocar: se conserva tal cual
  if (hayHandballSinMigrar.value) return true
  if (!formModal.value.id_club_juega || !formModal.value.ids_equipos_juega.length) {
    notificar({ titulo: 'Faltan datos', mensaje: 'Si juega al handball, seleccioná el club y al menos una categoría.', tipo: 'danger' })
    return false
  }
  return true
}

watch(() => handball.error.value, (mensaje) => {
  if (mensaje) notificar({ titulo: 'Error', mensaje, tipo: 'danger' })
})

const urlFotoModal = computed(() => {
  if (!formModal.value.dni) {
    return FOTO_SIN_FOTO_ROJA
  }
  const dniLimpio = String(formModal.value.dni).trim()
  return `https://arbitroshandball.com.ar/uploads/carnet-arbitros/${dniLimpio}.webp`
})

const abrirEdicionDesdeSolicitud = (sol) => {
  const arbitroEncontrado = arbitros.value.find(a => a.id == sol.id_arbitro)

  if (arbitroEncontrado) {
    mostrarModalSolicitudes.value = false
    mensajeSolicitudActiva.value = sol.mensaje
    editarArbitro(arbitroEncontrado)
  } else {
    notificar({ titulo: 'No encontrado', mensaje: 'No se encontraron los datos de este árbitro en la lista actual.', tipo: 'danger' })
  }
}

const editarPorId = (id) => {
  const arbitro = arbitros.value.find(a => a.id === id)
  if (!arbitro) return
  idFicha.value = null
  editarArbitro(arbitro)
}

// ─── Familiares en clubes ─────────────────────────────────────────
// Si no se pudieron cargar, al guardar NO se mandan (si no, el backend
// interpretaría "no tiene" y borraría los que ya estaban cargados).
const familiaresCargados = ref(true)
const intentoGuardarModal = ref(false)

const cargarFamiliaresModal = async (idArbitro) => {
  familiaresCargados.value = false
  cargasPendientesModal.value++
  try {
    const res = await api.get({ entity: 'familiares', action: 'obtenerFamiliaresArbitro', payload: { idArbitro } })
    if (!res?.ok) throw new Error(res?.message || 'No se pudieron cargar los familiares')
    const datos = familiaresDesdeServidor(res.payload)
    formModal.value.tieneFamiliares = datos.tiene
    formModal.value.familiares = datos.familiares
    familiaresCargados.value = true
  } catch (e) {
    console.error('cargarFamiliaresModal:', e)
    notificar({ titulo: 'Atención', mensaje: 'No se pudieron cargar los familiares / DT de este árbitro. Si guardás, no se van a modificar.', tipo: 'danger' })
  } finally {
    cargasPendientesModal.value--
  }
}

// Ex-jugador / club con el que se identifica: si no se pudo cargar, al guardar no se manda
const vinculosCargados = ref(true)

const cargarVinculosModal = async (idArbitro) => {
  vinculosCargados.value = false
  cargasPendientesModal.value++
  try {
    const res = await api.get({ entity: 'clubes_vinculados', action: 'obtenerClubesVinculadosArbitro', payload: { idArbitro } })
    if (!res?.ok) throw new Error(res?.message || 'No se pudo cargar el ex-jugador / club')
    formModal.value.vinculos = clubesVinculadosDesdeServidor(res.payload)
    vinculosCargados.value = true
  } catch (e) {
    console.error('cargarVinculosModal:', e)
    notificar({ titulo: 'Atención', mensaje: 'No se pudo cargar el ex-jugador / club de este árbitro. Si guardás, no se va a modificar.', tipo: 'danger' })
  } finally {
    cargasPendientesModal.value--
  }
}

const validarVinculosModal = () => {
  if (!vinculosCargados.value) return true
  const error = validarClubesVinculados(formModal.value.vinculos)
  if (!error) return true
  notificar({ titulo: 'Revisá ex-jugador / club', mensaje: error, tipo: 'danger' })
  return false
}

const validarFamiliaresModal = () => {
  intentoGuardarModal.value = true
  if (!familiaresCargados.value) return true
  const error = validarFamiliares(formModal.value.tieneFamiliares, formModal.value.familiares)
  if (!error) return true
  notificar({ titulo: 'Revisá familiares / DT', mensaje: error, tipo: 'danger' })
  return false
}

const crearNuevo = () => {
  familiaresCargados.value = true
  vinculosCargados.value = true
  intentoGuardarModal.value = false
  formModal.value = formModalVacio()
  movilidadArray.value = []
  mensajeSolicitudActiva.value = ''
  modoModal.value = 'nuevo'
  mostrarModal.value = true
}

const normalizarIdsGrupos = (gruposArbitro) => {
  return Array.isArray(gruposArbitro) ? gruposArbitro.filter(grupoId => Number.isInteger(grupoId)) : []
}

const tieneGrupoSeleccionado = (grupoId) => {
  return formModal.value.grupos.includes(grupoId)
}

const toggleGrupoSeleccionado = (grupoId, estaChequeado) => {
  if (!Array.isArray(formModal.value.grupos)) {
    formModal.value.grupos = []
  }

  if (estaChequeado) {
    if (!tieneGrupoSeleccionado(grupoId)) {
      formModal.value.grupos.push(grupoId)
    }
    return
  }

  formModal.value.grupos = formModal.value.grupos.filter(id => id !== grupoId)
}

const obtenerGruposCoordinados = async (idArbitro) => {
  const {payload} = await api.get({
    entity: 'coordinadores',
    action: 'obtenerGruposCoordinados',
    payload: { idArbitro: idArbitro }
  })
  return payload
    .map(grupoItem => grupoItem?.id)
    .filter(grupoId => Number.isInteger(grupoId))
}

const editarArbitro = async (arbitro) => {
  let gruposCoordinados = []
  gruposCoordinados = await obtenerGruposCoordinados(arbitro.id)
  formModal.value = {
    ...formModalVacio(),
    ...arbitro,
    // enum('SI','NO') en la base: se normaliza por si viene vacío o en minúscula
    juega_handball: String(arbitro.juega_handball || '').toUpperCase() === 'SI' ? 'SI' : 'NO',
    donde_juega: arbitro.donde_juega || '',
    categoria_handball: arbitro.categoria_handball || '',
    id_club_juega: arbitro.id_club_juega || '',
    ids_equipos_juega: String(arbitro.ids_equipos_juega || '').split(',').filter(Boolean),
    grupos: gruposCoordinados
  }
  if (formModal.value.juega_handball === 'SI') handball.cargar()
  intentoGuardarModal.value = false
  cargarFamiliaresModal(arbitro.id)
  cargarVinculosModal(arbitro.id)
  movilidadArray.value = []
  let movilidades = arbitro.movilidad ? arbitro.movilidad.split(',') : []
  movilidades.forEach(v => {
    movilidadArray.value.push(v.trim())
  })
  prepararBajaModal(arbitro)
  modoModal.value = 'editar'
  mostrarModal.value = true
}

const cerrarModal = () => {
  mostrarModal.value = false
  mensajeSolicitudActiva.value = ''
}

const confirmarAlta = async () => {
  if (!formModal.value.apellido || !formModal.value.nombre || !formModal.value.email || !formModal.value.password) {
    notificar({ titulo: 'Faltan datos', mensaje: 'Apellido, Nombre, Email y Password son requeridos.', tipo: 'danger' })
    return
  }
  if (!validarHandballModal()) return
  if (!validarFamiliaresModal()) return
  if (!validarVinculosModal()) return
  cargando.value = true
  try {
    const res = await api.post({
      entity: 'arbitros',
      action: 'guardarDatosArbitros',
      payload: { listaArbitros: [prepararPayload(formModal.value)] },
    })
    if (res.ok || res.success) {
      mostrarToastExito('Árbitro creado correctamente.')
      cerrarModal()
      await cargarDatos()
    }
  } catch {
    notificar({ titulo: 'Error', mensaje: 'No se pudo crear el árbitro.', tipo: 'danger' })
  } finally {
    cargando.value = false
  }
}

const confirmarEdicion = async () => {
  if (!formModal.value.apellido || !formModal.value.nombre || !formModal.value.email) {
    notificar({ titulo: 'Faltan datos', mensaje: 'Apellido, Nombre y Email son requeridos.', tipo: 'danger' })
    return
  }
  if (!validarHandballModal()) return
  if (!validarFamiliaresModal()) return
  if (!validarVinculosModal()) return
  cargando.value = true
  try {
    const res = await api.post({
      entity: 'arbitros',
      action: 'guardarDatosArbitros',
      payload: { listaArbitros: [prepararPayload(formModal.value)] },
    })
    if (res.ok || res.success) {
      actualizarArbitroLocal(formModal.value)
      if (vinculosCargados.value) refrescarVinculosFila(formModal.value.id)
      mostrarToastExito('Árbitro actualizado correctamente.')
      cerrarModal()
    } else {
      notificar({ titulo: 'Error', mensaje: res.message || 'Error al guardar.', tipo: 'danger' })
    }
  } catch {
    notificar({ titulo: 'Error Fatal', mensaje: 'Error al conectar con el servidor.', tipo: 'danger' })
  } finally {
    cargando.value = false
  }
}

const prepararPayload = (a) => {
  const clon = { ...a }
  clon.movilidad = movilidadArray.value.join(', ')
  clon.grupos = normalizarIdsGrupos(clon.grupos)
  if (clon.grupo != '3') clon.subgrupo = null

  ;['disponibilidad_sabado_desde', 'disponibilidad_sabado_hasta',
    'disponibilidad_domingo_desde', 'disponibilidad_domingo_hasta',
    'fecha_nacimiento', 'fecha_ingreso'].forEach(campo => {
    if (clon[campo] === '' || clon[campo] === undefined) clon[campo] = null
  })
  if (!clon.password) delete clon.password
  clon.apto_medico = clon.apto_medico ? 1 : 0
  clon.rol = parseInt(clon.rol, 10)
  if (familiaresCargados.value) {
    clon.familiares = familiaresParaEnviar(clon.tieneFamiliares, clon.familiares || [])
  } else {
    delete clon.tieneFamiliares
    delete clon.familiares
  }
  if (vinculosCargados.value) Object.assign(clon, clubesVinculadosParaEnviar(clon.vinculos || clubesVinculadosVacios()))
  delete clon.vinculos
  return clon
}

// Refleja en la tabla los cambios del árbitro editado sin recargar todo el listado.
// Actualiza la fila en memoria, resuelve nombres de provincia/localidad y
// vuelve a normalizar los campos buscables para que el filtrado siga andando.
const actualizarArbitroLocal = (datosForm) => {
  const idx = arbitros.value.findIndex(a => a.id == datosForm.id)
  if (idx === -1) return

  const provinciaObj = provincias.value.find(p => p.id == datosForm.provincia)
  const localidadObj = localidades.value.find(l => l.id == datosForm.localidad)

  const actualizado = {
    ...arbitros.value[idx],
    ...datosForm,
    movilidad: movilidadArray.value.join(', '),
    apto_medico: !!datosForm.apto_medico,
    rol: datosForm.rol !== null ? parseInt(datosForm.rol, 10) : 0,
    nombre_provincia: provinciaObj ? provinciaObj.nombre : arbitros.value[idx].nombre_provincia,
    nombre_localidad: localidadObj ? localidadObj.nombre : arbitros.value[idx].nombre_localidad,
  }

  if (familiaresCargados.value) {
    const lista = datosForm.tieneFamiliares === 'si' ? (datosForm.familiares || []) : []
    actualizado.tiene_familiares = lista.length ? 'SI' : 'NO'
    actualizado.familiares_texto = textoFamiliares(lista)
  } else {
    actualizado.tiene_familiares = arbitros.value[idx].tiene_familiares
    actualizado.familiares_texto = arbitros.value[idx].familiares_texto
  }
  delete actualizado.tieneFamiliares
  delete actualizado.familiares
  delete actualizado.vinculos

  // Club y categorías: el BE los deriva de los equipos elegidos, se refleja lo mismo en la fila
  const idsEquipos = datosForm.ids_equipos_juega || []
  if (datosForm.juega_handball !== 'SI') {
    actualizado.donde_juega = ''
    actualizado.categoria_handball = ''
    actualizado.id_club_juega = ''
    actualizado.ids_equipos_juega = ''
  } else if (idsEquipos.length) {
    const club = handball.clubesPorId.value.find(c => c.id === datosForm.id_club_juega)
    const elegidas = handball.equiposDelClub(datosForm.id_club_juega).flatMap(g => g.categorias).filter(c => idsEquipos.includes(c.id))
    actualizado.donde_juega = club?.nombre ?? actualizado.donde_juega
    actualizado.categoria_handball = unirCategorias(elegidas.map(c => c.nombre))
    actualizado.ids_equipos_juega = idsEquipos.join(',')
  }

  // No guardamos el password en la fila de la tabla
  delete actualizado.password

  // La edad la calcula el servidor: si cambió la fecha, se muestra recién al actualizar
  if (actualizado.fecha_nacimiento !== arbitros.value[idx].fecha_nacimiento) actualizado.edad = null
  actualizado._buscar = camposBuscables(actualizado)

  arbitros.value[idx] = actualizado
}

const filtrosActivos = computed(() => Object.values(filtros).filter(v => v !== '' && v !== null && v !== undefined).length)
const hayFiltros = computed(() => !!busqueda.value.trim() || filtroRapido.value !== 'todos' || filtrosActivos.value > 0)

const aplicarFiltros = () => {
  clearTimeout(debounceTimer)
  aplicados.value = { busqueda: busqueda.value, filtros: { ...filtros } }
  paginaActual.value = 1
}
const limpiarFiltros = () => {
  Object.keys(filtros).forEach(key => (filtros[key] = ''))
  busqueda.value = ''
  filtroRapido.value = 'todos'
  aplicarFiltros()
}
const mostrarFechaArg = (fecha) => fechaArg(fecha)
const exportarExcel = () => { mostrarModalExcel.value = true }
const mostrarModalExcel = ref(false)
const columnasExcel = ref([
  { id: 'id', label: 'ID', visible: true },
  { id: 'apellido', label: 'Apellido', visible: true }, { id: 'nombre', label: 'Nombre', visible: true }, { id: 'dni', label: 'DNI', visible: true },
  { id: 'rol', label: 'Rol', visible: true }, { id: 'grupo', label: 'Grupo', visible: true }, { id: 'subgrupo', label: 'Subgrupo', visible: true },
  { id: 'genero', label: 'Género', visible: false }, { id: 'fecha_ingreso', label: 'F. Ingreso', visible: false },
  { id: 'es_activo', label: 'Estado', visible: false }, { id: 'apto_medico', label: 'Apto Médico', visible: false }, { id: 'email', label: 'Email', visible: false },
  { id: 'direccion', label: 'Dirección', visible: false }, { id: 'nombre_provincia', label: 'Provincia', visible: false }, { id: 'nombre_localidad', label: 'Localidad', visible: false },
  { id: 'zona', label: 'Zona', visible: false }, { id: 'celular', label: 'Celular', visible: false }, { id: 'fecha_nacimiento', label: 'F. Nacimiento', visible: false },
  { id: 'telefonocontacto', label: 'Tel. Contacto', visible: false }, { id: 'parentescocontacto', label: 'Parentesco', visible: false }, { id: 'movilidad', label: 'Movilidad', visible: false },
  { id: 'disponibilidad_sabado', label: 'Sáb. Disp.', visible: false }, { id: 'disponibilidad_sabado_desde', label: 'Sáb. Desde', visible: false }, { id: 'disponibilidad_sabado_hasta', label: 'Sáb. Hasta.', visible: false },
  { id: 'disponibilidad_domingo', label: 'Dom. Disp.', visible: false }, { id: 'disponibilidad_domingo_desde', label: 'Dom. Desde', visible: false }, { id: 'disponibilidad_domingo_hasta', label: 'Dom. Hasta', visible: false },
  { id: 'juega_handball', label: 'Juega', visible: false }, { id: 'donde_juega', label: 'Club', visible: false }, { id: 'categoria_handball', label: 'Cat. Juega', visible: false },
  { id: 'tiene_familiares', label: 'Familiares / DT', visible: false }, { id: 'familiares_texto', label: 'Detalle Familiares / DT', visible: false },
  { id: 'ex_jugador', label: 'Ex-jugador', visible: false }, { id: 'club_ex_jugador', label: 'Último club (ex-jugador)', visible: false },
  { id: 'identifica_club', label: 'Se identifica', visible: false }, { id: 'clubes_identifica_texto', label: 'Clubes con los que se identifica', visible: false },
  { id: 'observaciones', label: 'Observaciones', visible: false },
])

const ejecutarDescargaExcel = async () => {
  const cols = columnasExcel.value.filter(c => c.visible)

  const wb = new (await cargarExcelJS()).Workbook()
  const ws = wb.addWorksheet('Arbitros')

  // Definir columnas (header = label, key = id)
  ws.columns = cols.map(col => ({
    header: col.label,
    key: col.id,
    width: 18
  }))

  // Agregar filas
  arbitrosFiltrados.value.forEach(a => {
    const fila = {}
    cols.forEach(col => {
      let valor = a[col.id]
      if (col.id === 'rol') valor = nombreRol(a.rol)
      else if (col.id === 'es_activo') valor = valor == 1 ? 'SI' : 'NO'
      else if (col.id === 'apto_medico') valor = valor ? 'SI' : 'NO'
      else if (col.id === 'fecha_nacimiento') valor = mostrarFechaArg(valor)
      else if (col.id === 'fecha_ingreso') valor = mostrarFechaArg(valor)
      else if (col.id === 'genero') valor = GENEROS[valor] || ''
      fila[col.id] = valor || ''
    })
    ws.addRow(fila)
  })

  // Estilo opcional del header
  ws.getRow(1).font = { bold: true }

  // Generar y descargar el archivo
  const buffer = await wb.xlsx.writeBuffer()
  const blob = new Blob([buffer], {
    type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
  })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = 'Reporte_AAAB.xlsx'
  link.click()
  URL.revokeObjectURL(url)

  mostrarModalExcel.value = false
}

// Columnas de ex-jugador / clubes con los que se identifica
const columnasVinculos = (v) => ({
  ex_jugador: v?.exJugador || 'NO',
  club_ex_jugador: v?.exJugador === 'SI' ? v.clubExJugador : '',
  identifica_club: v?.identificaClub || 'NO',
  clubes_identifica_texto: v?.identificaClub === 'SI' ? (v.clubesIdentifica || []).join(' · ') : '',
})

// Después de editar, se refrescan esas columnas de la fila con lo que quedó guardado
const refrescarVinculosFila = async (idArbitro) => {
  try {
    const res = await api.get({ entity: 'clubes_vinculados', action: 'obtenerClubesVinculadosArbitro', payload: { idArbitro } })
    if (!res?.ok) return
    const idx = arbitros.value.findIndex(a => a.id == idArbitro)
    if (idx === -1) return
    const d = res.payload
    const fila = {
      ...arbitros.value[idx],
      ...columnasVinculos({
        exJugador: d.exJugador === 'si' ? 'SI' : 'NO',
        clubExJugador: d.clubExJugador,
        identificaClub: d.identificaClub === 'si' ? 'SI' : 'NO',
        clubesIdentifica: (d.clubesIdentifica || []).map(c => c.club),
      }),
    }
    fila._buscar = camposBuscables(fila)
    arbitros.value[idx] = fila
  } catch (e) {
    console.error('refrescarVinculosFila:', e)
  }
}

const errorCarga = ref(false)
const cargarDatos = async () => {
  cargandoTabla.value = true
  errorCarga.value = false
  try {
    const [resArbitros, resFamiliares, resVinculos] = await Promise.all([
      api.get({ entity: 'arbitros', action: 'getArbitros' }),
      api.get({ entity: 'familiares', action: 'obtenerFamiliaresTodos', payload: {} }).catch(() => null),
      api.get({ entity: 'clubes_vinculados', action: 'obtenerClubesVinculadosTodos', payload: {} }).catch(() => null),
    ])
    const vinculosPorArbitro = {}
    if (resVinculos?.ok) {
      for (const v of resVinculos.payload || []) vinculosPorArbitro[v.idArbitro] = v
    }
    const familiaresPorArbitro = {}
    if (resFamiliares?.ok) {
      for (const f of resFamiliares.payload || []) familiaresPorArbitro[f.idArbitro] = f.familiares
    }
    if (!Array.isArray(resArbitros?.payload)) {
      errorCarga.value = true
    } else {
      arbitros.value = resArbitros.payload.map(a => {
        const familiares = familiaresPorArbitro[a.id] || []
        const base = {
          ...a,
          apto_medico: a.apto_medico == 1,
          rol: a.rol !== null ? parseInt(a.rol, 10) : 0,
          tiene_familiares: familiares.length ? 'SI' : 'NO',
          familiares_texto: textoFamiliares(familiares),
          ...columnasVinculos(vinculosPorArbitro[a.id]),
        }
        base._buscar = camposBuscables(base)
        return base
      })
    }
  } catch (err) {
    console.error('Error al cargar:', err)
    errorCarga.value = true
  } finally {
    cargandoTabla.value = false
  }
}

const obtenerProvinciasLocalidades = async () => {
  const { payload } = await api.getCacheado({ entity: 'localidades', action: 'obtenerProvinciasLocalidades' })
  provincias.value = payload.provincias
  localidades.value = payload.localidades
}

const obtenerGrupos = async () => {
  try {
    const { payload } = await api.getCacheado({
      entity: 'grupos',
      action: 'obtenerGrupos'
    })
    grupos.value = payload
  } catch (error) {
    console.error('Error al obtener grupos:', error)
  }
}

const localidadesFiltradas = computed(() => {
  if (!filtros.provincia) return localidades.value
  return localidades.value.filter(l => Number(l.provincia_id) === Number(filtros.provincia))
})

// Opciones de filtro derivadas de los grupos reales (misma fuente que GruposAdmin),
// asi se mantienen sincronizadas y no hay que hardcodear cada grupo/subgrupo.
const opcionesGrupo = computed(() => {
  const vistos = []
  for (const g of grupos.value) {
    const nombre = String(g.nombre || '').trim()
    if (nombre && !vistos.includes(nombre)) vistos.push(nombre)
  }
  return vistos.sort((a, b) => collator.compare(a, b))
})

const opcionesSubgrupo = computed(() => {
  const vistos = []
  for (const g of grupos.value) {
    const sub = String(g.subgrupo || '').trim()
    if (sub && !vistos.includes(sub)) vistos.push(sub)
  }
  return vistos.sort((a, b) => collator.compare(a, b))
})

// Primero buscador y "Más filtros"; las pestañas (Sin apto, Con licencia…) cuentan y eligen dentro de eso
const arbitrosBuscados = computed(() => arbitros.value
  .filter(a => coincideBusqueda(a, aplicados.value.busqueda) && coincideFiltros(a, aplicados.value.filtros))
  .sort((a, b) => collator.compare(a.apellido || '', b.apellido || '') || collator.compare(a.nombre || '', b.nombre || '')))

const rapidos = computed(() => {
  const hoy = hoyISO()
  return FILTROS_RAPIDOS.map(f => ({ clave: f.clave, etiqueta: f.etiqueta, cantidad: arbitrosBuscados.value.filter(a => f.cumple(a, hoy)).length }))
})

const arbitrosFiltrados = computed(() => {
  const { cumple } = FILTROS_RAPIDOS.find(f => f.clave === filtroRapido.value)
  const hoy = hoyISO()
  return arbitrosBuscados.value.filter(a => cumple(a, hoy))
})

const { totalPaginas, paginados: arbitrosPaginados } = usePaginacion(arbitrosFiltrados, registrosPorPagina, paginaActual)
const totalFiltrados = computed(() => arbitrosFiltrados.value.length)

watch([() => filtros.provincia, localidadesFiltradas], () => {
  if (!filtros.localidad) return
  const existe = localidadesFiltradas.value.some(l => String(l.id) === String(filtros.localidad))
  if (!existe) filtros.localidad = ''
})
watch(filtroRapido, () => { paginaActual.value = 1 })
watch([filtros, busqueda], () => {
  clearTimeout(debounceTimer)
  debounceTimer = setTimeout(aplicarFiltros, 200)
}, { deep: true })

const cargarEstadoEdicion = async () => {
  try {
    const res = await api.get({
      entity: 'arbitros',
      action: 'obtenerEstadoEdicionGlobal'
    })
    if (res?.ok && res.payload) {
      edicionAbierta.value = res.payload.estado === 1
    }
  } catch (error) {
    console.error("Error al cargar estado de edición:", error)
  }
}

const toggleEdicionGlobal = async () => {
  const nuevoEstado = edicionAbierta.value ? 0 : 1
  const textoAccion = nuevoEstado === 1 ? 'HABILITAR' : 'CERRAR'

  notificar({
    titulo: '¿Estás seguro?',
    mensaje: `Esto va a ${textoAccion} la edición de legajos para TODOS los árbitros del panel.`,
    tipo: 'warning',
    tieneAccion: true,
    alConfirmar: async () => {
      try {
        const res = await api.post({
          entity: 'arbitros',
          action: 'actualizarEdicionGlobal',
          payload: { estado: nuevoEstado }
        })

        if (res?.ok) {
          edicionAbierta.value = nuevoEstado === 1
          notificar({
            titulo: '¡Actualizado!',
            mensaje: `La edición ha sido ${nuevoEstado === 1 ? 'habilitada' : 'cerrada'} correctamente.`,
            tipo: 'success'
          })
        }
      } catch{
        notificar({ titulo: 'Error', mensaje: 'Hubo un problema al actualizar el estado.', tipo: 'danger' })
      }
    }
  })
}

onMounted(() => {
  cargarDatos()
  obtenerProvinciasLocalidades()
  obtenerGrupos()
  cargarEstadoEdicion()
})
</script>

<style scoped>
.buscador { flex: 1 1 260px; width: auto; }
.lista-categorias { max-height: 220px; overflow-y: auto; background: var(--o-tarjeta, #fff); }
/* ====================================================
   ESTILOS GENERALES
   ==================================================== */

/* ====================================================
   FOTO DE PERFIL (Modal Edición)
   ==================================================== */
.perfil-img-legajo {
  width: 80px;
  height: 80px;
  border-radius: 50%;
  object-fit: cover;
  border: 2px solid #dc2626;
}
</style>
