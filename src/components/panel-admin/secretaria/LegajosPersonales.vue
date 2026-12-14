<template>
  <div class="full-screen-wrapper px-3 px-md-4">
    <div class="admin-panel animate__animated animate__fadeIn">

      <div class="card shadow border-0 w-100 mx-auto bg-white mb-4 radio-12 overflow-hidden">

        <!-- HEADER RESPONSIVO -->
        <div class="card-header bg-white py-3 d-flex flex-column flex-md-row justify-content-between align-items-md-center border-bottom gap-3">
          <p class="seccion-descripcion">Datos y disponibilidad de los árbitros · Total: {{ totalFiltrados }} árbitros</p>

          <div class="d-flex flex-wrap gap-2 align-items-center justify-content-center mt-2 mt-md-0">
            <!-- Botón Filtros (Solo Móvil) -->
            <BotonHerramienta tipo="filtros" class="d-md-none" :solo-icono-en-celular="false" @click="mostrarFiltrosMobile = !mostrarFiltrosMobile" />

            <!-- Botón Recargar -->
            <BotonHerramienta tipo="actualizar" :cargando="cargandoTabla" @click="cargarDatos" />

            <!-- Botón Solicitudes -->
            <BotonHerramienta tipo="enlace" texto="Solicitudes" icono="bi-bell" :cantidad="solicitudesPendientes.length" @click="abrirModalSolicitudes" />

            <!-- Botón Edición Global -->
            <BotonHerramienta :tipo="edicionAbierta ? 'nuevo' : 'enlace'" :texto="edicionAbierta ? 'Cerrar edición' : 'Abrir edición'"
                              :icono="edicionAbierta ? 'bi-unlock' : 'bi-lock'" @click="toggleEdicionGlobal" />

            <BotonHerramienta tipo="limpiar" @click="limpiarFiltros" />

            <BotonHerramienta tipo="nuevo" texto="Nuevo árbitro" icono="bi-person-plus" @click="crearNuevo" />

            <BotonHerramienta tipo="excel" @click="exportarExcel" />
          </div>
        </div>

        <!-- PANEL DE FILTROS (Solo Móvil) -->
        <div :class="['bg-light p-3 border-bottom', mostrarFiltrosMobile ? 'd-block' : 'd-none']">
          <div class="d-flex justify-content-between align-items-center mb-3">
            <span class="small fw-bold text-dark text-uppercase">Filtrar Árbitros</span>
            <button type="button" aria-label="Cerrar filtros" title="Cerrar filtros" @click="mostrarFiltrosMobile = false" class="btn-close btn-sm"></button>
          </div>

          <div class="row g-2">
            <div class="col-6">
              <input aria-label="Apellido" v-model="filtros.apellido" class="form-control form-control-sm shadow-none" placeholder="APELLIDO...">
            </div>
            <div class="col-6">
              <input aria-label="Nombre" v-model="filtros.nombre" class="form-control form-control-sm shadow-none" placeholder="NOMBRE...">
            </div>
            <div class="col-6">
              <input aria-label="Dni" v-model="filtros.dni" class="form-control form-control-sm shadow-none" placeholder="DNI...">
            </div>
            <div class="col-6">
              <select aria-label="Filtrar por rol" v-model="filtros.rol" class="form-select form-select-sm shadow-none text-uppercase text-dark">
                <option value="">ROL</option>
                <option :value="1">ÁRBITRO</option>
                <option :value="2">OBSERVADOR</option>
                <option :value="4">COORDINADOR</option>
              </select>
            </div>
            <div class="col-12 mt-2">
              <button @click="mostrarFiltrosMobile = false" class="btn btn-danger rounded-pill w-100 btn-sm fw-bold shadow-sm py-2">Aplicar Filtros</button>
            </div>
          </div>
        </div>

        <div class="card-body p-0 p-md-3 bg-white">

          <!-- SPINNER DE CARGA -->
          <EstadoCargando v-if="cargandoTabla" texto="Cargando árbitros" />

          <template v-else>
            <!-- TABLA (Solo Escritorio) -->
            <div class="d-none d-md-block table-responsive border rounded shadow-sm tabla-container">
              <table class="table table-hover align-middle mb-0 text-nowrap tabla-fija texto-075">
                <thead class="table-light">
                  <!-- Títulos -->
                  <tr>
                    <th class="py-3 ps-3 text-uppercase text-muted col-fija col-id">ID</th>
                    <th class="py-3 text-center text-uppercase text-muted col-fija col-acciones">Acciones</th>
                    <th class="py-3 text-uppercase text-muted col-fija col-apellido">Apellido</th>
                    <th class="py-3 text-uppercase text-muted col-fija col-nombre">Nombre</th>
                    <th class="py-3 text-center text-uppercase text-muted">Activo</th>
                    <th class="py-3 text-center text-uppercase text-muted">Rol</th>
                    <th class="py-3 text-center text-uppercase text-muted">Apto</th>
                    <th class="py-3 text-center text-uppercase text-muted">Grupo</th>
                    <th class="py-3 text-center text-uppercase text-muted">Subg.</th>
                    <th class="py-3 text-center text-uppercase text-muted">DNI</th>
                    <th class="py-3 text-center text-uppercase text-muted">Género</th>
                    <th class="py-3 text-uppercase text-muted">F. Ingreso</th>
                    <th class="py-3 text-uppercase text-muted">Email</th>
                    <th class="py-3 text-uppercase text-muted">Dirección</th>
                    <th class="py-3 text-uppercase text-muted">Provincia</th>
                    <th class="py-3 text-uppercase text-muted">Localidad</th>
                    <th class="py-3 text-uppercase text-muted">Zona</th>
                    <th class="py-3 text-uppercase text-muted">Celular</th>
                    <th class="py-3 text-uppercase text-muted">F. Nacimiento</th>
                    <th class="py-3 text-uppercase text-muted">Tel. Contacto</th>
                    <th class="py-3 text-uppercase text-muted">Parentesco</th>
                    <th class="py-3 text-uppercase text-muted">Movilidad</th>
                    <th class="py-3 text-center text-uppercase text-muted">Sáb. Disp</th>
                    <th class="py-3 text-uppercase text-muted">Sáb. Desde</th>
                    <th class="py-3 text-uppercase text-muted">Sáb. Hasta</th>
                    <th class="py-3 text-center text-uppercase text-muted">Dom. Disp</th>
                    <th class="py-3 text-uppercase text-muted">Dom. Desde</th>
                    <th class="py-3 text-uppercase text-muted">Dom. Hasta</th>
                    <th class="py-3 text-center text-uppercase text-muted">Juega</th>
                    <th class="py-3 text-uppercase text-muted">Club</th>
                    <th class="py-3 text-uppercase text-muted">Cat. Juega</th>
                    <th class="py-3 text-center text-uppercase text-muted">Familiares / DT</th>
                    <th class="py-3 text-uppercase text-muted">Detalle Familiares / DT</th>
                    <th class="py-3 text-center text-uppercase text-muted">Ex-jugador</th>
                    <th class="py-3 text-uppercase text-muted">Último club (ex-jugador)</th>
                    <th class="py-3 text-center text-uppercase text-muted">Se identifica</th>
                    <th class="py-3 text-uppercase text-muted">Clubes con los que se identifica</th>
                    <th class="py-3 text-uppercase text-muted">Observaciones</th>
                  </tr>
                  <!-- Filtros Desktop -->
                  <tr class="bg-light">
                    <td class="p-2 align-middle text-center border-bottom border-2 col-fija col-id"></td>
                    <td class="p-2 border-bottom border-2 col-fija col-acciones"></td>
                    <td class="p-2 border-bottom border-2 col-fija col-apellido"><input aria-label="Filtrar por apellido" v-model="filtros.apellido" class="form-control form-control-sm shadow-none" placeholder="FILTRAR.."></td>
                    <td class="p-2 border-bottom border-2 col-fija col-nombre"><input aria-label="Filtrar por nombre" v-model="filtros.nombre" class="form-control form-control-sm shadow-none" placeholder="FILTRAR.."></td>
                    <td class="p-2 border-bottom border-2">
                      <select aria-label="Filtrar por activo" v-model="filtros.es_activo" class="form-select form-select-sm shadow-none text-uppercase text-dark">
                        <option value="">TODOS</option><option value="NO">NO</option><option value="SI">SÍ</option><option value="BAJA">BAJA TEMPORAL</option>
                      </select>
                    </td>
                    <td class="p-2 border-bottom border-2">
                      <select aria-label="Filtrar por rol" v-model="filtros.rol" class="form-select form-select-sm shadow-none text-uppercase text-dark">
                        <option value="">TODOS</option><option :value="0">NINGUNO</option><option :value="1">ÁRBITRO</option><option :value="2">OBSERVADOR</option><option :value="4">COORDINADOR</option>
                      </select>
                    </td>
                    <td class="p-2 border-bottom border-2">
                      <select aria-label="Filtrar por apto médico" v-model="filtros.apto_medico" class="form-select form-select-sm shadow-none text-uppercase text-dark">
                        <option value="">TODOS</option><option value="SI">SÍ</option><option value="NO">NO</option>
                      </select>
                    </td>
                    <td class="p-2 border-bottom border-2">
                      <select aria-label="Filtrar por grupo" v-model="filtros.grupo" class="form-select form-select-sm shadow-none text-uppercase text-dark">
                        <option value="">TODOS</option>
                        <option v-for="g in opcionesGrupo" :key="g" :value="g">{{ g }}</option>
                      </select>
                    </td>
                    <td class="p-2 border-bottom border-2">
                      <select aria-label="Filtrar por subgrupo" v-model="filtros.subgrupo" class="form-select form-select-sm shadow-none text-uppercase text-dark">
                        <option value="">TODOS</option>
                        <option v-for="s in opcionesSubgrupo" :key="s" :value="s">{{ s }}</option>
                      </select>
                    </td>
                    <td class="p-2 border-bottom border-2"><input aria-label="Filtrar por DNI" v-model="filtros.dni" class="form-control form-control-sm shadow-none text-center"></td>
                    <td class="p-2 border-bottom border-2">
                      <select aria-label="Filtrar por género" v-model="filtros.genero" class="form-select form-select-sm shadow-none text-uppercase text-dark">
                        <option value="">TODOS</option><option value="masculino">MASCULINO</option><option value="femenino">FEMENINO</option><option value="x">X</option><option value="otro">OTRO</option>
                      </select>
                    </td>
                    <td class="p-2 border-bottom border-2"><input aria-label="Filtrar por fecha de ingreso" v-model="filtros.fecha_ingreso" class="form-control form-control-sm shadow-none"></td>
                    <td class="p-2 border-bottom border-2"><input aria-label="Filtrar por email" v-model="filtros.email" class="form-control form-control-sm shadow-none"></td>
                    <td class="p-2 border-bottom border-2"><input aria-label="Filtrar por dirección" v-model="filtros.direccion" class="form-control form-control-sm shadow-none"></td>
                    <td class="p-2 border-bottom border-2"><selProvincia v-model="filtros.provincia" :provincias="provincias" aria-label="Filtrar por provincia" class="form-select form-select-sm shadow-none filtro-select-ancho" /></td>
                    <td class="p-2 border-bottom border-2"><selLocalidad v-model="filtros.localidad" :localidades="localidadesFiltradas" aria-label="Filtrar por localidad" class="form-select form-select-sm shadow-none filtro-select-ancho" /></td>
                    <td class="p-2 border-bottom border-2"><input aria-label="Filtrar por zona" v-model="filtros.zona" class="form-control form-control-sm shadow-none"></td>
                    <td class="p-2 border-bottom border-2"><input aria-label="Filtrar por celular" v-model="filtros.celular" class="form-control form-control-sm shadow-none"></td>
                    <td class="p-2 border-bottom border-2"><input aria-label="Filtrar por fecha de nacimiento" v-model="filtros.fecha_nacimiento" class="form-control form-control-sm shadow-none"></td>
                    <td class="p-2 border-bottom border-2"><input aria-label="Filtrar por teléfono de contacto" v-model="filtros.telefonocontacto" class="form-control form-control-sm shadow-none"></td>
                    <td class="p-2 border-bottom border-2"><input aria-label="Filtrar por parentesco del contacto" v-model="filtros.parentescocontacto" class="form-control form-control-sm shadow-none"></td>
                    <td class="p-2 border-bottom border-2"><input aria-label="Filtrar por movilidad" v-model="filtros.movilidad" class="form-control form-control-sm shadow-none"></td>
                    <td class="p-2 border-bottom border-2"><input aria-label="Filtrar por disponibilidad del sábado" v-model="filtros.disponibilidad_sabado" class="form-control form-control-sm shadow-none"></td>
                    <td class="p-2 border-bottom border-2"><input aria-label="Filtrar por horario desde del sábado" v-model="filtros.disponibilidad_sabado_desde" class="form-control form-control-sm shadow-none"></td>
                    <td class="p-2 border-bottom border-2"><input aria-label="Filtrar por horario hasta del sábado" v-model="filtros.disponibilidad_sabado_hasta" class="form-control form-control-sm shadow-none"></td>
                    <td class="p-2 border-bottom border-2"><input aria-label="Filtrar por disponibilidad del domingo" v-model="filtros.disponibilidad_domingo" class="form-control form-control-sm shadow-none"></td>
                    <td class="p-2 border-bottom border-2"><input aria-label="Filtrar por horario desde del domingo" v-model="filtros.disponibilidad_domingo_desde" class="form-control form-control-sm shadow-none"></td>
                    <td class="p-2 border-bottom border-2"><input aria-label="Filtrar por horario hasta del domingo" v-model="filtros.disponibilidad_domingo_hasta" class="form-control form-control-sm shadow-none"></td>
                    <td class="p-2 border-bottom border-2"><input aria-label="Filtrar por si juega handball" v-model="filtros.juega_handball" class="form-control form-control-sm shadow-none"></td>
                    <td class="p-2 border-bottom border-2"><input aria-label="Filtrar por dónde juega" v-model="filtros.donde_juega" class="form-control form-control-sm shadow-none"></td>
                    <td class="p-2 border-bottom border-2"><input aria-label="Filtrar por categoría en la que juega" v-model="filtros.categoria_handball" class="form-control form-control-sm shadow-none"></td>
                    <td class="p-2 border-bottom border-2">
                      <select aria-label="Filtrar por si tiene familiares en el handball" v-model="filtros.tiene_familiares" class="form-select form-select-sm shadow-none text-uppercase text-dark">
                        <option value="">TODOS</option><option value="SI">SÍ</option><option value="NO">NO</option>
                      </select>
                    </td>
                    <td class="p-2 border-bottom border-2"><input aria-label="Filtrar por familiares" v-model="filtros.familiares_texto" class="form-control form-control-sm shadow-none"></td>
                    <td class="p-2 border-bottom border-2">
                      <select aria-label="Filtrar por ex jugador" v-model="filtros.ex_jugador" class="form-select form-select-sm shadow-none text-uppercase text-dark">
                        <option value="">TODOS</option><option value="SI">SÍ</option><option value="NO">NO</option>
                      </select>
                    </td>
                    <td class="p-2 border-bottom border-2"><input aria-label="Filtrar por club como ex jugador" v-model="filtros.club_ex_jugador" class="form-control form-control-sm shadow-none"></td>
                    <td class="p-2 border-bottom border-2">
                      <select aria-label="Filtrar por si se identifica con un club" v-model="filtros.identifica_club" class="form-select form-select-sm shadow-none text-uppercase text-dark">
                        <option value="">TODOS</option><option value="SI">SÍ</option><option value="NO">NO</option>
                      </select>
                    </td>
                    <td class="p-2 border-bottom border-2"><input aria-label="Filtrar por clubes con los que se identifica" v-model="filtros.clubes_identifica_texto" class="form-control form-control-sm shadow-none"></td>
                    <td class="p-2 border-bottom border-2"><input aria-label="Filtrar por observaciones" v-model="filtros.observaciones" class="form-control form-control-sm shadow-none"></td>
                  </tr>
                </thead>
                <tbody>
                  <tr v-for="a in arbitrosPaginados" :key="a.id" :class="{ 'bg-danger-subtle': a.es_activo == 0 }">
                    <td class="ps-3 text-muted fw-bold font-monospace col-fija col-id">{{ a.id }}</td>
                    <td class="text-center col-fija col-acciones">
                      <div class="d-flex justify-content-center gap-1">
                        <button @click="editarArbitro(a)" class="btn btn-light btn-sm border shadow-sm rounded p-1 text-dark" title="Editar árbitro">
                          <i class="bi bi-pencil texto-16px"></i>
                        </button>
                        <button @click="verHistorialArbitro(a)" class="btn btn-light btn-sm border shadow-sm rounded p-1 text-warning" title="Ver historial de cambios">
                          <i class="bi bi-search texto-16px"></i>
                        </button>
                      </div>
                    </td>
                    <td class="text-dark fw-bold text-uppercase col-fija col-apellido">
                      {{ a.apellido }}
                      <span v-if="a.baja_temporal_desde" class="badge text-bg-danger ms-1" title="Usuario dado de baja temporalmente: no puede entrar al panel"><i class="bi bi-lock-fill"></i> BAJA</span>
                    </td>
                    <td class="text-dark fw-bold text-uppercase col-fija col-nombre">{{ a.nombre }}</td>
                    <td class="text-center">
                      <div class="d-flex align-items-center justify-content-center gap-1">
                        <span class="status-dot" :class="a.es_activo == 1 ? 'bg-success' : 'bg-danger'"></span>
                        <span class="small text-dark fw-bold">{{ a.es_activo == 1 ? 'SI' : 'NO' }}</span>
                      </div>
                    </td>
                    <td class="text-center text-dark fw-bold">{{ obtenerNombreRol(a.rol) }}</td>
                    <td class="text-center">
                      <div class="d-flex align-items-center justify-content-center gap-1">
                        <span class="status-dot" :class="a.apto_medico == 1 ? 'bg-success' : 'bg-danger'"></span>
                        <span class="small text-dark fw-bold">{{ a.apto_medico == 1 ? 'SI' : 'NO' }}</span>
                      </div>
                    </td>
                    <td class="text-center text-dark">{{ a.grupo }}</td>
                    <td class="text-center text-dark">{{ a.subgrupo }}</td>
                    <td class="text-center text-dark">{{ a.dni }}</td>
                    <td class="text-center">
                      <i v-if="generoIconos[a.genero]" :class="['bi', generoIconos[a.genero].icono]" :style="{ color: generoIconos[a.genero].color }" :title="generoIconos[a.genero].label"></i>
                      <span v-else class="text-muted">-</span>
                    </td>
                    <td class="text-dark">{{ a.fecha_ingreso ? mostrarFechaArg(a.fecha_ingreso) : '' }}</td>
                    <td class="text-dark">{{ a.email }}</td>
                    <td class="text-dark">{{ a.direccion }}</td>
                    <td class="text-dark">{{ a.nombre_provincia }}</td>
                    <td class="text-dark">{{ a.nombre_localidad }}</td>
                    <td class="text-dark">{{ a.zona }}</td>
                    <td class="text-dark">{{ a.celular }}</td>
                    <td class="text-dark">{{ a.fecha_nacimiento ? mostrarFechaArg(a.fecha_nacimiento) : '' }}</td>
                    <td class="text-dark">{{ a.telefonocontacto }}</td>
                    <td class="text-dark">{{ a.parentescocontacto }}</td>
                    <td class="text-dark">{{ a.movilidad }}</td>
                    <td class="text-center text-dark">{{ a.disponibilidad_sabado }}</td>
                    <td class="text-dark">{{ a.disponibilidad_sabado_desde }}</td>
                    <td class="text-dark">{{ a.disponibilidad_sabado_hasta }}</td>
                    <td class="text-center text-dark">{{ a.disponibilidad_domingo }}</td>
                    <td class="text-dark">{{ a.disponibilidad_domingo_desde }}</td>
                    <td class="text-dark">{{ a.disponibilidad_domingo_hasta }}</td>
                    <td class="text-center text-dark">{{ a.juega_handball }}</td>
                    <td class="text-dark">{{ a.donde_juega }}</td>
                    <td class="text-dark">{{ a.categoria_handball }}</td>
                    <td class="text-center text-dark">{{ a.tiene_familiares }}</td>
                    <td class="text-dark">
                      <span class="d-inline-block text-truncate" style="max-width: 260px; cursor: help;" :title="a.familiares_texto">{{ a.familiares_texto }}</span>
                    </td>
                    <td class="text-center text-dark">{{ a.ex_jugador }}</td>
                    <td class="text-dark">{{ a.club_ex_jugador }}</td>
                    <td class="text-center text-dark">{{ a.identifica_club }}</td>
                    <td class="text-dark">
                      <span class="d-inline-block text-truncate" style="max-width: 260px; cursor: help;" :title="a.clubes_identifica_texto">{{ a.clubes_identifica_texto }}</span>
                    </td>
                    <td class="text-dark">
                        <span
                          class="d-inline-block text-truncate"
                          style="max-width: 180px; cursor: help;"
                          :title="a.observaciones"
                        >
                          {{ a.observaciones }}
                        </span>
                      </td>
                  </tr>
                </tbody>
              </table>
            </div>

            <!-- CARDS (Solo Celular) -->
            <div class="d-md-none p-3 bg-light">
              <div v-for="a in arbitrosPaginados" :key="'mob-'+a.id" class="card shadow-sm mb-3 border-light-subtle rounded-3" :class="{ 'bg-danger-subtle': a.es_activo == 0 }">

                <div class="card-header bg-white border-bottom-0 pb-1 px-3 pt-3 d-flex justify-content-between align-items-start rounded-top-3">
                  <div class="text-dark fw-bold text-uppercase d-flex align-items-center gap-2 texto-105">
                    <span class="status-dot" :class="a.es_activo == 1 ? 'bg-success' : 'bg-danger'"></span>
                    {{ a.apellido }}, {{ a.nombre }}
                    <span v-if="a.baja_temporal_desde" class="badge text-bg-danger" title="Usuario dado de baja temporalmente: no puede entrar al panel"><i class="bi bi-lock-fill"></i> BAJA</span>
                  </div>
                  <div class="small text-muted fw-bold font-monospace">#{{ a.id }}</div>
                </div>

                <div class="card-body pt-0 px-3 pb-3">
                  <div class="d-flex justify-content-between text-dark mb-2 border-bottom border-secondary-subtle pb-2">
                    <span class="small"><strong>Rol:</strong> {{ obtenerNombreRol(a.rol) }}</span>
                    <span class="small"><strong>Grupo:</strong> {{ a.grupo || '-' }}<template v-if="a.subgrupo">/{{ a.subgrupo }}</template></span>
                  </div>

                  <div class="bg-light p-2 rounded border small mb-3 border-light-subtle">
                    <p class="m-0 text-dark"><strong>Apto:</strong> <span :class="a.apto_medico ? 'text-success fw-bold' : 'text-danger fw-bold'">{{ a.apto_medico ? 'SÍ' : 'NO' }}</span></p>
                    <p v-if="a.celular" class="m-0 text-dark mt-1"><strong>Celular:</strong> {{ a.celular }}</p>
                    <p v-if="a.email" class="m-0 text-dark mt-1 text-truncate"><strong>Email:</strong> {{ a.email }}</p>
                    <p v-if="a.zona" class="m-0 text-dark mt-1"><strong>Zona:</strong> {{ a.zona }}</p>
                  </div>

                  <div class="d-flex gap-2">
                    <button @click="editarArbitro(a)" class="btn btn-sm btn-outline-secondary flex-grow-1 shadow-sm d-flex justify-content-center align-items-center gap-1 fw-bold">
                      <i class="bi bi-pencil texto-16px"></i> EDITAR
                    </button>
                    <button type="button" aria-label="Ver historial del árbitro" title="Ver historial del árbitro" @click="verHistorialArbitro(a)" class="btn btn-sm btn-outline-warning shadow-sm px-3 d-flex justify-content-center align-items-center">
                      <i class="bi bi-search texto-18px"></i>
                    </button>
                  </div>
                </div>
              </div>

              <EstadoVacio v-if="arbitrosPaginados.length === 0" icono="bi-search" titulo="No se encontraron registros" />
            </div>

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
        <button @click="mostrarModalExcel = false" class="btn btn-light rounded-pill px-4 fw-bold border w-100 mb-2 mb-sm-0">CANCELAR</button>
        <button @click="ejecutarDescargaExcel" class="btn btn-success rounded-pill px-4 fw-bold shadow-sm w-100">DESCARGAR EXCEL</button>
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
              GENERAR CONTRASEÑA (DNI)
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
              <option value="FT">FT</option><option value="NO">NO</option><option value="OTROS">OTROS</option>
            </select>
          </div>
          <div class="col-md-2"><label class="small fw-bold text-dark mb-1">Sáb. Desde</label><input aria-label="Sáb. Desde" type="time" v-model="formModal.disponibilidad_sabado_desde" class="form-control shadow-none border-secondary-subtle"></div>
          <div class="col-md-2"><label class="small fw-bold text-dark mb-1">Sáb. Hasta</label><input aria-label="Sáb. Hasta" type="time" v-model="formModal.disponibilidad_sabado_hasta" class="form-control shadow-none border-secondary-subtle"></div>
          <div class="col-md-2">
            <label class="small fw-bold text-dark mb-1">Dom. Disp.</label>
            <select aria-label="Dom. Disp." v-model="formModal.disponibilidad_domingo" class="form-select shadow-none border-secondary-subtle">
              <option value="FT">FT</option><option value="NO">NO</option><option value="OTROS">OTROS</option>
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
                  <i v-else class="bi bi-unlock-fill me-1"></i>REACTIVAR USUARIO
                </button>
              </div>
              <template v-else-if="!pidiendoBaja">
                <div class="d-flex flex-column flex-md-row align-items-md-center gap-2 gap-md-3">
                  <small class="text-muted flex-grow-1">Puede entrar a su usuario. La baja temporal le corta el acceso (aunque tenga la sesión abierta) hasta que lo reactiven. No es lo mismo que Inactivo.</small>
                  <button type="button" @click="pedirBaja" class="btn btn-outline-danger fw-bold flex-shrink-0">
                    <i class="bi bi-lock-fill me-1"></i>DAR DE BAJA TEMPORALMENTE
                  </button>
                </div>
              </template>
              <div v-else ref="cajaBaja" class="border border-danger-subtle rounded-3 p-3">
                <label for="motivo-baja" class="small fw-bold text-dark mb-1">Motivo (opcional)</label>
                <textarea id="motivo-baja" v-model="motivoBaja" maxlength="255" rows="2" class="form-control shadow-none border-secondary-subtle mb-2" placeholder="Ej.: falta de pago, sanción, pedido personal…"></textarea>
                <small class="text-muted d-block mb-2">No se le avisa al árbitro. Se aplica en el momento, sin tocar Guardar cambios.</small>
                <div class="d-flex flex-column flex-sm-row gap-2 justify-content-end">
                  <button type="button" @click="pidiendoBaja = false; motivoBaja = ''" :disabled="cambiandoBaja" class="btn btn-light border fw-bold">NO DAR DE BAJA</button>
                  <button type="button" @click="cambiarBajaTemporal(true)" :disabled="cambiandoBaja" class="btn btn-danger fw-bold">
                    <span v-if="cambiandoBaja" class="spinner-border spinner-border-sm me-1"></span>
                    CONFIRMAR BAJA
                  </button>
                </div>
              </div>
            </div>
          </template>

        </div>
      </form>

      <template #footer="{ cerrar }">
        <button @click="cerrar" class="btn btn-light rounded-pill px-4 fw-bold border w-100 mb-2 mb-md-0">CANCELAR</button>
        <button type="submit" form="formArbitro" class="btn btn-danger rounded-pill px-4 fw-bold shadow-sm w-100" :disabled="cargando">
          <span v-if="cargando" class="spinner-border spinner-border-sm me-1"></span>
          {{ modoModal === 'editar' ? 'GUARDAR CAMBIOS' : 'CREAR ÁRBITRO' }}
        </button>
      </template>
    </ModalBase>

    <!-- 3. Modal Solicitudes de Cambios -->
    <ModalBase :show="mostrarModalSolicitudes" @close="mostrarModalSolicitudes = false" icono="history" colorIcono="bg-danger-subtle text-danger" maxWidth="800px">
      <template #header>
        <div class="text-center">
          <span class="fw-bold fs-5">Solicitudes de Cambios</span>
        </div>
      </template>

      <PestanasSeccion
        v-model="tabActivo"
        llenar
        class="mb-4"
        :pestanas="[{ clave: 'enviado', etiqueta: 'Pendientes', cantidad: solicitudesPendientes.length || null }, { clave: 'aprobado', etiqueta: 'Aprobadas' }, { clave: 'rechazado', etiqueta: 'Rechazadas' }]"
      />

      <div v-if="cargandoSolicitudes" class="text-center py-5">
        <span class="spinner-border text-danger"></span>
        <p class="text-muted mt-2 small fw-bold">Cargando solicitudes...</p>
      </div>

      <div v-else-if="solicitudesMostradas.length === 0" class="text-center py-5 text-muted bg-white rounded shadow-sm border border-light-subtle">
        <i :class="['bi mb-2 d-block mx-auto', tabActivo === 'enviado' ? 'bi-inbox' : (tabActivo === 'aprobado' ? 'bi-check-circle' : 'bi-x-circle')]" style="font-size: 48px; color: #cbd5e1;"></i>
        <p class="mb-0 fw-bold">No hay solicitudes {{ tabActivo === 'enviado' ? 'pendientes' : tabActivo + 's' }}.</p>
      </div>

      <div v-else v-for="sol in solicitudesMostradas" :key="sol.id"
           class="shadow-sm mb-3 bg-white p-3 rounded-3 border"
           :class="{'border-success-subtle': sol.estado === 'aprobado', 'border-danger-subtle': sol.estado === 'rechazado'}">

        <div class="d-flex flex-column flex-md-row justify-content-between align-items-md-center gap-3">
          <div style="flex: 1 1 0%; min-width: 0;">
            <div class="text-xs fw-bold text-muted mb-1">{{ sol.fecha }}</div>
            <strong class="d-block text-dark mb-1 fs-6 text-uppercase">{{ sol.arbitro_nombre }}</strong>
            <p class="m-0 small text-secondary bg-light p-2 rounded border border-light-subtle texto-pre-line" style="line-height: 1.4; text-align: justify; word-break: break-word;">
              {{ sol.mensaje }}
            </p>
            <p v-if="sol.estado === 'rechazado' && sol.motivo_rechazo" class="m-0 mt-2 small text-danger-emphasis bg-danger-subtle p-2 rounded texto-pre-line" style="word-break: break-word;">
              <strong>Motivo del rechazo:</strong> {{ sol.motivo_rechazo }}
            </p>
          </div>

          <div v-if="solicitudEnRechazo !== sol.id" class="d-flex flex-column align-items-start align-items-md-end gap-2" style="flex: 0 0 auto;">
            <span class="estado-pill align-self-start align-self-md-end"
                  :class="claseEstadoSolicitud(sol.estado)">
              {{ sol.estado ? sol.estado.toUpperCase() : 'ENVIADO' }}
            </span>

            <div class="d-flex flex-wrap flex-md-nowrap gap-2 mt-2 w-100 justify-content-start justify-content-md-end" v-if="sol.estado === 'enviado'">
              <button @click="abrirEdicionDesdeSolicitud(sol)" class="btn btn-sm btn-outline-secondary d-flex align-items-center justify-content-center gap-1 fw-bold flex-fill" title="Abrir legajo para editar">
                <i class="bi bi-pencil texto-16px"></i> LEGAJO
              </button>
              <button @click="abrirRechazoSolicitud(sol)" class="btn btn-sm btn-danger rounded-pill fw-bold flex-fill">RECHAZAR</button>
              <button @click="aprobarSolicitud(sol)" class="btn btn-sm btn-success fw-bold flex-fill">APROBAR</button>
            </div>
          </div>
        </div>

        <div v-if="solicitudEnRechazo === sol.id" class="mt-3 pt-3 border-top text-start">
          <label :for="'motivo-rechazo-' + sol.id" class="small fw-bold text-dark mb-1">Motivo del rechazo *</label>
          <textarea :id="'motivo-rechazo-' + sol.id" v-model="motivoRechazoSolicitud" class="form-control shadow-none border-secondary-subtle" rows="3" placeholder="Ej: El DNI no coincide con la documentación presentada..."></textarea>
          <small class="text-muted d-block mt-1">El árbitro lo va a ver en su panel y le llega por aviso y email.</small>
          <div class="d-flex gap-2 mt-2 justify-content-end">
            <button type="button" @click="cancelarRechazoSolicitud" class="btn btn-sm btn-light border rounded-pill px-3 fw-bold" :disabled="rechazandoSolicitud">CANCELAR</button>
            <button type="button" @click="rechazarSolicitud(sol)" class="btn btn-sm btn-danger rounded-pill px-3 fw-bold" :disabled="motivoRechazoSolicitud.trim().length < 5 || rechazandoSolicitud">
              <span v-if="rechazandoSolicitud" class="spinner-border spinner-border-sm me-1"></span>
              CONFIRMAR RECHAZO
            </button>
          </div>
        </div>
      </div>
    </ModalBase>

    <!-- 4. Modal Historial Árbitro -->
    <ModalBase :show="mostrarModalHistorialArbitro" @close="mostrarModalHistorialArbitro = false" icono="manage_search" colorIcono="bg-warning-subtle text-warning-emphasis" maxWidth="850px">
      <template #header>
        <div class="text-center">
          <div class="fw-bold fs-5">Historial de {{ arbitroSeleccionado.apellido }}, {{ arbitroSeleccionado.nombre }}</div>
          <span v-if="!cargandoHistorialArbitro" class="badge bg-dark rounded-pill fs-6 mt-1" title="Total de solicitudes">{{ historialArbitro.length }}</span>
        </div>
      </template>

      <div v-if="cargandoHistorialArbitro" class="text-center py-5">
        <span class="spinner-border text-warning"></span>
        <p class="text-muted mt-2 small fw-bold">Cargando historial...</p>
      </div>

      <EstadoVacio v-else-if="historialArbitro.length === 0" icono="bi-clock-history" titulo="Este árbitro nunca solicitó cambios" />

      <div v-else>
        <!-- Tabla (Escritorio) -->
        <div class="table-responsive d-none d-md-block bg-white rounded shadow-sm border border-light-subtle">
          <table class="table table-sm table-hover align-middle m-0 texto-075 tabla-layout-fijo" style="width: 100%;">
            <thead class="table-light">
              <tr>
                <th class="py-2 ps-3 fw-bold text-uppercase text-muted texto-075" style="width: 120px;">Fecha</th>
                <th class="py-2 fw-bold text-uppercase text-muted texto-075" style="width: 140px;">Tipo</th>
                <th class="py-2 fw-bold text-uppercase text-muted texto-075">Mensaje</th>
                <th class="text-center py-2 pe-3 fw-bold text-uppercase text-muted texto-075" style="width: 100px;">Estado</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="h in historialArbitro" :key="h.id">
                <td class="text-muted fw-bold ps-3 py-3">{{ h.fecha }}</td>
                <td class="text-uppercase text-dark py-3 texto-075">{{ h.tipo_solicitud || 'general' }}</td>
                <td class="text-dark py-3" style="word-wrap: break-word;">
                  <div class="texto-preformateado">{{ h.mensaje }}</div>
                  <div v-if="h.estado === 'rechazado' && h.motivo_rechazo" class="text-danger-emphasis mt-1 texto-pre-line"><strong>Motivo del rechazo:</strong> {{ h.motivo_rechazo }}</div>
                </td>
                <td class="text-center pe-3 py-3">
                  <span class="estado-pill" :class="claseEstadoSolicitud(h.estado)">
                    {{ h.estado ? h.estado.toUpperCase() : 'ENVIADO' }}
                  </span>
                </td>
              </tr>
            </tbody>
          </table>
        </div>

        <!-- Tarjetas (Móvil) -->
        <div class="d-md-none d-flex flex-column gap-2">
          <div v-for="h in historialArbitro" :key="'mob-hist-'+h.id" class="border border-light-subtle rounded p-3 shadow-sm bg-white">
            <div class="d-flex justify-content-between align-items-start mb-2 border-bottom border-secondary-subtle pb-2">
              <div>
                <span class="d-block fw-bold text-dark texto-075">{{ h.fecha }}</span>
                <span class="text-uppercase text-muted fw-bold texto-075">TIPO: {{ h.tipo_solicitud || 'GENERAL' }}</span>
              </div>
              <span class="estado-pill" :class="claseEstadoSolicitud(h.estado)">
                {{ h.estado ? h.estado.toUpperCase() : 'ENVIADO' }}
              </span>
            </div>
            <div class="text-dark mt-2 bg-light p-2 rounded border border-light-subtle texto-085 texto-preformateado" style="word-wrap: break-word;">
              {{ h.mensaje }}
            </div>
            <div v-if="h.estado === 'rechazado' && h.motivo_rechazo" class="text-danger-emphasis bg-danger-subtle mt-2 p-2 rounded texto-085 texto-pre-line" style="word-wrap: break-word;">
              <strong>Motivo del rechazo:</strong> {{ h.motivo_rechazo }}
            </div>
          </div>
        </div>
      </div>
    </ModalBase>

  </div>
