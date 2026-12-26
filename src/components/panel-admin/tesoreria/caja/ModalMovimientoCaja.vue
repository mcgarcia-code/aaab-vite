<template>
  <ModalBase :show="!!movimiento" :hay-cambios="hayCambios" icono="account_balance_wallet" colorIcono="bg-danger-subtle text-danger" maxWidth="540px" @close="emit('close')">
    <template #header><span class="fw-bold fs-5">{{ movimiento?.id ? 'Modificar movimiento' : 'Nuevo movimiento' }}</span></template>

    <form v-if="movimiento" id="formCaja" class="text-start" novalidate @submit.prevent="guardar(repetido)">
      <div class="btn-group w-100 mb-2" role="group" aria-label="Tipo de movimiento">
        <button v-for="t in TIPOS_CAJA" :key="t.clave" type="button" class="btn fw-bold px-1" :class="grupo === t.clave ? 'btn-dark' : 'btn-outline-dark'" :aria-pressed="grupo === t.clave" @click="cambiarTipo(t.clave)">
          <i class="bi me-1 d-none d-sm-inline" :class="t.icono" aria-hidden="true"></i>{{ t.etiqueta }}
        </button>
      </div>
      <p class="small text-muted mb-3">{{ AYUDAS[grupo] }}</p>
      <div v-if="grupo === 'dolares'" class="btn-group w-100 mb-3" role="group" aria-label="Compra o venta">
        <button v-for="c in CAMBIOS_DOLARES" :key="c.clave" type="button" class="btn fw-bold" :class="form.tipo === c.clave ? 'btn-dark' : 'btn-outline-dark'" :aria-pressed="form.tipo === c.clave" @click="form.tipo = c.clave">{{ c.etiqueta }}</button>
      </div>

      <div class="row g-3">
        <div v-if="conCategoria" class="col-12">
          <label for="cajaPersona" class="small fw-bold mb-1">{{ form.tipo === 'egreso' ? 'A quién se le pagó *' : 'De quién' }}</label>
          <input id="cajaPersona" v-model.trim="form.persona" list="cajaPersonas" maxlength="120" autocomplete="off" class="form-control shadow-none" :placeholder="form.tipo === 'egreso' ? 'Persona o empresa' : 'Opcional: persona o empresa'">
          <datalist id="cajaPersonas"><option v-for="p in personas" :key="p" :value="p"></option></datalist>
        </div>
        <div v-if="grupo === 'dolares'" class="col-12">
          <label for="cajaDolares" class="small fw-bold mb-1">Cuántos dólares *</label>
          <input id="cajaDolares" v-model="form.dolares" type="number" min="0.01" step="0.01" inputmode="decimal" class="form-control shadow-none" placeholder="Ej: 100">
          <span v-if="cotizacion" class="small text-muted d-block mt-1">Cada dólar a {{ dinero(cotizacion) }}</span>
        </div>
        <div class="col-6">
          <label for="cajaMonto" class="small fw-bold mb-1">{{ grupo === 'dolares' ? 'Total en pesos *' : 'Monto *' }}</label>
          <input id="cajaMonto" v-model="form.monto" type="number" min="0.01" step="0.01" inputmode="decimal" class="form-control shadow-none" placeholder="Ej: 15000">
        </div>
        <div class="col-6">
          <label for="cajaFecha" class="small fw-bold mb-1">Fecha *</label>
          <input id="cajaFecha" v-model="form.fecha" type="date" :max="hoyISO()" class="form-control shadow-none">
        </div>
        <div class="col-12">
          <span class="small fw-bold mb-1 d-block">{{ PREGUNTAS[form.tipo] || '¿Cómo fue? *' }}</span>
          <div class="btn-group w-100" role="group" aria-label="Efectivo o banco">
            <button v-for="m in MEDIOS_CAJA" :key="m.clave" type="button" class="btn fw-bold" :class="form.medio === m.clave ? 'btn-dark' : 'btn-outline-dark'" :aria-pressed="form.medio === m.clave" @click="form.medio = m.clave">
              <i class="bi me-1" :class="m.icono" aria-hidden="true"></i>{{ m.etiqueta }}
            </button>
          </div>
          <span v-if="form.tipo === 'pase' && form.medio" class="small text-muted d-block mt-1">{{ nombreMedioCaja(form) }}</span>
        </div>
        <div v-if="conCategoria" class="col-12">
          <label for="cajaCategoria" class="small fw-bold mb-1">Categoría *</label>
          <select id="cajaCategoria" v-model="form.id_categoria" class="form-select shadow-none">
            <option value="" disabled>Elegí una categoría</option>
            <option v-for="c in opcionesCategoria" :key="c.id" :value="c.id">{{ c.nombre }}</option>
          </select>
        </div>
        <div class="col-12">
          <label for="cajaDetalle" class="small fw-bold mb-1">Detalle</label>
          <input id="cajaDetalle" v-model.trim="form.detalle" maxlength="255" class="form-control shadow-none" placeholder="Opcional">
        </div>
        <div class="col-12">
          <label for="cajaComprobante" class="small fw-bold mb-1">N° de factura o comprobante</label>
          <input id="cajaComprobante" v-model.trim="form.comprobante" maxlength="80" class="form-control shadow-none" placeholder="Opcional">
        </div>
        <div class="col-12">
          <CampoArchivo v-model="archivo" :etiqueta="Number(movimiento.tiene_archivo) ? 'Reemplazar el comprobante' : 'Adjuntar comprobante'" />
        </div>
      </div>

      <div v-if="error" class="alert alert-danger small py-2 mt-3 mb-0" role="alert">{{ error }}</div>
      <div v-if="repetido" class="alert alert-warning small py-2 mt-3 mb-0" role="alert">Ya hay un movimiento igual: misma fecha y monto. Si es otro, tocá «Guardar igual».</div>
    </form>

    <template #footer="{ cerrar }">
      <div class="w-100 d-flex justify-content-center gap-3">
        <button type="button" class="btn btn-light rounded-pill px-4 fw-bold border w-50" @click="cerrar">Cancelar</button>
        <button type="submit" form="formCaja" class="btn btn-danger rounded-pill px-3 fw-bold w-50" :disabled="guardando">
          <span v-if="guardando" class="spinner-border spinner-border-sm me-1"></span>{{ guardando ? 'Guardando...' : repetido ? 'Guardar igual' : 'Guardar' }}
        </button>
      </div>
    </template>
  </ModalBase>
