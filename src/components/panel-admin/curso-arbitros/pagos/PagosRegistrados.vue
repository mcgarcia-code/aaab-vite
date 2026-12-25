<template>
  <div>
    <ListaRegistros :filas="pagos" :columnas="COLUMNAS" icono="bi-cash-stack" :error="error" :vacio="vacio" @reintentar="emit('cambio')">
      <template #alumno="{ fila: p }"><span class="fw-bold">{{ p.alumno }}</span></template>
      <template #cuotas="{ fila: p }"><span class="d-lg-none text-muted">Cuotas: </span>{{ nombresMeses(p.meses) }}</template>
      <template #fecha="{ fila: p }">
        <div>{{ fechaArg(p.fecha) }}</div>
        <div v-if="p.registrado_por" class="text-muted small">Registró {{ p.registrado_por }}</div>
      </template>
      <template #medio="{ fila: p }">
        <div>{{ nombreMedio(p.medio) }}</div>
        <div v-if="p.comprobante" class="text-muted small">Comprobante {{ p.comprobante }}</div>
        <div v-if="p.descripcion" class="text-muted small">{{ p.descripcion }}</div>
        <div v-if="p.motivo_anulacion" class="text-danger small">Anulado: {{ p.motivo_anulacion }}</div>
        <details v-if="p.cambios?.length" class="small text-muted">
          <summary>Modificado{{ p.cambios.length > 1 ? ` ${p.cambios.length} veces` : '' }}</summary>
          <div v-for="(c, i) in p.cambios" :key="i" class="mt-1">{{ fechaArg(c.fecha) }}, {{ c.usuario || 'sin usuario' }}: {{ c.detalle }}</div>
        </details>
      </template>
      <template #estado="{ fila: p }">
        <strong :class="{ 'text-decoration-line-through text-muted': p.estado === 'anulado' }">{{ dinero(p.monto) }}</strong>
        <span v-if="p.estado === 'anulado'" class="small text-muted d-block">Anulado</span>
      </template>
      <template #acciones="{ fila: p }">
        <button v-if="p.tiene_archivo" type="button" class="btn btn-light btn-sm border rounded-pill fw-bold px-3" :aria-label="`Ver el comprobante de ${p.alumno}`" @click="visto = p">Comprobante</button>
        <button v-else-if="p.estado !== 'anulado'" type="button" class="btn btn-light btn-sm border rounded-pill fw-bold px-3" :disabled="!!adjuntando" :aria-label="`Adjuntar el comprobante de ${p.alumno}`" @click="elegirComprobante(p)">
          <span v-if="adjuntando === p.id" class="spinner-border spinner-border-sm me-1"></span>Adjuntar
        </button>
        <button v-if="p.estado !== 'anulado'" type="button" class="btn btn-light btn-sm border rounded-pill fw-bold px-3" :disabled="!!abriendo" :aria-label="`Modificar el pago de ${p.alumno}`" @click="modificar(p)">
          <span v-if="abriendo === p.id" class="spinner-border spinner-border-sm me-1"></span>Modificar
        </button>
        <button v-if="p.estado !== 'anulado'" type="button" class="btn btn-light btn-sm border rounded-pill text-danger fw-bold px-3" :aria-label="`Anular el pago de ${p.alumno}`" @click="abrirAnular(p)">Anular</button>
      </template>
    </ListaRegistros>

    <input ref="entrada" type="file" accept="image/*,application/pdf" class="d-none" aria-label="Comprobante del pago" @change="adjuntar">
    <VisorArchivo
      :show="!!visto"
      :id="visto?.id || 0"
      entity="pagos_curso_arbitro"
      accion="verComprobanteCurso"
      icono="bi-receipt"
      :titulo="`Comprobante de ${visto?.alumno || ''}`"
      :nombre="`comprobante-curso-${visto?.id || ''}`"
      @close="visto = null"
    />

    <ModalBase :show="!!aAnular" icono="block" colorIcono="bg-danger-subtle text-danger" maxWidth="440px" @close="aAnular = null">
      <template #header><div class="text-center"><span class="fw-bold fs-5">Anular pago</span></div></template>
      <form v-if="aAnular" class="text-start" novalidate @submit.prevent="anular">
        <p>{{ aAnular.alumno }}: <strong>{{ dinero(aAnular.monto) }}</strong> del {{ fechaArg(aAnular.fecha) }}. Las cuotas de {{ nombresMeses(aAnular.meses).toLowerCase() }} vuelven a quedar pendientes.</p>
        <label for="motivoAnulacion" class="small fw-bold mb-1">Motivo *</label>
        <input id="motivoAnulacion" v-model.trim="motivo" maxlength="255" class="form-control shadow-none" placeholder="Ej: se cargó dos veces">
        <div v-if="errorAnular" class="alert alert-danger small py-2 mt-3 mb-0" role="alert">{{ errorAnular }}</div>
      </form>
      <template #footer="{ cerrar }">
        <div class="w-100 d-flex justify-content-center gap-3">
          <button type="button" class="btn btn-light rounded-pill px-4 fw-bold border w-50" @click="cerrar">Cancelar</button>
          <button type="button" class="btn btn-danger rounded-pill px-3 fw-bold w-50" :disabled="anulando" @click="anular">
            <span v-if="anulando" class="spinner-border spinner-border-sm me-1"></span>{{ anulando ? 'Anulando...' : 'Anular pago' }}
          </button>
        </div>
      </template>
    </ModalBase>
  </div>