</template>


<script setup>
import EstadoCargando from '@/components/comunes/EstadoCargando.vue'
import EstadoVacio from '@/components/comunes/EstadoVacio.vue'
import BotonHerramienta from '@/components/comunes/BotonHerramienta.vue'
import { ref, onMounted, computed, reactive, inject, watch, nextTick } from 'vue'
import PestanasSeccion from '@/components/comunes/PestanasSeccion.vue'
import BarraPaginacion from '@/components/comunes/BarraPaginacion.vue'
import { usePaginacion } from '@/composables/usePaginacion'
import { fechaArg } from '@/utils/fechas'
import { usePermisos } from '@/composables/usePermisos'
import { FOTO_SIN_FOTO, FOTO_SIN_FOTO_ROJA } from '@/utils/fotoPorDefecto'
import { normalizarTexto } from '@/utils/texto'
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

const filtros = reactive({
  rol: '',
  es_activo: '',
  grupo: '',
  apto_medico: '',
  subgrupo: '',
})

// Campos de texto por los que se filtra (se normalizan una sola vez al cargar).
// Los especiales (rol, es_activo, apto_medico) se tratan aparte.
const CAMPOS_TEXTO_FILTRO = [
  'apellido', 'nombre', 'dni', 'email', 'celular', 'direccion', 'zona',
  'localidad', 'provincia', 'movilidad', 'fecha_nacimiento', 'fecha_ingreso', 'genero',
  'telefonocontacto', 'parentescocontacto', 'donde_juega', 'categoria_handball',
  'observaciones', 'juega_handball', 'grupo', 'subgrupo',
  'tiene_familiares', 'familiares_texto',
  'ex_jugador', 'club_ex_jugador', 'identifica_club', 'clubes_identifica_texto',
  'disponibilidad_sabado', 'disponibilidad_sabado_desde', 'disponibilidad_sabado_hasta',
  'disponibilidad_domingo', 'disponibilidad_domingo_desde', 'disponibilidad_domingo_hasta',
]

