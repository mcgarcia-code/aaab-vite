<template>
  <div class="container-fluid py-0 animate__animated animate__fadeIn">

    <div class="card shadow border-0 overflow-hidden mx-auto mb-4 w-100 radio-15">
      <div class="card-header bg-white py-3 d-flex flex-column flex-md-row justify-content-between align-items-md-center border-bottom gap-3">
        <p class="seccion-descripcion">Cargá tus días y horarios</p>

        <div v-if="perfilCargado" class="d-flex flex-wrap gap-2 justify-content-md-end">
          <span v-if="edicionAbierta" class="estado-pill estado-verde px-3 py-2 d-inline-flex align-items-center w-auto">
            <i class="bi bi-pencil-square me-1"></i> Edición Abierta
          </span>
          <span v-else class="estado-pill estado-gris px-3 py-2 d-inline-flex align-items-center w-auto">
            <i class="bi bi-lock-fill me-1"></i> Edición Cerrada
          </span>
        </div>
      </div>

      <EstadoCargando v-if="cargandoPerfil" texto="Cargando tu disponibilidad" />
      <EstadoError v-else-if="!perfilCargado" @reintentar="cargarPerfil" />

      <div v-else class="card-body p-3 p-md-4">
        <h6 class="text-danger fw-bold text-uppercase mb-3 small espaciado-1">Movilidad</h6>
        <div class="row mb-4 border-bottom pb-3">
          <div class="col-12 d-flex flex-wrap gap-3 gap-md-4">
            <div class="form-check">
              <input id="disp-mov-auto" class="form-check-input" type="checkbox" value="auto" v-model="movilidadSeleccionada" :disabled="!edicionAbierta">
              <label class="form-check-label" for="disp-mov-auto">Auto</label>
            </div>
            <div class="form-check">
              <input id="disp-mov-moto" class="form-check-input" type="checkbox" value="moto" v-model="movilidadSeleccionada" :disabled="!edicionAbierta">
              <label class="form-check-label" for="disp-mov-moto">Moto</label>
            </div>
            <div class="form-check">
              <input id="disp-mov-transporte" class="form-check-input" type="checkbox" value="transporte publico" v-model="movilidadSeleccionada" :disabled="!edicionAbierta">
              <label class="form-check-label" for="disp-mov-transporte">Transporte Público</label>
            </div>
            <div class="form-check">
              <input id="disp-mov-bici" class="form-check-input" type="checkbox" value="bici" v-model="movilidadSeleccionada" :disabled="!edicionAbierta">
              <label class="form-check-label" for="disp-mov-bici">Bici</label>
            </div>
          </div>
        </div>

        <h6 class="text-danger fw-bold text-uppercase mb-3 small espaciado-1">Sábados</h6>
        <div class="row g-3 mb-4 border-bottom pb-4">
          <div class="col-12 col-md-4">
            <label class="form-label small fw-bold text-muted">Disponibilidad</label>
            <select aria-label="Disponibilidad" v-if="edicionAbierta" v-model="arbitro.disponibilidad_sabado" class="form-select form-select-sm">
              <option value="NO">NO</option>
              <option value="FT">FT (Full Time)</option>
              <option value="OTROS">OTROS</option>
            </select>
            <div v-else class="p-2 bg-light rounded fw-bold text-dark">{{ arbitro.disponibilidad_sabado }}</div>
          </div>
          <div v-if="arbitro.disponibilidad_sabado === 'OTROS'" class="col-6 col-md-4">
            <label class="form-label small fw-bold text-muted">Desde</label>
            <input aria-label="Desde" v-if="edicionAbierta" v-model="arbitro.disponibilidad_sabado_desde" type="time" class="form-control form-control-sm">
            <div v-else class="p-2 bg-light rounded fw-bold text-dark">{{ arbitro.disponibilidad_sabado_desde || '--:--' }}</div>
          </div>
          <div v-if="arbitro.disponibilidad_sabado === 'OTROS'" class="col-6 col-md-4">
            <label class="form-label small fw-bold text-muted">Hasta</label>
            <input aria-label="Hasta" v-if="edicionAbierta" v-model="arbitro.disponibilidad_sabado_hasta" type="time" class="form-control form-control-sm">
            <div v-else class="p-2 bg-light rounded fw-bold text-dark">{{ arbitro.disponibilidad_sabado_hasta || '--:--' }}</div>
          </div>
        </div>

        <h6 class="text-danger fw-bold text-uppercase mb-3 small espaciado-1">Domingos</h6>
        <div class="row g-3 mb-4 border-bottom pb-4">
          <div class="col-12 col-md-4">
            <label class="form-label small fw-bold text-muted">Disponibilidad</label>
            <select aria-label="Disponibilidad" v-if="edicionAbierta" v-model="arbitro.disponibilidad_domingo" class="form-select form-select-sm">
              <option value="NO">NO</option>
              <option value="FT">FT (Full Time)</option>
              <option value="OTROS">OTROS</option>
            </select>
            <div v-else class="p-2 bg-light rounded fw-bold text-dark">{{ arbitro.disponibilidad_domingo }}</div>
          </div>
          <div v-if="arbitro.disponibilidad_domingo === 'OTROS'" class="col-6 col-md-4">
            <label class="form-label small fw-bold text-muted">Desde</label>
            <input aria-label="Desde" v-if="edicionAbierta" v-model="arbitro.disponibilidad_domingo_desde" type="time" class="form-control form-control-sm">
            <div v-else class="p-2 bg-light rounded fw-bold text-dark">{{ arbitro.disponibilidad_domingo_desde || '--:--' }}</div>
          </div>
          <div v-if="arbitro.disponibilidad_domingo === 'OTROS'" class="col-6 col-md-4">
            <label class="form-label small fw-bold text-muted">Hasta</label>
            <input aria-label="Hasta" v-if="edicionAbierta" v-model="arbitro.disponibilidad_domingo_hasta" type="time" class="form-control form-control-sm">
            <div v-else class="p-2 bg-light rounded fw-bold text-dark">{{ arbitro.disponibilidad_domingo_hasta || '--:--' }}</div>
          </div>
        </div>

        <h6 class="text-danger fw-bold text-uppercase mb-3 small espaciado-1">Actividad Deportiva</h6>
        <div class="row g-3 mb-4">
          <div class="col-12 col-md-4">
            <label class="form-label small fw-bold text-muted">¿Juega al Handball?</label>
            <select aria-label="¿Juega al Handball?" v-if="edicionAbierta" v-model="arbitro.juega_handball" class="form-select form-select-sm">
              <option value="no">NO</option>
              <option value="si">SI</option>
            </select>
            <div v-else class="p-2 bg-light rounded fw-bold text-uppercase text-dark">{{ arbitro.juega_handball }}</div>
          </div>
          <div v-if="arbitro.juega_handball === 'si'" class="col-12 col-md-4">
            <label for="disp-club" class="form-label small fw-bold text-muted">Club</label>
            <BuscadorClub v-if="edicionAbierta" id="disp-club" v-model="arbitro.donde_juega" :opciones="opcionesClubes" :cargando="cargandoOpcionesHandball" chico />
            <div v-else class="p-2 bg-light rounded fw-bold text-dark">{{ arbitro.donde_juega || '-' }}</div>
          </div>
          <div v-if="arbitro.juega_handball === 'si'" class="col-12 col-md-4">
            <span class="form-label small fw-bold text-muted d-block">Categorías <span class="fw-normal">(podés elegir más de una)</span></span>
            <template v-if="edicionAbierta">
              <div v-if="cargandoOpcionesHandball" class="small text-muted p-2">
                <span class="spinner-border spinner-border-sm me-1"></span> Cargando categorías...
              </div>
              <div v-else-if="!arbitro.donde_juega" class="small text-muted fst-italic p-2 bg-light rounded">Elegí primero el club</div>
              <div v-else-if="!categoriasPorRama.length" class="small text-muted fst-italic p-2 bg-light rounded">El club no tiene categorías activas</div>
              <div v-else class="lista-categorias border rounded p-2">
                <div v-for="(grupo, g) in categoriasPorRama" :key="grupo.etiqueta" class="mb-1">
                  <div class="text-muted text-uppercase fw-bold" style="font-size: 0.7rem;">{{ grupo.etiqueta }}</div>
                  <div v-for="(c, k) in grupo.categorias" :key="grupo.etiqueta + c" class="form-check mb-0">
                    <input :id="`disp-cat-${g}-${k}`" v-model="categoriasElegidas" class="form-check-input" type="checkbox" :value="c">
                    <label class="form-check-label small" :for="`disp-cat-${g}-${k}`">{{ c }}</label>
                  </div>
                </div>
              </div>
            </template>
            <div v-else class="p-2 bg-light rounded fw-bold text-dark">{{ arbitro.categoria_handball || '-' }}</div>
          </div>
          <div class="col-12">
            <label class="form-label small fw-bold text-muted">Observaciones Generales</label>
            <textarea aria-label="Observaciones Generales" v-if="edicionAbierta" v-model="arbitro.observaciones" class="form-control form-control-sm" rows="2"></textarea>
            <div v-else class="p-2 bg-light rounded small text-dark">{{ arbitro.observaciones || 'Sin observaciones' }}</div>
          </div>
        </div>

        <h6 class="text-danger fw-bold text-uppercase mb-3 small border-top pt-4 espaciado-1">Familiares o DT en clubes</h6>
        <div class="mb-4">
          <div v-if="cargandoFamiliares" class="small text-muted"><span class="spinner-border spinner-border-sm me-1"></span> Cargando...</div>
          <EstadoError v-else-if="!familiaresCargados" @reintentar="cargarFamiliares" />
          <SeccionFamiliares
            v-else
            v-model:tiene="tieneFamiliares"
            v-model:familiares="familiares"
            :editable="edicionAbierta"
            :mostrar-errores="intentoGuardar"
            prefijo="disp-fam"
            clase-etiqueta="text-muted"
            chico
            @error="mensaje => toast({ titulo: 'Error', mensaje, tipo: 'danger' })"
          />
        </div>

        <h6 class="text-danger fw-bold text-uppercase mb-3 small border-top pt-4 espaciado-1">Ex-jugador o club con el que te identificás</h6>
        <div class="mb-4">
          <div v-if="cargandoVinculos" class="small text-muted"><span class="spinner-border spinner-border-sm me-1"></span> Cargando...</div>
          <EstadoError v-else-if="!vinculosCargados" @reintentar="cargarVinculos" />
          <SeccionClubesVinculados
            v-else
            v-model="vinculos"
            :editable="edicionAbierta"
            :mostrar-errores="intentoGuardar"
            prefijo="disp-vinc"
            clase-etiqueta="text-muted"
            chico
            @error="mensaje => toast({ titulo: 'Error', mensaje, tipo: 'danger' })"
          />
        </div>

        <button v-if="edicionAbierta" @click="guardarCambios" class="btn btn-danger rounded-pill w-100 fw-bold shadow-sm py-3 py-md-2" :disabled="cargando">
          <span v-if="cargando" class="spinner-border spinner-border-sm me-2"></span>
          ACTUALIZAR DISPONIBILIDAD
        </button>
      </div>
    </div>

    <!-- Sección de Historial y Cambios Manuales -->
    <div class="manual-section p-0 mx-auto mt-4 mb-5 w-100" style="background: transparent; box-shadow: none;">
        <div class="text-center text-white-50 sobre-fondo mb-3 small">
            <i class="bi bi-shield-lock-fill me-1"></i>
            Todas las modificaciones quedan registradas en el sistema.
        </div>

        <div class="card border-0 shadow-sm overflow-hidden mb-4 radio-12">
            <div class="card-header bg-white border-bottom py-3 ps-3">
                <h6 class="m-0 fw-bold text-dark small text-uppercase">Historial de Solicitudes</h6>
            </div>

            <div class="card-body p-0 bg-white">
                <!-- LISTA UNIFICADA (Reemplaza la tabla rígida) -->
                <div v-if="historialRectificaciones.length > 0" class="d-flex flex-column">
                    <!-- Encabezado de Columnas (Solo Escritorio) -->
                    <div class="row g-0 d-none d-md-flex bg-light border-bottom p-2 fw-bold text-uppercase text-muted" style="font-size: 0.7rem;">
                        <div class="col-md-2 ps-3">Fecha</div>
                        <div class="col-md-7">Mensaje</div>
                        <div class="col-md-3 text-center pe-3">Estado</div>
                    </div>

                    <!-- Filas de Datos -->
                    <div v-for="(h, i) in historialRectificaciones" :key="i" class="row g-0 align-items-center p-3 p-md-2 border-bottom bg-white item-historial">

                        <!-- HEADER MOBILE: Fecha y Estado -->
                        <div class="col-12 d-md-none mb-2 pb-2 border-bottom d-flex justify-content-between align-items-center">
                            <span class="small fw-bold text-dark">{{ h.fecha }}</span>
                            <span class="texto-065" :class="['estado-pill', claseEstadoSolicitud(h.estado)]">
                                {{ h.estado ? h.estado.toUpperCase() : 'ENVIADO' }}
                            </span>
                        </div>

                        <!-- COL 1: FECHA (Escritorio) -->
                        <div class="col-md-2 d-none d-md-block ps-3 small fw-bold text-dark">
                            {{ h.fecha }}
                        </div>

                        <!-- COL 2: MENSAJE (Ambos) -->
                        <div class="col-12 col-md-7 small text-dark lh-sm">
                            {{ h.mensaje }}
                            <div v-if="h.estado === 'rechazado' && h.motivo_rechazo" class="mt-2 p-2 rounded bg-danger-subtle text-danger-emphasis texto-pre-line" style="word-break: break-word;">
                                <strong>Motivo del rechazo:</strong> {{ h.motivo_rechazo }}
                            </div>
                        </div>

                        <!-- COL 3: ESTADO (Escritorio) -->
                        <div class="col-md-3 d-none d-md-flex justify-content-center pe-3">
                            <span class="texto-065 espaciado-05" :class="['estado-pill', claseEstadoSolicitud(h.estado)]">
                                {{ h.estado ? h.estado.toUpperCase() : 'ENVIADO' }}
                            </span>
                        </div>

                    </div>
                </div>

                <EstadoError v-else-if="errorHistorial" @reintentar="obtenerHistorialRectificaciones" />
                <div v-else class="text-center py-5 text-muted small bg-light">
                    <i class="bi bi-clock-history opacity-50 d-block mb-2" style="font-size: 32px;"></i>
                    Sin solicitudes previas de disponibilidad.
                </div>
            </div>
        </div>

        <div v-if="perfilCargado && !edicionAbierta" class="mt-4">
            <div class="alert alert-info border-0 shadow-sm mb-3 d-flex align-items-center p-3" style="background-color: var(--o-azul-fondo, #e0f7fa); color: var(--o-azul-texto, #006064); border-radius: 12px;">
                <i class="bi bi-info-circle-fill me-3 fs-5 d-none d-md-block"></i>
                <div class="small">
                    Informar cambios urgentes a <strong>secretaría y designaciones</strong>.
                </div>
            </div>

            <div class="p-3 p-md-4 rounded-4 shadow-lg" style="background: #0c1624; border: 1px dashed rgba(255,255,255,0.2);">
                <h6 class="text-white fw-bold small mb-2 text-uppercase">Informar cambio urgente</h6>
                <textarea aria-label="Detallá aquí tu cambio de horarios" v-model="solicitudCambio" class="form-control mb-3 custom-textarea p-3" rows="3" placeholder="Detallá aquí tu cambio de horarios..."></textarea>
                <button @click="enviarSolicitudRectificacion" class="btn btn-danger rounded-pill w-100 fw-bold py-3 py-md-2 shadow" :disabled="cargando || !solicitudCambio">
                    ENVIAR SOLICITUD FORMAL
                </button>
            </div>
        </div>
    </div>

  </div>
