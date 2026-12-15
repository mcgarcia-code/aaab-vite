<template>
  <div class="full-screen-wrapper px-3 px-md-4">
    <div class="admin-panel animate__animated animate__fadeIn">

      <!-- NUEVA NOTIFICACIÓN -->
      <div class="card shadow border-0 w-100 mx-auto bg-white mb-4 radio-12 overflow-hidden">
        <div class="card-header bg-white py-3 border-bottom">
          <p class="seccion-descripcion">Mensajes a todos los árbitros o por grupo: llegan a la campanita del panel y como notificación al celular de quienes activaron los avisos.</p>
        </div>

        <div class="card-body bg-white p-3 p-md-4">
          <form class="row g-4" novalidate @submit.prevent="confirmarEnvio">
            <div class="col-12 col-lg-7 d-flex flex-column gap-3">
              <div>
                <label for="push-titulo" class="form-label small fw-bold mb-1">Título *</label>
                <input
                  id="push-titulo"
                  v-model="form.titulo"
                  type="text"
                  class="form-control shadow-none"
                  :class="{ 'is-invalid': errores.titulo }"
                  :maxlength="LARGO_TITULO"
                  placeholder="Ej: Reunión general del sábado"
                >
                <div class="d-flex justify-content-between small mt-1">
                  <span class="text-danger">{{ errores.titulo }}</span>
                  <span class="text-muted">{{ form.titulo.length }}/{{ LARGO_TITULO }}</span>
                </div>
              </div>

              <div>
                <label for="push-mensaje" class="form-label small fw-bold mb-1">Mensaje *</label>
                <textarea
                  id="push-mensaje"
                  v-model="form.mensaje"
                  rows="4"
                  class="form-control shadow-none"
                  :class="{ 'is-invalid': errores.mensaje }"
                  :maxlength="LARGO_MENSAJE"
                  placeholder="Escribí el mensaje que van a recibir los árbitros"
                ></textarea>
                <div class="d-flex justify-content-between small mt-1">
                  <span class="text-danger">{{ errores.mensaje }}</span>
                  <span class="text-muted">{{ form.mensaje.length }}/{{ LARGO_MENSAJE }}</span>
                </div>
                <div class="form-text">El celular muestra un resumen (unos {{ LARGO_RESUMEN_PUSH }} caracteres) sin formato. El mensaje completo, con sus renglones, se lee en «Avisos» del panel y en el email. Poné lo importante al principio.</div>
              </div>

              <fieldset>
                <legend class="form-label small fw-bold mb-2">¿A quiénes?</legend>
                <div class="d-flex flex-column flex-sm-row gap-2">
                  <label class="opcion-destino flex-fill" :class="{ activa: form.destino === 'todos' }">
                    <input v-model="form.destino" type="radio" value="todos" class="form-check-input mt-0">
                    <span><i class="bi bi-people-fill me-1"></i>Todos los árbitros activos</span>
                  </label>
                  <label class="opcion-destino flex-fill" :class="{ activa: form.destino === 'grupos' }">
                    <input v-model="form.destino" type="radio" value="grupos" class="form-check-input mt-0">
                    <span><i class="bi bi-diagram-3 me-1"></i>Algunos grupos</span>
                  </label>
                </div>

                <div v-if="form.destino === 'grupos'" class="border rounded-3 mt-2 p-2" :class="{ 'border-danger': errores.grupos }">
                  <div class="d-flex justify-content-between align-items-center px-1 mb-1">
                    <span class="small text-muted">{{ form.grupos.length }} de {{ grupos.length }} grupos</span>
                    <div class="d-flex gap-2">
                      <button type="button" class="btn btn-link btn-sm p-0 text-decoration-none" @click="form.grupos = grupos.map(g => g.id)">Todos</button>
                      <button type="button" class="btn btn-link btn-sm p-0 text-decoration-none" @click="form.grupos = []">Ninguno</button>
                    </div>
                  </div>
                  <EstadoCargando v-if="cargandoGrupos" texto="Cargando grupos" />
                  <div v-else class="lista-grupos row g-0">
                    <div v-for="g in grupos" :key="g.id" class="col-12 col-sm-6">
                      <div class="form-check mb-1">
                        <input :id="`push-grupo-${g.id}`" v-model="form.grupos" :value="g.id" type="checkbox" class="form-check-input">
                        <label :for="`push-grupo-${g.id}`" class="form-check-label small">{{ nombreGrupo(g) }}</label>
                      </div>
                    </div>
                  </div>
                  <div v-if="errores.grupos" class="small text-danger px-1">{{ errores.grupos }}</div>
                </div>
              </fieldset>

              <div class="form-check">
                <input id="push-email" v-model="form.email" type="checkbox" class="form-check-input">
                <label for="push-email" class="form-check-label small">
                  <b>También por email</b>
                  <span class="text-muted d-block">Se suma al tope de ~450 mails por día de la casilla de la AAAB.</span>
                </label>
              </div>
            </div>

            <!-- VISTA PREVIA Y DESTINATARIOS -->
            <div class="col-12 col-lg-5 d-flex flex-column gap-3">
              <div>
                <span class="form-label small fw-bold mb-1 d-block">Así se ve en el celular</span>
                <div class="vista-celular rounded-4 p-3">
                  <div class="noti-previa rounded-4 p-3">
                    <div class="d-flex align-items-center gap-2 small text-muted">
                      <img src="/android-chrome-192x192.png" alt="" width="20" height="20" class="rounded-circle bg-white">
                      AAAB · ahora
                    </div>
                    <div class="fw-bold mt-1 text-break">{{ form.titulo.trim() || 'Título del mensaje' }}</div>
                    <div class="small texto-previa text-break">{{ resumen || 'El mensaje que escribas aparece acá.' }}</div>
                  </div>
                </div>
              </div>

              <div class="destinatarios border rounded-3 p-3 small" aria-live="polite">
                <template v-if="conteo">
                  <div class="d-flex align-items-center gap-2 fw-bold fs-6">
                    <i class="bi bi-people text-danger"></i>Le llega a {{ conteo.arbitros }} {{ conteo.arbitros === 1 ? 'árbitro' : 'árbitros' }}
                  </div>
                  <ul class="list-unstyled mb-0 mt-2 d-flex flex-column gap-1 text-muted">
                    <li><i class="bi bi-bell me-1"></i>En la campanita del panel: {{ conteo.arbitros }}</li>
                    <li><i class="bi bi-phone me-1"></i>Notificación en el celular: {{ conteo.conPush }} (los que activaron los avisos)</li>
                    <li v-if="form.email"><i class="bi bi-envelope me-1"></i>Por email: {{ conteo.conEmail }}</li>
                  </ul>
                </template>
                <span v-else-if="form.destino === 'grupos' && !form.grupos.length" class="text-muted">Elegí los grupos para ver a cuántos les llega.</span>
                <span v-else class="text-muted"><span class="spinner-border spinner-border-sm me-1"></span>Contando destinatarios…</span>
              </div>

              <CuandoEnviar v-model:programar="form.programar" v-model:fecha="form.fecha" :error="errores.fecha" nombre="notificaciones_generales-cuando" />

              <button type="submit" class="btn btn-danger fw-bold rounded-pill py-2" :disabled="enviando">
                <span v-if="enviando" class="spinner-border spinner-border-sm me-1"></span>
                <i v-else :class="['bi', form.programar ? 'bi-clock' : 'bi-send', 'me-1']"></i>{{ enviando ? 'Guardando…' : (form.programar ? 'Programar notificación' : 'Enviar notificación') }}
              </button>
            </div>
          </form>
        </div>
      </div>

      <!-- HISTORIAL -->
      <div class="card shadow border-0 w-100 mx-auto bg-white mb-4 radio-12 overflow-hidden">
        <div class="card-header bg-white py-3 border-bottom d-flex justify-content-between align-items-center gap-2">
          <p class="seccion-descripcion mb-0">Enviadas y programadas · últimas {{ historial.length }}</p>
          <BotonHerramienta tipo="actualizar" :cargando="cargandoHistorial" @click="cargarHistorial" />
        </div>
        <div class="card-body bg-white p-3 p-md-4">
          <EstadoCargando v-if="cargandoHistorial && !historial.length" texto="Cargando historial" />
          <EstadoVacio v-else-if="!historial.length" :error="errorCarga" @reintentar="cargarHistorial" icono="bi-megaphone" titulo="Todavía no se envió ninguna" />
          <ul v-else class="list-unstyled d-flex flex-column gap-2 mb-0">
            <li v-for="n in historial" :key="n.id" class="border rounded-3 p-3" :class="{ 'border-warning': n.estado === 'programada', 'opacity-75': n.estado === 'cancelada' }">
              <div class="d-flex flex-column flex-md-row justify-content-between gap-1">
                <span class="fw-bold text-break">{{ n.titulo }}</span>
                <span class="small text-muted text-nowrap">{{ n.estado === 'programada' ? 'Programada por' : n.fecha + ' ·' }} {{ n.enviadoPor }}</span>
              </div>
              <p class="small mb-2 mt-1 text-break texto-multilinea">{{ n.mensaje }}</p>
              <div class="d-flex flex-wrap gap-1">
                <span class="badge rounded-pill text-bg-light border"><i class="bi bi-people me-1"></i>{{ n.destino }}</span>
                <span v-if="n.estado === 'enviada'" class="badge rounded-pill text-bg-light border">{{ n.cantidad }} {{ n.cantidad === 1 ? 'árbitro' : 'árbitros' }}</span>
                <span v-if="n.conEmail" class="badge rounded-pill text-bg-light border"><i class="bi bi-envelope me-1"></i>También por email</span>
                <span v-if="n.estado === 'programada'" class="estado-pill estado-ambar"><i class="bi bi-clock me-1"></i>Sale el {{ n.programadaPara }}</span>
                <span v-else-if="n.estado === 'enviando'" class="estado-pill estado-azul"><i class="bi bi-hourglass-split me-1"></i>Enviándose</span>
                <span v-else-if="n.estado === 'cancelada'" class="estado-pill estado-gris"><i class="bi bi-x-circle me-1"></i>Cancelada (era para el {{ n.programadaPara }})</span>
                <span v-else-if="n.estado === 'error'" class="estado-pill estado-rojo"><i class="bi bi-exclamation-triangle me-1"></i>No se pudo enviar</span>
                <span v-else-if="n.programadaPara" class="badge rounded-pill text-bg-light border"><i class="bi bi-clock-history me-1"></i>Programada</span>
              </div>
              <button v-if="n.estado === 'programada'" type="button" class="btn btn-outline-danger btn-sm fw-bold rounded-pill px-3 mt-2" :disabled="cancelando === n.id" @click="confirmarCancelacion(n)">
                <span v-if="cancelando === n.id" class="spinner-border spinner-border-sm me-1"></span>Cancelar el envío
              </button>
            </li>
          </ul>
        </div>
      </div>

    </div>
  </div>