// Copia "retrasada" de los filtros: el input escribe en `filtros` (instantáneo)
// y este objeto se actualiza con un pequeño delay para no recalcular en cada tecla.
const filtrosDebounced = reactive({})
let debounceTimer = null

// Colador reutilizable para ordenar (mucho más rápido que localeCompare por fila)
const collator = new Intl.Collator('es', { sensitivity: 'base' })

const cargando = ref(false)
const provincias = ref([])
const localidades = ref([])
const paginaActual = ref(1)
const registrosPorPagina = 8
const grupos = ref([])

const mostrarModal = ref(false)
const modoModal = ref('nuevo')
const movilidadArray = ref([])
const cargasPendientesModal = ref(0)

const mensajeSolicitudActiva = ref('')

const mostrarFiltrosMobile = ref(false)

const solicitudes = ref([])
const mostrarModalSolicitudes = ref(false)
const cargandoSolicitudes = ref(false)
const solicitudEnRechazo = ref(null)
const motivoRechazoSolicitud = ref('')
const rechazandoSolicitud = ref(false)

const tabActivo = ref('enviado')

const mostrarModalHistorialArbitro = ref(false)
const historialArbitro = ref([])
const arbitroSeleccionado = ref({})
const cargandoHistorialArbitro = ref(false)