</template>

<script setup>
import { ref, computed, onMounted, watch, inject } from 'vue'
import { auth } from '@/api/auth'
import EstadoCargando from '@/components/comunes/EstadoCargando.vue'
import EstadoError from '@/components/comunes/EstadoError.vue'
import { cargarPerfilArbitro, elegirCampos, validarHorarios, CAMPOS_DISPONIBILIDAD } from '@/composables/usePerfilArbitro'
import { api } from '@/api/api'
import { useHead } from '@unhead/vue'
import { useOpcionesHandball, separarCategorias, unirCategorias, MAX_LARGO_CATEGORIAS } from '@/composables/useOpcionesHandball'
import { validarFamiliares, familiaresParaEnviar, familiaresDesdeServidor } from '@/composables/useFamiliares'
import SeccionFamiliares from '@/components/SeccionFamiliares.vue'
import BuscadorClub from '@/components/BuscadorClub.vue'
import SeccionClubesVinculados from '@/components/SeccionClubesVinculados.vue'
import { clubesVinculadosVacios, validarClubesVinculados, clubesVinculadosParaEnviar, clubesVinculadosDesdeServidor } from '@/composables/useClubesVinculados'

useHead({
  title: 'Disponibilidad Horaria | AAAB',
  meta: [
    { name: 'description', content: 'Gestioná tu disponibilidad horaria, movilidad y actividad deportiva.' }
  ],
})

