<template>
  <section v-if="situaciones.length" class="card card-body shadow-sm border-light-subtle rounded-3 p-3 mb-3" :aria-label="titulo">
    <div class="d-flex flex-wrap align-items-center gap-2" :class="nota ? 'mb-1' : 'mb-3'">
      <i :class="['bi', icono, 'text-danger']" aria-hidden="true"></i>
      <h2 class="h6 fw-bold mb-0">{{ titulo }}</h2>
      <span class="small text-muted">· {{ resumen.total }} {{ resumen.total === 1 ? unidad : unidades }}</span>
      <button type="button" class="btn btn-link btn-sm p-0 ms-auto fw-bold" :aria-expanded="abierto" @click="abierto = !abierto">
        {{ abierto ? 'Ocultar' : 'Ver resumen' }}
      </button>
    </div>
    <p v-if="nota" class="small text-muted mb-3">{{ nota }}</p>

    <template v-if="abierto">
      <!-- Decisiones: tocar una filtra los clips de abajo -->
      <div class="row g-2 mb-3">
        <div v-for="(d, clave) in DECISIONES" :key="clave" class="col-12 col-sm-4">
          <button type="button" class="btn w-100 border rounded-3 py-2 dato d-flex flex-sm-column align-items-center justify-content-center gap-2 gap-sm-0" :class="{ activo: decisionActiva === clave, 'sin-accion': soloLectura }"
                  :aria-pressed="decisionActiva === clave" :disabled="!resumen.porDecision[clave]"
                  :tabindex="soloLectura ? -1 : undefined"
                  @click="emit('filtrar-decision', decisionActiva === clave ? '' : clave)">
            <span class="d-block fs-4 fw-bold lh-1">{{ resumen.porDecision[clave] }}</span>
            <span class="estado-pill mt-sm-1" :class="d.clase"><i :class="['bi', d.icono]" aria-hidden="true"></i> {{ d.etiqueta }}</span>
          </button>
        </div>
      </div>
      <p class="small text-muted mb-3">
        <template v-if="resumen.porcentajeCorrectas !== null">
          <strong class="text-body">{{ resumen.porcentajeCorrectas }}%</strong> de decisiones correctas
          (sobre {{ resumen.valoradas }} {{ resumen.valoradas === 1 ? unidad : unidades }} con la decisión valorada).
        </template>
        <template v-else>Todavía no hay decisiones valoradas.</template>
        <template v-if="resumen.conSancion">
          Sanción igual a la que correspondía en <strong class="text-body">{{ resumen.sancionAcertada }} de {{ resumen.conSancion }}</strong>.
        </template>
      </p>

      <!-- Situaciones, de más a menos: tocar una filtra -->
      <h3 class="small fw-bold text-muted mb-2">Por situación</h3>
      <ul class="list-unstyled mb-0">
        <li v-for="e in resumen.porEtiqueta" :key="e.etiqueta" class="mb-1">
          <button type="button" class="btn btn-sm w-100 p-1 d-flex align-items-center gap-2 text-start fila-barra"
                  :class="{ activo: etiquetaActiva === e.etiqueta, 'sin-accion': soloLectura }" :aria-pressed="etiquetaActiva === e.etiqueta"
                  :tabindex="soloLectura ? -1 : undefined"
                  @click="emit('filtrar-etiqueta', etiquetaActiva === e.etiqueta ? '' : e.etiqueta)">
            <span class="nombre-barra small" :title="e.etiqueta">{{ e.etiqueta }}</span>
            <span class="flex-grow-1 fondo-barra">
              <span class="barra" :style="{ width: porcentaje(e.cantidad) + '%', background: colorTag(e.color).solido }"></span>
            </span>
            <span class="small fw-bold cantidad">{{ e.cantidad }}</span>
          </button>
        </li>
      </ul>

      <!-- Momentos del partido: cuántas situaciones hubo en cada tramo -->
      <template v-if="conTramos && tramos.length > 1">
        <h3 class="small fw-bold text-muted mt-3 mb-2">Por momento del partido (cada {{ MINUTOS_TRAMO }} minutos)</h3>
        <div class="d-flex align-items-end gap-1 tramos" role="list">
          <div v-for="t in tramos" :key="t.desde" class="flex-fill text-center" role="listitem"
               :aria-label="`De ${t.desde / 60} a ${t.hasta / 60} minutos: ${t.cantidad} ${t.cantidad === 1 ? unidad : unidades}`">
            <span class="small fw-bold d-block">{{ t.cantidad || '' }}</span>
            <span class="d-block columna" :style="{ height: alturaTramo(t.cantidad) + 'px' }"></span>
            <span class="texto-075 text-muted d-block">{{ t.desde / 60 }}'</span>
          </div>
        </div>
      </template>
    </template>
  </section>
