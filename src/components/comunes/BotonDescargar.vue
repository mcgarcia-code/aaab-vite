<template>
  <div class="dropdown">
    <BotonHerramienta tipo="enlace" texto="Descargar" icono="bi-download" class="dropdown-toggle"
                      data-bs-toggle="dropdown" aria-expanded="false"
                      :cargando="cargando || generando" :disabled="disabled" />
    <ul class="dropdown-menu dropdown-menu-end shadow">
      <li v-for="f in FORMATOS" :key="f.clave">
        <button type="button" class="dropdown-item d-flex align-items-center gap-2" @click="descargar(f.clave)">
          <i class="bi fs-6" :class="f.icono" aria-hidden="true"></i>
          <span class="small fw-bold">{{ f.etiqueta }}</span>
        </button>
      </li>
    </ul>
  </div>
</template>

<script setup>
import { inject, ref } from 'vue'
import BotonHerramienta from '@/components/comunes/BotonHerramienta.vue'

// Botón "Descargar" de las secciones: da a elegir PDF o Excel, igual en todas.
// accion(formato) recibe 'pdf' o 'excel'
const props = defineProps({
  accion: { type: Function, required: true },
  cargando: { type: Boolean, default: false },
  disabled: { type: Boolean, default: false }
})

const FORMATOS = [
  { clave: 'pdf', etiqueta: 'PDF', icono: 'bi-file-earmark-pdf text-danger' },
  { clave: 'excel', etiqueta: 'Excel', icono: 'bi-table text-success' }
]

const toast = inject('toast', null)
const generando = ref(false)

const descargar = async (formato) => {
  if (generando.value) return
  generando.value = true
  try {
    await props.accion(formato)
  } catch (e) {
    console.error('Descargar:', e)
    toast?.({ titulo: 'No se pudo descargar', mensaje: 'No se pudo generar el archivo. Intentá de nuevo.', tipo: 'danger' })
  } finally {
    generando.value = false
  }
}
</script>