// Inyección del notificador global
const toast = inject('toast')
// Empieza vacío: se llena con lo que hay hoy en el servidor (no con los datos del último inicio de sesión)
const arbitro = ref({})
const cargandoPerfil = ref(true)
const perfilCargado = ref(false)
const solicitudCambio = ref('')
const historialRectificaciones = ref([])
const cargando = ref(false)
const movilidadSeleccionada = ref([])
const edicionAbierta = computed(() => arbitro.value.permitir_edicion == 1)

const cargarPerfil = async () => {
  cargandoPerfil.value = true
  try {
    const perfil = await cargarPerfilArbitro()
    movilidadSeleccionada.value = perfil.movilidad ? perfil.movilidad.split(',') : []
    arbitro.value = {
      ...perfil,
      // La columna juega_handball es enum('SI','NO'): la base la devuelve en mayúscula
      // y el formulario trabaja con 'si' / 'no'.
      juega_handball: String(perfil.juega_handball || 'no').toLowerCase() === 'si' ? 'si' : 'no',
      donde_juega: perfil.donde_juega || null,
      categoria_handball: perfil.categoria_handball || null,
    }
    perfilCargado.value = true
  } catch (e) {
    console.error('cargarPerfil:', e)
  } finally {
    cargandoPerfil.value = false
  }
}

