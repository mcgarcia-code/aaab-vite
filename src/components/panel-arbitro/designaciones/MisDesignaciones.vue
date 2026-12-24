<template>
  <div class="container-fluid px-2 px-md-3 py-0 animate__animated animate__fadeIn">

    <div class="card shadow border-0 overflow-hidden mx-auto mb-4 w-100 radio-15">

      <!-- ================= HEADER ================= -->
      <div class="card-header bg-white p-0 border-bottom">
        <div class="d-flex flex-wrap align-items-center justify-content-between gap-2 px-3 py-2">
          <p class="seccion-descripcion my-1">Partidos, horarios y canchas</p>
          <div class="d-flex flex-wrap align-items-center gap-2">
            <BotonHerramienta tipo="actualizar" :cargando="cargando" @click="cargarMisDesignaciones" />
            <button type="button" class="btn btn-sm btn-outline-dark fw-bold rounded-pill px-3 d-inline-flex align-items-center gap-1 boton-calendario" @click="abrirCalendario">
              <i class="bi bi-calendar-plus"></i> Agregar a mi calendario
            </button>
          </div>
        </div>

        <div
          v-if="infoTorneo && vistaActiva === 'proximas'"
          class="d-flex flex-wrap align-items-center gap-2 px-3 py-2 bg-danger bg-opacity-10 border-top"
        >
          <span class="d-inline-flex align-items-center gap-2 text-danger fw-bold small min-w-0">
            <i class="bi bi-trophy-fill flex-shrink-0"></i>
            <span class="text-break">{{ infoTorneo.torneo }}</span>
          </span>
          <span class="d-inline-flex align-items-center gap-1 text-muted small ms-md-auto">
            <i class="bi bi-calendar-event flex-shrink-0"></i>
            {{ infoTorneo.fecha_torneo }}
          </span>
        </div>
      </div>

      <!-- ================= BODY ================= -->
      <div class="card-body p-2 p-sm-3 p-md-4">

        <EstadoCargando v-if="cargando" texto="Cargando tus designaciones" />

        <template v-else>

          <!-- TABS: cada botón ocupa 50% en móvil, auto en desktop -->
          <PestanasSeccion
            v-model="vistaActiva"
            llenar
            class="mb-4"
            :pestanas="[{ clave: 'proximas', etiqueta: 'Próximas', icono: 'bi-calendar-plus', cantidad: proximas.length }, { clave: 'anteriores', etiqueta: 'Anteriores', icono: 'bi-clock-history', cantidad: anteriores.length }]"
          />

          <!-- ================= PROXIMAS ================= -->
          <div v-if="vistaActiva === 'proximas'">
            <EstadoVacio v-if="proximas.length === 0" :error="errorCarga" @reintentar="cargarMisDesignaciones" icono="bi-calendar-x"
                         titulo="No tenés designaciones próximas"
                         mensaje="Este fin de semana no fuiste designado." />

            <div v-else v-for="dia in diasProximas" :key="'prox-' + dia.fecha" class="mb-4">
              <div class="d-flex align-items-center gap-2 mb-3 flex-wrap">
                <span class="badge bg-danger rounded-pill px-3 py-2 shadow-sm text-wrap text-start">
                  <i class="bi bi-calendar-day me-1"></i> {{ etiquetaDia(dia.fecha) }}
                </span>
                <span class="text-muted small fw-bold">{{ cantidadDelDia(dia.partidos) }}</span>
              </div>

              <div class="timeline">
                <div v-for="p in dia.partidos" :key="p.id" class="timeline-item">
                  <div class="timeline-hora">
                    <span class="hora-burbuja">{{ formatearHora(p.horario) }}</span>
                  </div>
                  <TarjetaMini v-if="p.funcion === 'mini'" :mini="p" acciones :confirmando="confirmando === p.id" @confirmar="confirmar" @rechazar="abrirModalRechazo" />
                  <div v-else class="timeline-card shadow-sm" :class="{ 'card-rechazada': p.rechazada, 'card-suspendida': p.suspendido }">
                    <div class="d-flex justify-content-between align-items-start flex-wrap gap-1 mb-1">
                      <span class="fw-bold text-dark text-uppercase text-break">{{ p.local }} <span class="text-muted fw-normal">vs</span> {{ p.visitante }}</span>
                      <span class="badge bg-danger-subtle text-danger border border-danger-subtle text-wrap text-break text-start texto-065">{{ p.categoria_division }}</span>
                    </div>
                    <div v-if="p.suspendido" class="aviso-suspendido mb-2" role="status">
                      <i class="bi bi-slash-circle" aria-hidden="true"></i>
                      Partido suspendido: no tenés que presentarte. Si se reprograma, vas a recibir la nueva designación.
                    </div>
                    <div class="small text-muted d-flex align-items-center flex-wrap gap-1 mb-2">
                      <i class="bi bi-geo-alt flex-shrink-0 texto-15px"></i>
                      <span class="fw-bold text-dark text-break">{{ p.cancha }}</span>

                      <a v-if="linkMapaCancha(p)"
                        :href="linkMapaCancha(p)"
                        target="_blank"
                        rel="noopener noreferrer"
                        class="link-mapa-cancha"
                        title="Ver ubicación en Google Maps"
                      ><i class="bi bi-geo-alt-fill"></i> Ver Mapa</a>
                    </div>

                    <!-- FUNCION ARBITRO -->
                    <template v-if="p.funcion == 'arbitro'">
                      <div class="small d-flex align-items-start gap-1 text-dark">
                        <i class="bi bi-people text-danger flex-shrink-0 texto-15px"></i>
                        <span class="text-break"><strong>Pareja:</strong> {{ obtenerPareja(p) }}</span>
                      </div>
                      <div v-if="p.delegado" class="small d-flex align-items-start gap-1 text-dark mt-1">
                        <i class="bi bi-person text-danger flex-shrink-0 texto-15px"></i>
                        <span class="text-break"><strong>{{ p.delegado.includes(' / ') ? 'Delegados Técnicos:' : 'Delegado Técnico:' }}</strong> {{ p.delegado }}</span>
                      </div>
                    </template>

                    <!-- FUNCION DELEGADO / OBSERVADOR / PLANILLERO / CRONOMETRISTA -->
                    <template v-if="p.funcion != 'arbitro'">
                      <div class="small d-flex align-items-start gap-1 text-dark mb-1">
                        <i class="bi bi-person text-danger flex-shrink-0 texto-15px"></i>
                        <span class="text-break"><strong>Función:</strong> {{ etiquetaFuncion(p.funcion) }}</span>
                      </div>
                      <div class="small d-flex align-items-start gap-1 text-dark">
                        <i class="bi bi-people text-danger flex-shrink-0 texto-15px"></i>
                        <span class="text-break"><strong>Arbitros:</strong> {{ p.arbitro_1 }} - {{ p.arbitro_2 }}</span>
                      </div>
                    </template>

                    <!-- ACCION / ESTADO DE RECHAZO + INFORME -->
                    <div class="mt-2 pt-2 border-top">
                      <!-- CONFIRMACIÓN: si el partido cambia, hay que volver a confirmar -->
                      <div v-if="p.requiere_confirmacion && !p.rechazada && !p.suspendido" class="mb-2">
                        <span v-if="p.confirmado" class="estado-pill estado-verde d-inline-flex align-items-center gap-1">
                          <i class="bi bi-check-circle-fill"></i> Confirmada el {{ p.confirmado }}
                        </span>
                        <div v-else class="aviso-confirmar d-flex flex-wrap align-items-center gap-2">
                          <span class="small fw-bold text-dark flex-grow-1">
                            <i class="bi bi-hourglass-split text-warning me-1"></i>Confirmá que vas a este partido
                          </span>
                          <button
                            type="button"
                            class="btn btn-sm btn-success fw-bold d-inline-flex align-items-center gap-1 boton-confirmar"
                            :disabled="confirmando === p.id"
                            @click="confirmar(p)"
                          >
                            <span v-if="confirmando === p.id" class="spinner-border spinner-border-sm"></span>
                            <i v-else class="bi bi-check-lg"></i>
                            Confirmo
                          </button>
                        </div>
                      </div>

                      <div v-if="p.rechazada" class="mb-2">
                        <div class="d-flex align-items-center gap-2 flex-wrap mb-1">
                          <span class="estado-pill d-inline-flex align-items-center gap-1" :class="badgeEstadoRechazo(p.rechazo_estado)">
                            <i class="bi" :class="iconoEstadoRechazo(p.rechazo_estado)"></i>
                            {{ textoEstadoRechazo(p.rechazo_estado) }}
                          </span>
                          <span v-if="p.rechazo_motivo" class="small text-muted fw-bold text-break">
                            {{ etiquetaMotivo(p.rechazo_motivo) }}
                          </span>
                        </div>
                        <p class="small mb-0 text-break" :class="claseTextoEstadoRechazo(p.rechazo_estado)">
                          {{ mensajeEstadoRechazo(p.rechazo_estado) }}
                        </p>
                      </div>

                      <!-- Botones de acción: rechazar + informe en la misma línea -->
                      <div class="d-flex flex-wrap align-items-center gap-2">
                        <button
                          v-if="!p.rechazada && !p.suspendido && (p.funcion == 'arbitro' || p.funcion == 'delegado')"
                          @click="abrirModalRechazo(p)"
                          class="btn btn-sm btn-outline-danger fw-bold d-inline-flex align-items-center gap-1"
                        >
                          <i class="bi bi-slash-circle texto-15px"></i>
                          Rechazar designación
                        </button>

                        <!-- Cargar informe (árbitro o delegado técnico; se admiten varios) -->
                        <button
                          v-if="puedeInformar(p)"
                          @click="abrirModalInforme(p)"
                          class="btn btn-sm fw-bold d-inline-flex align-items-center gap-1 btn-informe"
                        >
                          <i class="bi bi-clipboard-plus"></i>
                          ¿Tu partido tuvo informe? Cargalo desde acá
                        </button>
                      </div>

                      <!-- Aviso de informes cargados -->
                      <p v-if="puedeInformar(p) && informesDe(p) > 0" class="small fw-bold text-danger mb-0 mt-2 d-flex align-items-center gap-1">
                        <i class="bi bi-clipboard-check"></i>
                        Este partido tiene {{ informesDe(p) }} {{ informesDe(p) === 1 ? 'informe' : 'informes' }}
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>

          <!-- ================= ANTERIORES ================= -->
          <div v-else class="anteriores">
            <EstadoVacio v-if="anteriores.length === 0" :error="errorCarga" @reintentar="cargarMisDesignaciones" icono="bi-clock-history"
                         titulo="Todavía no tenés designaciones anteriores" />

            <template v-else>

              <div class="d-flex align-items-center gap-2 mb-3 flex-wrap">
                <span class="small fw-bold text-muted text-uppercase">Filtrar por año:</span>
                <select aria-label="Filtrar por año" v-model="anioSeleccionado" class="form-select form-select-sm shadow-none w-auto fw-bold text-uppercase text-dark">
                  <option v-for="a in aniosDisponibles" :key="a" :value="a">{{ a }}</option>
                </select>
              </div>

              <div
                v-for="mes in mesesAnteriores"
                :key="mes.clave"
                class="card border shadow-sm mb-3 rounded-3 overflow-hidden"
              >
                <button
                  @click="toggleMes(mes.clave)"
                  class="acordeon-mes d-flex justify-content-between align-items-center w-100 px-3 py-2 gap-2"
                >
                  <span class="fw-bold text-dark d-flex align-items-center gap-2 text-truncate">
                    <i class="bi text-secondary flex-shrink-0" :class="mesesAbiertos.includes(mes.clave) ? 'bi-folder2-open' : 'bi-folder2'"></i>
                    <span class="text-truncate">{{ mes.etiqueta }}</span>
                  </span>
                  <span class="d-flex align-items-center gap-2 flex-shrink-0">
                    <span class="badge bg-secondary rounded-pill">{{ mes.cantidad }}</span>
                    <i class="bi text-muted" :class="mesesAbiertos.includes(mes.clave) ? 'bi-chevron-up' : 'bi-chevron-down'"></i>
                  </span>
                </button>

                <div v-show="mesesAbiertos.includes(mes.clave)" class="p-2 p-sm-3 bg-light border-top">
                  <div v-for="dia in mes.dias" :key="'ant-' + dia.fecha" class="card border shadow-sm mb-2 rounded-3 overflow-hidden">

                    <button
                      @click="toggleDia(mes.clave, dia.fecha)"
                      class="acordeon-mes d-flex justify-content-between align-items-center w-100 px-2 px-sm-3 py-2 gap-2"
                    >
                      <span class="d-flex align-items-center gap-2 flex-wrap min-w-0">
                        <span class="badge bg-dark rounded-pill px-3 py-2 text-wrap text-start">
                          <i class="bi bi-calendar-day me-1"></i> {{ etiquetaDia(dia.fecha) }}
                        </span>
                        <span v-if="dia.partidos[0] && dia.partidos[0].torneo" class="badge bg-secondary-subtle text-secondary border rounded-pill px-2 py-1 d-none d-md-inline text-truncate">
                          <i class="bi bi-trophy me-1"></i> {{ dia.partidos[0].torneo }}
                        </span>
                      </span>
                      <span class="d-flex align-items-center gap-2 flex-shrink-0">
                        <span class="badge bg-secondary rounded-pill">{{ dia.partidos.length }}</span>
                        <i class="bi text-muted" :class="diaAbierto(mes.clave, dia.fecha) ? 'bi-chevron-up' : 'bi-chevron-down'"></i>
                      </span>
                    </button>

                    <div v-show="diaAbierto(mes.clave, dia.fecha)" class="p-2 p-sm-3 border-top bg-white">
                      <div class="timeline">
                        <div v-for="p in dia.partidos" :key="p.id" class="timeline-item">
                          <div class="timeline-hora">
                            <span class="hora-burbuja">{{ formatearHora(p.horario) }}</span>
                          </div>
                          <TarjetaMini v-if="p.funcion === 'mini'" :mini="p" />
                          <div v-else class="timeline-card shadow-sm" :class="{ 'card-rechazada': p.rechazada, 'card-suspendida': p.suspendido }">
                            <div class="d-flex justify-content-between align-items-start flex-wrap gap-1 mb-1">
                              <span class="fw-bold text-dark text-uppercase text-break">{{ p.local }} <span class="text-muted fw-normal">vs</span> {{ p.visitante }}</span>
                              <span class="badge bg-secondary-subtle text-secondary border text-wrap text-break text-start texto-065">{{ p.categoria_division }}</span>
                            </div>
                            <div v-if="p.suspendido" class="aviso-suspendido mb-2" role="status">
                              <i class="bi bi-slash-circle" aria-hidden="true"></i>
                              Partido suspendido
                            </div>
                            <div class="small text-muted d-flex align-items-center flex-wrap gap-1 mb-2">
                              <i class="bi bi-geo-alt flex-shrink-0 texto-15px"></i>
                              <span class="fw-bold text-dark text-break">{{ p.cancha }}</span>

                              <a v-if="linkMapaCancha(p)"
                                :href="linkMapaCancha(p)"
                                target="_blank"
                                rel="noopener noreferrer"
                                class="link-mapa-cancha"
                                title="Ver ubicación en Google Maps"
                              ><i class="bi bi-geo-alt-fill"></i> Ver Mapa</a>
                            </div>

                            <!-- FUNCION ARBITRO -->
                            <template v-if="p.funcion=='arbitro'">
                              <div class="small d-flex align-items-start gap-1 text-dark">
                                <i class="bi bi-people text-secondary flex-shrink-0 texto-15px"></i>
                                <span class="text-break"><strong>Pareja:</strong> {{ obtenerPareja(p) }}</span>
                              </div>
                              <div v-if="p.delegado" class="small d-flex align-items-start gap-1 text-dark mt-1">
                                <i class="bi bi-person text-secondary flex-shrink-0 texto-15px"></i>
                                <span class="text-break"><strong>{{ p.delegado.includes(' / ') ? 'Delegados Técnicos:' : 'Delegado Técnico:' }}</strong> {{ p.delegado }}</span>
                              </div>
                            </template>

                            <!-- FUNCION DELEGADO / OBSERVADOR / PLANILLERO / CRONOMETRISTA -->
                            <template v-if="p.funcion!='arbitro'">
                              <div class="small d-flex align-items-start gap-1 text-dark mb-1">
                                <i class="bi bi-person text-secondary flex-shrink-0 texto-15px"></i>
                                <span class="text-break"><strong>Función:</strong> {{ etiquetaFuncion(p.funcion) }}</span>
                              </div>
                              <div class="small d-flex align-items-start gap-1 text-dark">
                                <i class="bi bi-people text-secondary flex-shrink-0 texto-15px"></i>
                                <span class="text-break"><strong>Arbitros:</strong> {{ p.arbitro_1 }} - {{ p.arbitro_2 }}</span>
                              </div>
                            </template>

                          <!-- ESTADO DE RECHAZO (solo lectura en anteriores) -->
                          <div v-if="p.rechazada" class="mt-2 pt-2 border-top">
                            <div class="d-flex align-items-center gap-2 flex-wrap mb-1">
                              <span class="estado-pill d-inline-flex align-items-center gap-1" :class="badgeEstadoRechazo(p.rechazo_estado)">
                                <i class="bi" :class="iconoEstadoRechazo(p.rechazo_estado)"></i>
                                {{ textoEstadoRechazo(p.rechazo_estado) }}
                              </span>
                              <span v-if="p.rechazo_motivo" class="small text-muted fw-bold text-break">
                                {{ etiquetaMotivo(p.rechazo_motivo) }}
                              </span>
                            </div>
                            <p class="small mb-0 text-break" :class="claseTextoEstadoRechazo(p.rechazo_estado)">
                              {{ mensajeEstadoRechazo(p.rechazo_estado) }}
                            </p>
                          </div>

                          <!-- AVISO / ACCION DE INFORME -->
                          <div v-if="puedeInformar(p)" class="aviso-informe mt-2 pt-2 border-top">
                            <button
                              @click="abrirModalInforme(p)"
                              class="btn btn-sm fw-bold d-inline-flex align-items-center gap-1 btn-informe"
                            >
                              <i class="bi bi-clipboard-plus"></i>
                              ¿Tu partido tuvo informe? Cargalo desde acá
                            </button>
                            <p v-if="informesDe(p) > 0" class="small fw-bold text-danger mb-0 mt-2 d-flex align-items-center gap-1">
                              <i class="bi bi-clipboard-check"></i>
                              Este partido tiene {{ informesDe(p) }} {{ informesDe(p) === 1 ? 'informe' : 'informes' }}
                            </p>
                          </div>
                          </div>
                        </div>
                      </div>
                    </div>

                  </div>
                </div>
              </div>

            </template>
          </div>

        </template>

      </div>
    </div>

    <!-- ================= MODAL RECHAZAR DESIGNACION ================= -->
    <ModalBase
      :show="mostrarModalRechazo"
      titulo="Rechazar designación"
      icono="block"
      colorIcono="bg-danger text-white"
      maxWidth="520px"
      :hay-cambios="hayCambiosRechazo"
      @close="cerrarModalRechazo"
    >
      <div v-if="partidoRechazo" class="alert alert-danger small py-2 px-3 d-flex align-items-start gap-2 mb-3">
        <i class="bi bi-exclamation-triangle-fill mt-1"></i>
        <span>
          <template v-if="partidoRechazo.funcion === 'mini'">Estás por rechazar el mini en <strong>{{ partidoRechazo.local }}</strong></template>
          <template v-else>Estás por rechazar el partido
          <strong>{{ partidoRechazo.local }} vs {{ partidoRechazo.visitante }}</strong>
          ({{ partidoRechazo.categoria_division }})</template> del {{ etiquetaDia(partidoRechazo.fecha) }}<template v-if="esDelegadoRechazo">, en tu función de <strong>Delegado Técnico</strong></template>.
        </span>
      </div>

      <!-- ARBITRO: lista de motivos predefinidos -->
      <template v-if="!esDelegadoRechazo">
        <label class="form-label small fw-bold text-dark mb-2">Seleccioná el motivo del rechazo *</label>
        <div class="lista-motivos border rounded mb-3">
          <label
            v-for="op in opcionesMotivo"
            :key="op.valor"
            class="opcion-motivo d-flex align-items-start gap-2"
            :class="{ activa: motivoSeleccionado === op.valor }"
          >
            <input
              type="radio"
              class="form-check-input mt-1 flex-shrink-0"
              :value="op.valor"
              v-model="motivoSeleccionado"
            >
            <span class="small">{{ op.etiqueta }}</span>
          </label>
        </div>

        <div v-if="motivoSeleccionado === 'otro'" class="mb-2">
          <label class="form-label small fw-bold text-dark mb-1">Escribí el motivo *</label>
          <textarea aria-label="Escribí el motivo"
            v-model="motivoOtro"
            class="form-control shadow-none border-secondary-subtle"
            rows="3"
            placeholder="Contanos brevemente el motivo del rechazo..."
          ></textarea>
        </div>
      </template>

      <!-- DELEGADO TECNICO: motivo de texto libre -->
      <template v-else>
        <label class="form-label small fw-bold text-dark mb-1">Escribí el motivo del rechazo *</label>
        <textarea aria-label="Escribí el motivo del rechazo"
          v-model="motivoOtro"
          class="form-control shadow-none border-secondary-subtle"
          rows="4"
          placeholder="Contanos brevemente el motivo del rechazo..."
        ></textarea>
      </template>

      <template #footer="{ cerrar }">
        <button
          @click="cerrar"
          class="btn btn-light rounded-pill px-4 fw-bold border w-100 mb-2 mb-md-0"
          :disabled="enviandoRechazo"
        >
          Cancelar
        </button>
        <button
          @click="confirmarRechazo"
          class="btn btn-danger rounded-pill px-4 fw-bold shadow-sm w-100"
          :disabled="enviandoRechazo || !motivoValido"
        >
          <span v-if="enviandoRechazo" class="spinner-border spinner-border-sm me-2"></span>
          {{ enviandoRechazo ? 'Enviando...' : 'Confirmar rechazo' }}
        </button>
      </template>
    </ModalBase>

    <!-- ================= MODAL CARGAR INFORME ================= -->
    <ModalBase
      :show="mostrarModalInforme"
      titulo="Cargar informe del partido"
      icono="description"
      colorIcono="bg-danger text-white"
      maxWidth="640px"
      :hay-cambios="hayCambiosInforme"
      @close="cerrarModalInforme"
    >
      <div v-if="partidoInforme" class="informe-form">

        <!-- Datos automáticos (solo lectura) -->
        <div class="row g-2 mb-3">
          <div class="col-12 col-sm-6">
            <label class="form-label small fw-bold text-dark mb-1">Fecha</label>
            <input aria-label="Fecha" type="text" class="form-control form-control-sm bg-light input-readonly" :value="etiquetaDia(partidoInforme.fecha)" readonly>
          </div>
          <div class="col-12 col-sm-6">
            <label class="form-label small fw-bold text-dark mb-1">Categoría</label>
            <input aria-label="Categoría" type="text" class="form-control form-control-sm bg-light input-readonly" :value="partidoInforme.categoria_division || '-'" readonly>
          </div>
          <div class="col-12">
            <label class="form-label small fw-bold text-dark mb-1">Encuentro</label>
            <input aria-label="Encuentro" type="text" class="form-control form-control-sm bg-light input-readonly" :value="`${partidoInforme.local} vs ${partidoInforme.visitante}`" readonly>
          </div>
          <div class="col-12">
            <label class="form-label small fw-bold text-dark mb-1">Árbitros</label>
            <input aria-label="Árbitros" type="text" class="form-control form-control-sm bg-light input-readonly" :value="arbitrosDelPartido(partidoInforme)" readonly>
          </div>
          <div class="col-12" v-if="partidoInforme.funcion === 'delegado'">
            <label class="form-label small fw-bold text-dark mb-1">Delegado técnico</label>
            <input aria-label="Delegado técnico" type="text" class="form-control form-control-sm bg-light input-readonly" :value="nombreDelegadoLogueado()" readonly>
            <small class="text-muted">Este informe quedará registrado a tu nombre como delegado técnico.</small>
          </div>
        </div>

        <hr class="my-3">

        <!-- Datos a completar -->
        <div class="mb-3">
          <label class="form-label small fw-bold text-dark mb-1">Torneo *</label>
          <select aria-label="Torneo" v-model="formInforme.torneo" class="form-select form-select-sm shadow-none">
            <option value="" disabled>Seleccioná el torneo...</option>
            <option v-for="t in opcionesTorneo" :key="t.valor" :value="t.valor">{{ t.etiqueta }}</option>
          </select>
        </div>

        <div class="row g-2 mb-3">
          <div class="col-md-6">
            <label class="form-label small fw-bold text-dark mb-1">Implicado *</label>
            <input aria-label="Implicado" v-model="formInforme.implicado" type="text" class="form-control form-control-sm shadow-none" placeholder="Nombre del implicado">
          </div>
          <div class="col-md-6">
            <label class="form-label small fw-bold text-dark mb-1">Sanción *</label>
            <input aria-label="Sanción" v-model="formInforme.sancion" type="text" class="form-control form-control-sm shadow-none" placeholder="Ej: Informe escrito, Desc. más informe escrito...">
          </div>
        </div>

        <div class="mb-3">
          <label class="form-label small fw-bold text-dark mb-1">Institución a la que pertenece *</label>
          <select aria-label="Institución a la que pertenece" v-model="formInforme.institucion" class="form-select form-select-sm shadow-none">
            <option value="" disabled>Seleccioná la institución...</option>
            <option value="local">{{ partidoInforme.local }}</option>
            <option value="visitante">{{ partidoInforme.visitante }}</option>
          </select>
        </div>

        <div class="mb-3">
          <label class="form-label small fw-bold text-dark mb-1">Motivo y descripción *</label>
          <textarea aria-label="Motivo y descripción"
            v-model="formInforme.motivo_descripcion"
            class="form-control shadow-none"
            rows="4"
            placeholder="Describí el motivo del informe con el mayor detalle posible..."
          ></textarea>
        </div>

        <!-- ADJUNTAR ARCHIVOS (opcional, todo tipo) -->
        <div class="mb-1">
          <label class="form-label small fw-bold text-dark mb-1">
            <i class="bi bi-paperclip me-1"></i>Archivos adjuntos <span class="text-muted fw-normal">(opcional)</span>
          </label>
          <input
            ref="inputArchivos"
            type="file"
            class="form-control form-control-sm shadow-none"
            multiple
            @change="onArchivosSeleccionados"
          >
          <p class="text-muted small mt-1 mb-2">
            Podés adjuntar fotos, videos u otros documentos. Máx. 10&nbsp;MB por archivo.
          </p>

          <!-- Lista de archivos elegidos -->
          <ul v-if="formInforme.archivos.length" class="list-group list-group-flush border rounded">
            <li
              v-for="(arc, idx) in formInforme.archivos"
              :key="idx"
              class="list-group-item d-flex justify-content-between align-items-center py-2 px-2 small"
            >
              <span class="text-break d-flex align-items-center gap-2 min-w-0">
                <i class="bi bi-file-earmark-text text-danger flex-shrink-0"></i>
                <span class="text-truncate">{{ arc.name }}</span>
              </span>
              <button
                type="button"
                @click="quitarArchivo(idx)"
                class="btn btn-sm btn-link text-danger p-0 ms-2 flex-shrink-0"
                title="Quitar"
              >
                <i class="bi bi-x-circle-fill"></i>
              </button>
            </li>
          </ul>
        </div>
      </div>

      <template #footer="{ cerrar }">
        <button
          @click="cerrar"
          class="btn btn-light rounded-pill px-4 fw-bold border w-100 mb-2 mb-md-0"
          :disabled="enviandoInforme"
        >
          Cancelar
        </button>
        <button
          @click="confirmarInforme"
          class="btn btn-danger rounded-pill px-4 fw-bold shadow-sm w-100"
          :disabled="enviandoInforme || !informeValido"
        >
          <span v-if="enviandoInforme" class="spinner-border spinner-border-sm me-2"></span>
          {{ enviandoInforme ? 'Guardando...' : 'Cargar informe' }}
        </button>
      </template>
    </ModalBase>

    <!-- CALENDARIO: suscripción a las designaciones -->
    <ModalBase
      :show="mostrarCalendario"
      titulo="Tus designaciones en el calendario"
      icono="bi-calendar-plus"
      color-icono="bg-danger-subtle text-danger"
      max-width="480px"
      @close="mostrarCalendario = false"
    >
      <EstadoCargando v-if="cargandoCalendario" texto="Preparando tu enlace" />
      <template v-else-if="enlaceCalendario">
        <p class="small text-muted">
          Tus designaciones publicadas aparecen solas en tu calendario y se actualizan cuando cambian.
          Google puede tardar unas horas en mostrar un cambio: lo último siempre está en «Mis designaciones».
        </p>
        <div class="d-grid gap-2">
          <a :href="enlaceGoogle" target="_blank" rel="noopener" class="btn btn-danger fw-bold rounded-pill py-2">
            <i class="bi bi-google me-1"></i> Agregar a Google Calendar
          </a>
          <a :href="enlaceWebcal" class="btn btn-outline-dark fw-bold rounded-pill py-2">
            <i class="bi bi-apple me-1"></i> iPhone u otro calendario
          </a>
          <button type="button" class="btn btn-outline-secondary fw-bold rounded-pill py-2" @click="copiarEnlace">
            <i class="bi bi-clipboard me-1"></i> Copiar el enlace
          </button>
        </div>
        <p class="small text-muted mt-3 mb-1">
          <i class="bi bi-shield-lock me-1"></i>El enlace es personal: no lo compartas. Si lo compartiste sin querer, generá uno nuevo y el anterior deja de funcionar.
        </p>
        <button type="button" class="btn btn-link btn-sm p-0 text-danger" :disabled="cargandoCalendario" @click="regenerarEnlace">
          Generar un enlace nuevo
        </button>
      </template>
      <p v-else class="small text-danger mb-0">No se pudo preparar el enlace. Intentá de nuevo.</p>
    </ModalBase>

  </div>
