<template>
  <ModalBase :show="!!sancion" :hay-cambios="hayCambios" icono="edit" colorIcono="bg-danger-subtle text-danger" maxWidth="560px" @close="emit('close')">
    <template #header>
      <div v-if="sancion" class="text-center">
        <span class="fw-bold fs-5">{{ enProceso(sancion) ? 'Resolver sanción' : 'Editar sanción' }}</span>
        <div class="text-muted small fw-normal">#{{ sancion.id }} · {{ sancion.arbitro }}</div>
      </div>
    </template>

    <form id="formSancion" class="row g-3 text-start" novalidate @submit.prevent="guardar">
      <div class="col-12">
        <label for="sancion-articulo" class="small fw-bold text-dark mb-1">Artículo *</label>
        <input id="sancion-articulo" v-model="form.articulo" type="text" maxlength="100" class="form-control shadow-none border-secondary-subtle">
      </div>
      <div class="col-12">
        <label for="sancion-motivo" class="small fw-bold text-dark mb-1">Motivo *</label>
        <textarea id="sancion-motivo" v-model="form.motivo" rows="3" class="form-control shadow-none border-secondary-subtle"></textarea>
      </div>
      <div class="col-12">
        <label for="sancion-tipo" class="small fw-bold text-dark mb-1">Resolución</label>
        <select id="sancion-tipo" v-model="form.tipo" class="form-select shadow-none border-secondary-subtle">
          <option value="">En proceso</option>
          <option value="anulada">Anulada (sin sanción)</option>
          <option value="amonestacion">Amonestación</option>
          <option value="dias">Por días</option>
          <option value="meses">Por meses</option>
          <option value="anios">Por años</option>
        </select>
      </div>
      <div v-if="porTiempo" class="col-6">
        <label for="sancion-cantidad" class="small fw-bold text-dark mb-1">Cantidad *</label>
        <input id="sancion-cantidad" v-model="form.cantidad" type="number" min="1" class="form-control shadow-none border-secondary-subtle">
      </div>
      <div v-if="porTiempo || form.tipo === 'amonestacion'" class="col-6">
        <label for="sancion-desde" class="small fw-bold text-dark mb-1">Fecha de inicio *</label>
        <input id="sancion-desde" v-model="form.desde" type="date" class="form-control shadow-none border-secondary-subtle">
      </div>
      <template v-if="porTiempo">
        <div class="col-12">
          <div class="form-check m-0">
            <input id="sancion-indefinida" v-model="form.indefinida" class="form-check-input shadow-none" type="checkbox">
            <label class="form-check-label small fw-bold text-dark" for="sancion-indefinida">Sanción indefinida (hasta nuevo aviso)</label>
          </div>
        </div>
        <div v-if="hasta" class="col-12 small text-muted">
          Último día de sanción: <strong class="text-dark">{{ fechaArg(hasta) }}</strong>. El día de inicio cuenta como primer día.
        </div>
        <div v-if="revisarPartidos" class="col-12">
          <DesignacionesEnFechas :id-arbitro="sancion.id_arbitro" :desde="partidosDesde" :hasta="partidosHasta" aclaracion="La sanción no las saca: hay que buscar reemplazo desde Designaciones." />
        </div>
      </template>
      <div v-if="cambiaResolucion" class="col-12 small text-muted"><i class="bi bi-envelope me-1" aria-hidden="true"></i>Al guardar se le avisa al árbitro por notificación y email.</div>
    </form>

    <template #footer="{ cerrar }">
      <button type="button" class="btn btn-light rounded-pill px-4 fw-bold border w-100" @click="cerrar">Cancelar</button>
      <button type="submit" form="formSancion" class="btn btn-danger rounded-pill px-4 fw-bold shadow-sm w-100" :disabled="guardando">
        <span v-if="guardando" class="spinner-border spinner-border-sm me-1"></span>{{ guardando ? 'Guardando...' : 'Guardar' }}
      </button>
    </template>
  </ModalBase>
</template>

<script setup>
import { computed, inject, reactive, ref, watch } from 'vue'
import { api } from '@/api/api'
import ModalBase from '@/components/ModalBase.vue'
import DesignacionesEnFechas from '@/components/panel-admin/secretaria/DesignacionesEnFechas.vue'
import { useCambiosSinGuardar } from '@/composables/useCambiosSinGuardar'
import { fechaArg } from '@/utils/fechas'
import { diasDeSancion, enProceso, esPorTiempo, finDeSancion } from '@/utils/sanciones'
import { hoyISO } from '@/utils/solicitudesInstitucionales'