// ─── Clubes y categorías (mismo origen que el registro de árbitros) ──
const {
  cargando: cargandoOpcionesHandball,
  error: errorOpcionesHandball,
  cargar: cargarOpcionesHandball,
  opcionesClubes,
  categoriasPorRama,
} = useOpcionesHandball(
  () => arbitro.value.donde_juega,
  () => arbitro.value.categoria_handball,
  () => arbitro.value.genero,
)

watch(errorOpcionesHandball, (mensaje) => {
  if (mensaje) toast({ titulo: 'Error', mensaje, tipo: 'danger' })
})

// Checkboxes de categorías <-> texto separado por " | " en categoria_handball
const categoriasElegidas = computed({
  get: () => separarCategorias(arbitro.value.categoria_handball),
  set: (lista) => { arbitro.value.categoria_handball = unirCategorias(lista) || null },
})

const validarActividadDeportiva = () => {
  if (arbitro.value.juega_handball !== 'si') return true
  if (!arbitro.value.donde_juega || !categoriasElegidas.value.length) {
    toast({ titulo: 'Faltan datos', mensaje: 'Si jugás al handball, seleccioná tu club y al menos una categoría.', tipo: 'danger' })
    return false
  }
  if (String(arbitro.value.categoria_handball).length > MAX_LARGO_CATEGORIAS) {
    toast({ titulo: 'Demasiadas categorías', mensaje: 'Elegiste demasiadas categorías. Dejá solo en las que jugás actualmente.', tipo: 'danger' })
    return false
  }
  return true
}

