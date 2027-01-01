<template>
  <g>
    <template v-for="(caja, i) in modelo.cajas" :key="i">
      <polygon v-for="(c, j) in carasDeCaja(caja, x, y)" :key="j" :points="c.puntos" :fill="c.color" />
    </template>
    <polygon v-for="(t, i) in techos" :key="`t${i}`" :points="t.puntos" :fill="t.color" />
    <polygon v-for="(q, i) in pintado" :key="`q${i}`" :points="q.puntos" :fill="q.color" />
    <line v-for="(l, i) in lineas" :key="`l${i}`" :x1="l.a[0]" :y1="l.a[1]" :x2="l.b[0]" :y2="l.b[1]" :stroke="l.color" :stroke-width="l.grosor" stroke-linecap="round" />
    <circle v-for="(c, i) in circulos" :key="`c${i}`" :cx="c.c[0]" :cy="c.c[1]" :r="c.r" :fill="c.color" />
  </g>
</template>

<script setup>
import { computed } from 'vue'
import { carasDeCaja, proyectar, puntos, sombrear } from '@/utils/carrera/iso'
import { MODELOS } from '@/utils/carrera/modelos'

const props = defineProps({
  tipo: { type: String, required: true }, // clave de MODELOS
  x: { type: Number, default: 0 },
  y: { type: Number, default: 0 },
  noche: { type: Boolean, default: false }
})
const modelo = computed(() => MODELOS[props.tipo])
const techos = computed(() => (modelo.value.techos || []).flatMap(([x0, y0, z, w, d, h, color]) => {
  const [a, b] = [props.x + x0, props.y + y0]
  const punta = [a + w / 2, b + d / 2, z + h]
  return [
    [[a, b, z], [a + w, b, z], 1], [[a, b, z], [a, b + d, z], 0.95], [[a, b + d, z], [a + w, b + d, z], 0.88], [[a + w, b, z], [a + w, b + d, z], 0.74]
  ].map(([p, q, k]) => ({ puntos: puntos([p, q, punta]), color: sombrear(color, k) }))
}))
const pintado = computed(() => (modelo.value.pintado || []).map(([eje, plano, desde, z, largo, alto, color]) => {
  const en = (t, h) => eje === 'y' ? [props.x + t, props.y + plano, h] : [props.x + plano, props.y + t, h]
  return { puntos: puntos([en(desde, z), en(desde + largo, z), en(desde + largo, z + alto), en(desde, z + alto)]), color: color === 'v' ? (props.noche ? '#ffe08a' : '#cdeaf5') : color }
}))
const lineas = computed(() => (modelo.value.lineas || []).map(([x, y, z, x2, y2, z2, color, grosor]) => ({ a: proyectar(props.x + x, props.y + y, z), b: proyectar(props.x + x2, props.y + y2, z2), color, grosor })))
const circulos = computed(() => (modelo.value.circulos || []).map(([x, y, z, r, color]) => ({ c: proyectar(props.x + x, props.y + y, z), r, color })))
</script>
