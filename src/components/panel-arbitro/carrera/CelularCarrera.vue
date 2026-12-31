<template>
  <div>
    <PestanasSeccion v-model="pestana" :pestanas="PESTANAS" class="mb-3" aria-label="Celular" />

    <template v-if="pestana === 'designacion'">
      <p v-if="!designacion">La designación llega el jueves al mediodía.</p>
      <template v-else>
        <p>Este fin de semana dirige con <strong>{{ PERSONAS[designacion.pareja].nombre }}</strong>{{ designacion.pareja === partida.pareja ? ', su pareja de siempre.' : ': esta vez la designaron con otra pareja.' }}</p>
        <div v-for="p in designacion.partidos" :key="p.clave" class="border rounded-3 p-3 mb-2">
          <strong class="d-block">{{ p.clave === 'sab' ? 'Sábado, 16 h' : 'Domingo, 11 h' }}</strong>
          <span class="d-block">{{ p.equipos }}</span>
          <span v-if="p.observador" class="d-block small"><i class="bi bi-eye-fill me-1" aria-hidden="true"></i>Con observador</span>
          <div v-if="p.estado === 'pendiente' && seConfirma(partida, p)" class="d-flex flex-wrap gap-2 mt-2">
            <button type="button" class="btn btn-danger rounded-pill fw-bold px-3" @click="responder(p, 'confirmado')">Confirmar</button>
            <button type="button" class="btn btn-outline-secondary rounded-pill px-3" @click="responder(p, 'rechazado')">No puede</button>
          </div>
          <span v-else class="d-block small text-muted mt-1">{{ { confirmado: 'Confirmado', rechazado: 'Avisó que no puede', pendiente: 'No lo confirmó' }[p.estado] }}</span>
        </div>
      </template>
    </template>

    <template v-else-if="pestana === 'contactos'">
      <p v-if="motivoCasa" class="small text-muted">{{ motivoCasa }}</p>
      <div v-for="(p, clave) in PERSONAS" :key="clave" class="border rounded-3 p-3 mb-2">
        <div class="d-flex justify-content-between gap-2"><strong>{{ p.nombre }}</strong><span class="small text-nowrap">Vínculo: {{ Math.round(partida.rel[clave]) }}</span></div>
        <p class="small mb-2">{{ p.que }} Le gusta: {{ ACCIONES[p.gusta].nombre.toLowerCase() }}.</p>
        <div class="d-flex flex-wrap gap-2">
          <button type="button" class="btn btn-sm btn-outline-secondary" :disabled="trabajando" @click="emit('visitar', clave)">Visitar</button>
          <button type="button" class="btn btn-sm btn-outline-secondary" :disabled="!!motivoCasa" @click="emit('invitar', clave)">Invitar</button>
          <button type="button" class="btn btn-sm btn-outline-secondary" :disabled="partida.monedas < REGALO.precio" @click="darRegalo(clave)">Regalo ({{ REGALO.precio }} monedas)</button>
          <span v-if="partida.pareja === clave" class="badge text-bg-warning align-self-center">Tu pareja arbitral</span>
          <button v-else type="button" class="btn btn-sm btn-outline-secondary" :disabled="partida.rel[clave] < VINCULO_PAREJA" @click="elegirPareja(clave)">{{ partida.rel[clave] < VINCULO_PAREJA ? `Pareja: con vínculo ${VINCULO_PAREJA}` : 'Elegir como pareja' }}</button>
        </div>
      </div>
      <p v-if="mensaje" class="mb-0" role="status">{{ mensaje }}</p>
    </template>

    <template v-else>
      <p>Trabaja de lunes a viernes y va por su cuenta. El cambio corre desde el próximo turno.</p>
      <div class="d-grid gap-2">
        <button v-for="(t, clave) in TRABAJOS" :key="clave" type="button" class="btn text-start d-flex justify-content-between gap-3" :class="partida.trabajo === clave ? 'btn-danger' : 'btn-outline-secondary'" :aria-pressed="partida.trabajo === clave" :disabled="trabajando" @click="cambiarTrabajo(clave)"><strong>{{ t.nombre }}</strong><span>{{ t.entra }} a {{ t.sale }} h · {{ t.paga }} monedas</span></button>
      </div>
    </template>
  </div>
</template>

<script setup>
import { ref, computed } from 'vue'
import PestanasSeccion from '@/components/comunes/PestanasSeccion.vue'
import { ACCIONES, PERSONAS, REGALO, TRABAJOS } from '@/utils/carrera/datos'
import { VINCULO_PAREJA, diaDe, horaDe, regalar, seConfirma } from '@/utils/carrera/vida'

const props = defineProps({
  inicio: { type: String, default: 'designacion' }, // pestaña con la que abre
  trabajando: { type: Boolean, default: false }
})
const partida = defineModel('partida', { type: Object, required: true })
const emit = defineEmits(['visitar', 'invitar', 'cambio'])

const PESTANAS = [
  { clave: 'designacion', etiqueta: 'Designación' },
  { clave: 'contactos', etiqueta: 'Compañeros' },
  { clave: 'trabajo', etiqueta: 'Trabajo' }
]
const pestana = ref(props.inicio)
const mensaje = ref('')

const designacion = computed(() => partida.value.designacion)
const responder = (p, estado) => {
  p.estado = estado
  emit('cambio')
}

const motivoCasa = computed(() => {
  const h = horaDe(partida.value.min)
  if (props.trabajando) return 'Ahora está trabajando: no puede visitar ni invitar a nadie.'
  if (partida.value.visita) return `${PERSONAS[partida.value.visita.quien].nombre} ya está de visita en su casa.`
  return h < 9 || h >= 21 ? 'Para invitar a alguien, entre las 9 y las 21.' : ''
})
const darRegalo = (quien) => {
  regalar(partida.value, quien)
  mensaje.value = `A ${PERSONAS[quien].nombre} le encantó el regalo.`
  emit('cambio')
}
const elegirPareja = (quien) => {
  partida.value.pareja = quien
  mensaje.value = `${PERSONAS[quien].nombre} aceptó ser su pareja arbitral. Vale desde la próxima designación.`
  emit('cambio')
}
const cambiarTrabajo = (clave) => {
  partida.value.trabajo = clave
  partida.value.diaTrabajo = diaDe(partida.value.min) // hoy ya no entra al nuevo
  emit('cambio')
}
</script>
