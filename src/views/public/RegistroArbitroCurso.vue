<template>
  <div class="registro-container px-3 py-4 py-md-5">
    <div class="card shadow-lg border-0 rounded-4 bg-white mx-auto registro-card animate__animated animate__fadeIn">

      <!-- ENCABEZADO -->
      <div class="card-header bg-white border-bottom p-3 p-md-4">
        <div class="d-flex align-items-center gap-3">
          <img src="@/assets/fotos/logo.png" alt="Logo AAAB" class="logo-img flex-shrink-0">
          <div class="border-start border-danger border-5 ps-3">
            <h4 class="text-danger fw-bold m-0 d-flex align-items-center gap-2 fs-5">
              <i class="bi bi-mortarboard-fill me-1"></i> {{ titulo }}
            </h4>
            <span class="text-muted small d-block mt-1">{{ subtitulo }}</span>
          </div>
        </div>
      </div>

      <!-- INSCRIPCIÓN EXITOSA -->
      <div v-if="inscripto" class="card-body p-4 p-md-5 text-center">
        <i class="bi bi-check-circle-fill text-success d-block mb-3" style="font-size: 3.5rem;"></i>
        <h5 class="fw-bold text-dark mb-2">¡Inscripción enviada!</h5>
        <p class="text-muted mb-2">
          Te anotaste al <strong class="text-dark">{{ MODALIDADES_CURSO[form.modalidadCurso]?.etiqueta?.toLowerCase() }}</strong>. Vamos a <strong class="text-dark">verificar tus datos</strong> y, cuando te demos de alta, te avisamos por email a
          <strong class="text-dark">{{ form.email }}</strong>.
        </p>
        <p v-if="yaEstuvo" class="text-muted small mb-2">Reconocimos tu DNI: esta inscripción se suma a tu recorrido en la escuela.</p>
        <p class="text-muted small mb-4">
          A partir del alta vas a poder iniciar sesión con tu usuario <strong class="text-dark">{{ usuarioCreado }}</strong>
          y la contraseña que elegiste.
        </p>
        <div v-if="pago" class="pago mx-auto text-start mb-4">
          <h6 class="fw-bold text-dark">Cómo pagar</h6>
          <p class="small text-muted mb-2">{{ pago.texto }} Se paga por transferencia:</p>
          <DatosCuentaCobro :cuenta="pago.cuenta" />
          <p class="small text-muted mt-2 mb-0">Guardá el comprobante: cuando te demos de alta lo vas a poder subir desde tu panel, en Cuota del curso. Estos datos también te los mandamos por email.</p>
        </div>
        <router-link to="/" class="btn btn-danger fw-bold px-4 py-2 rounded-pill">
          <i class="bi bi-house-door me-1"></i> Volver al inicio
        </router-link>
      </div>

      <!-- CARGANDO -->
      <EstadoCargando v-else-if="cargandoDatos || cargandoInscripciones" texto="Cargando formulario" />

      <EstadoVacio v-else-if="error" :error="true" icono="bi-exclamation-triangle" :titulo="error" @reintentar="cargar" />

      <!-- INSCRIPCIONES CERRADAS -->
      <div v-else-if="inscripcion?.estado !== 'abierta'" class="card-body p-4 p-md-5 text-center">
        <i class="bi bi-calendar-event text-danger d-block mb-3" style="font-size: 3rem;"></i>
        <h5 class="fw-bold text-dark mb-3">{{ textoInscripcion(inscripcion) }}</h5>
        <router-link :to="`/escuela-arbitros/curso-${modalidad}`" class="btn btn-danger fw-bold px-4 py-2 rounded-pill">Ver información del curso</router-link>
      </div>

      <!-- FORMULARIO -->
      <form v-else class="card-body p-3 p-md-4" novalidate @submit.prevent="enviarInscripcion">
        <!-- Campo trampa anti-spam: invisible para personas -->
        <input v-model="form.sitioWeb" type="text" class="campo-trampa" tabindex="-1" autocomplete="off" aria-hidden="true">

        <FormularioCursoArbitro
          v-model="form"
          :errores="errores"
          :mostrar-errores="intentoEnviar"
          :provincias="provincias"
          :localidades="localidades"
          prefijo="ins"
          :elegir-modalidad="false"
          @error="mensaje => toast({ titulo: 'Error', mensaje, tipo: 'danger' })"
        />

        <div class="d-flex flex-column flex-md-row gap-2 justify-content-md-end border-top pt-3 mt-4">
          <router-link to="/" class="btn btn-light border fw-bold px-4 py-2 rounded-3 order-2 order-md-1">Cancelar</router-link>
          <button type="submit" class="btn btn-danger fw-bold px-4 py-2 rounded-pill order-1 order-md-2" :disabled="enviando">
            <span v-if="enviando" class="spinner-border spinner-border-sm me-1"></span>
            {{ enviando ? 'Enviando...' : 'Enviar inscripción' }}
          </button>
        </div>
      </form>
    </div>
  </div>
</template>

