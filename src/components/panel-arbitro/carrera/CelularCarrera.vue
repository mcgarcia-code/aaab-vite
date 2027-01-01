<template>
  <div>
    <PestanasSeccion v-model="pestana" :pestanas="PESTANAS" class="mb-3" aria-label="Celular" />

    <template v-if="pestana === 'designacion'">
      <p v-if="!designacion">La designación llega el jueves al mediodía.</p>
      <template v-else>
        <p>Este fin de semana dirige con <strong>{{ PERSONAS[designacion.pareja].nombre }}</strong>{{ designacion.pareja === partida.pareja ? ', su pareja de siempre.' : ': esta vez la designaron con otra pareja.' }}</p>
        <div v-for="p in designacion.partidos" :key="p.clave" class="border rounded-3 p-3 mb-2">
          <strong class="d-block">{{ p.clave === 'sab' ? 'Sábado, 16 h' : 'Domingo, 11 h' }}</strong>
          <span class="d-block">{{ p.equipos }}<span v-if="p.historia && p.historia !== 'comun'" class="badge text-bg-warning ms-2">{{ HISTORIAS[p.historia].nombre }}</span></span>
          <span v-if="p.tecnico" class="d-block small">Dirige un equipo {{ TECNICOS[p.tecnico].nombre }}. {{ recuerdoDe(partida, p.tecnico) || TECNICOS[p.tecnico].que }}</span>
          <span v-if="p.observador" class="d-block small"><i class="bi bi-eye-fill me-1" aria-hidden="true"></i>Con observador</span>
          <div v-if="rechazando === p.clave" class="alert alert-danger mt-2 mb-0">
            <p class="mb-2">Si rechaza la designación, el caso va al Tribunal de Ética y queda {{ partida.temporada.rechazos ? 'dos semanas' : 'una semana' }} sin poder dirigir.</p>
            <div class="d-flex flex-wrap gap-2">
              <button type="button" class="btn btn-danger rounded-pill px-3" @click="rechazar(p)">Rechazar igual</button>
              <button type="button" class="btn btn-outline-secondary rounded-pill px-3" @click="rechazando = ''">Volver</button>
            </div>
          </div>
          <div v-else-if="p.estado === 'pendiente' && seConfirma(partida, p)" class="d-flex flex-wrap gap-2 mt-2">
            <button type="button" class="btn btn-danger rounded-pill fw-bold px-3" @click="responder(p, 'confirmado')">Confirmar</button>
            <button type="button" class="btn btn-outline-secondary rounded-pill px-3" @click="partida.lesion ? rechazar(p) : rechazando = p.clave">{{ partida.lesion ? 'Avisar que está con una lesión' : 'Rechazar' }}</button>
          </div>
          <span v-else class="d-block small text-muted mt-1">{{ { confirmado: 'Confirmado', rechazado: 'Rechazó la designación', pendiente: 'No lo confirmó', lesion: 'No pudo por la lesión', suspendido: 'No puede: suspensión del Tribunal de Ética' }[p.estado] }}</span>
        </div>
      </template>
    </template>

    <template v-else-if="pestana === 'mensajes'">
      <p v-if="!mensajes.length">Todavía no le escribió nadie.</p>
      <div v-for="m in mensajes" :key="`${m.dia}${m.quien}`" class="border rounded-3 p-3 mb-2">
        <strong>{{ PERSONAS[m.quien].nombre }}</strong><small class="text-muted ms-2">{{ textoDia(m.dia * DIA) }}</small>
        <p class="mb-2">{{ textoMensaje(m, NOVEDADES[m.n].texto) }}</p>
        <div v-if="m.respuesta === null" class="d-grid gap-2">
          <button v-for="(r, i) in NOVEDADES[m.n].respuestas" :key="r[0]" type="button" class="btn btn-sm btn-outline-secondary text-start" :disabled="partida.monedas < -(r[1].monedas || 0)" @click="responderMensaje(m, i)">{{ r[0] }}<span v-if="r[1].monedas"> ({{ -r[1].monedas }} monedas)</span></button>
        </div>
        <p v-else class="small text-muted mb-0">Respuesta: {{ NOVEDADES[m.n].respuestas[m.respuesta][0].toLowerCase() }}</p>
      </div>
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
      <template v-if="vecinos.length">
        <h3 class="h6 fw-bold mt-3">Otros árbitros del barrio</h3>
        <input v-if="vecinos.length > 8" v-model.trim="busca" type="search" class="form-control mb-2" placeholder="Buscar por nombre" aria-label="Buscar un árbitro del barrio">
        <p v-if="!vecinosVistos.length" class="small text-muted">No hay nadie con ese nombre en el barrio.</p>
        <div v-for="v in vecinosVistos" :key="v.id" class="border rounded-3 p-3 mb-2 d-flex justify-content-between align-items-center gap-2">
          <span><strong class="d-block">{{ v.yo.nombre }}</strong><small>{{ v.arbitro }}</small></span>
          <button type="button" class="btn btn-sm btn-outline-secondary" :disabled="trabajando" @click="emit('visitarVecino', v.id)">Visitar</button>
        </div>
      </template>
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
import { ACCIONES, HISTORIAS, NOVEDADES, PERSONAS, REGALO, TECNICOS, TRABAJOS } from '@/utils/carrera/datos'
import { DIA, VINCULO_PAREJA, contestar, diaDe, horaDe, rechazarPartido, recuerdoDe, regalar, seConfirma, textoDia, textoMensaje } from '@/utils/carrera/vida'

const props = defineProps({
  inicio: { type: String, default: 'designacion' }, // pestaña con la que abre
  trabajando: { type: Boolean, default: false },
  vecinos: { type: Array, default: () => [] } // los demás árbitros que juegan
})
const partida = defineModel('partida', { type: Object, required: true })
const emit = defineEmits(['visitar', 'visitarVecino', 'invitar', 'cambio', 'tribunal'])

const PESTANAS = [
  { clave: 'designacion', etiqueta: 'Designación' },
  { clave: 'mensajes', etiqueta: 'Mensajes' },
  { clave: 'contactos', etiqueta: 'Compañeros' },
  { clave: 'trabajo', etiqueta: 'Trabajo' }
]
const pestana = ref(props.inicio)
const mensaje = ref('')

const designacion = computed(() => partida.value.designacion)
const rechazando = ref('')
const rechazar = (p) => {
  const semanas = rechazarPartido(partida.value, p)
  rechazando.value = ''
  if (semanas) emit('tribunal', semanas)
  else emit('cambio')
}
const responder = (p, estado) => {
  p.estado = estado
  emit('cambio')
}

const busca = ref('')
const sinTildes = (t) => t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()
const vecinosVistos = computed(() => props.vecinos.filter(v => sinTildes(`${v.yo.nombre} ${v.arbitro}`).includes(sinTildes(busca.value))))
const mensajes = computed(() => [...partida.value.mensajes].reverse())
const responderMensaje = (m, i) => {
  contestar(partida.value, m, i)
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
