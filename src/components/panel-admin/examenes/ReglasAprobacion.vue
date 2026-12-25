<template>
  <div>
    <div class="d-flex flex-column flex-md-row justify-content-between align-items-md-start gap-3 mb-3">
      <p class="small text-muted mb-0">
        <i class="bi bi-info-circle me-1"></i>
        Cada examen usa la regla que regía en su fecha. Para un cambio a mitad de año, creá una regla nueva con la fecha desde la que se aplica: los exámenes anteriores no cambian.
      </p>
      <div class="d-flex gap-2 flex-shrink-0">
        <BotonHerramienta tipo="actualizar" :cargando="cargando" @click="recargar" />
        <BotonHerramienta tipo="nuevo" texto="Nueva regla" :solo-icono-en-celular="false" :disabled="cargando || error" @click="abrirNueva" />
      </div>
    </div>

    <EstadoCargando v-if="cargando" texto="Cargando reglas" />
    <EstadoVacio v-else-if="error || !reglasVisibles.length" :error="error" icono="bi-sliders" titulo="Todavía no hay reglas cargadas" @reintentar="recargar" />

    <div v-else class="row g-3">
      <div v-for="r in reglasVisibles" :key="r.id" class="col-12 col-lg-6">
        <article class="regla h-100 p-3" :class="{ vigente: r.estado === 'vigente' }">
          <header class="d-flex justify-content-between align-items-start gap-2 mb-3">
            <div>
              <span class="badge mb-1" :class="ESTADOS[r.estado].clase">{{ ESTADOS[r.estado].etiqueta }}</span>
              <div class="fw-bold">{{ r.esInicial ? 'Regla inicial' : `Desde el ${fechaArg(r.vigenciaDesde)}` }}</div>
            </div>
            <div class="d-flex gap-1">
              <button type="button" class="btn btn-light btn-sm border" title="Editar regla" aria-label="Editar regla" @click="abrirEditar(r)"><i class="bi bi-pencil"></i></button>
              <button v-if="!r.esInicial" type="button" class="btn btn-light btn-sm border" title="Borrar regla" aria-label="Borrar regla" :disabled="borrando === r.id" @click="confirmarBorrar(r)"><i class="bi bi-trash3 text-danger"></i></button>
            </div>
          </header>
          <div v-if="tipo === 'teorico'" class="fs-5">Aprueba con <strong>{{ r.porcentaje }}%</strong> o más</div>
          <div v-else class="row g-3">
            <div v-for="g in GENEROS_FISICO" :key="g.clave" class="col-12 col-sm-6">
              <div class="small fw-bold text-muted mb-1">{{ g.etiqueta }}</div>
              <div v-for="(t, i) in r.tramos[g.clave]" :key="t.edadDesde" class="d-flex justify-content-between small py-1 border-bottom">
                <span>{{ textoEdades(r.tramos[g.clave], i) }}</span>
                <strong>Nivel {{ t.nivel }}</strong>
              </div>
            </div>
          </div>
        </article>
      </div>
    </div>

    <ModalBase :show="mostrarModal" :hay-cambios="hayCambios" icono="edit_note" colorIcono="bg-danger-subtle text-danger" maxWidth="620px" @close="mostrarModal = false">
      <template #header>
        <span class="fw-bold fs-5">{{ form.id ? 'Editar regla' : 'Nueva regla' }} · {{ NOMBRES[tipo] }}</span>
      </template>
      <form id="formReglaExamen" class="text-start" novalidate @submit.prevent="guardar">
        <div v-if="form.id && form.vigenciaDesde <= hoyIso()" class="alert alert-warning small py-2">
          {{ avisoEnUso }} Si las reglas cambian desde una fecha, creá una regla nueva.
        </div>
        <label for="regla-vigencia" class="form-label small fw-bold">Se aplica a los exámenes desde el *</label>
        <input id="regla-vigencia" v-model="form.vigenciaDesde" type="date" class="form-control" :class="{ 'is-invalid': intento && errorVigencia }" :disabled="esInicial(form)">
        <div class="invalid-feedback">{{ errorVigencia }}</div>

        <div v-if="tipo === 'teorico'" class="mt-3">
          <label for="regla-porcentaje" class="form-label small fw-bold">Aprueba con (%) *</label>
          <input id="regla-porcentaje" v-model.number="form.porcentaje" type="number" min="1" max="100" step="0.01" class="form-control" :class="{ 'is-invalid': intento && errorPorcentaje }">
          <div class="invalid-feedback">{{ errorPorcentaje }}</div>
        </div>
        <template v-else>
          <fieldset v-for="g in GENEROS_FISICO" :key="g.clave" class="mt-4">
            <legend class="fs-6 fw-bold">{{ g.etiqueta }}</legend>
            <div v-for="(t, i) in form.tramos[g.clave]" :key="i" class="row g-2 align-items-end mb-2">
              <div class="col-5">
                <label :for="`edad-${g.clave}-${i}`" class="form-label small mb-1">Desde (años)</label>
                <input :id="`edad-${g.clave}-${i}`" v-model.number="t.edadDesde" type="number" min="0" max="99" step="1" class="form-control" :disabled="i === 0">
              </div>
              <div class="col-5">
                <label :for="`nivel-${g.clave}-${i}`" class="form-label small mb-1">Nivel mínimo</label>
                <input :id="`nivel-${g.clave}-${i}`" v-model.number="t.nivel" type="number" min="0" :max="NIVEL_MAXIMO_FISICO" step="0.1" class="form-control">
              </div>
              <div class="col-2">
                <button v-if="i > 0" type="button" class="btn btn-light border w-100" title="Quitar tramo" aria-label="Quitar tramo" @click="form.tramos[g.clave].splice(i, 1)"><i class="bi bi-x-lg"></i></button>
              </div>
            </div>
            <div v-if="intento && errorTramos(form.tramos[g.clave])" class="text-danger small mb-2">{{ errorTramos(form.tramos[g.clave]) }}</div>
            <button type="button" class="btn btn-sm btn-outline-secondary fw-bold" @click="form.tramos[g.clave].push({ edadDesde: '', nivel: '' })">
              <i class="bi bi-plus-lg me-1"></i> Agregar edad
            </button>
          </fieldset>
        </template>
      </form>
      <template #footer="{ cerrar }">
        <button type="button" class="btn btn-light rounded-pill px-4 fw-bold border w-100 mb-2 mb-sm-0" @click="cerrar">Cancelar</button>
        <button type="submit" form="formReglaExamen" class="btn btn-danger rounded-pill px-4 fw-bold shadow-sm w-100" :disabled="guardando">
          <span v-if="guardando" class="spinner-border spinner-border-sm me-1"></span>
          Guardar
        </button>
      </template>
    </ModalBase>
  </div>
