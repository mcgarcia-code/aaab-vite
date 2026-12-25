<template>
  <div class="container-fluid py-0 animate__animated animate__fadeIn">

   <div class="card shadow border-0 overflow-hidden mx-auto mb-4 w-100 radio-15">
      <div class="card-header bg-white py-3 d-flex flex-column flex-md-row justify-content-between align-items-md-center border-bottom gap-3">
        <p class="seccion-descripcion">Modificá tus datos personales</p>

        <div v-if="perfilCargado" class="d-flex flex-wrap gap-2 justify-content-md-end">
            <span v-if="edicionAbierta" class="estado-pill estado-verde px-3 py-2 d-inline-flex align-items-center w-auto">
                <i class="bi bi-pencil-square me-1"></i> Edición Abierta
            </span>
            <span v-else class="estado-pill estado-gris px-3 py-2 d-inline-flex align-items-center w-auto">
                <i class="bi bi-lock-fill me-1"></i> Edición Cerrada
            </span>
        </div>
      </div>

      <EstadoCargando v-if="cargandoPerfil" texto="Cargando tus datos" />
      <EstadoError v-else-if="!perfilCargado" @reintentar="cargarPerfil" />

      <div v-else class="card-body p-3 p-md-4">
        <div class="row g-4 mb-4 border-bottom pb-4">
            <div class="col-12 col-md-4">
                <label class="d-block small text-muted mb-1 text-uppercase fw-bold">Nombre y Apellido</label>
                <span class="fs-5 fw-bold text-dark">{{ arbitro.nombre }} {{ arbitro.apellido }}</span>
            </div>
            <div class="col-12 col-md-2">
                <label class="d-block small text-muted mb-1 text-uppercase fw-bold">DNI</label>
                <span class="fs-5 fw-bold text-dark">{{ arbitro.dni }}</span>
            </div>
            <div class="col-12 col-md-6 text-md-end">
                <label class="d-block small text-muted mb-1 text-uppercase fw-bold text-md-end">Grupo Arbitral y Estado</label>
                <div class="d-flex flex-wrap justify-content-md-end gap-2 align-items-center mt-1">
                    <span class="badge bg-dark fs-6 rounded-pill px-3 py-2 shadow-sm">
                        {{ arbitro.grupo }} {{ arbitro.subgrupo ? '- ' + arbitro.subgrupo : '' }}
                    </span>
                    <span v-if="arbitro.es_activo == 1" class="estado-pill estado-verde px-3 py-2 d-flex align-items-center gap-1 texto-085">
                        <i class="bi bi-check-circle-fill"></i> En actividad
                    </span>
                    <span v-else class="estado-pill estado-gris px-3 py-2 d-flex align-items-center gap-1 texto-085">
                        <i class="bi bi-x-circle-fill"></i> Inactivo
                    </span>
                </div>
            </div>
        </div>

        <TarjetaAptoMedico />

        <h6 class="text-danger fw-bold text-uppercase mb-3 texto-08 espaciado-1">Información de contacto</h6>
        <div class="row g-3 mb-5">
            <div class="col-12 col-md-3">
                <label class="small text-muted mb-1 d-block">Fecha de Nacimiento</label>
                <div v-if="edicionAbierta" class="date-custom-wrapper" :data-date="arbitro.fecha_nacimiento ? mostrarFechaArg(arbitro.fecha_nacimiento) : 'Seleccionar fecha'">
                    <input aria-label="Fecha de Nacimiento" type="date" v-model="arbitro.fecha_nacimiento" class="form-control form-control-sm input-fecha-nativa">
                </div>
                <span v-else class="fw-bold text-dark d-block p-2 bg-light rounded">
                    {{ mostrarFechaArg(arbitro.fecha_nacimiento) }}
                </span>
            </div>
            <div class="col-12 col-md-5">
                <label class="small text-muted mb-1 d-block">Email</label>
                <input aria-label="Email" v-if="edicionAbierta" v-model.trim="arbitro.email" type="email" maxlength="100" class="form-control form-control-sm">
                <span v-else class="fw-bold text-dark d-block p-2 bg-light rounded text-break">{{ arbitro.email }}</span>
            </div>
            <div class="col-12 col-md-4">
                <label class="small text-muted mb-1 d-block">Celular</label>
                <input aria-label="Celular" v-if="edicionAbierta" v-model.trim="arbitro.celular" type="tel" maxlength="30" class="form-control form-control-sm">
                <span v-else class="fw-bold text-dark d-block p-2 bg-light rounded">{{ arbitro.celular }}</span>
            </div>
            <div class="col-12 col-md-6">
                <label class="small text-muted mb-1 d-block">Género</label>
                <select aria-label="Género" v-if="edicionAbierta" v-model="arbitro.genero" class="form-select form-select-sm">
                    <option value="">Seleccionar...</option>
                    <option value="masculino">Masculino</option>
                    <option value="femenino">Femenino</option>
                    <option value="x">X</option>
                    <option value="otro">Otro</option>
                </select>
                <span v-else class="fw-bold text-dark d-block p-2 bg-light rounded">{{ generoLabel(arbitro.genero) }}</span>
            </div>
            <div class="col-12 col-md-6">
                <label class="small text-muted mb-1 d-block">Fecha de Ingreso a la AAAB</label>
                <div v-if="edicionAbierta" class="date-custom-wrapper" :data-date="arbitro.fecha_ingreso ? mostrarFechaArg(arbitro.fecha_ingreso) : 'Seleccionar fecha'">
                    <input aria-label="Fecha de Ingreso a la AAAB" type="date" v-model="arbitro.fecha_ingreso" class="form-control form-control-sm input-fecha-nativa">
                </div>
                <span v-else class="fw-bold text-dark d-block p-2 bg-light rounded">{{ arbitro.fecha_ingreso ? mostrarFechaArg(arbitro.fecha_ingreso) : '-' }}</span>
            </div>
            <div class="col-12">
                <label class="small text-muted mb-1 d-block">Dirección Residencial</label>
                <input aria-label="Dirección Residencial" v-if="edicionAbierta" v-model="arbitro.direccion" type="text" class="form-control form-control-sm">
                <span v-else class="fw-bold text-dark d-block p-2 bg-light rounded">{{ arbitro.direccion }}</span>
            </div>
            <div class="col-12 col-md-6">
                <label class="small text-muted mb-1 d-block">Provincia</label>
                <select aria-label="Provincia" v-if="edicionAbierta" v-model="arbitro.provincia" class="form-select form-select-sm">
                    <option v-for="p in opciones.provincias" :key="p.id" :value="p.id">{{ p.nombre }}</option>
                </select>
                <span v-else class="fw-bold text-dark d-block p-2 bg-light rounded">{{ arbitro.nombre_provincia }}</span>
            </div>
            <div class="col-12 col-md-6">
                <label class="small text-muted mb-1 d-block">Localidad</label>
                <select aria-label="Localidad" v-if="edicionAbierta" v-model="arbitro.localidad" class="form-select form-select-sm">
                    <option v-for="l in localidadesFiltradas" :key="l.id" :value="l.id">{{ l.nombre }}</option>
                </select>
                <span v-else class="fw-bold text-dark d-block p-2 bg-light rounded">{{ arbitro.nombre_localidad }}</span>
            </div>
        </div>

        <h6 class="text-danger fw-bold text-uppercase mb-3 texto-08 espaciado-1">Contacto de Emergencia</h6>
        <div class="row g-3 border-bottom pb-5">
            <div class="col-12 col-md-6">
                <label class="small text-muted mb-1 d-block">Tel. de Emergencia</label>
                <input aria-label="Tel. de Emergencia" v-if="edicionAbierta" v-model="arbitro.telefonocontacto" type="text" class="form-control form-control-sm">
                <span v-else class="fw-bold text-dark d-block p-2 bg-light rounded">{{ arbitro.telefonocontacto }}</span>
            </div>
            <div class="col-12 col-md-6">
                <label class="small text-muted mb-1 d-block">Parentesco</label>
                <input aria-label="Parentesco" v-if="edicionAbierta" v-model="arbitro.parentescocontacto" type="text" class="form-control form-control-sm">
                <span v-else class="fw-bold text-dark d-block p-2 bg-light rounded">{{ arbitro.parentescocontacto }}</span>
            </div>
        </div>

        <h6 class="text-danger fw-bold text-uppercase mb-3 mt-4 texto-08 espaciado-1">Seguridad</h6>
        <div class="row g-3 align-items-end">
            <div class="col-12 col-md-4">
                <label for="mis-datos-password" class="small text-muted mb-1 d-block">Nueva Contraseña</label>
                <InputPassword id="mis-datos-password" v-model="nuevaPassword" autocomplete="new-password" maxlength="72" class="form-control form-control-sm py-2" :placeholder="`Mínimo ${LARGO_MINIMO_PASSWORD} caracteres`" />
            </div>
            <div class="col-12 col-md-4">
                <label for="mis-datos-password-repetida" class="small text-muted mb-1 d-block">Repetir Nueva Contraseña</label>
                <InputPassword id="mis-datos-password-repetida" v-model="passwordRepetida" autocomplete="new-password" maxlength="72" class="form-control form-control-sm py-2" />
            </div>
            <div class="col-12 col-md-4">
                <button @click="cambiarPassword" class="btn btn-light border btn-sm w-100 fw-bold py-2 shadow-sm" :disabled="cargando || !nuevaPassword">
                    <span v-if="cargando" class="spinner-border spinner-border-sm me-2"></span>
                    ACTUALIZAR CLAVE
                </button>
            </div>
        </div>

        <div v-if="edicionAbierta" class="mt-4 pt-4 border-top">
            <button @click="guardarCambios" class="btn btn-danger rounded-pill w-100 fw-bold shadow-sm py-3 py-md-2" :disabled="cargando">
                <span v-if="cargando" class="spinner-border spinner-border-sm me-2"></span>
                GUARDAR CAMBIOS EN LEGAJO
            </button>
        </div>
      </div>
    </div>

    <div class="card border-0 shadow mx-auto mb-4 overflow-hidden w-100 radio-15">
        <div class="card-header bg-white py-3 ps-3 border-bottom">
            <h6 class="m-0 fw-bold text-dark small text-uppercase">Historial de Rectificaciones</h6>
        </div>
        <div class="card-body p-0 bg-white">
            <!-- LISTA UNIFICADA (Reemplaza la tabla rígida) -->
            <div v-if="historialRectificaciones.length > 0" class="d-flex flex-column">

                <!-- Encabezado de Columnas (Solo Escritorio) -->
                <div class="row g-0 d-none d-md-flex bg-light border-bottom p-2 fw-bold text-uppercase text-muted" style="font-size: 0.7rem;">
                    <div class="col-md-2 ps-3">Fecha</div>
                    <div class="col-md-7">Mensaje de Solicitud</div>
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
                Sin solicitudes de rectificación previas.
            </div>
        </div>
    </div>

    <div v-if="perfilCargado && !edicionAbierta" class="manual-section p-0 mx-auto mt-4 w-100" style="background: transparent; box-shadow: none;">
        <div class="text-center text-white-50 sobre-fondo mb-3 small">
            <i class="bi bi-info-circle-fill me-1"></i>
            La edición directa está cerrada. Podés enviar una solicitud formal aquí.
        </div>

        <div class="p-3 p-md-4 rounded-4 shadow-lg" style="background: #0c1624; border: 1px dashed rgba(255,255,255,0.2);">
            <h6 class="text-white fw-bold small mb-2 text-uppercase">Solicitar Rectificación</h6>
            <p class="small text-white-50 mb-3 texto-08">
                Si necesitás corregir datos personales (DNI, Fecha de Nac., etc.), detallalo a continuación.
            </p>

            <textarea aria-label="Ej: Hola, necesito corregir mi DNI, el correcto es"
                v-model="solicitudCambio"
                class="form-control mb-3 custom-textarea p-3"
                rows="3"
                placeholder="Ej: Hola, necesito corregir mi DNI, el correcto es..."
            ></textarea>

            <button
                @click="enviarSolicitudRectificacion"
                class="btn btn-danger rounded-pill w-100 fw-bold py-3 py-md-2 shadow"
                :disabled="cargando || !solicitudCambio"
            >
                ENVIAR SOLICITUD DE CAMBIO
            </button>
        </div>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, onMounted, watch, inject } from 'vue'
