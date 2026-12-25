<template>
  <!-- Pantallas del panel del curso agrupadas en pestañas (Agenda, Mi progreso).
       Las pestañas se dibujan dentro de la tarjeta de cada pantalla (PestanasGrupo). -->
  <div class="grupo-pantallas">
    <KeepAlive>
      <component :is="actual.componente" v-if="actual" :key="actual.instancia || actual.clave" v-bind="actual.props || {}" />
    </KeepAlive>
  </div>
</template>

<script setup>
import { computed, defineAsyncComponent, provide } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { auth } from '@/api/auth'

const props = defineProps({
  // agenda | progreso
  grupo: { type: String, required: true },
})

const Designaciones = defineAsyncComponent(() => import('@/components/panel-curso/designaciones-curso/MisDesignacionesCurso.vue'))
// Los encuentros de mini son solo del curso anual
const esIntensivo = () => auth.getUser()?.modalidad_curso === 'intensivo'

const GRUPOS = {
  agenda: () => [
    { clave: 'clases', etiqueta: 'Clases', icono: 'bi-calendar3-week', componente: defineAsyncComponent(() => import('@/components/panel-curso/cronograma-curso/CronogramaCurso.vue')) },
    ...(esIntensivo() ? [] : [
      // Mini próximos y anteriores son la misma pantalla (una sola instancia), con la vista elegida desde acá
      { clave: 'mini', etiqueta: 'Mini próximos', icono: 'bi-calendar-plus', componente: Designaciones, instancia: 'mini', props: { vistaGrupo: 'proximas' } },
      { clave: 'mini-anteriores', etiqueta: 'Mini anteriores', icono: 'bi-clock-history', componente: Designaciones, instancia: 'mini', props: { vistaGrupo: 'anteriores' } },
    ]),
  ],
  progreso: () => [
    { clave: 'rendimiento', etiqueta: 'Rendimiento', icono: 'bi-graph-up-arrow', componente: defineAsyncComponent(() => import('@/components/panel-curso/rendimiento-curso/MiRendimientoCurso.vue')) },
    { clave: 'observaciones', etiqueta: 'Observaciones', icono: 'bi-eye', componente: defineAsyncComponent(() => import('@/components/panel-curso/observaciones-curso/MisObservacionesCurso.vue')) },
  ],
}

const route = useRoute()
const router = useRouter()
const visibles = computed(() => GRUPOS[props.grupo]?.() || [])

// La pestaña va en la URL (?pestana=), así los avisos y accesos abren la que corresponde
const activa = computed({
  get: () => (visibles.value.some(p => p.clave === route.query.pestana) ? route.query.pestana : visibles.value[0]?.clave),
  set: (clave) => router.replace({ query: { ...route.query, pestana: clave } }),
})
const actual = computed(() => visibles.value.find(p => p.clave === activa.value) || null)

provide('pestanasGrupoCurso', { visibles, activa })
</script>
