<template>
  <ModalBase :show="!!sede" :titulo="sede?.sede || ''" icono="bi-geo-alt" color-icono="bg-danger-subtle text-danger" max-width="480px" :hay-cambios="hayCambios" @close="emit('close')">
    <label class="form-label small fw-bold" for="cancha-mini">Cancha</label>
    <SelectBuscador id="cancha-mini" v-model="form.idCampoJuego" :opciones="canchas" placeholder="Elegí la cancha" placeholder-busqueda="Buscar por cancha o club" />
    <button v-if="form.idCampoJuego" type="button" class="btn btn-link btn-sm p-0" @click="form.idCampoJuego = ''">Quitar la cancha</button>
    <p class="small text-muted mt-1 mb-3">Da la dirección y el mapa al árbitro, y permite calcular el viaje a sus partidos. Queda guardada para las próximas fechas en esta sede.</p>

    <div class="row g-2 mb-3">
      <div class="col-6">
        <label class="form-label small fw-bold" for="desde-mini">Desde</label>
        <input id="desde-mini" v-model="form.desde" type="time" class="form-control shadow-none">
      </div>
      <div class="col-6">
        <label class="form-label small fw-bold" for="hasta-mini">Hasta</label>
        <input id="hasta-mini" v-model="form.hasta" type="time" class="form-control shadow-none">
      </div>
      <p v-if="horarioInvalido" class="col-12 small text-danger mb-0">La hora de fin tiene que ser después de la de inicio.</p>
    </div>

    <div class="form-check form-switch">
      <input id="suspendida-mini" v-model="form.suspendida" type="checkbox" class="form-check-input">
      <label class="form-check-label" for="suspendida-mini">Suspendida</label>
    </div>

    <template #footer="{ cerrar }">
      <button type="button" class="btn btn-light rounded-pill px-4 fw-bold border w-100 mb-2 mb-md-0" :disabled="guardando" @click="cerrar">Cancelar</button>
      <button type="button" class="btn btn-danger rounded-pill px-4 fw-bold shadow-sm w-100" :disabled="guardando || horarioInvalido" @click="emit('guardar', { ...form })">
        <span v-if="guardando" class="spinner-border spinner-border-sm me-2"></span>Guardar
      </button>
    </template>
  </ModalBase>
</template>

<script setup>
import { reactive, computed, watch } from 'vue'
import ModalBase from '@/components/ModalBase.vue'
import SelectBuscador from '@/components/comunes/SelectBuscador.vue'

// Horario, cancha y suspensión de una sede de mini
const props = defineProps({
  sede: { type: Object, default: null },
  canchas: { type: Array, default: () => [] },
  guardando: { type: Boolean, default: false }
})
const emit = defineEmits(['close', 'guardar'])

const datosDe = (s) => ({ idCampoJuego: s?.idCampoJuego || '', desde: s?.desde || '', hasta: s?.hasta || '', suspendida: !!s?.suspendida })
const form = reactive(datosDe(null))
watch(() => props.sede, (s) => { if (s) Object.assign(form, datosDe(s)) }, { immediate: true })

const hayCambios = computed(() => !!props.sede && JSON.stringify(form) !== JSON.stringify(datosDe(props.sede)))
const horarioInvalido = computed(() => !!form.desde && !!form.hasta && form.hasta <= form.desde)
</script>
