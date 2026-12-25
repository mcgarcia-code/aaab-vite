<template>
  <div class="tabs-avisos" role="tablist">
    <button v-for="p in pestanas" :key="p.clave" type="button" role="tab" class="tab-btn" :class="{ activa: activa === p.clave }"
            :aria-selected="activa === p.clave" @click="activa = p.clave">
      <span class="tab-texto">{{ p.etiqueta }}</span>
      <span v-if="p.cantidad > 0" class="tab-badge">{{ p.cantidad }}</span>
    </button>
  </div>
</template>

<script setup>
// Pestañas de "Avisos y eventos" del Inicio (árbitro y alumno): [{ clave, etiqueta, cantidad }]
defineProps({ pestanas: { type: Array, required: true } })
const activa = defineModel({ type: String, required: true })
</script>

<style scoped>
/* Cada pestaña toma el ancho de su texto ("Recordatorios" es más larga que "Cumples"):
   con tercios fijos, en celular el texto se desbordaba y se pisaba con la pestaña de al lado */
.tabs-avisos {
  display: flex;
  gap: 4px;
  background: var(--o-chip, #f1f5f9);
  border-radius: 12px;
  padding: 4px;
  margin-bottom: 4px;
}

.tab-btn {
  flex: 1 1 auto;
  min-width: 0;
  white-space: nowrap;
  border: none;
  background: transparent;
  min-height: 40px;
  padding: 6px 6px;
  font-size: 0.8rem;
  font-weight: 700;
  color: var(--o-texto-medio, #475569);
  border-radius: 8px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 5px;
  cursor: pointer;
  transition: all 0.2s ease;
}
.tab-btn:hover { color: var(--o-texto, #0f172a); }
.tab-btn:focus-visible { outline: 2px solid var(--o-texto, #0f172a); outline-offset: 1px; }
.tab-btn.activa {
  background: var(--o-tarjeta, #fff);
  color: var(--o-texto, #0f172a);
  box-shadow: 0 1px 3px rgba(15, 23, 42, 0.15);
}

/* Si en un celular muy angosto igual no entra, el texto se corta con "…" en vez de pisarse */
.tab-texto {
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
}

.tab-badge {
  flex-shrink: 0;
  background-color: var(--o-chip, #e2e8f0);
  color: var(--o-texto-medio, #334155);
  padding: 1px 6px;
  border-radius: 12px;
  font-size: 0.7rem;
  font-weight: 800;
}
.tab-btn.activa .tab-badge { background: #0f172a; color: #fff; }

/* Celular: texto + número no entran en el ancho, así que el número pasa a un globito
   en la esquina de la pestaña y los tres textos se leen completos (probado a 320px) */
.tab-btn { position: relative; }
@media (max-width: 575.98px) {
  .tabs-avisos { padding-top: 6px; }
  .tab-btn { padding: 6px 4px; }
  .tab-badge {
    position: absolute;
    top: -5px;
    right: -2px;
    z-index: 1;
    min-width: 18px;
    height: 18px;
    padding: 0 5px;
    display: flex;
    align-items: center;
    justify-content: center;
    font-size: 0.65rem;
    line-height: 1;
    box-shadow: 0 0 0 2px var(--o-chip, #f1f5f9);
  }
}
</style>