</template>

<script setup>
import EstadoCargando from '@/components/comunes/EstadoCargando.vue'
import BotonHerramienta from '@/components/comunes/BotonHerramienta.vue'
import EstadoVacio from '@/components/comunes/EstadoVacio.vue'
import { anioActual, conAnioActual } from '@/utils/anios'
import { ref, onMounted, computed, watch, inject } from 'vue'
import PestanasSeccion from '@/components/comunes/PestanasSeccion.vue'
import { fechaATimestamp, MESES as MESES_LARGOS } from '@/utils/fechas'
import { api } from '@/api/api'
import { auth } from '@/api/auth'
import { useHead } from '@unhead/vue'
import ModalBase from '@/components/ModalBase.vue'
import TarjetaMini from '@/components/panel-arbitro/designaciones/TarjetaMini.vue'
import { cargarMisMinis } from '@/utils/designacionesMini'
import { MOTIVOS_RECHAZO as opcionesMotivo, etiquetaMotivo } from '@/utils/motivosRechazo'
import { useCambiosSinGuardar } from '@/composables/useCambiosSinGuardar'

useHead({
  title: 'Mis Designaciones | AAAB',
  meta: [
    { name: 'description', content: 'Consultá los partidos que te fueron designados.' },
    { property: 'og:title', content: 'Mis Designaciones | AAAB' },
    { property: 'og:image', content: 'https://arbitroshandball.com.ar/logo.png' }
  ],
})

