<template>
  <li class="fila-sede" :class="`tono-${tono}`">
    <div class="datos min-w-0">
      <div class="d-flex align-items-start gap-2">
        <h3 class="nombre-sede">{{ sede.sede }}</h3>
        <span v-if="sede.suspendida" class="estado-pill estado-gris flex-shrink-0">Suspendida</span>
        <button type="button" class="btn btn-sm btn-light border flex-shrink-0 ms-auto" :aria-label="`Editar ${sede.sede}`" title="Horario, cancha o suspender" @click="$emit('editar')"><i class="bi bi-pencil"></i></button>
      </div>
      <div class="detalle">
        <span class="text-nowrap"><i class="bi bi-clock me-1"></i>{{ sede.desde ? [sede.desde, sede.hasta].filter(Boolean).join(' a ') : 'Sin horario' }}</span>
        <span v-if="sede.cancha" class="text-break" :title="sede.direccion"><i class="bi bi-geo-alt me-1"></i>{{ sede.cancha }}
          <a v-if="sede.direccion" class="mapa" :href="`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(sede.direccion)}`" target="_blank" rel="noopener noreferrer" :aria-label="`Mapa de ${sede.cancha}`">Mapa</a>
        </span>
        <button v-else type="button" class="enlace" @click="$emit('editar')"><i class="bi bi-geo-alt me-1"></i>Elegir la cancha</button>
        <button type="button" class="enlace" :aria-expanded="equiposVisibles" @click="abiertos = !equiposVisibles; tocado = true">
          <i class="bi bi-people me-1"></i>{{ sede.equipos.length }} {{ sede.equipos.length === 1 ? 'equipo' : 'equipos' }}
          <i class="bi" :class="equiposVisibles ? 'bi-chevron-up' : 'bi-chevron-down'"></i>
        </button>
      </div>
      <ul v-if="equiposVisibles" class="equipos">
        <li v-for="(e, i) in sede.equipos" :key="i">
          {{ e.nombre }} <span class="rama">{{ ramasEquipo(e) }}</span>
          <span v-if="e.sinClub" class="text-warning-emphasis" title="No se encontró en los clubes del sistema: no se revisa si el árbitro tiene vínculo"> · club sin identificar</span>
        </li>
      </ul>
    </div>

    <div class="min-w-0">
      <div v-for="a in sede.arbitros" :key="a.id" class="arbitro">
        <div class="d-flex align-items-center gap-2">
          <button type="button" class="nombre-arbitro" :title="`Cambiar a ${a.nombre}`" :disabled="guardando" @click="$emit('designar', a)">{{ a.nombre }}</button>
          <span class="estado-pill flex-shrink-0" :class="`estado-${estadoDe(a).tono}`"><i class="bi me-1" :class="estadoDe(a).icono"></i>{{ estadoDe(a).texto }}</span>
          <button type="button" class="btn btn-sm btn-light border flex-shrink-0 ms-auto" :aria-label="`Sacar a ${a.nombre}`" title="Sacar" :disabled="guardando" @click="$emit('sacar', a)"><i class="bi bi-x-lg"></i></button>
        </div>
        <template v-if="a.rechazo !== null">
          <div class="aviso">Motivo: {{ etiquetaMotivo(a.rechazo) }}</div>
          <button type="button" class="btn btn-sm btn-danger fw-bold mt-1" :disabled="guardando" @click="$emit('designar', a)"><i class="bi bi-arrow-repeat me-1"></i>Buscar reemplazo</button>
        </template>
        <div v-for="t in a.avisos" v-else :key="t" class="aviso"><i class="bi bi-exclamation-triangle me-1"></i>{{ t }}</div>
      </div>
      <template v-if="!sede.suspendida">
        <button v-if="!sede.arbitros.length" type="button" class="btn btn-outline-danger fw-bold w-100" :disabled="guardando" @click="$emit('designar', null)"><i class="bi bi-person-plus me-1"></i>Designar árbitro</button>
        <button v-else-if="!sede.arbitros.some(a => a.rechazo !== null)" type="button" class="enlace" :disabled="guardando" @click="$emit('designar', null)"><i class="bi bi-plus-lg me-1"></i>Sumar otro</button>
      </template>
    </div>
  </li>
