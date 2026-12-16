<template>
  <!-- Pantallas del curso agrupadas en pestañas (cada pestaña pide su propio permiso) -->
  <div>
    <div v-if="visibles.length > 1" class="px-3 px-md-4 pb-2">
      <PestanasSeccion v-model="activa" :pestanas="visibles" />
    </div>
    <KeepAlive>
      <component :is="actual.componente" v-if="actual" :key="actual.clave" />
    </KeepAlive>
  </div>
</template>

<script setup>
import { computed, defineAsyncComponent } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import PestanasSeccion from '@/components/comunes/PestanasSeccion.vue'
import { useModulosAdmin } from '@/composables/useModulosAdmin'

const props = defineProps({
  // alumnos | clases
  grupo: { type: String, required: true },
})

const GRUPOS = {
  alumnos: [
    { clave: 'regulares', etiqueta: 'Alumnos regulares', icono: 'bi-person-check-fill', modulo: 'alumnos_regulares', componente: defineAsyncComponent(() => import('@/components/panel-admin/curso-arbitros/AlumnosRegularesCursoAdmin.vue')) },
    { clave: 'inscripciones', etiqueta: 'Inscripciones y legajos', icono: 'bi-person-lines-fill', modulo: 'legajos_curso', pendiente: 'inscripcionesCurso', componente: defineAsyncComponent(() => import('@/components/panel-admin/curso-arbitros/LegajosCursoAdmin.vue')) },
  ],
  clases: [
    { clave: 'clases', etiqueta: 'Clases y asistencia', icono: 'bi-calendar3-week', modulo: 'clases_asistencia', pendiente: 'clasesSinAsistencia', componente: defineAsyncComponent(() => import('@/components/panel-admin/curso-arbitros/CronogramaCursoAdmin.vue')) },
    { clave: 'mini', etiqueta: 'Encuentros de mini', icono: 'bi-people-fill', modulo: 'encuentros_mini', componente: defineAsyncComponent(() => import('@/components/panel-admin/curso-arbitros/EncuentrosMiniCursoAdmin.vue')) },
  ],
}

const route = useRoute()
const router = useRouter()
const { tienePermiso, pendientesCurso } = useModulosAdmin()

const visibles = computed(() => (GRUPOS[props.grupo] || [])
  .filter(p => tienePermiso(p.modulo))
  .map(p => {
    const cantidad = p.pendiente ? pendientesCurso.value.find(x => x.clave === p.pendiente)?.cantidad : 0
    return { ...p, cantidad: cantidad || null }
  }))

// La pestaña va en la URL (?pestana=), así los avisos y enlaces abren la que corresponde
const activa = computed({
  get: () => (visibles.value.some(p => p.clave === route.query.pestana) ? route.query.pestana : visibles.value[0]?.clave),
  set: (clave) => router.replace({ query: { ...route.query, pestana: clave } }),
})
const actual = computed(() => visibles.value.find(p => p.clave === activa.value) || null)
</script>