const toast = inject('toast')

const MESES = MESES_LARGOS.map(m => m.toUpperCase())

const cantidadDelDia = (lista) => {
  const minis = lista.filter(p => p.funcion === 'mini').length
  const partidos = lista.length - minis
  return [partidos && `${partidos} ${partidos === 1 ? 'partido' : 'partidos'}`, minis && `${minis} mini`].filter(Boolean).join(' · ')
}

// Etiqueta visible para las funciones distintas de "arbitro" (delegado, observador, planillero, cronometrista)
const ETIQUETAS_FUNCION = {
  delegado: 'Delegado Técnico',
  observador: 'Observador',
  planillero: 'Planillero',
  cronometrista: 'Cronometrista'
}
const etiquetaFuncion = (funcion) => ETIQUETAS_FUNCION[funcion] || funcion

// Estado del rechazo tal como lo resuelve la asociación
const textoEstadoRechazo = (estado) => {
  if (estado === 'justificado') return 'Rechazo justificado'
  if (estado === 'injustificado') return 'Rechazo injustificado'
  return 'Rechazo registrado'
}

const mensajeEstadoRechazo = (estado) => {
  if (estado === 'justificado') return 'Tu motivo fue justificado. No fuiste enviado al Tribunal de Ética.'
  if (estado === 'injustificado') return 'Tu motivo fue considerado injustificado. Fuiste enviado al Tribunal de Ética.'
  return 'Tu rechazo fue registrado y está pendiente de revisión por la asociación.'
}