const edicionAbierta = ref(false)

const generoIconos = {
  masculino: { icono: 'bi-gender-male', color: '#0d6efd', label: 'Masculino' },
  femenino: { icono: 'bi-gender-female', color: '#d63384', label: 'Femenino' },
  x: { icono: 'bi-gender-trans', color: '#6f42c1', label: 'X' },
  otro: { icono: 'bi-gender-ambiguous', color: '#6c757d', label: 'Otro' },
}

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

const solicitudesPendientes = computed(() =>
  solicitudes.value.filter(s => s.estado === 'enviado')
)

const solicitudesMostradas = computed(() => {
  return solicitudes.value
    .filter(s => s.estado === tabActivo.value)
    .slice(0, 50) // a futuro si queremos lo cambiamos, depende de flor y flor
})

const cargarSolicitudes = async () => {
  cargandoSolicitudes.value = true
  try {
    const res = await api.get({ entity: 'datos_personales', action: 'getTodasLasSolicitudes' })
    if (res.payload) {
      solicitudes.value = res.payload
    }
  } catch (error) {
    console.error('Error cargando solicitudes', error)
  } finally {
    cargandoSolicitudes.value = false
  }
}

const abrirModalSolicitudes = () => {
  cargarSolicitudes()
  tabActivo.value = 'enviado'
  cancelarRechazoSolicitud()
  mostrarModalSolicitudes.value = true
}