const props = defineProps({
  sancion: { type: Object, default: null } // null: cerrado
})
const emit = defineEmits(['close', 'guardada'])
const toast = inject('toast')

const tipoDe = (s) => {
  if (s.estado_dinamico == 4) return 'anulada'
  if (s.es_amonestacion == 1) return 'amonestacion'
  return s.sancion_dias > 0 ? 'dias' : ''
}
const formDe = (s) => ({
  articulo: s?.articulo || '',
  motivo: s?.motivo || '',
  tipo: s ? tipoDe(s) : '',
  cantidad: s?.sancion_dias > 0 ? s.sancion_dias : '',
  desde: String(s?.desde || '').slice(0, 10),
  indefinida: s?.es_indefinido == 1,
})
const form = reactive(formDe(null))
watch(() => props.sancion, (s) => Object.assign(form, formDe(s)), { immediate: true })
const { hayCambios } = useCambiosSinGuardar(form, () => !!props.sancion)

const porTiempo = computed(() => esPorTiempo(form.tipo))
const dias = computed(() => diasDeSancion(form.tipo, form.cantidad))
const indefinida = computed(() => porTiempo.value && form.indefinida)

const resolucion = (tipo, cantidadDias, desde, sinFin) => [tipo, ...(tipo && tipo !== 'anulada' ? [desde] : []), ...(esPorTiempo(tipo) ? [cantidadDias, sinFin] : [])].join('|')
const cambiaResolucion = computed(() => {
  if (!props.sancion) return false
  const antes = formDe(props.sancion)
  // meses y años se guardan en días
  return resolucion(porTiempo.value ? 'dias' : form.tipo, dias.value, form.desde, form.indefinida)
    !== resolucion(antes.tipo, Number(antes.cantidad) || 0, antes.desde, antes.indefinida)
})

// Si no cambió la resolución, el back conserva la fecha que ya tenía cargada
const hasta = computed(() => {
  if (!porTiempo.value || indefinida.value) return ''
  return cambiaResolucion.value ? finDeSancion(form.desde, dias.value) : String(props.sancion?.hasta || '').slice(0, 10)
})

// Partidos que ya tiene en esas fechas, de hoy en adelante
const partidosDesde = computed(() => (form.desde > hoyISO() ? form.desde : hoyISO()))
const partidosHasta = computed(() => (indefinida.value ? '9999-12-31' : hasta.value))
const revisarPartidos = computed(() => !!form.desde && !!partidosHasta.value && partidosHasta.value >= partidosDesde.value)

const guardando = ref(false)
const faltante = () => {
  if (!form.articulo.trim() || !form.motivo.trim()) return 'Completá el artículo y el motivo.'
  if (porTiempo.value && dias.value <= 0) return 'Ingresá una cantidad válida.'
  if ((porTiempo.value || form.tipo === 'amonestacion') && !form.desde) return 'Ingresá la fecha de inicio.'
  return ''
}
const guardar = async () => {
  const falta = faltante()
  if (falta) {
    toast({ titulo: 'Faltan datos', mensaje: falta, tipo: 'warning' })
    return
  }
  guardando.value = true
  const res = await api.post({
    entity: 'sanciones',
    action: 'actualizarSancion',
    payload: {
      id: props.sancion.id,
      motivo: form.motivo.trim(),
      articulo: form.articulo.trim(),
      sancion_dias: dias.value,
      desde: form.desde || null,
      es_amonestacion: form.tipo === 'amonestacion' ? 1 : 0,
      es_anulada: form.tipo === 'anulada' ? 1 : 0,
      es_indefinido: indefinida.value ? 1 : 0
    }
  }).catch(() => null)
  guardando.value = false
  if (!res?.ok) {
    toast({ titulo: 'No se pudo guardar', mensaje: res?.message || 'Error de conexión con el servidor.', tipo: 'danger' })
    return
  }
  toast({ titulo: 'Guardado', mensaje: 'Sanción actualizada correctamente.', tipo: 'success' })
  emit('guardada')
}
</script>
