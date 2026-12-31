<template>
  <g>
    <template v-for="(caja, i) in modelo.cajas" :key="i">
      <polygon v-for="(c, j) in carasDeCaja(caja, x, y)" :key="j" :points="c.puntos" :fill="c.color" />
    </template>
    <line v-for="(l, i) in lineas" :key="`l${i}`" :x1="l.a[0]" :y1="l.a[1]" :x2="l.b[0]" :y2="l.b[1]" :stroke="l.color" :stroke-width="l.grosor" stroke-linecap="round" />
    <circle v-for="(c, i) in circulos" :key="`c${i}`" :cx="c.c[0]" :cy="c.c[1]" :r="c.r" :fill="c.color" />
  </g>
</template>

<script setup>
import { computed } from 'vue'
import { carasDeCaja, proyectar } from '@/utils/carrera/iso'
import { MODELOS } from '@/utils/carrera/modelos'

const props = defineProps({
  tipo: { type: String, required: true }, // clave de MODELOS
  x: { type: Number, default: 0 },
  y: { type: Number, default: 0 }
})
const modelo = computed(() => MODELOS[props.tipo])
const lineas = computed(() => (modelo.value.lineas || []).map(([x, y, z, x2, y2, z2, color, grosor]) => ({ a: proyectar(props.x + x, props.y + y, z), b: proyectar(props.x + x2, props.y + y2, z2), color, grosor })))
const circulos = computed(() => (modelo.value.circulos || []).map(([x, y, z, r, color]) => ({ c: proyectar(props.x + x, props.y + y, z), r, color })))
</script>