const badgeEstadoRechazo = (estado) => {
  if (estado === 'justificado') return 'estado-justificado'
  if (estado === 'injustificado') return 'estado-injustificado'
  return 'estado-pendiente'
}

const iconoEstadoRechazo = (estado) => {
  if (estado === 'justificado') return 'bi-check-circle-fill'
  if (estado === 'injustificado') return 'bi-exclamation-octagon-fill'
  return 'bi-hourglass-split'
}

const claseTextoEstadoRechazo = (estado) => {
  if (estado === 'justificado') return 'text-dark'
  if (estado === 'injustificado') return 'text-dark'
  return 'text-dark'
}

const arbitro = ref(auth.getUser() || {})
const partidos = ref([])
const cargando = ref(false)
const vistaActiva = ref('proximas')

const anioSeleccionado = ref(anioActual())
const mesesAbiertos = ref([])
const diasAbiertos = ref([])

const errorCarga = ref(false)
const cargarMisDesignaciones = async () => {
  cargando.value = true
  errorCarga.value = false
  try {
    // Esta pantalla muestra todas: quedan como vistas (lo ve el designador)
    const [res, minis] = await Promise.all([
      api.get({ entity: 'designaciones', action: 'obtenerDesignacionesArbitro', payload: { marcarVistas: true } }),
      cargarMisMinis(true)
    ])
    if (!(res.ok || res.success)) errorCarga.value = true
    if ((res.ok || res.success) && res.payload) {
      partidos.value = [...res.payload, ...minis].map(normalizarRechazo)

      // Si no hay próximas pero sí historial, arrancamos en Anteriores
      if (proximas.value.length === 0 && anteriores.value.length > 0) {
        vistaActiva.value = 'anteriores'
      }

      // Traemos la cantidad de informes por partido (solo para los del árbitro)
      cargarContadoresInformes()
    }
  } catch (err) {
    console.error('Error al cargar mis designaciones:', err)
    errorCarga.value = true
  } finally {
    cargando.value = false
  }
}