const errorHistorial = ref(false)
const obtenerHistorialRectificaciones = async () => {
    errorHistorial.value = false
    try {
        const res = await api.get({
            entity: 'datos_personales',
            action: 'obtenerHistorial',
            payload: { tipo: "disponibilidad" }
        })

        errorHistorial.value = !res?.ok
        historialRectificaciones.value = res.payload || []
    } catch (error) {
        errorHistorial.value = true
        console.error("Error al cargar el historial de rectificaciones", error)
    }
}

onMounted(() => {
  cargarPerfil()
  obtenerHistorialRectificaciones()
  cargarFamiliares()
  cargarVinculos()
})

watch(movilidadSeleccionada, (nuevo) => {
  arbitro.value.movilidad = nuevo.join(',')
})

watch(() => arbitro.value.disponibilidad_sabado, (val) => {
  if (val !== 'OTROS') {
    arbitro.value.disponibilidad_sabado_desde = null
    arbitro.value.disponibilidad_sabado_hasta = null
  }
})

watch(() => arbitro.value.disponibilidad_domingo, (val) => {
  if (val !== 'OTROS') {
    arbitro.value.disponibilidad_domingo_desde = null
    arbitro.value.disponibilidad_domingo_hasta = null
  }
})

watch(() => arbitro.value.juega_handball, (nuevoValor) => {
  if (nuevoValor === 'no') {
    arbitro.value.donde_juega = null
    arbitro.value.categoria_handball = null
  }
})