</template>

<script setup>
import { ref, reactive, computed, watch, inject, onMounted } from 'vue'
import { useHead } from '@unhead/vue'
import { api, listaDe } from '@/api/api'
import BotonHerramienta from '@/components/comunes/BotonHerramienta.vue'
import EstadoCargando from '@/components/comunes/EstadoCargando.vue'
import EstadoVacio from '@/components/comunes/EstadoVacio.vue'
import CuandoEnviar from '@/components/comunes/push/CuandoEnviar.vue'
import { validarProgramacion, textoProgramacion } from '@/utils/programacion'

useHead({
  title: 'Notificaciones push | AAAB',
  meta: [{ name: 'description', content: 'Mensajes de Secretaría a todos los árbitros o por grupo.' }]
})

const toast = inject('toast')
const notificar = inject('notificar')

const LARGO_TITULO = 80
const LARGO_MENSAJE = 500

// Igual que ColaEnvios::resumenPush en el back: lo que se ve en la notificación del celular
const LARGO_RESUMEN_PUSH = 180

const form = reactive({ titulo: '', mensaje: '', destino: 'todos', grupos: [], email: false, programar: false, fecha: '' })

const resumen = computed(() => {
  const texto = form.mensaje.replace(/\r/g, '').replace(/[ \t]+/g, ' ').replace(/\n{3,}/g, '\n\n').trim()
  if (texto.length <= LARGO_RESUMEN_PUSH) return texto
  let corte = texto.slice(0, LARGO_RESUMEN_PUSH)
  const espacio = Math.max(corte.lastIndexOf(' '), corte.lastIndexOf('\n'))
  if (espacio > LARGO_RESUMEN_PUSH * 0.6) corte = corte.slice(0, espacio)
  return corte.replace(/[\s,.;:]+$/, '') + '… Tocá para leer el mensaje completo.'
})
const errores = reactive({})
const enviando = ref(false)

