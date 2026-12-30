<template>
  <!-- Pestaña Configuración de Exámenes del curso -->
  <div class="card-body p-3">
    <PestanasSeccion v-model="pestana" :pestanas="PESTANAS" class="mb-3" />
    <ReglasAprobacion :key="pestana" ambito="curso" :tipo="pestana" />
  </div>
</template>

<script setup>
import { ref } from 'vue'
import PestanasSeccion from '@/components/comunes/PestanasSeccion.vue'
import ReglasAprobacion from '@/components/panel-admin/examenes/ReglasAprobacion.vue'

const PESTANAS = [
  { clave: 'teorico', etiqueta: 'Teóricos', icono: 'bi-journal-text' },
  { clave: 'fisico', etiqueta: 'Físicos', icono: 'bi-stopwatch' },
]
const pestana = ref('teorico')
</script>