</template>

<script setup>
import { ref, computed } from 'vue'
import { DECISIONES, colorTag, esSecuencia, resumenClips, clipsPorTramo } from '@/utils/aaabTv'

// Resumen de un conjunto de clips: decisiones, situaciones y (en un partido) en qué momentos pasaron.
// Lo usa el Portal en "Mis clips" (Mis estadísticas) y en la vista de un partido (Resumen del partido)
const props = defineProps({
  clips: { type: Array, required: true },
  titulo: { type: String, required: true },
  icono: { type: String, default: 'bi-bar-chart' },
  conTramos: { type: Boolean, default: false },
  etiquetaActiva: { type: String, default: '' },
  decisionActiva: { type: String, default: '' },
  // Cómo se nombra cada elemento (en una observación son situaciones, no clips)
  unidad: { type: String, default: 'clip' },
  unidades: { type: String, default: 'clips' },
  // Sin filtros: tocar una decisión o una situación no hace nada
  soloLectura: { type: Boolean, default: false },
  // Aclaración debajo del título (por ejemplo, qué clips cuentan)
  nota: { type: String, default: '' }
})
const emit = defineEmits(['filtrar-etiqueta', 'filtrar-decision'])

const MINUTOS_TRAMO = 10
const ALTURA_MAXIMA = 60

const abierto = ref(true)
// Las secuencias son para analizar: no cuentan como situación
const situaciones = computed(() => props.clips.filter(c => !esSecuencia(c)))
const resumen = computed(() => resumenClips(situaciones.value))
const tramos = computed(() => clipsPorTramo(situaciones.value, MINUTOS_TRAMO * 60))

const maximoEtiqueta = computed(() => Math.max(1, ...resumen.value.porEtiqueta.map(e => e.cantidad)))
const porcentaje = (cantidad) => Math.round((cantidad / maximoEtiqueta.value) * 100)
const maximoTramo = computed(() => Math.max(1, ...tramos.value.map(t => t.cantidad)))
const alturaTramo = (cantidad) => (cantidad ? Math.max(4, Math.round((cantidad / maximoTramo.value) * ALTURA_MAXIMA)) : 2)
</script>

<style scoped>
.dato { background: var(--bs-body-bg); }
.dato.activo, .fila-barra.activo { outline: 2px solid var(--bs-danger); outline-offset: -2px; }
.fila-barra { border: 0; }
.sin-accion { pointer-events: none; }
.fila-barra:hover { background: var(--bs-tertiary-bg); }
/* El nombre de la situación ocupa hasta dos renglones (los nombres largos no se cortan en el primero) */
.nombre-barra {
  width: 9rem; flex-shrink: 0; line-height: 1.2; overflow-wrap: anywhere;
  display: -webkit-box; -webkit-line-clamp: 2; line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden;
}
.fondo-barra { height: 0.6rem; background: var(--bs-tertiary-bg); border-radius: 1rem; overflow: hidden; }
.barra { display: block; height: 100%; border-radius: 1rem; }
.cantidad { width: 2rem; text-align: right; }
.tramos { min-height: 90px; }
.columna { background: var(--bs-danger); border-radius: 3px 3px 0 0; margin: 2px auto; max-width: 2.2rem; }
@media (max-width: 575.98px) {
  .nombre-barra { width: 6.5rem; }
}
</style>
