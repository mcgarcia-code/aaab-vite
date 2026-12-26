<template>
  <div ref="contenedor"><PestanasSeccion v-model="dia" :pestanas="pestanas" class="mb-3" aria-label="Días del Mundial" /></div>
</template>

<script setup>
import { computed, nextTick, onMounted, ref, watch } from 'vue'
import PestanasSeccion from '@/components/comunes/PestanasSeccion.vue'
import { diaDe, diasDe, nombreDia } from '@/utils/prode'

// Pestañas con los días del Mundial. pendientes: función (partido) => boolean, para mostrar cuántos faltan en cada día
const dia = defineModel({ type: String, required: true })
const props = defineProps({
  partidos: { type: Array, required: true },
  ahora: { type: String, required: true },
  pendientes: { type: Function, required: true }
})

const pestanas = computed(() => diasDe(props.partidos).map(d => ({
  clave: d,
  etiqueta: nombreDia(d) + (d === diaDe(props.ahora) ? ' · hoy' : ''),
  cantidad: props.partidos.filter(p => diaDe(p.inicio) === d && props.pendientes(p)).length || null
})))

// El día elegido siempre a la vista, sin mover la página
const contenedor = ref(null)
const mostrarElegido = async () => {
  await nextTick()
  const activa = contenedor.value?.querySelector('.active')
  const lista = activa?.closest('ul')
  if (lista) lista.scrollLeft += activa.getBoundingClientRect().left - lista.getBoundingClientRect().left - (lista.clientWidth - activa.clientWidth) / 2
}
onMounted(mostrarElegido)
watch(dia, mostrarElegido)
</script>

<style scoped>
/* Son 17 días: siempre en un renglón que se desliza, también en el celular */
:deep(.pestanas-seccion) { flex-wrap: nowrap !important; overflow-x: auto; }
</style>
