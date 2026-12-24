<template>
  <section aria-label="Resumen de la fecha">
    <div class="d-flex flex-wrap align-items-baseline justify-content-between gap-1 mb-2">
      <h2 class="titulo">{{ fechaLarga(fecha) }}</h2>
      <span class="avance">{{ cantidades.confirmada }} de {{ total }} confirmadas</span>
    </div>
    <div class="barra" aria-hidden="true">
      <span v-for="e in [...estados].reverse()" :key="e.clave" :class="`tono-${e.tono}`" :style="{ flexGrow: cantidades[e.clave] }"></span>
    </div>
    <div class="filtros" role="group" aria-label="Filtrar por estado">
      <button type="button" class="filtro" :class="{ activo: !filtro }" :aria-pressed="!filtro" @click="filtro = ''"><strong>{{ sedes.length }}</strong> Todos</button>
      <button v-for="e in filtros" :key="e.clave" type="button" class="filtro" :class="{ activo: filtro === e.clave }" :title="e.ayuda" :aria-pressed="filtro === e.clave" :disabled="!cantidades[e.clave] && filtro !== e.clave" @click="filtro = filtro === e.clave ? '' : e.clave">
        <i v-if="e.icono" class="bi" :class="e.icono"></i><span v-else class="punto" :class="`tono-${e.tono}`"></span><strong>{{ cantidades[e.clave] }}</strong> {{ e.texto }}
      </button>
    </div>
  </section>
</template>

<script setup>
import { computed } from 'vue'
import { ESTADOS_SEDE, FILTROS_SEDE, fechaLarga } from '@/utils/sedesMini'

const props = defineProps({
  fecha: { type: String, required: true },
  sedes: { type: Array, required: true }
})
const filtro = defineModel('filtro', { type: String, default: '' })

const estados = Object.entries(ESTADOS_SEDE).map(([clave, e]) => ({ clave, ...e }))
const cantidades = computed(() => Object.fromEntries(Object.entries(FILTROS_SEDE).map(([clave, cumple]) => [clave, props.sedes.filter(cumple).length])))
const total = computed(() => props.sedes.filter(s => !s.suspendida).length)

// Mismo orden que en Partidos. Avisos y sin cancha aparecen solo si hay
const filtros = computed(() => [
  { clave: 'designar', ...ESTADOS_SEDE.designar, ayuda: 'Sin árbitro, o con un rechazo para reemplazar' },
  { clave: 'publicar', ...ESTADOS_SEDE.publicar, ayuda: 'Con árbitro, falta publicar' },
  { clave: 'publicado', texto: 'Publicado', tono: 'publicado', ayuda: 'Publicadas, hayan confirmado o no' },
  { clave: 'confirmar', texto: ESTADOS_SEDE.confirmar.texto, icono: 'bi-hourglass-split text-info', ayuda: 'Publicadas donde alguien todavía no confirmó' },
  { clave: 'confirmada', texto: ESTADOS_SEDE.confirmada.texto, icono: 'bi-check-circle-fill text-success', ayuda: 'Publicadas donde confirmaron todos' },
  ...[
    { clave: 'avisos', texto: 'Con avisos', icono: 'bi-exclamation-triangle-fill text-danger', ayuda: 'Vínculo con un club, cruce de horario, viaje sin tiempo o no disponible' },
    { clave: 'sin_cancha', texto: 'Sin cancha', icono: 'bi-geo-alt-fill text-danger', ayuda: 'Sin cancha el árbitro no ve el mapa ni se calcula el viaje' }
  ].filter(f => cantidades.value[f.clave] || filtro.value === f.clave)
])
</script>

<style scoped>
.titulo { margin: 0; font-size: 1.15rem; font-weight: 700; color: var(--t-texto); }
.avance { font-size: 0.85rem; font-weight: 600; color: var(--t-texto-medio); }
.barra { display: flex; height: 8px; overflow: hidden; border-radius: 4px; background: var(--t-chip); }
.barra span { flex-basis: 0; background: var(--tono); transition: flex-grow 0.3s; }
.tono-rojo { --tono: #dc3545; }
.tono-ambar { --tono: #f0ad1e; }
.tono-azul { --tono: #3b9ddd; }
.tono-verde { --tono: #2fa84f; }

.filtros { display: flex; flex-wrap: wrap; gap: 8px; margin-top: 12px; }
.filtro { display: inline-flex; align-items: center; gap: 6px; min-height: 38px; padding: 0 14px; border: 1px solid var(--t-borde-fuerte); border-radius: 50rem; background: var(--t-tarjeta); font-size: 0.85rem; color: var(--t-texto); }
.filtro:hover:not(:disabled) { background: var(--t-tarjeta-hover); }
.filtro:disabled { opacity: 0.55; }
.filtro.activo { border-color: var(--t-texto); box-shadow: inset 0 0 0 1px var(--t-texto); }
@media (max-width: 767.98px) {
  .filtros { flex-wrap: nowrap; margin-inline: -16px; padding: 2px 16px; overflow-x: auto; scrollbar-width: none; }
  .filtro { flex-shrink: 0; min-height: 44px; }
}
.punto.tono-publicado { background: linear-gradient(90deg, #3b9ddd 50%, #2fa84f 50%); }
.punto { width: 10px; height: 10px; border-radius: 50%; background: var(--tono); }
</style>
