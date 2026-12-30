<template>
  <section class="mb-4">
    <h2 class="titulo-inscripciones"><i class="bi bi-calendar-range me-2"></i>Inscripciones</h2>
    <EstadoCargando v-if="cargando && !inscripciones" texto="Cargando inscripciones" />
    <div v-else-if="error" class="small text-danger fw-bold">
      <i class="bi bi-exclamation-triangle me-1"></i>{{ error }}
      <button type="button" class="btn btn-link btn-sm fw-bold p-0 ms-2" @click="cargar">Reintentar</button>
    </div>
    <div v-else-if="inscripciones" class="row g-2">
      <div v-for="(m, clave) in MODALIDADES_CURSO" :key="clave" class="col-12 col-md-6">
        <div class="caja-inscripcion">
          <div class="d-flex justify-content-between align-items-center gap-2 mb-1">
            <span class="fw-bold text-dark">{{ m.etiqueta }} {{ inscripciones[clave].anio || '' }}</span>
            <span class="estado-pill" :class="ESTADOS_INSCRIPCION[inscripciones[clave].estado].clase">{{ ESTADOS_INSCRIPCION[inscripciones[clave].estado].etiqueta }}</span>
          </div>
          <p class="small text-muted mb-2">
            <template v-if="inscripciones[clave].abre">Abre el {{ fechaArg(inscripciones[clave].abre) }} · cierra el {{ fechaArg(inscripciones[clave].cierra) }}</template>
            <template v-else>Nadie se puede anotar hasta que cargues las fechas.</template>
          </p>
          <p v-if="inscripciones[clave].anio" class="small text-muted mb-2">
            <template v-if="inscripciones[clave].arancel">{{ inscripciones[clave].arancel.texto }}<template v-if="inscripciones[clave].arancel.vence"> · se paga hasta el {{ fechaArg(inscripciones[clave].arancel.vence) }}</template></template>
            <template v-else>Falta cargar el valor del curso.</template>
          </p>
          <div class="d-flex flex-wrap gap-2">
            <button v-if="puedeEditar" type="button" class="btn btn-danger btn-sm rounded-pill fw-bold px-3" @click="abrir(clave)">
              <i class="bi bi-pencil me-1"></i>{{ inscripciones[clave].abre ? 'Cambiar fechas' : 'Cargar fechas' }}
            </button>
            <button type="button" class="btn btn-light btn-sm border rounded-pill fw-bold px-3" @click="copiar(clave)">
              <i class="bi bi-link-45deg me-1"></i>Copiar enlace
            </button>
            <router-link v-if="tienePermiso('cuotas_curso')" :to="{ path: '/panel-admin/curso-arbitros/pagos-curso', query: { pestana: 'valores', anio: inscripciones[clave].anio || proximoCurso } }" class="btn btn-light btn-sm border rounded-pill fw-bold px-3">
              <i class="bi bi-currency-dollar me-1"></i>Valor y fecha de pago
            </router-link>
          </div>
        </div>
      </div>
    </div>

    <ModalBase :show="!!editando" :hay-cambios="hayCambios" icono="event" maxWidth="480px" @close="editando = ''">
      <template #header>Inscripciones · {{ MODALIDADES_CURSO[editando]?.etiqueta }}</template>
      <form id="formInscripcionCurso" class="text-start" novalidate @submit.prevent="guardar">
        <div class="row g-3">
          <div class="col-12">
            <label for="insc-anio" class="form-label small fw-bold text-dark">Año del curso</label>
            <select id="insc-anio" v-model="form.anio" class="form-select">
              <option v-for="a in ANIOS" :key="a" :value="a">{{ a }}</option>
            </select>
            <div class="form-text">Quien se anote queda inscripto en el curso de ese año.</div>
          </div>
          <div class="col-6">
            <label for="insc-abre" class="form-label small fw-bold text-dark">Abre</label>
            <input id="insc-abre" v-model="form.abre" type="date" class="form-control">
          </div>
          <div class="col-6">
            <label for="insc-cierra" class="form-label small fw-bold text-dark">Cierra</label>
            <input id="insc-cierra" v-model="form.cierra" type="date" :min="form.abre || undefined" class="form-control">
          </div>
          <div class="col-12 form-text mt-2">Los dos días cuentan enteros. Si dejás las dos fechas vacías, la web muestra "a confirmar" y nadie se puede anotar.</div>
        </div>
        <div v-if="errorForm" class="alert alert-danger small py-2 mt-3 mb-0" role="alert">{{ errorForm }}</div>
      </form>
      <template #footer="{ cerrar }">
        <button type="button" class="btn btn-light rounded-pill px-4 fw-bold border w-100 mb-2 mb-sm-0" @click="cerrar">Cancelar</button>
        <button type="submit" form="formInscripcionCurso" class="btn btn-danger rounded-pill px-4 fw-bold shadow-sm w-100" :disabled="guardando">
          <span v-if="guardando" class="spinner-border spinner-border-sm me-1"></span>{{ guardando ? 'Guardando...' : 'Guardar' }}
        </button>
      </template>
    </ModalBase>
  </section>
