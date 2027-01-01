<template>
  <!-- El piso, las paredes y lo que cuelga. No se toca: los muebles y las personas van arriba -->
  <g>
    <g v-if="luz === 'noche'" fill="#fff"><circle v-for="i in 9" :key="i" :cx="-200 + i * 47" :cy="-70 + (i * 37) % 60" :r="1 + i % 2 * 0.6" /></g>
    <!-- El barrio que se ve alrededor de cada lugar -->
    <template v-if="!escena.calle">
      <rect x="-700" y="-34" width="1400" height="900" :fill="estacion.pasto" />
      <polygon v-for="(f, i) in AFUERA" :key="`f${i}`" :points="puntos(f.borde)" :fill="f.color" />
      <MuebleIso tipo="arbolito" :x="-3.4" :y="L - 1.6" :noche="luz === 'noche'" /><MuebleIso tipo="arbolito" :x="A - 1.6" :y="-3.4" :noche="luz === 'noche'" />
      <MuebleIso :tipo="vecinas[0]" :x="-4.4" :y="L - 5.4" :noche="luz === 'noche'" /><MuebleIso :tipo="vecinas[1]" :x="A - 5.4" :y="-4.4" :noche="luz === 'noche'" />
    </template>
    <polygon :points="puntos([[0, L, -7], [A, L, -7], [A, L, 0], [0, L, 0]])" :fill="borde[0]" />
    <polygon :points="puntos([[A, 0, -7], [A, L, -7], [A, L, 0], [A, 0, 0]])" :fill="borde[1]" />
    <template v-if="escena.techo">
      <polygon :points="puntos([[0, 0, 0], [0, L, 0], [0, L, ALTO_PARED], [0, 0, ALTO_PARED]])" :fill="paredes[1]" />
      <polygon :points="puntos([[0, 0, 0], [A, 0, 0], [A, 0, ALTO_PARED], [0, 0, ALTO_PARED]])" :fill="paredes[0]" />
      <polygon :points="puntos([[0, 0, ALTO_PARED], [0, L, ALTO_PARED], [-0.18, L, ALTO_PARED + 2], [-0.18, -0.18, ALTO_PARED + 4], [A, -0.18, ALTO_PARED + 2], [A, 0, ALTO_PARED]])" fill="#fff8ec" />
      <polygon :points="puntos([[0, 0, 0], [0, L, 0], [0, L, 5], [0, 0, 5]])" fill="#ffffff70" /><polygon :points="puntos([[0, 0, 0], [A, 0, 0], [A, 0, 5], [0, 0, 5]])" fill="#ffffff90" />
    </template>
    <polygon v-for="([x, y, w, d, color], i) in zonas" :key="i" :points="puntos([[x, y], [x + w, y], [x + w, y + d], [x, y + d]])" :fill="color" />
    <!-- Hojas en otoño, flores en primavera y charcos cuando llueve -->
    <ellipse v-for="(h, i) in sueltas" :key="`h${i}`" :cx="h.c[0]" :cy="h.c[1]" rx="3" ry="1.800" :fill="h.color" />
    <ellipse v-for="(h, i) in charcos" :key="`p${i}`" :cx="h[0]" :cy="h[1]" rx="15" ry="5" fill="#bfe0f2" opacity=".55" />
    <!-- Media cancha: el área y la línea de tiro libre -->
    <g v-if="escena.area" stroke="#fff" stroke-width="2.500"><polygon :points="arco(2.6)" fill="#f2bd45" /><polyline :points="arco(4)" fill="none" stroke-dasharray="7 6" /></g>
    <path v-else-if="escena.calle" :d="escena.calle.map(c => linea(...c)).join('')" stroke="#ffe9a6" stroke-width="2" stroke-dasharray="9 8" />
    <g v-else :stroke="escena.pasto ? '#ffffff14' : '#00000012'" stroke-width="1">
      <path v-for="x in A - 1" :key="`x${x}`" :d="linea([x, 0], [x, L])" /><path v-for="y in L - 1" :key="`y${y}`" :d="linea([0, y], [A, y])" />
    </g>

    <g v-for="([pared, p, z, ancho, alto, que, color, texto], i) in escena.colgado || []" :key="`c${i}`" :transform="enPared(pared, p, z + alto)">
      <template v-if="que === 'ventana'">
        <rect :width="ancho * 24" :height="alto" fill="#fff" /><rect x="2.500" y="2.500" :width="ancho * 24 - 5" :height="alto - 5" :fill="lluvia && luz !== 'noche' ? '#9fb0bf' : CIELOS[luz]" /><path :d="`M${ancho * 12} 2V${alto - 2}`" stroke="#fff" stroke-width="2" />
      </template>
      <template v-else-if="que === 'espejo'"><rect :width="ancho * 24" :height="alto" rx="5" fill="#fff" /><rect x="2" y="2" :width="ancho * 24 - 4" :height="alto - 4" rx="4" fill="#d5f0f7" /><path d="M4 16L12 6" stroke="#fff" stroke-width="2" /></template>
      <template v-else-if="que === 'cuadro'"><rect :width="ancho * 24" :height="alto" fill="#fff8ec" /><rect x="2" y="2" :width="ancho * 24 - 4" :height="alto - 4" :fill="color" /><circle :cx="ancho * 12" :cy="alto / 2" r="5" fill="#ff8a3d" /></template>
      <template v-else-if="que === 'cartel' || que === 'marcador'"><rect :width="ancho * 24" :height="alto" rx="3" :fill="color" /><text :x="ancho * 12" :y="alto / 2 + 4" text-anchor="middle" font-size="9.500" font-weight="800" :fill="que === 'marcador' ? '#ffd95a' : '#3b2a55'">{{ texto || categoria }}</text></template>
      <template v-else-if="que === 'pizarron'"><rect :width="ancho * 24" :height="alto" fill="#7a4b2e" /><rect x="3" y="3" :width="ancho * 24 - 6" :height="alto - 6" fill="#24523f" /><path d="M36 3a18 18 0 0 1-22 22M36 3a18 18 0 0 0 22 22" stroke="#fff" stroke-width="1.500" fill="none" /><path d="M20 38l8-10M23 28h5v5" stroke="#ffd95a" stroke-width="1.800" fill="none" /><circle cx="46" cy="33" r="3.500" fill="none" stroke="#ff9f6b" stroke-width="1.800" /></template>
    </g>
  </g>