</template>

<script setup>
import { ref, computed, onMounted, inject } from 'vue'
import { api } from '@/api/api'
import ModalBase from '@/components/ModalBase.vue'
import BotonHerramienta from '@/components/comunes/BotonHerramienta.vue'
import EstadoCargando from '@/components/comunes/EstadoCargando.vue'
import EstadoVacio from '@/components/comunes/EstadoVacio.vue'
import { useCambiosSinGuardar } from '@/composables/useCambiosSinGuardar'
import { hoyIso } from '@/composables/useCronogramaCurso'
import { useReglasExamen, reglaVigente, textoEdades, errorTramos, GENEROS_FISICO, NIVEL_MAXIMO_FISICO } from '@/composables/useReglasExamen'
import { fechaArg } from '@/utils/fechas'

// Reglas de aprobación de un tipo de examen, por fecha desde la que se aplican.
// La usan las dos Configuración de exámenes: la de los árbitros (HabilitacionExamenes.vue) y la del curso
const props = defineProps({
  ambito: { type: String, required: true }, // arbitros | curso
  tipo: { type: String, required: true }, // teorico | fisico
})

const notificar = inject('notificar')
const toast = inject('toast', (m) => notificar(m))
const { reglas, cargando, error, cargar, recargar } = useReglasExamen()

const NOMBRES = { teorico: 'teórico', fisico: 'físico' }
const ESTADOS = {
  vigente: { etiqueta: 'Vigente', clase: 'bg-success' },
  proxima: { etiqueta: 'Próxima', clase: 'bg-warning text-dark' },
  anterior: { etiqueta: 'Anterior', clase: 'bg-secondary' },
}

const propias = computed(() => reglas.value
  .filter(r => r.ambito === props.ambito && r.tipo === props.tipo)
  .sort((a, b) => b.vigenciaDesde.localeCompare(a.vigenciaDesde)))
// La más antigua cubre los exámenes viejos: no se borra ni cambia de fecha
const inicial = computed(() => propias.value.at(-1) || null)
const esInicial = (r) => Boolean(r.id) && inicial.value?.id === r.id

const reglasVisibles = computed(() => {
  const hoy = hoyIso()
  const vigente = reglaVigente(reglas.value, props.ambito, props.tipo, hoy)
  return propias.value.map(r => ({ ...r, esInicial: esInicial(r), estado: r.id === vigente?.id ? 'vigente' : r.vigenciaDesde > hoy ? 'proxima' : 'anterior' }))
})

