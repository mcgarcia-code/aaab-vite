<template>
  <ModalBase :show="show" :hay-cambios="hayCambios" icono="calendar_month" colorIcono="bg-danger-subtle text-danger" maxWidth="720px" @close="emit('close')">
    <template #header>
      <div class="text-center">
        <span class="fw-bold fs-5">Cargar un período</span>
        <div class="text-muted small">Todos los valores con las mismas fechas</div>
      </div>
    </template>

    <form id="formPeriodo" class="text-start" @submit.prevent="confirmar">
      <div v-if="periodos.length" class="mb-3">
        <label for="periodo-elegido" class="form-label small fw-bold mb-1">¿Qué querés hacer?</label>
        <select id="periodo-elegido" class="form-select shadow-none" :value="elegido" @change="elegir($event.target.value)">
          <option v-for="p in periodos" :key="p.clave" :value="p.clave">Modificar el que rige {{ textoVigencia(p.desde, p.hasta) }} ({{ plural(p.cantidad, 'valor', 'valores') }})</option>
          <option value="">Cargar un período nuevo</option>
        </select>
      </div>
      <div class="row g-3 mb-2">
        <div class="col-6">
          <label for="periodo-desde" class="form-label small fw-bold mb-1">Rige desde *</label>
          <input id="periodo-desde" v-model="form.desde" type="date" class="form-control shadow-none" required>
        </div>
        <div class="col-6">
          <label for="periodo-hasta" class="form-label small fw-bold mb-1">Hasta</label>
          <input id="periodo-hasta" v-model="form.hasta" type="date" class="form-control shadow-none" :min="form.desde || undefined">
        </div>
      </div>
      <p class="small text-muted mb-3">
        {{ elegido ? 'Vienen las fechas y los valores guardados' : 'Vienen los valores de hoy' }}: cambiá solo los que correspondan. Reemplazan a los que ya estaban cargados en esas fechas.
        <template v-if="empiezaDespues">Hasta el día anterior al {{ fechaArg(form.desde) }} siguen los valores que ya estaban.</template>
        <template v-if="form.hasta">Después del {{ fechaArg(form.hasta) }} quedan sin valor hasta que cargues el período siguiente.</template>
        <template v-else>Sin fecha de fin, rigen hasta que cargues otros.</template>
      </p>

      <section v-for="g in grupos" :key="g.titulo" class="mb-3">
        <h3 class="small fw-bold text-muted mb-1">{{ g.titulo }}</h3>
        <div class="border rounded-3">
          <div v-for="i in g.items" :key="i.key" class="item d-flex align-items-center justify-content-between gap-3 px-3 py-2">
            <label :for="`periodo-${i.key}`" class="small min-w-0">
              <span class="text-break">{{ i.etiqueta }}</span>
              <span v-if="cambio(i)" class="d-block text-danger">{{ elegido ? 'Guardado' : 'Hoy' }}: {{ textoCargado(i) }}</span>
            </label>
            <span v-if="cargado(i).exento" class="estado-pill estado-gris flex-shrink-0">Exenta</span>
            <div v-else class="input-group input-group-sm campo-valor flex-shrink-0">
              <span class="input-group-text">{{ esPorcentaje(i) ? '%' : '$' }}</span>
              <input :id="`periodo-${i.key}`" v-model.number="form.valores[i.key]" type="number" step="0.01" min="0" :max="esPorcentaje(i) ? 100 : undefined" inputmode="decimal" class="form-control shadow-none text-end" placeholder="Sin valor">
            </div>
          </div>
        </div>
      </section>
    </form>

    <template #footer="{ cerrar }">
      <div class="d-flex flex-column flex-sm-row gap-2 justify-content-center w-100">
        <button type="button" class="btn btn-light rounded-pill px-4 fw-bold border w-100 w-sm-auto" @click="cerrar">Cancelar</button>
        <button type="submit" form="formPeriodo" :disabled="guardando" class="btn btn-danger rounded-pill px-4 fw-bold shadow-sm w-100 w-sm-auto">
          <span v-if="guardando" class="spinner-border spinner-border-sm me-1"></span>{{ guardando ? 'Guardando...' : 'Guardar período' }}
        </button>
      </div>
    </template>
  </ModalBase>
</template>

<script setup>
import { ref, reactive, computed, watch, inject } from 'vue'
import { api } from '@/api/api'
import ModalBase from '@/components/ModalBase.vue'
import { useCambiosSinGuardar } from '@/composables/useCambiosSinGuardar'
import { dinero, plural, porcentaje } from '@/utils/aportes'
import { fechaArg } from '@/utils/fechas'
import { cargadoEn, errorVigencia, periodosCargados, textoVigencia } from '@/utils/vigencias'

