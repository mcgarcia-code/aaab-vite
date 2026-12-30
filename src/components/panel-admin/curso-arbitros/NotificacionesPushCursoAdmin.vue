<template>
  <div class="full-screen-wrapper px-3 px-md-4">
    <div class="admin-panel animate__animated animate__fadeIn">

      <!-- NUEVA NOTIFICACIÓN -->
      <div class="card shadow border-0 w-100 mx-auto bg-white mb-4 radio-12 overflow-hidden">
        <div class="card-header bg-white py-3 border-bottom">
          <p class="seccion-descripcion">Mensajes a los alumnos del curso: llegan a la campanita del panel del curso y como notificación al celular de quienes activaron los avisos.</p>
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
                  placeholder="Ej: Cambio de horario de la clase del sábado"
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
                  placeholder="Escribí el mensaje que van a recibir los alumnos"
                ></textarea>
                <div class="d-flex justify-content-between small mt-1">
                  <span class="text-danger">{{ errores.mensaje }}</span>
                  <span class="text-muted">{{ form.mensaje.length }}/{{ LARGO_MENSAJE }}</span>
                </div>
                <div class="form-text">El celular muestra un resumen (unos {{ LARGO_RESUMEN_PUSH }} caracteres) sin formato. El mensaje completo, con sus renglones, se lee en «Notificaciones» del panel del curso y en el email. Poné lo importante al principio.</div>
              </div>

              <fieldset>
                <legend class="form-label small fw-bold mb-2">¿A quiénes?</legend>
                <div class="d-flex align-items-center gap-2 mb-2">
                  <label for="push-anio" class="small fw-bold text-nowrap">Curso del año</label>
                  <select id="push-anio" v-model="form.anio" class="form-select form-select-sm shadow-none w-auto" @change="anioElegido = true">
                    <option v-for="a in ANIOS" :key="a" :value="a">{{ a }}</option>
                  </select>
                </div>
                <div class="d-flex flex-column flex-sm-row gap-2">
                  <label v-for="o in DESTINOS" :key="o.valor" class="opcion-destino flex-fill" :class="{ activa: form.destino === o.valor }">
                    <input v-model="form.destino" type="radio" :value="o.valor" class="form-check-input mt-0">
                    <span><i class="bi me-1" :class="o.icono"></i>{{ o.texto }}</span>
                  </label>
                </div>
                <div class="form-text">Le llega solo a los alumnos del curso {{ form.anio }} que lo están cursando (dados de alta y regulares). Los de otros años no lo reciben.</div>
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
                    <i class="bi bi-people text-danger"></i>Le llega a {{ conteo.alumnos }} {{ conteo.alumnos === 1 ? 'alumno' : 'alumnos' }} del curso {{ form.anio }}
                  </div>
                  <ul class="list-unstyled mb-0 mt-2 d-flex flex-column gap-1 text-muted">
                    <li><i class="bi bi-bell me-1"></i>En la campanita del panel del curso: {{ conteo.alumnos }}</li>
                    <li><i class="bi bi-phone me-1"></i>Notificación en el celular: {{ conteo.conPush }} (los que activaron los avisos)</li>
                    <li v-if="form.email"><i class="bi bi-envelope me-1"></i>Por email: {{ conteo.conEmail }}</li>
                  </ul>
                </template>
                <span v-else class="text-muted"><span class="spinner-border spinner-border-sm me-1"></span>Contando destinatarios…</span>
              </div>

              <CuandoEnviar v-model:programar="form.programar" v-model:fecha="form.fecha" :error="errores.fecha" nombre="notificaciones_curso-cuando" />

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
          <EstadoCargando v-if="cargandoHistorial" texto="Cargando historial" />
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
                <span v-if="n.estado === 'enviada'" class="badge rounded-pill text-bg-light border">{{ n.cantidad }} {{ n.cantidad === 1 ? 'alumno' : 'alumnos' }}</span>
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
import { anioActual, conAnioActual } from '@/utils/anios'
import { validarProgramacion, textoProgramacion } from '@/utils/programacion'

useHead({
  title: 'Notificaciones push del curso | AAAB',
  meta: [{ name: 'description', content: 'Mensajes a los alumnos del curso de árbitros.' }]
})

const toast = inject('toast')
const notificar = inject('notificar')

const LARGO_TITULO = 80
const LARGO_MENSAJE = 500

// Igual que ColaEnvios::resumenPush en el back: lo que se ve en la notificación del celular
const LARGO_RESUMEN_PUSH = 180

