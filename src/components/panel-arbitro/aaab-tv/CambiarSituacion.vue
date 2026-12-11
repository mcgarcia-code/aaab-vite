<template>
  <ModalBase :show="mostrar" titulo="Cambiar situación" icono="bi-arrow-left-right" color-icono="bg-danger-subtle text-danger"
             max-width="560px" @close="emit('cerrar')">
    <template v-if="mostrar">
      <p class="small text-muted mb-2">
        Ahora es
        <span class="estado-pill ms-1" :style="{ background: colorTag(actual.color).fondo, color: colorTag(actual.color).texto }">{{ actual.nombre }}</span>.
        Elegí la situación correcta: se mantiene el momento, la duración y la valoración.
      </p>
      <p v-if="aviso" class="small text-muted mb-3"><i class="bi bi-info-circle" aria-hidden="true"></i> {{ aviso }}</p>
      <OpcionesSituacion :actual="actual.nombre" :botones="botones" @elegir="b => emit('elegir', b)" />
    </template>

    <template #footer>
      <div class="d-flex justify-content-end w-100">
        <button type="button" class="btn btn-light border rounded-pill px-4 fw-bold" @click="emit('cerrar')">Cancelar</button>
      </div>
    </template>
  </ModalBase>
</template>

<script setup>
import ModalBase from '@/components/ModalBase.vue'
import OpcionesSituacion from '@/components/panel-arbitro/aaab-tv/OpcionesSituacion.vue'
import { colorTag } from '@/utils/aaabTv'

// Modal para corregir la situación de un tag del evento (se tocó un botón por otro)
defineProps({
  mostrar: { type: Boolean, default: false },
  // Situación actual: { nombre, color }
  actual: { type: Object, default: () => ({ nombre: '', color: 'gris' }) },
  // Botones del panel: [{ id, nombre, color }]
  botones: { type: Array, default: () => [] },
  // Aclaración debajo del texto (ej. que el clip publicado no cambia)
  aviso: { type: String, default: '' }
})
const emit = defineEmits(['cerrar', 'elegir'])
</script>