// filas: las de ValoresAporte (ítems sueltos y grupos con sus hijos), sin filtrar
const props = defineProps({
  show: { type: Boolean, required: true },
  filas: { type: Array, required: true }
})
const emit = defineEmits(['close', 'guardado'])
const notificar = inject('notificar')
const toast = inject('toast')

const grupos = computed(() => {
  const sueltos = props.filas.filter(f => !f.esGrupo)
  const conHijos = props.filas.filter(f => f.esGrupo && f.hijos.length).map(f => ({ titulo: f.etiqueta, items: f.hijos }))
  return [...(sueltos.length ? [{ titulo: 'Generales', items: sueltos }] : []), ...conHijos]
})
const items = computed(() => grupos.value.flatMap(g => g.items))

const form = reactive({ desde: '', hasta: '', valores: {} })
const guardando = ref(false)
const { hayCambios } = useCambiosSinGuardar(form, () => props.show)

// Abre con el período que ya está cargado (sus fechas y sus valores); si no hay, o se elige uno nuevo, con los valores de hoy
const periodos = computed(() => periodosCargados(items.value))
const elegido = ref('')
const base = ref({}) // lo guardado de cada ítem en el período elegido: { valor, exento }
const cargado = (i) => base.value[i.key] || { valor: null, exento: false }
const elegir = (clave) => {
  const periodo = periodos.value.find(p => p.clave === clave)
  elegido.value = periodo ? clave : ''
  base.value = Object.fromEntries(items.value.map(i => [i.key, cargadoEn(i, periodo?.desde)]))
  Object.assign(form, { desde: periodo?.desde || '', hasta: periodo?.hasta || '', valores: Object.fromEntries(items.value.map(i => [i.key, cargado(i).valor])) })
}
watch(() => props.show, (abierto) => {
  if (abierto) elegir(periodos.value[0]?.clave || '')
}, { immediate: true })
const empiezaDespues = computed(() => !!elegido.value && form.desde > elegido.value.split('|')[0])

const esPorcentaje = (i) => i.clave === 'porcentaje_aporte'
const textoCargado = (i) => {
  const { valor } = cargado(i)
  if (valor === null) return 'sin valor'
  return esPorcentaje(i) ? porcentaje(valor) : dinero(valor)
}
const tieneValor = (v) => typeof v === 'number' && !Number.isNaN(v)
const cambio = (i) => !cargado(i).exento && (tieneValor(form.valores[i.key]) ? form.valores[i.key] : null) !== cargado(i).valor
// Los que quedan vacíos no se cargan: siguen como están
const aGuardar = computed(() => items.value.filter(i => cargado(i).exento || tieneValor(form.valores[i.key])))

const confirmar = () => {
  const error = errorVigencia(form.desde, form.hasta) || (aGuardar.value.length ? '' : 'Cargá al menos un valor.')
  if (error) return toast({ titulo: 'Falta completar', mensaje: error, tipo: 'danger' })
  const cambian = aGuardar.value.filter(cambio).length
  const vacios = items.value.length - aGuardar.value.length
  notificar({
    titulo: '¿Guardar el período?',
    mensaje: `${plural(aGuardar.value.length, 'valor rige', 'valores rigen')} ${textoVigencia(form.desde, form.hasta)}. ` +
      `${cambian ? `${plural(cambian, 'cambia', 'cambian')}` : 'Ninguno cambia'} respecto de ${elegido.value ? 'lo guardado' : 'hoy'}.` +
      `${vacios ? ` ${plural(vacios, 'vacío queda como está', 'vacíos quedan como están')}.` : ''} Los meses ya cerrados no se modifican.`,
    tipo: 'success',
    alConfirmar: guardar
  })
}

const guardar = async () => {
  guardando.value = true
  try {
    const valores = aGuardar.value.map(i => ({ concepto: i.clave, id_categoria: i.idCategoria, valor: cargado(i).exento ? 0 : form.valores[i.key], exento: cargado(i).exento ? 1 : 0 }))
    const res = await api.post({ entity: 'tesoreria', action: 'guardarValoresPeriodo', payload: { desde: form.desde, hasta: form.hasta || null, valores } })
    if (!res.ok) throw new Error(res.message || 'El servidor rechazó la solicitud.')
    toast({ titulo: 'Período guardado', mensaje: `${plural(res.payload.guardados, 'valor', 'valores')} ${textoVigencia(form.desde, form.hasta)}.`, tipo: 'success' })
    emit('guardado')
  } catch (err) {
    toast({ titulo: 'No se guardó el período', mensaje: err.message, tipo: 'danger' })
  } finally {
    guardando.value = false
  }
}
</script>

<style scoped>
.min-w-0 { min-width: 0; }
.item + .item { border-top: 1px solid var(--bs-border-color); }
.campo-valor { width: 150px; }
</style>