import { fechaDMA } from '@/utils/fechas'
import { api } from '@/api/api'
import { auth } from '@/api/auth'
import { useHead } from '@unhead/vue'
import EstadoCargando from '@/components/comunes/EstadoCargando.vue'
import EstadoError from '@/components/comunes/EstadoError.vue'
import { cargarPerfilArbitro, elegirCampos, validarContacto, validarPassword, CAMPOS_CONTACTO, LARGO_MINIMO_PASSWORD } from '@/composables/usePerfilArbitro'
import InputPassword from '@/components/comunes/InputPassword.vue'
import TarjetaAptoMedico from '@/components/comunes/apto-medico/TarjetaAptoMedico.vue'

useHead({
  title: 'Mis Datos | AAAB',
  meta: [
    { name: 'description', content: 'Mis datos personales y de contacto.' },
    { property: 'og:title', content: 'Mis Datos | AAAB' },
    { property: 'og:image', content: 'https://arbitroshandball.com.ar/logo.png' }
  ],
})

// Inyectamos el notificador global
const toast = inject('toast')
// Empieza vacío: se llena con lo que hay hoy en el servidor (no con los datos del último inicio de sesión)
const arbitro = ref({})
const cargandoPerfil = ref(true)
const perfilCargado = ref(false)

// Los <input type="date"> solo aceptan 'YYYY-MM-DD'. Si la fecha viene con hora
// (ej: '1990-05-15 00:00:00') el input queda en blanco y podría perderse al guardar.
// Recortamos a los primeros 10 caracteres para que se muestre y edite bien.
const soloFecha = (f) => (f ? String(f).slice(0, 10) : '')