// Al cambiar de club, la categoría anterior deja de ser válida
watch(() => arbitro.value.donde_juega, (nuevo, anterior) => {
  if (anterior !== undefined && nuevo !== anterior) arbitro.value.categoria_handball = null
})

// Las opciones se piden solo si hacen falta: edición abierta y juega al handball
watch(
  () => edicionAbierta.value && arbitro.value.juega_handball === 'si',
  (necesita) => { if (necesita) cargarOpcionesHandball() },
  { immediate: true }
)

// ─── Ex-jugador / club con el que se identifica ───────────────────
// Si no se pudo cargar, al guardar no se manda (para no borrar lo que ya estaba)
const vinculos = ref(clubesVinculadosVacios())
const vinculosCargados = ref(false)
const cargandoVinculos = ref(true)

const cargarVinculos = async () => {
  cargandoVinculos.value = true
  try {
    const res = await api.get({ entity: 'clubes_vinculados', action: 'obtenerMisClubesVinculados', payload: {} })
    if (!res?.ok) throw new Error(res?.message || 'No se pudieron cargar los clubes')
    vinculos.value = clubesVinculadosDesdeServidor(res.payload)
    vinculosCargados.value = true
  } catch (e) {
    console.error('cargarVinculos:', e)
  } finally {
    cargandoVinculos.value = false
  }
}

const guardarVinculos = async () => {
  if (!vinculosCargados.value) return
  const res = await api.post({
    entity: 'clubes_vinculados',
    action: 'guardarMisClubesVinculados',
    payload: clubesVinculadosParaEnviar(vinculos.value),
  })
  if (!res?.ok) throw new Error(res?.message || 'No se pudo guardar el ex-jugador / club con el que te identificás.')
}

// ─── Familiares en clubes (registro_arbitro.familiares) ────────────
// Igual que los clubes vinculados: si no se pudieron cargar, al guardar no se mandan
const familiaresCargados = ref(false)
const cargandoFamiliares = ref(true)
const tieneFamiliares = ref('no')
const familiares = ref([])
const intentoGuardar = ref(false)

const cargarFamiliares = async () => {
  cargandoFamiliares.value = true
  try {
    const res = await api.get({ entity: 'familiares', action: 'obtenerMisFamiliares', payload: {} })
    if (!res?.ok) throw new Error(res?.message)
    const datos = familiaresDesdeServidor(res.payload)
    tieneFamiliares.value = datos.tiene
    familiares.value = datos.familiares
    familiaresCargados.value = true
  } catch (e) {
    console.error('cargarFamiliares:', e)
  } finally {
    cargandoFamiliares.value = false
  }
}

const guardarFamiliares = async () => {
  if (!familiaresCargados.value) return
  const res = await api.post({
    entity: 'familiares',
    action: 'guardarMisFamiliares',
    payload: {
      tieneFamiliares: tieneFamiliares.value,
      familiares: familiaresParaEnviar(tieneFamiliares.value, familiares.value),
    },
  })
  if (!res?.ok) throw new Error(res?.message || 'No se pudieron guardar los familiares.')
}

