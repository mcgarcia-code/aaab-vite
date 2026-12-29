<template>
  <div>
    <ul v-if="opciones.length" class="list-unstyled m-0 grilla-situaciones" aria-label="Situaciones">
      <li v-for="b in opciones" :key="b.id">
        <button type="button" class="opcion-situacion" :style="{ '--color-tag': colorTag(b.color).solido }"
                :disabled="guardando" :aria-label="`Cambiar a ${b.nombre}`" @click="emit('elegir', b)">
          <span class="nombre-situacion" lang="es">{{ conCortesDeSilaba(b.nombre) }}</span>
        </button>
      </li>
    </ul>
    <p v-else class="small text-muted m-0">No tenés otras situaciones en tus botones. Agregalas en "Mis botones".</p>
    <div v-if="guardando" class="d-flex align-items-center gap-2 small fw-semibold mt-2" role="status">
      <span class="spinner-border spinner-border-sm" aria-hidden="true"></span> Guardando...
    </div>
  </div>
</template>

<script setup>
import { computed } from 'vue'
import { colorTag } from '@/utils/aaabTv'
import { conCortesDeSilaba } from '@/utils/texto'

// Grilla con los botones del panel para corregir la situación de un tag o de un clip, menos la actual.
// Al tocar uno emite 'elegir' con ese botón ({ id, nombre, color })
const props = defineProps({
  // Nombre de la situación actual (no se ofrece)
  actual: { type: String, default: '' },
  botones: { type: Array, default: () => [] },
  guardando: { type: Boolean, default: false }
})
const emit = defineEmits(['elegir'])

const opciones = computed(() => props.botones.filter(b => b.nombre !== props.actual))
</script>

<style scoped>
/* 2 por fila en celular, 3 desde tablet */
.grilla-situaciones { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 6px; }
@media (min-width: 576px) { .grilla-situaciones { grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 8px; } }

.opcion-situacion {
  display: flex;
  align-items: center;
  width: 100%;
  height: 100%;
  min-height: 48px;
  padding: 6px 8px;
  text-align: left;
  background: var(--o-tarjeta, #fff);
  color: var(--o-texto, #0f172a);
  border: 1px solid var(--o-borde, #e2e8f0);
  border-left: 5px solid var(--color-tag);
  border-radius: 10px;
  transition: transform 0.08s, border-color 0.15s;
}
.opcion-situacion:hover:not(:disabled) { border-color: var(--color-tag); }
.opcion-situacion:active:not(:disabled) { transform: scale(0.97); }
.opcion-situacion:focus-visible { outline: 2px solid var(--o-texto, #0f172a); outline-offset: 2px; }
.nombre-situacion {
  font-size: 0.85rem;
  font-weight: 700;
  line-height: 1.15;
  overflow-wrap: break-word;
  hyphens: manual;
}
</style>