const opciones = ref({ provincias: [], localidades: [] })
const localidadesFiltradas = ref([])
const cargando = ref(false)
const solicitudCambio = ref('')
const historialRectificaciones = ref([])
const nuevaPassword = ref('')
const passwordRepetida = ref('')
const edicionAbierta = computed(() => arbitro.value.permitir_edicion == 1)

const mostrarFechaArg = (fecha) => fechaDMA(fecha)

const generoLabel = (genero) => {
    const labels = { masculino: 'Masculino', femenino: 'Femenino', x: 'X', otro: 'Otro' }
    return labels[genero] || '-'
}

const errorHistorial = ref(false)
const obtenerHistorialRectificaciones = async () => {
    errorHistorial.value = false
    try {
        const res = await api.get({
            entity: 'datos_personales',
            action: 'obtenerHistorial',
            payload: { tipo: "datos_personales" }
        })
        errorHistorial.value = !res?.ok
        historialRectificaciones.value = res.payload || []
    } catch (error) {
        errorHistorial.value = true
        console.error("Error al cargar el historial de rectificaciones", error)
    }
}

const cargarPerfil = async () => {
    cargandoPerfil.value = true
    try {
        const perfil = await cargarPerfilArbitro()
        arbitro.value = { ...perfil, fecha_nacimiento: soloFecha(perfil.fecha_nacimiento), fecha_ingreso: soloFecha(perfil.fecha_ingreso) }
        perfilCargado.value = true
    } catch (e) {
        console.error('cargarPerfil:', e)
    } finally {
        cargandoPerfil.value = false
    }

    if (edicionAbierta.value) {
        try {
            const { payload } = await api.getCacheado({
                entity: 'localidades',
                action: 'obtenerProvinciasLocalidades'
            })

            opciones.value = payload

            if (arbitro.value.provincia) {
                filtrarLocalidades(arbitro.value.provincia)
            }
        } catch (error) {
            console.error("Error al cargar provincias/localidades", error)
        }
    }
}