</template>

<script setup>
import { ref, computed, onMounted, inject } from 'vue'
import { api } from '@/api/api'
import ModalBase from '@/components/ModalBase.vue'
import EstadoCargando from '@/components/comunes/EstadoCargando.vue'
import { usePermisos } from '@/composables/usePermisos'
import { MODALIDADES_CURSO } from '@/composables/useCursoArbitro'
import { useInscripcionesCurso } from '@/composables/useInscripcionesCurso'
import { validarFechasInscripcion, ESTADOS_INSCRIPCION, RUTA_INSCRIPCION } from '@/utils/inscripcionesCurso'
import { fechaArg } from '@/utils/fechas'

const toast = inject('toast')
const { tienePermiso } = usePermisos()
const puedeEditar = computed(() => tienePermiso('legajos_curso'))
const { inscripciones, cargando, error, cargar } = useInscripcionesCurso()

const ANIO = new Date().getFullYear()
const ANIOS = [ANIO, ANIO + 1]
const proximoCurso = new Date().getMonth() >= 9 ? ANIO + 1 : ANIO // desde octubre, el del año que viene

const editando = ref('')
const form = ref({ anio: ANIO, abre: '', cierra: '' })
const inicial = ref('')
const errorForm = ref('')
const guardando = ref(false)
const hayCambios = computed(() => JSON.stringify(form.value) !== inicial.value)

const abrir = (clave) => {
  const i = inscripciones.value[clave]
  form.value = { anio: ANIOS.includes(i.anio) ? i.anio : proximoCurso, abre: i.abre || '', cierra: i.cierra || '' }
  inicial.value = JSON.stringify(form.value)
  errorForm.value = ''
  editando.value = clave
}

const guardar = async () => {
  if (guardando.value) return
  errorForm.value = validarFechasInscripcion(form.value)
  if (errorForm.value) return
  guardando.value = true
  try {
    const res = await api.post({ entity: 'inscripciones_curso_arbitro', action: 'guardarInscripcionCurso', payload: { modalidad: editando.value, ...form.value } })
    if (!res?.ok) throw new Error(res?.message || 'No se pudieron guardar las fechas')
    inscripciones.value = res.payload
    toast({ titulo: 'Fechas guardadas', mensaje: `Inscripciones del ${MODALIDADES_CURSO[editando.value].etiqueta.toLowerCase()}.`, tipo: 'success' })
    editando.value = ''
  } catch (e) {
    errorForm.value = e.message
  } finally {
    guardando.value = false
  }
}

const copiar = async (clave) => {
  const enlace = window.location.origin + RUTA_INSCRIPCION[clave]
  try {
    await navigator.clipboard.writeText(enlace)
    toast({ titulo: 'Enlace copiado', mensaje: enlace, tipo: 'success' })
  } catch {
    toast({ titulo: 'No se pudo copiar', mensaje: enlace, tipo: 'danger' })
  }
}

defineExpose({ cargar })
onMounted(cargar)
</script>

<style scoped>
.titulo-inscripciones { font-size: 0.85rem; font-weight: 800; text-transform: uppercase; letter-spacing: 0.03em; color: var(--o-texto, #0f172a); margin-bottom: 10px; }
.caja-inscripcion { border: 1px solid var(--o-borde, #e2e8f0); border-radius: 12px; padding: 12px; height: 100%; }
</style>