// Pide al backend cuántos informes tiene cada partido y actualiza las cards
const cargarContadoresInformes = async () => {
  const ids = partidos.value
    .filter(p => p.funcion === 'arbitro' || p.funcion === 'delegado')
    .map(p => p.id)
    .filter(Boolean)
  if (ids.length === 0) return

  try {
    const res = await api.post({
      entity: 'informes',
      action: 'contarInformesPartido',
      payload: { ids_partido: ids }
    })
    if ((res.ok || res.success) && res.payload) {
      const mapa = res.payload  // { id_partido: cantidad }
      partidos.value.forEach(p => {
        if (mapa[p.id] != null) p.informes_count = Number(mapa[p.id])
      })
    }
  } catch (err) {
    console.error('Error al contar informes:', err)
  }
}

// Normaliza los campos de rechazo que devuelve el backend por partido
const normalizarRechazo = (p) => ({
  ...p,
  rechazada: p.rechazada === true || p.rechazada === 1 || p.rechazada === '1' || !!p.id_rechazo,
  suspendido: p.suspendido === true || Number(p.suspendido) === 1,
  id_rechazo: p.id_rechazo || null,
  rechazo_motivo: p.rechazo_motivo || p.motivo_rechazo || '',
  rechazo_estado: p.rechazo_estado || 'creado',
  // Cantidad de informes cargados para este partido (si el backend lo devuelve)
  informes_count: Number(p.informes_count || 0)
})

/* ====================================================
   FECHAS
   ==================================================== */