const tramosVacios = () => ({ femenino: [{ edadDesde: 0, nivel: '' }], masculino: [{ edadDesde: 0, nivel: '' }] })
const valoresDe = (regla) => ({
  tramos: regla?.tramos ? JSON.parse(JSON.stringify(regla.tramos)) : tramosVacios(),
  porcentaje: regla?.porcentaje ?? '',
})

const formVacio = () => ({ id: null, ambito: props.ambito, tipo: props.tipo, vigenciaDesde: '', tramos: tramosVacios(), porcentaje: '' })
const form = ref(formVacio())
const mostrarModal = ref(false)
const intento = ref(false)
const guardando = ref(false)
const borrando = ref(null)
const { hayCambios } = useCambiosSinGuardar(form, mostrarModal)

const errorVigencia = computed(() => {
  const { id, vigenciaDesde } = form.value
  if (!vigenciaDesde) return 'Elegí la fecha.'
  if (inicial.value && inicial.value.id !== id && vigenciaDesde < inicial.value.vigenciaDesde) return `Tiene que ser posterior al ${fechaArg(inicial.value.vigenciaDesde)}.`
  return propias.value.some(r => r.id !== id && r.vigenciaDesde === vigenciaDesde) ? 'Ya hay una regla que empieza ese día.' : ''
})
const errorPorcentaje = computed(() => {
  const { porcentaje } = form.value
  return typeof porcentaje === 'number' && porcentaje >= 1 && porcentaje <= 100 ? '' : 'El porcentaje tiene que estar entre 1 y 100.'
})
const valoresInvalidos = () => (props.tipo === 'teorico'
  ? Boolean(errorPorcentaje.value)
  : GENEROS_FISICO.some(g => errorTramos(form.value.tramos[g.clave])))

const avisoEnUso = computed(() => {
  if (props.tipo === 'teorico' && props.ambito === 'arbitros') return 'Esta regla ya está en uso: si cambiás el porcentaje, cambia el aprobado o desaprobado que se muestra en los exámenes de ese período.'
  if (props.tipo === 'teorico') return 'Esta regla ya está en uso. Los exámenes que ya tienen resultados conservan su porcentaje.'
  return 'Esta regla ya está en uso. Los resultados cargados no cambian solos, pero si volvés a guardar los de un examen se recalculan con los valores nuevos.'
})

const abrirModal = (datos) => {
  form.value = datos
  intento.value = false
  mostrarModal.value = true
}

// La regla nueva arranca con los valores de la última, para cambiar solo lo necesario
const abrirNueva = () => abrirModal({ ...formVacio(), ...valoresDe(propias.value[0]) })
const abrirEditar = (r) => abrirModal({ ...formVacio(), id: r.id, vigenciaDesde: r.vigenciaDesde, ...valoresDe(r) })

const guardar = async () => {
  intento.value = true
  if (errorVigencia.value || valoresInvalidos()) {
    notificar({ titulo: 'Faltan datos', mensaje: 'Revisá los campos marcados.', tipo: 'danger' })
    return
  }
  guardando.value = true
  try {
    const res = await api.post({ entity: 'reglas_examenes', action: 'guardarReglaExamen', payload: form.value })
    if (!res?.ok) throw new Error(res?.message || 'No se pudo guardar la regla')
    toast({ titulo: 'Guardado', mensaje: `La regla se aplica a los exámenes desde el ${fechaArg(form.value.vigenciaDesde)}.`, tipo: 'success' })
    mostrarModal.value = false
    await cargar()
  } catch (e) {
    notificar({ titulo: 'Error', mensaje: e.message, tipo: 'danger' })
  } finally {
    guardando.value = false
  }
}

const borrar = async (r) => {
  borrando.value = r.id
  try {
    const res = await api.post({ entity: 'reglas_examenes', action: 'eliminarReglaExamen', payload: { id: r.id } })
    if (!res?.ok) throw new Error(res?.message || 'No se pudo borrar la regla')
    toast({ titulo: 'Borrada', mensaje: 'La regla se borró.', tipo: 'success' })
    await cargar()
  } catch (e) {
    notificar({ titulo: 'Error', mensaje: e.message, tipo: 'danger' })
  } finally {
    borrando.value = null
  }
}

const confirmarBorrar = (r) => notificar({
  titulo: '¿Borrar regla?',
  mensaje: `La que empieza el ${fechaArg(r.vigenciaDesde)}. Los exámenes desde esa fecha pasan a usar la regla anterior. No se borra ningún resultado cargado.`,
  tipo: 'danger',
  alConfirmar: () => borrar(r),
})

onMounted(cargar)
</script>

<style scoped>
.regla { border: 1px solid var(--o-borde, #e2e8f0); border-radius: 12px; background: var(--o-tarjeta, #fff); }
.regla.vigente { border-color: #16a34a; }
</style>