// Hasta el año que viene: en diciembre ya puede haber alumnos dados de alta para el próximo curso
const ANIOS = conAnioActual([Number(anioActual()) + 1])
const DESTINOS = [
  { valor: 'todos', texto: 'Todos los alumnos', icono: 'bi-people-fill' },
  { valor: 'anual', texto: 'Modalidad anual', icono: 'bi-calendar3' },
  { valor: 'intensivo', texto: 'Modalidad intensivo', icono: 'bi-lightning-charge' }
]
const form = reactive({ titulo: '', mensaje: '', destino: 'todos', anio: anioActual(), email: false, programar: false, fecha: '' })

// Si se programa para otro año y no se eligió el curso a mano, va al curso de ese año
const anioElegido = ref(false)
watch(() => [form.programar, form.fecha], () => {
  if (anioElegido.value) return
  const anio = form.programar ? String(form.fecha).slice(0, 4) : anioActual()
  if (ANIOS.includes(anio)) form.anio = anio
})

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

const conteo = ref(null)
const historial = ref([])
const cargandoHistorial = ref(false)

const destinoPayload = () => ({ destino: form.destino, anio: Number(form.anio) })

// Cuenta los destinatarios cada vez que cambia el destino
let temporizador = null
const contarDestinatarios = () => {
  clearTimeout(temporizador)
  conteo.value = null
  temporizador = setTimeout(async () => {
    try {
      const res = await api.get({ entity: 'notificaciones_curso', action: 'contarDestinatariosCursoPush', payload: destinoPayload() })
      if (res.ok) conteo.value = res.payload
    } catch (err) {
      console.error('Error al contar destinatarios:', err)
    }
  }, 300)
}
watch(() => [form.destino, form.anio], contarDestinatarios)

const errorCarga = ref(false)
const cargarHistorial = async () => {
  errorCarga.value = false
  cargandoHistorial.value = true
  try {
    const res = await api.get({ entity: 'notificaciones_curso', action: 'obtenerNotificacionesCursoPush', payload: {} })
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
  if (form.programar) {
    const errorFecha = validarProgramacion(form.fecha)
    if (errorFecha) errores.fecha = errorFecha
  }
  return Object.keys(errores).length === 0
}

const confirmarEnvio = () => {
  if (!validar()) return
  const cantidad = conteo.value?.alumnos
  if (cantidad === 0) {
    notificar({ titulo: 'Sin destinatarios', mensaje: `No hay alumnos cursando en ${form.anio} para ese destino.`, tipo: 'danger' })
    return
  }
  const aQuienes = DESTINOS.find(o => o.valor === form.destino).texto.toLowerCase()
  notificar({
    titulo: form.programar ? '¿Programar la notificación?' : '¿Enviar la notificación?',
    mensaje: `Le va a llegar a ${aQuienes === 'todos los alumnos' ? aQuienes : `los alumnos de ${aQuienes}`} del curso ${form.anio}${cantidad ? ` (${cantidad})` : ''}${form.email ? ', también por email' : ''}${form.programar ? ` el ${textoProgramacion(form.fecha)}. Hasta entonces la podés cancelar desde el historial.` : '. No se puede deshacer.'}`,
    tipo: 'success',
    textoConfirmar: form.programar ? 'Programar' : 'Enviar',
    alConfirmar: enviar
  })
}

const enviar = async () => {
  enviando.value = true
  try {
    const res = await api.post({
      entity: 'notificaciones_curso',
      action: 'enviarNotificacionCursoPush',
      payload: { titulo: form.titulo.trim(), mensaje: form.mensaje.trim(), email: form.email, ...destinoPayload(), programar: form.programar ? form.fecha : '' }
    })
    if (!res.ok) throw new Error(res.message || 'Error del servidor')
    const { alumnos, emails, programada } = res.payload
    if (programada) {
      toast({ titulo: 'Notificación programada', mensaje: `Sale el ${programada}. Podés cancelarla desde el historial.`, tipo: 'success' })
    } else toast({
      titulo: 'Notificación enviada',
      mensaje: `Le llegó a ${alumnos} ${alumnos === 1 ? 'alumno' : 'alumnos'}${emails ? ` (${emails} mails en camino)` : ''}.`,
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
      const res = await api.post({ entity: 'notificaciones_curso', action: 'cancelarNotificacionCursoPush', payload: { id: n.id } })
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