onMounted(() => {
    cargarPerfil()
    obtenerHistorialRectificaciones()
})

const filtrarLocalidades = (provId) => {
    if (!opciones.value.localidades || !edicionAbierta.value) return

    localidadesFiltradas.value = opciones.value.localidades.filter(
        l => l.provincia_id == provId
    )
}

watch(() => arbitro.value.provincia, (nuevoId) => {
    if (edicionAbierta.value) {
        filtrarLocalidades(nuevoId)
    }
})

const guardarCambios = async () => {
    const errorContacto = validarContacto(arbitro.value)
    if (errorContacto) {
        toast({ titulo: 'Revisá los datos', mensaje: errorContacto, tipo: 'danger' })
        return
    }
    cargando.value = true
    try {
        const res = await api.post({
            entity: 'datos_personales',
            action: 'actualizarDatos',
            payload: {
                arbitro: elegirCampos(arbitro.value, CAMPOS_CONTACTO)
            }
        })
        // El api devuelve { ok, payload }: el resultado real del PHP viene en res.payload
        if (res?.ok && res.payload?.success) {
            toast({
              titulo: '¡Perfil Actualizado!',
              mensaje: 'Tus datos se guardaron correctamente en el legajo.',
              tipo: 'success'
            })
            auth.updateUser(arbitro.value)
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

const cambiarPassword = async () => {
    const errorPassword = validarPassword(nuevaPassword.value, passwordRepetida.value)
    if (errorPassword) {
        toast({ titulo: 'Revisá la contraseña', mensaje: errorPassword, tipo: 'danger' })
        return
    }

    cargando.value = true
    try {
        const res = await api.post({
            entity: 'arbitros',
            action: 'actualizarPassword',
            payload: {
                password: nuevaPassword.value
            }
        })
        if (res.ok) {
            toast({
              titulo: '¡Clave Actualizada!',
              mensaje: 'Tu nueva contraseña ha sido guardada con éxito.',
              tipo: 'success'
            })
            nuevaPassword.value = ''
            passwordRepetida.value = ''
        } else {
            toast({
              titulo: 'Error',
              mensaje: res.message || 'No se pudo cambiar la contraseña.',
              tipo: 'danger'
            })
        }
    } catch {
        toast({
          titulo: 'Error',
          mensaje: 'Hubo un problema al intentar actualizar tu contraseña.',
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
                tipo: "datos_personales",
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
   ESTILOS BASE Y COMPONENTES
   ==================================================== */
.form-control-sm, .form-select-sm {
  border-radius: 8px;
  padding: 0.5rem;
}

.manual-section {
  background-color: #0c1624;
  border-radius: 16px;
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
   EFECTO HOVER DE LA LISTA HISTORIAL
   ==================================================== */
.item-historial {
  transition: background-color 0.2s ease;
}

.item-historial:hover {
  background-color: var(--o-superficie, #f8fafc) !important;
}

</style>
