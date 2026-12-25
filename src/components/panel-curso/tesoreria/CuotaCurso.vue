<template>
  <div class="container-fluid py-0 animate__animated animate__fadeIn">
    <div class="card shadow border-0 overflow-hidden mx-auto mb-4 w-100 radio-15">
      <div class="card-header bg-white py-3 d-flex justify-content-between align-items-center border-bottom gap-3">
        <p class="seccion-descripcion">Tus cuotas y pagos del curso</p>
        <BotonHerramienta tipo="actualizar" class="flex-shrink-0" :cargando="cuenta?.cargando ?? true" @click="cuenta?.cargar()" />
      </div>
      <div class="card-body p-3 p-md-4 bg-white">
        <CuentaCuotasCurso ref="cuenta" />
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref } from 'vue'
import { useHead } from '@unhead/vue'
import BotonHerramienta from '@/components/comunes/BotonHerramienta.vue'
import CuentaCuotasCurso from '@/components/comunes/cuotas-curso/CuentaCuotasCurso.vue'

useHead({ title: 'Cuota del curso | AAAB' })

const cuenta = ref(null)
</script>

<style scoped>
</style>
