<template>
  <div class="full-screen-wrapper px-3 px-md-4">
    <div class="admin-panel animate__animated animate__fadeIn">
      <div class="card shadow border-0 w-100 mx-auto bg-white mb-4 radio-12 overflow-hidden">
        <div class="card-header bg-white py-3 border-bottom">
          <p class="seccion-descripcion">Con qué se aprueban los exámenes teóricos y físicos del curso</p>
        </div>
        <div class="card-body p-3">
          <PestanasSeccion v-model="pestana" :pestanas="PESTANAS" class="mb-3" />
          <ReglasAprobacion :key="pestana" ambito="curso" :tipo="pestana" />
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref } from 'vue'
import { useHead } from '@unhead/vue'
import PestanasSeccion from '@/components/comunes/PestanasSeccion.vue'
import ReglasAprobacion from '@/components/panel-admin/examenes/ReglasAprobacion.vue'

useHead({ title: 'Configuración de exámenes del curso | AAAB' })

const PESTANAS = [
  { clave: 'teorico', etiqueta: 'Teóricos', icono: 'bi-journal-text' },
  { clave: 'fisico', etiqueta: 'Físicos', icono: 'bi-stopwatch' },
]
const pestana = ref('teorico')
</script>

<style scoped src="@/assets/css/panel-admin-curso.css"></style>