const grupos = ref([])
const cargandoGrupos = ref(false)
const conteo = ref(null)
const historial = ref([])
const cargandoHistorial = ref(false)

const nombreGrupo = (g) => [g.nombre, g.subgrupo].filter(Boolean).join(' · ')
const destinoPayload = () => ({ destino: form.destino, grupos: form.destino === 'grupos' ? [...form.grupos] : [] })

const cargarGrupos = async () => {
  cargandoGrupos.value = true
  try {
    grupos.value = listaDe(await api.getCacheado({ entity: 'grupos', action: 'obtenerGrupos', payload: {} }))
  } catch (err) {
    console.error('Error al cargar grupos:', err)
  } finally {
    cargandoGrupos.value = false
  }
}

// Cuenta los destinatarios cada vez que cambia el destino (con una pequeña espera al tildar grupos)
let temporizador = null
const contarDestinatarios = () => {
  clearTimeout(temporizador)
  conteo.value = null
  if (form.destino === 'grupos' && !form.grupos.length) return
  temporizador = setTimeout(async () => {
    try {
      const res = await api.get({ entity: 'notificaciones_generales', action: 'contarDestinatariosGeneral', payload: destinoPayload() })
      if (res.ok) conteo.value = res.payload
    } catch (err) {
      console.error('Error al contar destinatarios:', err)
    }
  }, 300)
}
watch(() => [form.destino, form.grupos.length], contarDestinatarios)