const linkMapaCancha = (p) => {
  const direccion = [p.cj_domicilio, p.cj_localidad].filter(Boolean).join(', ').trim()
  return direccion ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(direccion)}` : null
}

const etiquetaDia = (fecha) => {
  const timestamp = fechaATimestamp(fecha)
  if (!timestamp) return fecha || 'Sin fecha'
  const d = new Date(timestamp)
  const dias = ['DOMINGO', 'LUNES', 'MARTES', 'MIÉRCOLES', 'JUEVES', 'VIERNES', 'SÁBADO']
  const dd = String(d.getDate()).padStart(2, '0')
  const mm = String(d.getMonth() + 1).padStart(2, '0')
  return `${dias[d.getDay()]} ${dd}/${mm}/${d.getFullYear()}`
}

const formatearHora = (horario) => {
  if (!horario) return '--:--'
  return String(horario).slice(0, 5)
}

const fechaLimpia = (fecha) => {
  const f = String(fecha || '').trim().slice(0, 10)
  return (!f || f.startsWith('0000')) ? '' : f
}

const hoy = () => {
  const d = new Date()
  d.setHours(0, 0, 0, 0)
  return d.getTime()
}

/* ====================================================
   PROXIMAS / ANTERIORES
   ==================================================== */
const proximas = computed(() => {
  return partidos.value.filter(p => {
    const t = fechaATimestamp(fechaLimpia(p.fecha))
    return !t || t >= hoy()
  })
})

const anteriores = computed(() => {
  return partidos.value.filter(p => {
    const t = fechaATimestamp(fechaLimpia(p.fecha))
    return t && t < hoy()
  })
})

const agruparPorDia = (lista, orden) => {
  const mapa = {}
  lista.forEach(p => {
    const f = fechaLimpia(p.fecha) || 'Sin fecha'
    if (!mapa[f]) mapa[f] = []
    mapa[f].push(p)
  })

  return Object.keys(mapa)
    .sort((a, b) => orden === 'desc' ? fechaATimestamp(b) - fechaATimestamp(a) : fechaATimestamp(a) - fechaATimestamp(b))
    .map(fecha => ({
      fecha,
      partidos: mapa[fecha].sort((a, b) => String(a.horario || '').localeCompare(String(b.horario || '')))
    }))
}

const diasProximas = computed(() => agruparPorDia(proximas.value, 'asc'))

const infoTorneo = computed(() => {
  if (proximas.value.length === 0) return null
  const primero = proximas.value[0]
  if (!primero.torneo && !primero.fecha_torneo) return null
  return { torneo: primero.torneo, fecha_torneo: primero.fecha_torneo }
})

/* ====================================================
   ANTERIORES: FILTRO POR AÑO + MESES COLAPSABLES
   ==================================================== */
const aniosDisponibles = computed(() => {
  const anios = new Set()
  anteriores.value.forEach(p => {
    const f = fechaLimpia(p.fecha)
    if (f) anios.add(f.slice(0, 4))
  })
  return conAnioActual(anios)
})

watch(aniosDisponibles, (anios) => {
  if (!anios.includes(anioSeleccionado.value)) {
    anioSeleccionado.value = anios.length > 0 ? anios[0] : ''
  }
}, { immediate: true })

const mesesAnteriores = computed(() => {
  const mapa = {}
  anteriores.value.forEach(p => {
    const f = fechaLimpia(p.fecha)
    if (!f || f.slice(0, 4) !== anioSeleccionado.value) return
    const clave = f.slice(0, 7) // YYYY-MM
    if (!mapa[clave]) mapa[clave] = []
    mapa[clave].push(p)
  })

  return Object.keys(mapa)
    .sort((a, b) => b.localeCompare(a))
    .map(clave => ({
      clave,
      etiqueta: `${MESES[Number(clave.slice(5, 7)) - 1]} ${clave.slice(0, 4)}`,
      cantidad: mapa[clave].length,
      dias: agruparPorDia(mapa[clave], 'desc')
    }))
})

// Al cambiar de año, todo arranca colapsado
watch(anioSeleccionado, () => {
  mesesAbiertos.value = []
  diasAbiertos.value = []
})

const toggleMes = (clave) => {
  const idx = mesesAbiertos.value.indexOf(clave)
  if (idx === -1) mesesAbiertos.value.push(clave)
  else mesesAbiertos.value.splice(idx, 1)
}

const claveDia = (mesClave, fecha) => `${mesClave}|${fecha}`

const diaAbierto = (mesClave, fecha) => diasAbiertos.value.includes(claveDia(mesClave, fecha))

const toggleDia = (mesClave, fecha) => {
  const clave = claveDia(mesClave, fecha)
  const idx = diasAbiertos.value.indexOf(clave)
  if (idx === -1) diasAbiertos.value.push(clave)
  else diasAbiertos.value.splice(idx, 1)
}

const obtenerPareja = (p) => {
  const miId = String(arbitro.value.id)
  if (String(p.id_arb1) === miId) return p.arbitro_2 || 'Sin pareja asignada'
  if (String(p.id_arb2) === miId) return p.arbitro_1 || 'Sin pareja asignada'
  return p.arbitro_2 || p.arbitro_1 || '-'
}

/* ====================================================
   RECHAZO DE DESIGNACION
   ==================================================== */
const mostrarModalRechazo = ref(false)
const partidoRechazo = ref(null)
const motivoSeleccionado = ref('')
const motivoOtro = ref('')
const enviandoRechazo = ref(false)
const { hayCambios: hayCambiosRechazo } = useCambiosSinGuardar(() => [motivoSeleccionado.value, motivoOtro.value], mostrarModalRechazo)

// El delegado técnico rechaza con motivo de texto libre; el árbitro con lista de opciones.
const esDelegadoRechazo = computed(() => partidoRechazo.value?.funcion == 'delegado')

const motivoValido = computed(() => {
  if (esDelegadoRechazo.value) return motivoOtro.value.trim().length > 0
  if (!motivoSeleccionado.value) return false
  if (motivoSeleccionado.value === 'otro') return motivoOtro.value.trim().length > 0
  return true
})

// Calendario: enlace personal (iCalendar) para Google Calendar, iPhone u otros
const mostrarCalendario = ref(false)
const cargandoCalendario = ref(false)
const enlaceCalendario = ref('')
const enlaceWebcal = computed(() => enlaceCalendario.value.replace(/^https:\/\//, 'webcal://'))
const enlaceGoogle = computed(() => `https://calendar.google.com/calendar/render?cid=${encodeURIComponent(enlaceWebcal.value)}`)

const pedirEnlace = async (accion) => {
  cargandoCalendario.value = true
  const res = accion === 'regenerarEnlaceCalendario'
    ? await api.post({ entity: 'calendario', action: accion, payload: {} })
    : await api.get({ entity: 'calendario', action: accion, payload: {} })
  cargandoCalendario.value = false
  enlaceCalendario.value = res?.ok ? res.payload.enlace : ''
  return !!res?.ok
}

const abrirCalendario = () => {
  mostrarCalendario.value = true
  if (!enlaceCalendario.value) pedirEnlace('obtenerEnlaceCalendario')
}

const copiarEnlace = async () => {
  try {
    await navigator.clipboard.writeText(enlaceCalendario.value)
    toast({ titulo: 'Enlace copiado', mensaje: 'Pegalo en tu calendario como «Agregar calendario desde URL».', tipo: 'success' })
  } catch {
    toast({ titulo: 'No se pudo copiar', mensaje: enlaceCalendario.value, tipo: 'danger' })
  }
}

const regenerarEnlace = async () => {
  if (await pedirEnlace('regenerarEnlaceCalendario')) {
    toast({ titulo: 'Enlace nuevo generado', mensaje: 'El anterior ya no funciona. Si lo tenías en el calendario, agregalo de nuevo.', tipo: 'success' })
  }
}