</template>

<script setup>
import { ref, computed, watch } from 'vue'
import { ESTADOS_SEDE, estadoSede, ramasEquipo } from '@/utils/sedesMini'
import { etiquetaMotivo } from '@/utils/motivosRechazo'

// Una sede de mini. designar: la persona a cambiar, o null para sumar
const props = defineProps({
  sede: { type: Object, required: true },
  guardando: { type: Boolean, default: false },
  mostrarEquipos: { type: Boolean, default: false } // la búsqueda coincide con un equipo
})
defineEmits(['editar', 'designar', 'sacar'])

const tono = computed(() => ESTADOS_SEDE[estadoSede(props.sede)]?.tono || 'gris')

const abiertos = ref(false)
const tocado = ref(false)
const equiposVisibles = computed(() => (tocado.value ? abiertos.value : props.mostrarEquipos))
watch(() => props.mostrarEquipos, () => { tocado.value = false })

const estadoDe = (a) => {
  if (a.rechazo !== null) return { texto: 'Rechazó', icono: 'bi-x-octagon-fill', tono: 'rojo' }
  if (!a.publicada) return { texto: 'Sin publicar', icono: 'bi-pencil-square', tono: 'ambar' }
  if (a.confirmado) return { texto: 'Confirmó', icono: 'bi-check-circle-fill', tono: 'verde' }
  return a.visto ? { texto: 'La vio', icono: 'bi-eye', tono: 'azul' } : { texto: 'No la vio', icono: 'bi-hourglass-split', tono: 'azul' }
}
</script>

<style scoped>
.fila-sede {
  display: grid;
  grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
  gap: 8px 32px;
  padding: 12px 16px;
  background: var(--t-tarjeta);
  border: 1px solid var(--t-tarjeta-borde);
  border-left: 5px solid var(--tono);
  border-radius: 10px;
}
.tono-rojo { --tono: #dc3545; }
.tono-ambar { --tono: #f0ad1e; }
.tono-azul { --tono: #3b9ddd; }
.tono-verde { --tono: #2fa84f; }
.tono-gris { --tono: #94a3b8; background: var(--t-superficie); }

.nombre-sede { margin: 0; font-size: 1rem; font-weight: 700; line-height: 1.4; color: var(--t-texto); overflow-wrap: anywhere; }
.detalle { display: flex; flex-wrap: wrap; align-items: center; gap: 2px 16px; margin-top: 2px; font-size: 0.85rem; color: var(--t-texto-medio); }
.enlace { padding: 2px 0; border: 0; background: none; font-size: 0.85rem; font-weight: 600; color: var(--t-texto-medio); text-align: left; }
.enlace:hover:not(:disabled) { color: var(--t-peligro-texto); text-decoration: underline; }
.mapa { margin-left: 4px; font-weight: 600; color: var(--t-peligro-texto); }
.equipos { list-style: none; margin: 6px 0 0; padding: 8px 12px; border-radius: 8px; background: var(--t-superficie); font-size: 0.85rem; color: var(--t-texto); }
.rama { color: var(--t-texto-suave); }

.arbitro + .arbitro { margin-top: 8px; padding-top: 8px; border-top: 1px solid var(--t-tarjeta-borde); }
.nombre-arbitro { min-width: 0; padding: 2px 0; border: 0; background: none; font-size: 1.05rem; font-weight: 700; line-height: 1.3; color: var(--t-texto); text-align: left; overflow-wrap: anywhere; }
.nombre-arbitro:hover:not(:disabled) { text-decoration: underline; }
.aviso { font-size: 0.8rem; color: var(--t-peligro-texto); }

@media (max-width: 767.98px) {
  .fila-sede { grid-template-columns: minmax(0, 1fr); padding: 12px; }
  .fila-sede > div + div { padding-top: 8px; border-top: 1px solid var(--t-tarjeta-borde); }
  .enlace { padding: 6px 0; }
}
</style>