const aprobarSolicitud = async (solicitud) => {
  try {
    const res = await api.post({
      entity: 'datos_personales',
      action: 'cambiarEstadoSolicitud',
      payload: { id_historial: solicitud.id, nuevo_estado: 'aprobado' }
    })

    if (res.ok || res.success) {
      mostrarModalSolicitudes.value = false

      mostrarToastExito('Se aprobó la solicitud de cambios.')
      solicitud.estado = 'aprobado'
    } else {
      notificar({ titulo: 'Error', mensaje: 'No se pudo aprobar.', tipo: 'danger' })
    }
  } catch {
    notificar({ titulo: 'Error', mensaje: 'Fallo de conexión.', tipo: 'danger' })
  }
}

const abrirRechazoSolicitud = (solicitud) => {
  solicitudEnRechazo.value = solicitud.id
  motivoRechazoSolicitud.value = ''
}

const cancelarRechazoSolicitud = () => {
  solicitudEnRechazo.value = null
  motivoRechazoSolicitud.value = ''
}

const rechazarSolicitud = async (solicitud) => {
  const motivo = motivoRechazoSolicitud.value.trim()
  if (motivo.length < 5) {
    notificar({ titulo: 'Falta el motivo', mensaje: 'Escribí el motivo del rechazo (mínimo 5 caracteres).', tipo: 'warning' })
    return
  }
  rechazandoSolicitud.value = true
  try {
    const res = await api.post({
      entity: 'datos_personales',
      action: 'cambiarEstadoSolicitud',
      payload: { id_historial: solicitud.id, nuevo_estado: 'rechazado', motivo }
    })

    if (res.ok || res.success) {
      solicitud.estado = 'rechazado'
      solicitud.motivo_rechazo = motivo
      cancelarRechazoSolicitud()
      mostrarModalSolicitudes.value = false
      mostrarToastExito('Se rechazó la solicitud y se le avisó al árbitro con el motivo.')
    } else {
      notificar({ titulo: 'Error', mensaje: res.message || 'No se pudo rechazar.', tipo: 'danger' })
    }
  } catch {
    notificar({ titulo: 'Error', mensaje: 'Fallo de conexión.', tipo: 'danger' })
  } finally {
    rechazandoSolicitud.value = false
  }
}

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