const guardarCambios = async () => {
    intentoGuardar.value = true
    const errorHorarios = validarHorarios(arbitro.value)
    if (errorHorarios) {
      toast({ titulo: 'Revisá los horarios', mensaje: errorHorarios, tipo: 'danger' })
      return
    }
    if (!validarActividadDeportiva()) return
    const errorFamiliares = familiaresCargados.value ? validarFamiliares(tieneFamiliares.value, familiares.value) : ''
    if (errorFamiliares) {
      toast({ titulo: 'Revisá familiares / DT', mensaje: errorFamiliares, tipo: 'danger' })
      return
    }
    const errorVinculos = vinculosCargados.value ? validarClubesVinculados(vinculos.value) : ''
    if (errorVinculos) {
      toast({ titulo: 'Revisá ex-jugador / club', mensaje: errorVinculos, tipo: 'danger' })
      return
    }
    cargando.value = true
    try {
        const res = await api.post({
            entity: 'datos_personales',
            action: 'actualizarDatos',
            payload: {
                arbitro: elegirCampos(arbitro.value, CAMPOS_DISPONIBILIDAD)
            }
        })
        // El api devuelve { ok, payload }: el resultado real del PHP viene en res.payload
        if (res?.ok && res.payload?.success) {
            auth.updateUser(arbitro.value)
            try {
              await guardarFamiliares()
            } catch (e) {
              toast({ titulo: 'Atención', mensaje: `Se guardó tu disponibilidad, pero no los familiares / DT: ${e.message}`, tipo: 'danger' })
              return
            }
            try {
              await guardarVinculos()
            } catch (e) {
              toast({ titulo: 'Atención', mensaje: `Se guardó tu disponibilidad, pero no el ex-jugador / club: ${e.message}`, tipo: 'danger' })
              return
            }
            intentoGuardar.value = false
            toast({
              titulo: '¡Perfil Actualizado!',
              mensaje: familiaresCargados.value && vinculosCargados.value
                ? 'Tus datos se guardaron correctamente en el legajo.'
                : 'Se guardó tu disponibilidad. Los familiares o clubes que no se pudieron cargar quedaron como estaban.',
              tipo: 'success'
            })
        } else {
            toast({
              titulo: 'Error',
              mensaje: res?.payload?.message || res?.message || 'No se pudieron actualizar los datos.',
              tipo: 'danger'
            })
        }
    } catch {
        toast({
          titulo: 'Error de Conexión',
          mensaje: 'No pudimos conectar con el servidor para guardar los cambios.',
          tipo: 'danger'
        })
    } finally {
        cargando.value = false
    }
}

const enviarSolicitudRectificacion = async () => {
    if (!solicitudCambio.value.trim()) return
    cargando.value = true
    try {
        const res = await api.post({
            entity: 'datos_personales',
            action: 'rectificarDatos',
            payload: {
                tipo: "disponibilidad",
                mensaje: "RECTIFICACIÓN: " + solicitudCambio.value
            }
        })

        if (res.ok || res.success) {
            toast({
                titulo: 'Solicitud Enviada',
                mensaje: 'Tu pedido de rectificación fue enviado a la asociación.',
                tipo: 'success'
            })
            solicitudCambio.value = ''
            await obtenerHistorialRectificaciones()
        } else {
            throw new Error()
        }
    } catch {
        toast({
            titulo: 'Error',
            mensaje: 'No se pudo enviar la solicitud.',
            tipo: 'danger'
        })
    } finally {
        cargando.value = false
    }
}

// Color del estado de una solicitud de cambios (sin estado = enviada, pendiente de revisión)
const claseEstadoSolicitud = (estado) => (estado ? 'estado-' + estado : 'estado-enviado')
</script>

<style scoped>
/* ====================================================
   COMPONENTES Y UTILIDADES
   ==================================================== */
.form-control-sm, .form-select-sm {
  border-radius: 8px;
  padding: 0.5rem;
}

.btn-danger {
  background-color: #dc2626 !important;
  border: none;
}

.text-white-50 {
  color: rgba(255, 255, 255, 0.5) !important;
}

.custom-textarea {
  background-color: var(--o-tarjeta, #ffffff) !important;
  color: var(--o-texto, #000000) !important;
  border: none;
  border-radius: 8px;
}

.custom-textarea::placeholder {
  color: var(--o-texto-suave, #6c757d);
}

.badge {
  letter-spacing: 1px;
}

/* ====================================================
   EFECTO HOVER PARA LA LISTA DE HISTORIAL
   ==================================================== */
.item-historial {
  transition: background-color 0.2s ease;
}

.item-historial:hover {
  background-color: var(--o-superficie, #f8fafc) !important;
}

.lista-categorias { max-height: 220px; overflow-y: auto; background: var(--o-tarjeta, #fff); }

</style>
