<template>
  <g :transform="lugar" pointer-events="none">
    <ellipse v-if="!pos.dentro" rx="19" ry="8" fill="#00000026" />
    <PersonaCarrera :persona="partida.yo" :cara="cara" :ropa="ropa" :gesto="dibujo === 'respira' ? gesto : ''" :paraguas="paraguas" :bufanda="bufanda" :ojos-cerrados="acostado" :pose="dibujo" :solo-cabeza="pose === 'cama'" :sentado="['sienta', 'bici'].includes(pose)" />
  </g>
</template>

<script setup>
import { computed } from 'vue'
import PersonaCarrera from './PersonaCarrera.vue'
import { proyectar } from '@/utils/carrera/iso'

const props = defineProps({
  partida: { type: Object, required: true },
  pos: { type: Object, required: true }, // { x, y, z, dentro }
  mirando: { type: Number, default: 1 },
  pose: { type: String, default: '' }, // ver ACCIONES
  escala: { type: Number, default: 0.6 },
  camina: { type: Boolean, default: false },
  cara: { type: String, default: 'bien' },
  gesto: { type: String, default: '' },
  ropa: { type: String, default: 'calle' },
  paraguas: { type: Boolean, default: false },
  bufanda: { type: Boolean, default: false }
})
const acostado = computed(() => ['cama', 'piso'].includes(props.pose))
const dibujo = computed(() => {
  if (props.camina) return props.pose === 'ruta' ? 'corre' : 'camina'
  return { hace: 'hace', bici: 'corre' }[props.pose] || (acostado.value ? '' : 'respira')
})
const lugar = computed(() => {
  const [x, y] = proyectar(props.pos.x, props.pos.y, props.pos.z)
  if (props.pose === 'cama') return `translate(${x} ${y + 46}) scale(.6)`
  if (props.pose === 'piso') return `translate(${x + 26} ${y - 6}) rotate(-80) scale(.6)`
  return `translate(${x} ${y}) scale(${props.mirando * props.escala} ${props.escala})`
})
</script>
