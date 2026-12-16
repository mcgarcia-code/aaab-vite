<template>
  <!-- Pestañas del grupo (Alumnos / Clases y mini), dentro de la tarjeta de cada pantalla, debajo del encabezado.
       Las provee SeccionPestanasCurso; fuera del grupo no se muestra nada. -->
  <div v-if="grupo && grupo.visibles.value.length > 1" class="px-3 pt-3 bg-white">
    <PestanasSeccion v-model="grupo.activa.value" :pestanas="grupo.visibles.value" class="mb-2" />
  </div>
</template>

<script setup>
import { inject } from 'vue'
import PestanasSeccion from '@/components/comunes/PestanasSeccion.vue'

const grupo = inject('pestanasGrupoCurso', null)
</script>
