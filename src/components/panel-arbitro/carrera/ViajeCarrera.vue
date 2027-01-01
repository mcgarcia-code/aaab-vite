<template>
  <div>
    <ol class="etapas" aria-label="Etapas del viaje">
      <li v-for="(e, i) in ETAPAS" :key="e" :class="{ hecha: i < etapa, ahora: i === etapa }" :aria-current="i === etapa ? 'step' : undefined">{{ e }}</li>
    </ol>
    <PartidoCarrera v-if="ETAPAS[etapa].startsWith('Partido')" :key="etapa" :previa="previa" :cantidad="JUGADAS_TORNEO" :titulo="`${TORNEOS[torneo].nombre}: ${etapa === 2 ? 'primer partido' : 'último partido'}`" :historia="etapa === 4 ? 'final' : 'comun'" @jugada="emit('jugada', $event)" @fin="terminarPartido" />
    <template v-else>
      <svg viewBox="-150 -128 300 166" class="postal" :style="{ background: `linear-gradient(${destino.color}, #fff8ec)` }" aria-hidden="true">
        <rect x="-150" y="6" width="300" height="40" fill="#86cd68" />
        <MuebleIso v-for="[tipo, x, y] in POSTAL" :key="`${tipo}${x}`" :tipo="tipo" :x="x" :y="y" />
        <g transform="translate(-14 26) scale(.4)"><PersonaCarrera :persona="partida.yo" cara="feliz" /></g>
        <g transform="translate(14 28) scale(.4)"><PersonaCarrera :persona="personaDe(partida, cuarto).persona" cara="feliz" /></g>
      </svg>
      <p class="fw-bold mb-1">{{ ciudad }}</p>
      <p>{{ texto }}</p>
      <div class="d-grid gap-2">
        <button v-for="o in opciones" :key="o.texto" type="button" class="btn btn-outline-secondary text-start" :disabled="partida.monedas < -(o.ef.monedas || 0)" @click="elegir(o)"><strong class="d-block">{{ o.texto }}</strong><small>{{ [textoEfectos(o.ef), o.recuerdo && `Recuerdo: ${o.recuerdo.toLowerCase()}`].filter(Boolean).join(' · ') || 'Liviano de equipaje' }}</small></button>
      </div>
    </template>
  </div>
</template>

<script setup>
import { ref, computed } from 'vue'
import MuebleIso from './MuebleIso.vue'
import PartidoCarrera from './PartidoCarrera.vue'
import PersonaCarrera from './PersonaCarrera.vue'
import { JUGADAS_TORNEO, NOCHES, PERSONAS, REGRESOS, TORNEOS, VIAJES } from '@/utils/carrera/datos'
import { aplicar, conFamilia, destinoDe, estaLesionado, personaDe, preparacion, sentir, textoEfectos } from '@/utils/carrera/vida'

// Un torneo de punta a punta: viaje, hotel, primer partido, paseo, último partido y regreso
const partida = defineModel('partida', { type: Object, required: true })
const emit = defineEmits(['jugada', 'fin']) // fin: { bien, jugadas, ciudad, recuerdo }

const ETAPAS = ['Viaje', 'Hotel', 'Partido 1', 'Paseo', 'Partido 2', 'Regreso']
const POSTAL = [['arbolito', -4, 1], ['edTrabajo', -3.4, -1.6], ['edSede', -1.3, -2.4], ['casona-mar', 0.6, -3], ['arbolito', 2.2, -2.6]]
const { torneo } = partida.value
const destino = destinoDe(torneo)
const ciudad = destino.ciudad.charAt(0).toUpperCase() + destino.ciudad.slice(1)
const gente = Object.keys(PERSONAS).filter(p => !estaLesionado(partida.value, p))
const cuarto = partida.value.pareja === 'real' ? 'real' : gente.length ? gente[Math.floor(Math.random() * gente.length)] : partida.value.pareja // con quien comparte la pieza

const etapa = ref(0)
const bien = ref(0)
const recuerdo = ref('')
const previa = ref(null)

const texto = computed(() => [
  `${TORNEOS[torneo].viaje} ¿Qué hace en el viaje?`,
  `Comparte la pieza con ${personaDe(partida, cuarto).nombre}. Mañana dirigen.`,
  '',
  `Acertó ${bien.value} de ${JUGADAS_TORNEO} en el primer partido. Hoy tiene la tarde libre.`,
  '',
  `Terminó el torneo: ${bien.value} de ${JUGADAS_TORNEO * 2} jugadas bien. Antes de volver, una última parada.`
][etapa.value])
const opciones = computed(() => {
  const lista = [VIAJES, NOCHES, [], destino.paseos.map(([t, ef, r, emo]) => [t, ef, emo, r]), [], REGRESOS.filter(r => !r[1].familia || conFamilia(partida.value))][etapa.value]
  return lista.map(([t, ef, emo, r]) => ({ texto: t, emo, recuerdo: r, ef: Object.fromEntries(Object.entries(ef).map(([k, n]) => [k === 'cuarto' ? cuarto : k, n])) }))
})
const avanzarEtapa = () => {
  etapa.value++
  if (ETAPAS[etapa.value]?.startsWith('Partido')) previa.value = preparacion(partida.value, etapa.value === 4 ? { historia: 'final' } : null)
}
const elegir = (o) => {
  aplicar(partida.value, o.ef)
  sentir(partida.value, o.emo)
  if (o.recuerdo) recuerdo.value = o.recuerdo
  if (etapa.value < ETAPAS.length - 1) avanzarEtapa()
  else emit('fin', { bien: bien.value, jugadas: JUGADAS_TORNEO * 2, ciudad, recuerdo: recuerdo.value })
}
const terminarPartido = (resultado) => {
  bien.value += resultado.bien
  avanzarEtapa()
}
</script>

<style scoped>
.etapas { display: flex; flex-wrap: wrap; gap: 4px; padding: 0; margin-bottom: 12px; list-style: none; font-size: 0.82rem; }
.etapas li { padding: 3px 9px; border: 1px solid var(--o-borde, #cbd5e1); border-radius: 12px; }
.etapas .hecha { background: #2f7a41; border-color: #2f7a41; color: #fff; }
.etapas .ahora { background: #ffc93c; border-color: #ffc93c; color: #3b2a55; font-weight: 800; }
.postal { display: block; width: 100%; margin-bottom: 12px; border-radius: 14px; }
</style>