const verHistorialArbitro = async (arbitro) => {
  arbitroSeleccionado.value = arbitro
  mostrarModalHistorialArbitro.value = true
  cargandoHistorialArbitro.value = true
  historialArbitro.value = []

  try {
    const res = await api.get({
      entity: 'datos_personales',
      action: 'obtenerHistorialAdmin',
      payload: { id_arbitro: arbitro.id }
    })
    if (res.payload) {
      historialArbitro.value = res.payload
    }
  } catch{
    notificar({ titulo: 'Error', mensaje: 'No se pudo cargar el historial', tipo: 'danger' })
  } finally {
    cargandoHistorialArbitro.value = false
  }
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

  actualizado._buscar = {}
  for (const key of CAMPOS_TEXTO_FILTRO) {
    actualizado._buscar[key] = normalizarTexto(actualizado[key])
  }

  arbitros.value[idx] = actualizado
}

const obtenerNombreRol = (bitRol) => {
  const roles = { 0: 'Ninguno', 1: 'Árbitro', 2: 'Observador', 4: 'Coordinador' }
  return roles[bitRol] || 'Desconocido'
}

const limpiarFiltros = () => {
  Object.keys(filtros).forEach(key => (filtros[key] = ''))
  // Sincronizamos la copia debounced al instante para que la limpieza sea inmediata
  clearTimeout(debounceTimer)
  Object.assign(filtrosDebounced, filtros)
  paginaActual.value = 1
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
      if (col.id === 'rol') valor = obtenerNombreRol(a.rol)
      else if (col.id === 'es_activo') valor = valor == 1 ? 'SI' : 'NO'
      else if (col.id === 'apto_medico') valor = valor ? 'SI' : 'NO'
      else if (col.id === 'fecha_nacimiento') valor = mostrarFechaArg(valor)
      else if (col.id === 'fecha_ingreso') valor = mostrarFechaArg(valor)
      else if (col.id === 'genero') valor = generoIconos[valor]?.label || ''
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
    fila._buscar = { ...fila._buscar }
    for (const key of ['ex_jugador', 'club_ex_jugador', 'identifica_club', 'clubes_identifica_texto']) fila._buscar[key] = normalizarTexto(fila[key])
    arbitros.value[idx] = fila
  } catch (e) {
    console.error('refrescarVinculosFila:', e)
  }
}

