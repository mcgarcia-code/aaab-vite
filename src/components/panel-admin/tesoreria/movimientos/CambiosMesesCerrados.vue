<template>
  <div v-if="cambios.length" class="alert alert-warning d-flex flex-column flex-md-row align-items-md-center gap-2 gap-md-3 mb-3" role="status">
    <div class="flex-grow-1">
      <strong class="d-block">Hay cambios en meses ya cerrados</strong>
      <span class="small">{{ plural(cambios.length, 'cuenta para corregir', 'cuentas para corregir') }}. El ajuste ya está armado: solo falta que lo confirmes.</span>
    </div>
    <button type="button" class="btn btn-danger btn-sm rounded-pill fw-bold px-3 flex-shrink-0" @click="abrir">Revisar</button>
  </div>

  <ModalBase :show="abierto" icono="event" colorIcono="bg-warning-subtle text-warning-emphasis" maxWidth="720px" @close="abierto = false">
    <template #header>
      <div class="text-center">
        <span class="fw-bold fs-5">Cambios en meses cerrados</span>
        <div class="text-muted small">Partidos, reuniones y clases que se cargaron o cambiaron después del cierre</div>
      </div>
    </template>

    <div class="text-start">
      <p class="small text-muted mb-3">
        <strong>Crear ajustes</strong> carga cada diferencia con fecha de hoy. <strong>Descartar</strong> la saca de la lista sin cargar nada: usalo si no corresponde o si ya hiciste el ajuste a mano.
      </p>
      <label class="d-flex align-items-center gap-2 fw-bold small mb-2">
        <input type="checkbox" class="form-check-input shadow-none mt-0" :checked="todas" :indeterminate="!todas && elegidas.length > 0" @change="elegidas = todas ? [] : cambios.map(c => c.clave)">
        Seleccionar todas
      </label>
      <section v-for="g in grupos" :key="g.periodo" class="mb-3">
        <h3 class="small fw-bold text-muted mb-1">{{ nombreMes(g.periodo) }}</h3>
        <div class="border rounded-3">
          <label v-for="c in g.cambios" :key="c.clave" class="cambio d-flex align-items-start gap-3 px-3 py-2">
            <input v-model="elegidas" type="checkbox" class="form-check-input shadow-none flex-shrink-0" :value="c.clave">
            <span class="min-w-0 flex-grow-1">
              <span class="d-block fw-bold text-break">{{ c.arbitro }}</span>
              <span class="d-block small text-muted text-break">{{ c.detalle }}: {{ c.motivo }}</span>
              <span class="d-block small text-break">{{ comparacion(c) }}</span>
            </span>
            <span class="text-end flex-shrink-0">
              <strong class="d-block text-nowrap" :class="c.tipo === 'debito' ? 'text-danger' : 'text-success'">{{ dinero(Math.abs(c.monto)) }}</strong>
              <span class="small text-muted">{{ c.tipo === 'debito' ? 'Débito' : 'Crédito' }}</span>
            </span>
          </label>
        </div>
      </section>
      <label class="d-flex align-items-center gap-2 small">
        <input v-model="notificar" type="checkbox" class="form-check-input shadow-none mt-0">
        Avisar a cada árbitro del ajuste
      </label>
    </div>

    <template #footer>
      <div class="d-flex flex-column flex-sm-row gap-2 justify-content-center w-100">
        <button type="button" class="btn btn-light rounded-pill px-4 fw-bold border w-100 w-sm-auto" :disabled="!elegidas.length || guardando" @click="confirmarDescartar">Descartar</button>
        <button type="button" class="btn btn-danger rounded-pill px-4 fw-bold shadow-sm w-100 w-sm-auto" :disabled="!elegidas.length || guardando" @click="resolver('ajustar')">
          <span v-if="guardando" class="spinner-border spinner-border-sm me-1"></span>{{ guardando ? 'Guardando...' : `Crear ${plural(elegidas.length, 'ajuste', 'ajustes')}` }}
        </button>
      </div>
    </template>
  </ModalBase>
</template>