// Confirmar la designación: el designador lo ve en Partidos. Si después cambia el partido, hay que volver a confirmar
const confirmando = ref(0)
const confirmar = async (partido) => {
  if (confirmando.value) return
  confirmando.value = partido.id
  const res = partido.funcion === 'mini'
    ? await api.post({ entity: 'designaciones_mini', action: 'confirmarMini', payload: { id: partido.idMini } })
    : await api.post({ entity: 'designaciones', action: 'confirmarDesignacion', payload: { id: partido.id } })
  confirmando.value = 0
  if (!res?.ok) {
    toast({ titulo: 'No se pudo confirmar', mensaje: res?.message || 'Intentá de nuevo.', tipo: 'danger' })
    return
  }
  partido.confirmado = res.payload.confirmado
  toast({ titulo: 'Designación confirmada', mensaje: 'Gracias. Si el partido cambia, te avisamos y vas a tener que confirmar de nuevo.', tipo: 'success' })
}

const abrirModalRechazo = (partido) => {
  partidoRechazo.value = partido
  motivoSeleccionado.value = ''
  motivoOtro.value = ''
  mostrarModalRechazo.value = true
}

const cerrarModalRechazo = () => {
  mostrarModalRechazo.value = false
  partidoRechazo.value = null
}

const confirmarRechazo = async () => {
  if (!motivoValido.value || !partidoRechazo.value) return

  const p = partidoRechazo.value
  const motivo = (esDelegadoRechazo.value || motivoSeleccionado.value === 'otro')
    ? motivoOtro.value.trim()
    : motivoSeleccionado.value

  enviandoRechazo.value = true
  try {
    const res = await api.post(p.funcion === 'mini' ? {
      entity: 'designaciones_mini',
      action: 'rechazarMini',
      payload: { id: p.idMini, motivo }
    } : {
      entity: 'designaciones',
      action: 'rechazarDesignacion',
      payload: {
        idPartido: p.id,
        motivo,
        funcion: p.funcion,
        id_arb1: p.id_arb1,
        id_arb2: p.id_arb2,
      }
    })
  if (res.ok) {
      // Marca optimista: la card queda en rojo
      p.rechazada = true
      p.rechazo_motivo = motivo
      p.rechazo_estado = 'creado'
      p.id_rechazo = (res.payload) ? res.payload : p.id_rechazo
      cerrarModalRechazo()
      toast({ titulo: 'Designación rechazada', mensaje: 'Se registró el rechazo. La asociación fue notificada.', tipo: 'success' })
    } else {
      throw new Error(res.payload?.mensaje || res.message || 'Error del servidor')
    }
  } catch (err) {
    console.error('Error al rechazar designación:', err)
    toast({ titulo: 'Error', mensaje: err.message || 'No se pudo registrar el rechazo.', tipo: 'danger' })
  } finally {
    enviandoRechazo.value = false
  }
}

/* ====================================================
   INFORME DE PARTIDO
   ==================================================== */
const opcionesTorneo = [
  { valor: 'metropolitano_apertura', etiqueta: 'Metropolitano Apertura' },
  { valor: 'metropolitano_clausura', etiqueta: 'Metropolitano Clausura' },
  { valor: 'super_8', etiqueta: 'Super 8' },
  { valor: 'copa_campeones', etiqueta: 'Copa de Campeones' },
  { valor: 'desarrollo_apertura', etiqueta: 'Torneo Desarrollo Apertura' },
  { valor: 'desarrollo_clausura', etiqueta: 'Torneo Desarrollo Clausura' },
  { valor: 'otros', etiqueta: 'Otros' }
]

// El árbitro y el delegado técnico pueden cargar informe
const puedeInformar = (p) => !p.suspendido && (p.funcion === 'arbitro' || p.funcion === 'delegado')

// Cantidad de informes que tiene un partido
const informesDe = (p) => Number(p.informes_count || 0)

const arbitrosDelPartido = (p) => [p.arbitro_1, p.arbitro_2].filter(Boolean).join(' - ') || '-'

// Nombre "Apellido, Nombre" del usuario logueado (quien carga el informe).
const nombreUsuarioLogueado = () => {
  const u = arbitro.value || {}
  const nom = [u.apellido, u.nombre].filter(Boolean).join(', ')
  return nom || u.nombre || u.apellido || ''
}
// Alias usado en el modal cuando el que carga es el delegado técnico.
const nombreDelegadoLogueado = () => nombreUsuarioLogueado()

// El campo delegado del informe se completa SOLO cuando quien carga es el delegado técnico.
// Si carga un árbitro, queda vacío (el informe lo hizo el árbitro, no el delegado).
const delegadoDelInforme = (p) => (p.funcion === 'delegado' ? nombreUsuarioLogueado() : '')

const mostrarModalInforme = ref(false)
const partidoInforme = ref(null)
const enviandoInforme = ref(false)

const inputArchivos = ref(null)
const { hayCambios: hayCambiosInforme } = useCambiosSinGuardar(
  () => ({ ...formInforme.value, archivos: formInforme.value.archivos.map(f => f.name) }),
  mostrarModalInforme
)

const formInforme = ref({
  torneo: '',
  implicado: '',
  sancion: '',
  institucion: '',
  motivo_descripcion: '',
  archivos: []  // File[] (binario, se envían por multipart)
})

// Límite por archivo (10 MB)
const MAX_ARCHIVO_BYTES = 10 * 1024 * 1024

const onArchivosSeleccionados = (e) => {
  const files = Array.from(e.target.files || [])
  for (const file of files) {
    if (file.size > MAX_ARCHIVO_BYTES) {
      toast({ titulo: 'Archivo muy grande', mensaje: `"${file.name}" supera los 10 MB y no se adjuntó.`, tipo: 'warning' })
      continue
    }
    formInforme.value.archivos.push(file)
  }
  // Reset del input para poder volver a elegir el mismo archivo si hace falta
  if (inputArchivos.value) inputArchivos.value.value = ''
}

const quitarArchivo = (idx) => {
  formInforme.value.archivos.splice(idx, 1)
}

const informeValido = computed(() => {
  const f = formInforme.value
  return f.torneo && f.implicado.trim() && f.sancion.trim() && f.institucion && f.motivo_descripcion.trim()
})

const abrirModalInforme = (partido) => {
  partidoInforme.value = partido
  // Siempre carga nueva: se admiten varios informes por partido
  formInforme.value = { torneo: '', implicado: '', sancion: '', institucion: '', motivo_descripcion: '', archivos: [] }
  if (inputArchivos.value) inputArchivos.value.value = ''
  mostrarModalInforme.value = true
}

const cerrarModalInforme = () => {
  mostrarModalInforme.value = false
  partidoInforme.value = null
}

const confirmarInforme = async () => {
  if (!informeValido.value || !partidoInforme.value) return

  const p = partidoInforme.value
  const f = formInforme.value
  const institucionNombre = f.institucion === 'local' ? p.local : p.visitante

  enviandoInforme.value = true
  try {
    const fd = new FormData()
    fd.append('id_partido', p.id)
    fd.append('fecha_partido', fechaLimpia(p.fecha))
    fd.append('encuentro', `${p.local} vs ${p.visitante}`)
    fd.append('equipo_local', p.local)
    fd.append('equipo_visitante', p.visitante)
    fd.append('categoria', p.categoria_division || '')
    fd.append('arbitros', arbitrosDelPartido(p))
    fd.append('delegado_tecnico', delegadoDelInforme(p))
    fd.append('torneo', f.torneo)
    fd.append('implicado', f.implicado.trim())
    fd.append('sancion', f.sancion.trim())
    fd.append('institucion', f.institucion)
    fd.append('institucion_nombre', institucionNombre)
    fd.append('motivo_descripcion', f.motivo_descripcion.trim())
    fd.append('funcion', p.funcion)
    // Archivos binarios (multipart). El backend los lee de $_FILES['archivos']
    f.archivos.forEach(file => fd.append('archivos[]', file, file.name))

    const res = await api.postFile({
      entity: 'informes',
      action: 'crearInforme',
      payload: fd
    })
    if (res.ok || res.success) {
      // Marca optimista: sumamos uno al contador de la card
      p.informes_count = (res.payload && res.payload.total != null)
        ? Number(res.payload.total)
        : informesDe(p) + 1
      cerrarModalInforme()
      toast({
        titulo: 'Informe cargado',
        mensaje: 'El informe fue enviado al coordinador de tu grupo.',
        tipo: 'success'
      })
    } else {
      throw new Error((res.payload && res.payload.mensaje) ? res.payload.mensaje : 'Error del servidor')
    }
  } catch (err) {
    console.error('Error al guardar informe:', err)
    toast({ titulo: 'Error', mensaje: err.message || 'No se pudo guardar el informe.', tipo: 'danger' })
  } finally {
    enviandoInforme.value = false
  }
}