<script setup>
import EstadoCargando from '@/components/comunes/EstadoCargando.vue'
import DatosCuentaCobro from '@/components/comunes/pagos/DatosCuentaCobro.vue'
import EstadoVacio from '@/components/comunes/EstadoVacio.vue'
import { ref, computed, watch, onMounted, inject, nextTick } from 'vue'
import { useHead } from '@unhead/vue'
import { api } from '@/api/api'
import FormularioCursoArbitro from '@/components/FormularioCursoArbitro.vue'
import { formularioCursoVacio, validarFormularioCurso, payloadCurso, MODALIDADES_CURSO } from '@/composables/useCursoArbitro'
import { useInscripcionesCurso } from '@/composables/useInscripcionesCurso'
import { textoInscripcion } from '@/utils/inscripcionesCurso'

// modalidad: la define el enlace (/registro-curso-anual o /registro-curso-intensivo)
const props = defineProps({
  modalidad: { type: String, required: true },
})

const { inscripciones, cargando: cargandoInscripciones, error: errorInscripciones, cargar: cargarInscripciones } = useInscripcionesCurso()
const inscripcion = computed(() => inscripciones.value?.[props.modalidad])
const abierta = computed(() => inscripcion.value?.estado === 'abierta')
const titulo = computed(() => {
  return `Inscripción al ${MODALIDADES_CURSO[props.modalidad].etiqueta} de Árbitros${abierta.value ? ` ${inscripcion.value.anio}` : ''}`
})
const subtitulo = computed(() => {
  if (inscripto.value) return 'Escuela de Formación Arbitral'
  return abierta.value ? `Completá tus datos para anotarte. ${textoInscripcion(inscripcion.value)}.` : 'Escuela de Formación Arbitral'
})

useHead({
  title: () => `${titulo.value} | AAAB`,
  meta: [{ name: 'description', content: 'Formulario de inscripción al curso de árbitros de la AAAB.' }],
})

const notificar = inject('notificar', null)
const toast = inject('toast')

const form = ref(formularioCursoVacio())
const errores = ref({})
const intentoEnviar = ref(false)
const provincias = ref([])
const localidades = ref([])
const cargandoDatos = ref(true)
const errorDatos = ref('')
const error = computed(() => errorInscripciones.value || errorDatos.value)
const enviando = ref(false)
const inscripto = ref(false)
const usuarioCreado = ref('')
const yaEstuvo = ref(false) // ya tenía un curso con el mismo DNI
const pago = ref(null) // { texto, cuenta }: solo si ya están cargados el valor del curso y la cuenta para transferir

// El curso lo define el enlace
watch(() => props.modalidad, (m) => { form.value.modalidadCurso = m }, { immediate: true })

// Después del primer intento, se revalida en vivo
watch(form, () => { if (intentoEnviar.value) errores.value = validarFormularioCurso(form.value) }, { deep: true })

const cargarDatos = async () => {
  cargandoDatos.value = true
  errorDatos.value = ''
  try {
    const res = await api.getCacheado({ entity: 'localidades', action: 'obtenerProvinciasLocalidades', payload: {} })
    if (!res?.ok) throw new Error(res?.message)
    provincias.value = res.payload?.provincias ?? []
    localidades.value = res.payload?.localidades ?? []
  } catch (e) {
    console.error('cargarDatos:', e)
    errorDatos.value = 'No se pudo cargar el formulario'
  } finally {
    cargandoDatos.value = false
  }
}

const enviarInscripcion = async () => {
  intentoEnviar.value = true
  errores.value = validarFormularioCurso(form.value)
  if (Object.keys(errores.value).length) {
    toast({ titulo: 'Revisá el formulario', mensaje: 'Hay campos incompletos o con errores.', tipo: 'danger' })
    await nextTick()
    document.querySelector('.is-invalid, .border-danger')?.scrollIntoView({ behavior: 'smooth', block: 'center' })
    return
  }

  enviando.value = true
  try {
    const res = await api.post({
      entity: 'registro_curso_arbitro',
      action: 'registrarAlumnoCurso',
      payload: payloadCurso(form.value),
    })
    if (!res?.ok) throw new Error(res?.message || 'No se pudo completar la inscripción')
    usuarioCreado.value = res.payload?.usuario || ''
    pago.value = res.payload?.pago || null
    yaEstuvo.value = !!res.payload?.reinscripcion
    form.value.password = ''
    form.value.passwordConfirmacion = ''
    inscripto.value = true
    window.scrollTo({ top: 0, behavior: 'smooth' })
  } catch (e) {
    const mensaje = e?.message || 'No se pudo completar la inscripción'
    if (notificar) notificar({ titulo: 'No se pudo inscribir', mensaje, tipo: 'danger' })
    else toast({ titulo: 'Error', mensaje, tipo: 'danger' })
  } finally {
    enviando.value = false
  }
}

const cargar = () => Promise.all([cargarDatos(), cargarInscripciones()])
onMounted(cargar)
</script>

<style scoped>
.registro-container {
  min-height: 100vh;
  background: linear-gradient(135deg, #1e293b 0%, #0f172a 100%);
}
.registro-card {
  width: 100%;
  max-width: 860px;
  overflow: hidden;
}
.logo-img {
  width: 56px;
  filter: drop-shadow(0 4px 6px rgba(0, 0, 0, 0.1));
}
.pago {
  max-width: 460px;
}
.campo-trampa {
  position: absolute;
  left: -9999px;
  width: 1px;
  height: 1px;
  opacity: 0;
}
</style>