</template>

<script setup>
import { ref, inject } from 'vue'
import { api } from '@/api/api'
import ModalBase from '@/components/ModalBase.vue'
import ListaRegistros from '@/components/comunes/ListaRegistros.vue'
import VisorArchivo from '@/components/comunes/VisorArchivo.vue'
import { dinero } from '@/utils/aportes'
import { nombreMedio, nombresMeses } from '@/utils/cuotasCurso'
import { fechaArg } from '@/utils/fechas'
import { prepararArchivo } from '@/utils/imagenes'

// pagos: los de la página. Emite "cambio" cuando hay que volver a pedirlos y "modificar" con el pago
// y las cuotas del alumno, para abrir el formulario
defineProps({
  pagos: { type: Array, required: true },
  error: { type: Boolean, default: false },
  vacio: { type: String, required: true }
})
const emit = defineEmits(['cambio', 'modificar'])
const toast = inject('toast')

const COLUMNAS = [
  { clave: 'alumno', titulo: 'Alumno' },
  { clave: 'cuotas', titulo: 'Cuotas' },
  { clave: 'fecha', titulo: 'Fecha' },
  { clave: 'medio', titulo: 'Medio' }
]

const visto = ref(null)
const entrada = ref(null)
const adjuntando = ref(null)
let sinComprobante = null

const elegirComprobante = (p) => {
  sinComprobante = p
  entrada.value?.click()
}

const adjuntar = async (evento) => {
  const elegido = evento.target.files?.[0]
  evento.target.value = ''
  const p = sinComprobante
  if (!elegido || !p) return
  adjuntando.value = p.id
  try {
    const datos = new FormData()
    datos.append('payload', JSON.stringify({ id: p.id }))
    datos.append('archivo', await prepararArchivo(elegido))
    const res = await api.postFile({ entity: 'pagos_curso_arbitro', action: 'adjuntarComprobanteCurso', payload: datos })
    if (!res.ok) throw new Error(res.message || 'El servidor rechazó el archivo.')
    toast({ titulo: 'Comprobante adjuntado', mensaje: `${p.alumno}: ${dinero(p.monto)}.`, tipo: 'success' })
    emit('cambio')
  } catch (err) {
    toast({ titulo: 'No se adjuntó el comprobante', mensaje: err.message, tipo: 'danger' })
  } finally {
    adjuntando.value = null
  }
}

const abriendo = ref(null)
const modificar = async (p) => {
  abriendo.value = p.id
  const res = await api.get({ entity: 'pagos_curso_arbitro', action: 'obtenerPagoCurso', payload: { id: p.id } })
  abriendo.value = null
  if (res.ok) emit('modificar', { alumno: p.alumno, cuotas: res.payload.cuotas, pago: p })
  else toast({ titulo: 'No se pudo abrir el pago', mensaje: res.message || 'Probá de nuevo.', tipo: 'danger' })
}

const aAnular = ref(null)
const motivo = ref('')
const errorAnular = ref('')
const anulando = ref(false)

const abrirAnular = (p) => {
  motivo.value = ''
  errorAnular.value = ''
  aAnular.value = p
}

const anular = async () => {
  if (anulando.value) return
  errorAnular.value = motivo.value.length < 3 ? 'Indicá el motivo de la anulación.' : ''
  if (errorAnular.value) return
  anulando.value = true
  try {
    const res = await api.post({ entity: 'pagos_curso_arbitro', action: 'anularPagoCurso', payload: { id: aAnular.value.id, motivo: motivo.value } })
    if (!res.ok) {
      errorAnular.value = res.message || 'No se pudo anular el pago.'
      return
    }
    toast({ titulo: 'Pago anulado', mensaje: `${aAnular.value.alumno}: ${dinero(aAnular.value.monto)}.`, tipo: 'success' })
    aAnular.value = null
    emit('cambio')
  } catch (err) {
    console.error('Error al anular el pago del curso:', err)
    errorAnular.value = 'Falló la conexión.'
  } finally {
    anulando.value = false
  }
}
</script>

<style scoped>
</style>