onMounted(cargarMisDesignaciones)
</script>

<style scoped>
/* Evita cualquier scroll horizontal por hijos anchos */
.container-fluid {
  overflow-x: hidden;
}

/* Utilidad: permite que un flex-item encoja bajo su contenido (Bootstrap no la trae) */
.min-w-0 {
  min-width: 0;
}

/* ====================================================
   VISTA TIMELINE
   ==================================================== */
.timeline {
  position: relative;
}

.timeline-item {
  display: flex;
  gap: 10px;
  position: relative;
  padding-bottom: 16px;
}

/* Línea vertical que conecta los partidos del día */
.timeline-item::before {
  content: '';
  position: absolute;
  left: 28px;
  top: 34px;
  bottom: 0;
  width: 2px;
  background: var(--o-chip, #e5e7eb);
}

.timeline-item:last-child::before {
  display: none;
}

/* Hora: más angosta en móvil, 70px desde tablet */
.timeline-hora {
  width: 56px;
  flex-shrink: 0;
  position: relative;
  z-index: 1;
}

.hora-burbuja {
  display: block;
  background: #dc2626;
  color: #fff;
  border-radius: 16px;
  font-weight: 700;
  font-size: 0.75rem;
  text-align: center;
  padding: 5px 0;
  box-shadow: 0 2px 6px rgba(220, 38, 38, 0.3);
}

/* min-width:0 permite que la card encoja y el texto haga wrap */
.timeline-card {
  flex: 1 1 auto;
  min-width: 0;
  background: var(--o-tarjeta, #fff);
  border: 1px solid var(--o-borde, #e5e7eb);
  border-left: 4px solid #dc2626;
  border-radius: 12px;
  padding: 10px 12px;
  transition: transform 0.15s ease, box-shadow 0.15s ease;
}

.timeline-card:hover {
  transform: translateY(-2px);
  box-shadow: 0 6px 16px rgba(0, 0, 0, 0.1) !important;
}

/* Card de un partido rechazado: fondo rojo (como el estado reemplazar) */
/* Partido suspendido: tachado y con aviso rojo */
.timeline-card.card-suspendida { border-left-color: #94a3b8; opacity: 0.95; }
.timeline-card.card-suspendida .text-uppercase.text-break { text-decoration: line-through; color: var(--o-texto-suave, #64748b) !important; }
/* Pendiente de confirmar */
.aviso-confirmar {
  padding: 6px 6px 6px 10px;
  border-radius: 12px;
  background: var(--o-ambar-fondo, #fffbeb);
  border: 1px solid var(--o-ambar-borde, #fde68a);
}

.boton-confirmar {
  min-height: 38px;
  padding-inline: 14px;
}

.aviso-suspendido {
  display: flex;
  align-items: flex-start;
  gap: 8px;
  padding: 8px 10px;
  border-radius: 12px;
  background: var(--o-rojo-fondo, #fef2f2);
  border: 1px solid var(--o-rojo-borde, #fecaca);
  color: var(--o-rojo-texto, #991b1b);
  font-size: 0.8rem;
  font-weight: 600;
}
.aviso-suspendido .bi { font-size: 1rem; line-height: 1.2; }

.timeline-card.card-rechazada {
  background-color: var(--o-rojo-fondo, #fee2e2) !important;
  border-color: #dc2626 !important;
  border-left-color: #dc2626 !important;
}

.link-mapa-cancha {
  font-size: 0.7rem;
  font-weight: 700;
  color: var(--o-rojo-texto, #dc2626);
  text-decoration: none;
  white-space: nowrap;
  margin-left: 2px;
}

.link-mapa-cancha:hover {
  text-decoration: underline;
  color: var(--o-rojo-texto, #dc2626);
}

/* Variante apagada para las designaciones anteriores */
.anteriores .hora-burbuja {
  background: #6b7280;
  box-shadow: 0 2px 6px rgba(107, 114, 128, 0.3);
}

.anteriores .timeline-card {
  border-left-color: #9ca3af;
  background: var(--o-tarjeta, #fff);
}

/* El rechazo pinta de rojo aun en anteriores */
.anteriores .timeline-card.card-rechazada {
  background-color: var(--o-rojo-fondo, #fee2e2) !important;
  border-color: #dc2626 !important;
  border-left-color: #dc2626 !important;
}

/* ====================================================
   ACORDEON DE MESES (ANTERIORES)
   ==================================================== */
.acordeon-mes {
  background: var(--o-tarjeta, #fff);
  border: none;
  cursor: pointer;
  transition: background-color 0.15s ease;
}

.acordeon-mes:hover {
  background: var(--o-superficie, #f8fafc);
}

/* ====================================================
   MODAL DE MOTIVOS DE RECHAZO
   ==================================================== */
.lista-motivos {
  display: flex;
  flex-direction: column;
  overflow: hidden;
}

.opcion-motivo {
  background: var(--o-tarjeta, #fff);
  border-bottom: 1px solid var(--o-borde, #f1f3f5);
  padding: 10px 12px;
  cursor: pointer;
  transition: background-color 0.15s ease;
  margin: 0;
}

.opcion-motivo:last-child {
  border-bottom: none;
}

.opcion-motivo:hover {
  background: var(--o-rojo-fondo, #fef2f2);
}

.opcion-motivo.activa {
  background: var(--o-rojo-fondo, #fee2e2);
  font-weight: 600;
}

/* ====================================================
   AVISO / BOTON DE INFORME
   ==================================================== */
.btn-informe {
  border: 1px dashed #dc2626;
  color: var(--o-rojo-texto, #dc2626);
  background: var(--o-rojo-fondo, #fff5f5);
  border-radius: 8px;
  padding: 7px 10px;
  font-size: 0.75rem;
  transition: background-color 0.15s ease;
}

.btn-informe:hover {
  background: var(--o-rojo-fondo, #fee2e2);
  color: var(--o-rojo-texto, #b91c1c);
}

/* ====================================================
   MODAL DE INFORME
   ==================================================== */
/* Inputs de solo lectura: sin borde azul de foco */
.input-readonly {
  cursor: default;
}

.input-readonly:focus {
  border-color: var(--o-borde, #dee2e6);
  box-shadow: none;
}

@media (min-width: 576px) {
  .timeline-hora { width: 70px; }
  .timeline-item { gap: 14px; }
  .timeline-item::before { left: 34px; }
  .timeline-card { padding: 10px 14px; }
  .hora-burbuja { font-size: 0.8rem; }
}
</style>
