<template>
  <span v-if="persona" class="persona" :class="{ 'persona-grupo': persona.idGrupo }" :title="persona.idGrupo ? 'De tu grupo' : null">
    <MarcaConfirmacion :confirmacion="confirmacionDe(partido, persona.lugar)" />{{ persona.nombre }}
  </span>
  <span v-else class="text-muted">—</span>
</template>

<script setup>
import { computed } from 'vue'
import MarcaConfirmacion from '@/components/panel-admin/designaciones/carga-partidos/MarcaConfirmacion.vue'
import { confirmacionDe } from '@/components/panel-admin/designaciones/carga-partidos/ayudasPartido'
import { personasDe } from '@/utils/designacionesGrupo'

// Nombre de la persona de ese lugar del partido, resaltado si es de un grupo que coordina
const props = defineProps({
  partido: { type: Object, required: true },
  lugar: { type: [String, Number], required: true }
})

const persona = computed(() => personasDe(props.partido).find(x => x.lugar === props.lugar))
</script>

<style scoped>
.persona {
  display: inline-block;
  padding: 2px 6px;
  border: 1px solid transparent;
  border-radius: 6px;
  overflow-wrap: anywhere;
}

.persona-grupo {
  background: var(--o-azul-fondo, #dbeafe);
  border-color: #60a5fa;
  color: var(--o-azul-texto, #1e40af);
  font-weight: 700;
}
</style>