</template>

<script setup>
import { ref, reactive, computed, watch, inject } from 'vue'
import { api } from '@/api/api'
import ModalBase from '@/components/ModalBase.vue'
import CampoArchivo from '@/components/comunes/CampoArchivo.vue'
import { useCambiosSinGuardar } from '@/composables/useCambiosSinGuardar'
import { dinero } from '@/utils/aportes'
import { CAMBIOS_DOLARES, MEDIOS_CAJA, TIPOS_CAJA, errorDeMovimiento, esCambio, nombreMedioCaja, tipoCaja } from '@/utils/caja'
import { hoyISO } from '@/utils/solicitudesInstitucionales'

// movimiento: null (cerrado), {} (nuevo) o el que se modifica. Emite "guardado" con la fecha del movimiento
const props = defineProps({
  movimiento: { type: Object, default: null },
  categorias: { type: Array, default: () => [] },
  personas: { type: Array, default: () => [] }
})
const emit = defineEmits(['close', 'guardado'])
const toast = inject('toast')

const AYUDAS = {
  egreso: 'Plata que sale: pagos a personas o empresas externas. Los pagos a árbitros van en Estado de cuenta general.',
  ingreso: 'Plata que entra y no se registra en otra sección. Los aportes, las cuotas del curso y la indumentaria no se cargan acá.',
  pase: 'Plata que pasa de efectivo a banco o al revés, como un depósito. No es ni ingreso ni egreso.',
  dolares: 'Pesos que se cambian por dólares, o al revés. No es ni ingreso ni egreso: en el balance los dólares van aparte.'
}
const PREGUNTAS = { pase: '¿De dónde sale la plata? *', compra_dolares: '¿De dónde salen los pesos? *', venta_dolares: '¿A dónde entran los pesos? *' }

const formVacio = () => ({ tipo: 'egreso', persona: '', monto: '', dolares: '', fecha: hoyISO(), medio: '', id_categoria: '', detalle: '', comprobante: '' })
const form = reactive(formVacio())
const archivo = ref(null)
const error = ref('')
const repetido = ref(false)
const guardando = ref(false)
const { hayCambios } = useCambiosSinGuardar(() => ({ ...form, archivo: archivo.value?.name }), () => !!props.movimiento)

watch(() => props.movimiento, (m) => {
  Object.assign(form, formVacio())
  if (m?.id) Object.assign(form, { tipo: m.tipo, persona: m.persona || '', monto: Number(m.monto), dolares: Number(m.dolares) || '', fecha: m.fecha, medio: m.medio, id_categoria: m.id_categoria || '', detalle: m.detalle || '', comprobante: m.comprobante || '' })
  archivo.value = null
  error.value = ''
  repetido.value = false
})
watch(form, () => {
  error.value = ''
  repetido.value = false
})

// "dolares" reúne la compra y la venta
const grupo = computed(() => (esCambio(form.tipo) ? 'dolares' : form.tipo))
const conCategoria = computed(() => ['egreso', 'ingreso'].includes(form.tipo))
const cotizacion = computed(() => (Number(form.dolares) > 0 && Number(form.monto) > 0 ? Number(form.monto) / Number(form.dolares) : 0))
const cambiarTipo = (tipo) => {
  if (grupo.value !== tipo) Object.assign(form, { tipo, id_categoria: '' })
}
// La que ya tenía se sigue mostrando aunque se haya eliminado
const opcionesCategoria = computed(() => {
  const opciones = props.categorias.filter(c => c.tipo === form.tipo)
  const m = props.movimiento
  if (m?.id_categoria && m.tipo === form.tipo && !opciones.some(c => c.id === m.id_categoria)) opciones.push({ id: m.id_categoria, nombre: m.categoria })
  return opciones
})

const guardar = async (confirmado) => {
  if (guardando.value) return
  error.value = errorDeMovimiento(form, hoyISO())
  if (error.value) return
  guardando.value = true
  try {
    const datos = new FormData()
    datos.append('payload', JSON.stringify({ ...form, monto: Number(form.monto), dolares: Number(form.dolares) || null, id: props.movimiento.id || null, repetido: confirmado }))
    if (archivo.value) datos.append('archivo', archivo.value)
    const res = await api.postFile({ entity: 'caja', action: 'guardarMovimientoCaja', payload: datos })
    if (res.ok && res.payload?.success) {
      toast({ titulo: `${tipoCaja(form.tipo).etiqueta} guardado`, mensaje: `${conCategoria.value && form.persona ? `${form.persona}: ` : ''}${dinero(form.monto)}.`, tipo: 'success' })
      emit('guardado', form.fecha)
    } else if (res.payload?.repetido) repetido.value = true
    else error.value = res.message || 'No se pudo guardar el movimiento.'
  } catch (err) {
    console.error('Error al guardar el movimiento:', err)
    error.value = 'Falló la conexión. Fijate en la lista si quedó guardado antes de volver a intentar.'
  } finally {
    guardando.value = false
  }
}
</script>

<style scoped>
</style>