const errorCarga = ref(false)
const cargarHistorial = async () => {
  errorCarga.value = false
  cargandoHistorial.value = true
  try {
    const res = await api.get({ entity: 'notificaciones_generales', action: 'obtenerNotificacionesGenerales', payload: {} })
    historial.value = listaDe(res)
    errorCarga.value = !res?.ok
  } catch (err) {
    console.error('Error al cargar el historial:', err)
    errorCarga.value = true
  } finally {
    cargandoHistorial.value = false
  }
}

const validar = () => {
  Object.keys(errores).forEach(k => delete errores[k])
  const titulo = form.titulo.trim()
  const mensaje = form.mensaje.trim()
  if (titulo.length < 3) errores.titulo = 'Escribí un título (mínimo 3 caracteres).'
  if (mensaje.length < 3) errores.mensaje = 'Escribí el mensaje (mínimo 3 caracteres).'
  if (form.destino === 'grupos' && !form.grupos.length) errores.grupos = 'Elegí al menos un grupo.'
  if (form.programar) {
    const errorFecha = validarProgramacion(form.fecha)
    if (errorFecha) errores.fecha = errorFecha
  }
  return Object.keys(errores).length === 0
}

const confirmarEnvio = () => {
  if (!validar()) return
  const cantidad = conteo.value?.arbitros
  const aQuienes = form.destino === 'todos' ? 'todos los árbitros activos' : `${form.grupos.length} ${form.grupos.length === 1 ? 'grupo' : 'grupos'}`
  notificar({
    titulo: form.programar ? '¿Programar la notificación?' : '¿Enviar la notificación?',
    mensaje: `Le va a llegar a ${aQuienes}${cantidad ? ` (${cantidad} árbitros)` : ''}${form.email ? ', también por email' : ''}${form.programar ? ` el ${textoProgramacion(form.fecha)}. Hasta entonces la podés cancelar desde el historial.` : '. No se puede deshacer.'}`,
    tipo: 'success',
    textoConfirmar: form.programar ? 'Programar' : 'Enviar',
    alConfirmar: enviar
  })
}

