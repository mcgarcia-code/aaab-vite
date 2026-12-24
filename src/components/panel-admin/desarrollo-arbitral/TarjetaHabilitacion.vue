<template>
  <article class="tarjeta" :class="{ activa: habilitado }">
    <div class="fecha text-center flex-shrink-0">
      <div class="dia">{{ evento.fecha.slice(8, 10) }}</div>
      <div class="mes">{{ MESES_CORTOS[Number(evento.fecha.slice(5, 7)) - 1] }}</div>
    </div>

    <div class="contenido">
      <div class="d-flex flex-wrap align-items-center gap-2">
        <h6 class="fw-bold mb-0 text-break">{{ evento.titulo }}</h6>
        <span class="badge text-uppercase" :class="CATEGORIAS[evento.categoria] || 'bg-secondary'">{{ evento.categoria === 'reunion' ? 'reunión' : evento.categoria }}</span>
        <span v-if="pasado" class="badge bg-light text-muted border">Fecha pasada</span>
      </div>

      <p v-if="!habilitado" class="small text-muted mb-0 mt-1">Nadie está habilitado para rendir</p>
      <template v-else>
        <div v-for="fila in filas" :key="fila.clave" class="mt-2">
          <div class="small text-muted mb-1">{{ fila.titulo }} ({{ fila.items.length }})</div>
          <div class="d-flex flex-wrap gap-1">
            <span v-for="item in fila.items" :key="item.id" class="etiqueta" :class="fila.clave">
              {{ item.nombre }}
              <button v-if="fila.quitable" type="button" :disabled="procesando" :title="`Deshabilitar a ${item.nombre}`" :aria-label="`Deshabilitar a ${item.nombre}`" @click="emit('quitar', { tipo: fila.clave, item })">
                <i class="bi bi-x-lg"></i>
              </button>
            </span>
          </div>
        </div>
      </template>
    </div>

    <div class="acciones">
      <button v-if="editable" type="button" class="btn btn-sm rounded-pill fw-bold px-3" :class="habilitado ? 'btn-light border' : 'btn-danger'" :disabled="procesando" @click="emit('habilitar')">
        <i class="bi me-1" :class="habilitado ? 'bi-pencil' : 'bi-check-lg'"></i>{{ habilitado ? 'Modificar' : 'Habilitar' }}
      </button>
      <button v-if="habilitado" type="button" class="btn btn-sm btn-outline-danger rounded-pill fw-bold px-3" :disabled="procesando" @click="emit('deshabilitar')">
        <span v-if="procesando" class="spinner-border spinner-border-sm me-1"></span>
        <i v-else class="bi bi-slash-circle me-1"></i>Deshabilitar a todos
      </button>
    </div>
  </article>
</template>

<script setup>
import { computed } from 'vue'
import { MESES_CORTOS } from '@/utils/fechas'

// Un evento y quiénes pueden rendir su teórico (pestaña "Habilitar teórico")
const props = defineProps({
  evento: { type: Object, required: true }, // { id, titulo, categoria, fecha: 'aaaa-mm-dd' }
  grupos: { type: Array, default: () => [] }, // [{ id, nombre }]
  arbitros: { type: Array, default: () => [] }, // [{ id, nombre }]
  pasado: { type: Boolean, default: false },
  procesando: { type: Boolean, default: false },
})
const emit = defineEmits(['habilitar', 'deshabilitar', 'quitar'])

const CATEGORIAS = { asamblea: 'bg-dark', recuperatorio: 'bg-warning text-dark', reunion: 'bg-secondary' }

const habilitado = computed(() => props.grupos.length + props.arbitros.length > 0)
// El back no deja modificar eventos pasados, y las reuniones se habilitan desde su propio modal
const editable = computed(() => !props.pasado && props.evento.categoria !== 'reunion')
const filas = computed(() => [
  { clave: 'grupo', titulo: 'Grupos', items: props.grupos, quitable: true },
  { clave: 'arbitro', titulo: 'Árbitros sueltos', items: props.arbitros, quitable: editable.value },
].filter(f => f.items.length))
</script>

<style scoped>
.tarjeta { display: flex; align-items: flex-start; gap: 16px; padding: 14px 16px; border: 1px solid var(--o-borde, #e2e8f0); border-left: 4px solid #94a3b8; border-radius: 12px; background: var(--o-tarjeta, #fff); }
.tarjeta.activa { border-left-color: #16a34a; }
.contenido { flex: 1 1 auto; min-width: 0; }
.fecha { width: 52px; padding: 6px 0; border-radius: 12px; background: var(--o-chip, #f1f5f9); line-height: 1; }
.dia { font-size: 1.25rem; font-weight: 900; color: var(--o-texto, #0f172a); }
.mes { margin-top: 3px; font-size: 0.65rem; font-weight: 800; letter-spacing: 1px; color: var(--o-rojo-texto, #dc2626); }
.acciones { display: flex; flex-shrink: 0; gap: 8px; }
.etiqueta { display: inline-flex; align-items: center; gap: 4px; padding: 3px 10px; border-radius: 50rem; font-size: 0.8rem; font-weight: 600; background: var(--o-chip, #f1f5f9); color: var(--o-texto-medio, #475569); }
.etiqueta.grupo { background: var(--o-verde-fondo, #f0fdf4); color: var(--o-verde-texto, #15803d); }
.etiqueta button { padding: 2px 4px; border: 0; background: none; color: inherit; font-size: 0.7rem; line-height: 1; }
.etiqueta button:hover { color: #dc2626; }

@media (max-width: 767.98px) {
  .tarjeta { flex-wrap: wrap; gap: 12px; }
  .contenido { flex-basis: calc(100% - 64px); width: 0; }
  .acciones { width: 100%; }
  .acciones .btn { flex: 1 1 auto; }
}
</style>