const cargarDatos = async () => {
  cargandoTabla.value = true
  try {
    const [{ payload }, resFamiliares, resVinculos] = await Promise.all([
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
    if (payload) {
      arbitros.value = payload.map(a => {
        const familiares = familiaresPorArbitro[a.id] || []
        const base = {
          ...a,
          apto_medico: a.apto_medico == 1,
          rol: a.rol !== null ? parseInt(a.rol, 10) : 0,
          tiene_familiares: familiares.length ? 'SI' : 'NO',
          familiares_texto: textoFamiliares(familiares),
          ...columnasVinculos(vinculosPorArbitro[a.id]),
        }
        // Pre-normalizamos una sola vez los campos de texto buscables.
        // Así el filtrado no tiene que normalizar en cada tecla.
        base._buscar = {}
        for (const key of CAMPOS_TEXTO_FILTRO) {
          base._buscar[key] = normalizarTexto(base[key])
        }
        return base
      })
    }
  } catch (err) {
    console.error('Error al cargar:', err)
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

const arbitrosFiltrados = computed(() => {
  // Armamos una sola vez la lista de filtros activos (los que tienen valor),
  // ya normalizados. Evita recorrer 28 claves vacías por cada árbitro.
  const activos = []
  for (const key in filtrosDebounced) {
    const val = filtrosDebounced[key]
    if (val === '' || val === null || val === undefined) continue
    if (key === 'rol' || key === 'es_activo' || key === 'apto_medico') {
      activos.push({ key, val })
    } else {
      activos.push({ key, val: normalizarTexto(val) })
    }
  }

  const filtrados = activos.length === 0
    ? arbitros.value.slice()
    : arbitros.value.filter(a => {
        for (const { key, val } of activos) {
          if (key === 'rol') { if (a.rol != val) return false; continue }
          if (key === 'es_activo') {
            if (val === 'BAJA') { if (!a.baja_temporal_desde) return false; continue }
            if ((val === 'SI') !== (a.es_activo == 1)) return false
            continue
          }
          if (key === 'apto_medico') { if ((val === 'SI') !== !!a.apto_medico) return false; continue }
          // Grupo y subgrupo salen de un select: comparacion exacta para que
          // "1" no matchee "10" ni "A" matchee dentro de otro texto.
          if (key === 'grupo' || key === 'subgrupo' || key === 'tiene_familiares' || key === 'ex_jugador' || key === 'identifica_club') {
            const campoExacto = a._buscar ? a._buscar[key] : normalizarTexto(a[key])
            if (campoExacto !== val) return false
            continue
          }
          // Texto: usamos el valor pre-normalizado guardado en _buscar
          const campo = a._buscar ? a._buscar[key] : normalizarTexto(a[key])
          if (!campo || !campo.includes(val)) return false
        }
        return true
      })

  return filtrados.sort((a, b) => {
    const c1 = collator.compare(a.apellido || '', b.apellido || '')
    if (c1 !== 0) return c1
    return collator.compare(a.nombre || '', b.nombre || '')
  })
})

const { totalPaginas, paginados: arbitrosPaginados } = usePaginacion(arbitrosFiltrados, registrosPorPagina, paginaActual)
const totalFiltrados = computed(() => arbitrosFiltrados.value.length)

watch([() => filtros.provincia, localidadesFiltradas], () => {
  if (!filtros.localidad) return
  const existe = localidadesFiltradas.value.some(l => String(l.id) === String(filtros.localidad))
  if (!existe) filtros.localidad = ''
})
watch(filtros, () => {
  // Actualizamos la copia debounced con un pequeño retraso.
  // El input se ve instantáneo; el filtrado pesado corre una sola vez al frenar de tipear.
  clearTimeout(debounceTimer)
  debounceTimer = setTimeout(() => {
    Object.assign(filtrosDebounced, filtros)
    paginaActual.value = 1
  }, 200)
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
  cargarSolicitudes()
  cargarEstadoEdicion()
})

// Color del estado de una solicitud de cambios (sin estado = enviada, pendiente de revisión)
const claseEstadoSolicitud = (estado) => (estado ? 'estado-' + estado : 'estado-enviado')
</script>

<style scoped>
/* Filtros de Provincia y Localidad: que se lea "Todas" (antes se cortaba en "Toc") */
.filtro-select-ancho { min-width: 130px; }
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
/* Fondo especial para filas con bg-danger-subtle */
.tabla-fija tbody tr.bg-danger-subtle .col-fija {
  background-color: var(--o-rojo-fondo, #f8d7da);
}
.col-acciones {
  left: 60px;
  min-width: 100px;
}

.col-apellido {
  left: 160px;
  min-width: 150px;
}

.col-nombre {
  left: 310px;
  min-width: 150px;
}

/* Sombra sutil en el borde derecho de la última columna fija */
.col-nombre::after {
  content: '';
  position: absolute;
  top: 0;
  right: 0;
  bottom: 0;
  width: 1px;
  background: linear-gradient(to right, rgba(0, 0, 0, 0.1), transparent);
}
</style>