<script setup>
import { ref, computed, inject, onMounted } from 'vue'
import { useRoute } from 'vue-router'
import { api } from '@/api/api'
import ModalBase from '@/components/ModalBase.vue'
import { useModulosAdmin } from '@/composables/useModulosAdmin'
import { dinero, nombreMes, plural } from '@/utils/aportes'

// Avisa si se cargó o modificó un partido, una reunión o una clase del curso de un mes ya cerrado y propone los ajustes. Se muestra solo si hay algo para corregir
const emit = defineEmits(['ajustado'])
const notificarGlobal = inject('notificar')
const toast = inject('toast')
const route = useRoute()
const { cargarPendientes } = useModulosAdmin()

const cambios = ref([]) // [{ clave, arbitro, periodo, detalle, motivo, tipo, monto }] monto, cargado y corresponde con signo: positivo = débito
const elegidas = ref([])
const abierto = ref(false)
const notificar = ref(true)
const guardando = ref(false)

const cargar = async () => {
  const res = await api.get({ entity: 'aportes_correcciones', action: 'obtenerCambiosMesesCerrados', payload: {} })
  cambios.value = res.ok && Array.isArray(res.payload) ? res.payload : []
}
const abrir = () => {
  elegidas.value = cambios.value.map(c => c.clave)
  abierto.value = true
}
onMounted(async () => {
  await cargar()
  if (route.query.cambios && cambios.value.length) abrir() // desde los pendientes del Inicio
})

const todas = computed(() => elegidas.value.length === cambios.value.length)
const grupos = computed(() => [...new Set(cambios.value.map(c => c.periodo))]
  .map(periodo => ({ periodo, cambios: cambios.value.filter(c => c.periodo === periodo) })))

// Importes con signo: positivo = se le cobra, negativo = se le paga
const enPalabras = (monto, cobrar, pagar, nada) => (!monto ? nada : `${monto > 0 ? cobrar : pagar} ${dinero(Math.abs(monto))}`)
const comparacion = (c) => `${enPalabras(c.cargado, 'Se le cobró', 'Se le pagó', 'No tenía nada cargado')} · ${enPalabras(c.corresponde, 'Corresponde cobrarle', 'Corresponde pagarle', 'Ya no corresponde')}`

const confirmarDescartar = () => {
  notificarGlobal({
    titulo: '¿Descartar sin ajustar?',
    mensaje: `${plural(elegidas.value.length, 'diferencia deja', 'diferencias dejan')} de avisarse y no se carga ningún movimiento.`,
    tipo: 'danger',
    textoConfirmar: 'Descartar',
    alConfirmar: () => resolver('descartar')
  })
}

const resolver = async (accion) => {
  guardando.value = true
  try {
    const pedidos = cambios.value.filter(c => elegidas.value.includes(c.clave)).map(({ clave, monto }) => ({ clave, monto }))
    const res = await api.post({ entity: 'aportes_correcciones', action: 'resolverCambiosMesesCerrados', payload: { accion, notificar: notificar.value, cambios: pedidos } })
    if (!res.ok) throw new Error(res.message || 'El servidor rechazó la solicitud.')
    const { resueltos, desactualizados } = res.payload
    toast({
      titulo: accion === 'ajustar' ? 'Ajustes creados' : 'Descartados',
      mensaje: `${plural(resueltos, 'cambio resuelto', 'cambios resueltos')}.${desactualizados ? ` ${plural(desactualizados, 'cambió', 'cambiaron')} mientras tanto: revisá la lista.` : ''}`,
      tipo: desactualizados ? 'warning' : 'success'
    })
    await cargar()
    abierto.value = false
    if (accion === 'ajustar') emit('ajustado')
    cargarPendientes()
  } catch (err) {
    toast({ titulo: 'No se guardaron los cambios', mensaje: err.message, tipo: 'danger' })
  } finally {
    guardando.value = false
  }
}
</script>

<style scoped>
.min-w-0 { min-width: 0; }
.cambio { cursor: pointer; }
.cambio + .cambio { border-top: 1px solid var(--bs-border-color); }
</style>