const enviar = async () => {
  enviando.value = true
  try {
    const res = await api.post({
      entity: 'notificaciones_generales',
      action: 'enviarNotificacionGeneral',
      payload: { titulo: form.titulo.trim(), mensaje: form.mensaje.trim(), email: form.email, ...destinoPayload(), programar: form.programar ? form.fecha : '' }
    })
    if (!res.ok) throw new Error(res.message || 'Error del servidor')
    const { arbitros, emails, programada } = res.payload
    if (programada) {
      toast({ titulo: 'Notificación programada', mensaje: `Sale el ${programada}. Podés cancelarla desde el historial.`, tipo: 'success' })
    } else toast({
      titulo: 'Notificación enviada',
      mensaje: `Le llegó a ${arbitros} ${arbitros === 1 ? 'árbitro' : 'árbitros'}${emails ? ` (${emails} mails en camino)` : ''}.`,
      tipo: 'success'
    })
    Object.assign(form, { titulo: '', mensaje: '', email: false, programar: false, fecha: '' })
    cargarHistorial()
  } catch (err) {
    console.error('Error al enviar la notificación:', err)
    toast({ titulo: 'Error', mensaje: err.message || 'No se pudo enviar la notificación.', tipo: 'danger' })
  } finally {
    enviando.value = false
  }
}

const cancelando = ref(0)
const confirmarCancelacion = (n) => {
  notificar({
    titulo: '¿Cancelar el envío?',
    mensaje: `«${n.titulo}» no se va a enviar. Si la necesitás, la tenés que volver a cargar.`,
    tipo: 'danger',
    textoConfirmar: 'Cancelar el envío',
    alConfirmar: async () => {
      cancelando.value = n.id
      const res = await api.post({ entity: 'notificaciones_generales', action: 'cancelarNotificacionGeneral', payload: { id: n.id } })
      cancelando.value = 0
      if (!res?.ok) {
        toast({ titulo: 'No se pudo cancelar', mensaje: res?.message, tipo: 'danger' })
      } else {
        toast({ titulo: 'Envío cancelado', tipo: 'success' })
      }
      cargarHistorial()
    }
  })
}

onMounted(() => {
  cargarGrupos()
  contarDestinatarios()
  cargarHistorial()
})
</script>

<style scoped>
.opcion-destino {
  display: flex;
  align-items: center;
  gap: 10px;
  border: 1px solid var(--bs-border-color);
  border-radius: 12px;
  padding: 10px 14px;
  cursor: pointer;
  font-size: 0.9rem;
}
.opcion-destino.activa {
  border-color: var(--bs-danger);
  background: var(--bs-danger-bg-subtle);
}

.lista-grupos {
  max-height: 220px;
  overflow-y: auto;
  overscroll-behavior: contain;
  padding: 0 4px;
}

.vista-celular {
  background: radial-gradient(circle at 30% 20%, var(--o-fondo-previa-1, #334155), var(--o-fondo-previa-2, #0f172a) 70%);
}
.noti-previa {
  background: #f8fafc;
  color: #0f172a;
}
.texto-previa {
  white-space: pre-line;
}

.destinatarios {
  background: var(--t-superficie, #f8fafc);
  color: var(--t-texto, #0f172a);
}

.texto-multilinea { white-space: pre-line; }
</style>