</template>

<script setup>
import { computed } from 'vue'
import { ALTO_PARED, proyectar, puntos, sombrear } from '@/utils/carrera/iso'
import { PERSONAS } from '@/utils/carrera/datos'
import MuebleIso from './MuebleIso.vue'

const props = defineProps({
  escena: { type: Object, required: true }, // de LUGARES
  colores: { type: Object, required: true }, // de ESTILOS_CASA
  anfitrion: { type: String, default: null },
  luz: { type: String, default: 'dia' },
  lluvia: { type: Boolean, default: false },
  estacion: { type: Object, required: true }, // de ESTACIONES
  categoria: { type: String, default: '' }
})
const CIELOS = { dia: '#8fd3f0', tarde: '#ffb27a', noche: '#2f2b66' }

const A = computed(() => props.escena.ancho)
const L = computed(() => props.escena.largo)
const persona = computed(() => PERSONAS[props.anfitrion])
const PASTOS = ['#86cd68', '#7cc860', '#93d977']
const zonas = computed(() => props.escena.zonas(props.colores, persona.value).map(z => PASTOS.includes(z[4]) ? [...z.slice(0, 4), z[4] === '#93d977' ? sombrear(props.estacion.pasto, 0.94) : props.estacion.pasto] : z))
// Caen siempre en el mismo lugar, y solo sobre el pasto
const enPasto = (x, y) => PASTOS.includes(props.escena.zonas(props.colores, persona.value).findLast(([a, b, w, d]) => x >= a && x < a + w && y >= b && y < b + d)?.[4])
const regar = (cuantas, semilla) => Array.from({ length: cuantas }, (_, i) => [(i * 0.618 + semilla) % 1 * A.value, (i * 0.414 + semilla * 2) % 1 * L.value])
const sueltas = computed(() => {
  const { suelo } = props.estacion
  if (!suelo || !props.escena.pasto) return []
  return regar(150, 0.17).filter(([x, y]) => enPasto(x, y)).map(([x, y], i) => ({ c: proyectar(x, y), color: suelo[i % suelo.length] }))
})
const charcos = computed(() => props.lluvia && props.escena.pasto ? regar(props.escena.calle ? 22 : 8, 0.43).map(([x, y]) => proyectar(x, y)) : [])
const paredes = computed(() => {
  if (persona.value) return [persona.value.casa.pared, sombrear(persona.value.casa.pared, 0.88)]
  return props.escena.pared || [props.colores.pared, props.colores.pared2]
})
const borde = computed(() => props.escena.pasto ? ['#4f9a3c', '#3f8431'] : ['#5b4263', '#46324d'])

// La vereda y la calle, por los dos lados de adelante
const AFUERA = computed(() => [[0.5, 1.2, '#d9d3c7'], [1.7, 2.2, '#6b6f80']].flatMap(([d, ancho, color]) => {
  const [x, y] = [A.value + d, L.value + d]
  return [{ color, borde: [[-20, y], [x + ancho, y], [x + ancho, y + ancho], [-20, y + ancho]] }, { color, borde: [[x, -20], [x + ancho, -20], [x + ancho, y + ancho], [x, y + ancho]] }]
}))
const vecinas = computed(() => ['casa-luz', 'casa-rama', 'casa-meli'].filter(c => c !== `casa-${props.anfitrion}`))

const linea = (a, b) => `M${proyectar(...a)}L${proyectar(...b)}`
const arco = (radio) => puntos(Array.from({ length: 13 }, (_, i) => {
  const angulo = i / 12 * Math.PI
  return [5.5 - Math.cos(angulo) * radio * 1.3, L.value - Math.sin(angulo) * radio]
}))
// Lo colgado se dibuja derecho y se inclina con la pared. p: a cuántas baldosas del rincón empieza
const enPared = (pared, p, z) => {
  const [x, y] = pared === 'y' ? proyectar(p, 0, z) : proyectar(0, p, z)
  return pared === 'y' ? `matrix(1 .5 0 1 ${x} ${y})` : `matrix(1 -.5 0 1 ${x} ${y})`
}
</script>
