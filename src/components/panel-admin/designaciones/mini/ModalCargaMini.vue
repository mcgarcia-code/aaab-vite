<template>
  <ModalBase :show="show" titulo="Cargar Excel de mini" icono="upload_file" color-icono="bg-danger text-white" max-width="640px" @close="emit('close')">
    <label class="form-label small fw-bold" for="archivo-mini">Excel de la federación</label>
    <input id="archivo-mini" type="file" accept=".xlsx" class="form-control shadow-none border-secondary-subtle mb-3" :disabled="leyendo || guardando" @change="emit('archivo', $event.target.files[0])">

    <p v-if="error" class="alert alert-danger small py-2 px-3 mb-0">{{ error }}</p>
    <EstadoCargando v-if="leyendo" texto="Leyendo el Excel" />

    <template v-if="leido">
      <p class="mb-2"><strong>{{ fechaArg(leido.fecha) }}</strong> · {{ leido.sedes.length }} sedes · {{ conArbitro }} con árbitro en el Excel</p>
      <p v-if="leido.yaCargada" class="alert alert-warning small py-2 px-3 mb-2">
        Esa fecha ya está cargada: se actualizan sedes, horarios y equipos. Se mantienen las canchas y los árbitros que ya designaste.
        <span v-if="leido.seVan.length" class="d-block fw-bold">Ya no figuran y se sacan: {{ leido.seVan.map(s => s.sede).join(', ') }}.</span>
      </p>
      <p v-if="leido.sinReconocer.length" class="alert alert-warning small py-2 px-3 mb-2">
        No reconocí en el padrón a: {{ leido.sinReconocer.join(', ') }}. Vas a poder designarlos a mano.
      </p>
      <p v-if="leido.sinSede.length" class="small text-muted mb-2">Equipos sin sede, no se cargan: {{ leido.sinSede.join(' · ') }}</p>
      <ul class="list-group small lista-sedes">
        <li v-for="s in leido.sedes" :key="s.filaDesde" class="list-group-item d-flex flex-wrap justify-content-between gap-1">
          <span class="fw-bold text-break">{{ s.sede }}</span>
          <span class="text-muted">{{ s.desde ? `${s.desde} a ${s.hasta}` : 'Sin horario' }} · {{ s.equipos.length }} equipos</span>
          <span v-if="s.personas.length" class="w-100"><i class="bi bi-person me-1"></i>{{ s.personas.map(p => `${p.apellido}, ${p.nombre}`).join(' · ') }}</span>
        </li>
      </ul>
    </template>

    <template #footer="{ cerrar }">
      <button type="button" class="btn btn-light rounded-pill px-4 fw-bold border w-100 mb-2 mb-md-0" :disabled="guardando" @click="cerrar">Cancelar</button>
      <button type="button" class="btn btn-danger rounded-pill px-4 fw-bold shadow-sm w-100" :disabled="!leido || guardando" @click="emit('confirmar')">
        <span v-if="guardando" class="spinner-border spinner-border-sm me-2"></span>{{ leido?.yaCargada ? 'Actualizar fecha' : 'Cargar fecha' }}
      </button>
    </template>
  </ModalBase>
</template>

<script setup>
import { computed } from 'vue'
import ModalBase from '@/components/ModalBase.vue'
import EstadoCargando from '@/components/comunes/EstadoCargando.vue'
import { fechaArg } from '@/utils/fechas'

// Muestra lo que se leyó del Excel antes de guardarlo (la lectura la hace useDesignacionesMini)
const props = defineProps({
  show: { type: Boolean, default: false },
  leyendo: { type: Boolean, default: false },
  guardando: { type: Boolean, default: false },
  error: { type: String, default: '' },
  leido: { type: Object, default: null }
})
const emit = defineEmits(['close', 'archivo', 'confirmar'])
const conArbitro = computed(() => props.leido.sedes.filter(s => s.personas.length).length)
</script>

<style scoped>
.lista-sedes {
  max-height: 40vh;
  overflow-y: auto;
}
</style>
