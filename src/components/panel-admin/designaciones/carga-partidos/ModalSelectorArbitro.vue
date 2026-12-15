<template>
  <ModalBase
    :show="show"
    :titulo="titulo"
    icono="sports"
    colorIcono="bg-danger text-white"
    maxWidth="500px"
    :zIndex="zIndex"
    @close="emit('close')"
  >
    <!-- Segundo delegado técnico (solo en casos excepcionales) -->
    <div v-if="segundoDelegado" class="mb-3">
      <template v-if="segundoDelegado.modo === 'delegado'">
        <div
          v-if="segundoDelegado.nombre"
          class="d-flex flex-wrap align-items-center gap-2 border rounded px-3 py-2 small"
        >
          <span class="flex-grow-1">
            <span class="text-muted">2° delegado:</span>
            <strong>{{ segundoDelegado.nombre }}</strong>
          </span>
          <button type="button" class="btn btn-sm btn-outline-secondary rounded-pill" @click="emit('segundo-delegado')">
            Cambiar
          </button>
          <button type="button" class="btn btn-sm btn-outline-danger rounded-pill" @click="emit('quitar-segundo-delegado')">
            Quitar
          </button>
        </div>
        <button
          v-else
          type="button"
          class="btn btn-sm btn-outline-secondary w-100 d-flex align-items-center justify-content-center gap-2"
          @click="emit('segundo-delegado')"
        >
          <i class="bi bi-person-plus texto-16px"></i>
          Agregar un segundo delegado técnico
        </button>
      </template>

      <div v-else class="d-flex flex-wrap align-items-center gap-2 border rounded px-3 py-2 small">
        <span class="flex-grow-1">
          <span class="text-muted">Delegado principal:</span>
          <strong>{{ segundoDelegado.nombre || 'sin asignar' }}</strong>
        </span>
        <button type="button" class="btn btn-sm btn-outline-secondary rounded-pill" @click="emit('delegado-principal')">
          <i class="bi bi-arrow-left me-1"></i>Volver
        </button>
      </div>
    </div>

    <input
      v-model="texto"
      aria-label="Buscar por apellido o nombre"
      type="text"
      class="form-control shadow-none border-secondary-subtle mb-3"
      placeholder="BUSCAR POR APELLIDO O NOMBRE..."
    >

    <div class="lista-arbitros border rounded">
      <div
        v-if="!permiteExterno && texto.trim() && arbitros.length === 0"
        class="px-3 py-2 small text-muted"
      >
        No hay nadie en el padrón con "{{ texto.trim() }}"
      </div>

      <button type="button" @click="emit('asignar', null)" class="opcion-arbitro text-danger fw-bold">
        — Sin asignar —
      </button>

      <button
        v-if="permiteSinArbitro"
        type="button"
        @click="emit('sin-arbitro')"
        class="opcion-arbitro text-secondary fw-bold d-flex align-items-center gap-2"
      >
        <i class="bi bi-person-x texto-16px"></i>
        {{ textoSinArbitro }}
      </button>

      <button
        v-if="permiteExterno && texto.trim() && arbitros.length === 0"
        type="button"
        @click="emit('externo', texto)"
        class="opcion-arbitro text-danger fw-bold d-flex align-items-center gap-2"
      >
        <i class="bi bi-person-plus texto-16px"></i>
        Usar "{{ texto.trim().toUpperCase() }}" (árbitro externo)
      </button>

      <!-- Tocar el nombre asigna; tocar una etiqueta de repetición abre su historial -->
      <div
        v-for="a in arbitros"
        :key="a.id"
        class="opcion-arbitro opcion-con-repeticiones d-flex flex-wrap align-items-center justify-content-between gap-1"
      >
        <button type="button" class="boton-nombre flex-grow-1 text-start" @click="emit('asignar', a)">
          {{ a.apellido }}, {{ a.nombre }}
        </button>
        <span v-if="repeticionesDe(a).length" class="d-inline-flex flex-wrap gap-1">
          <button
            v-for="r in repeticionesDe(a)"
            :key="r.equipo"
            type="button"
            class="badge rounded-pill repeticion border-0"
            :class="r.cantidad >= repeticiones.umbral ? 'text-bg-danger' : 'text-bg-light border'"
            :title="`Ver los ${r.cantidad} partidos de ${r.equipo} en esta categoría en el ${repeticiones.torneo || 'torneo'}`"
            @click="historial = { arbitro: a, ...r }"
          >{{ r.equipo }} ×{{ r.cantidad }} <i class="bi bi-chevron-right"></i></button>
        </span>
      </div>

      <button
        v-if="permiteExterno && texto.trim() && arbitros.length > 0"
        type="button"
        @click="emit('externo', texto)"
        class="opcion-arbitro text-danger d-flex align-items-center gap-2 border-top"
      >
        <i class="bi bi-person-plus texto-16px"></i>
        Usar "{{ texto.trim().toUpperCase() }}" como árbitro externo
      </button>
    </div>

    <p v-if="repeticiones" class="text-muted small mt-2 mb-0">
      <i class="bi bi-arrow-repeat me-1"></i>
      «Ferro ×2»: veces que ya dirigió a ese equipo en esta categoría en el {{ repeticiones.torneo || 'torneo en curso' }} (tocala para ver los partidos). En rojo, desde {{ repeticiones.umbral }}: este sería el {{ repeticiones.umbral + 1 }}° o más.
    </p>
    <p v-if="permiteExterno" class="text-muted small mt-2 mb-0">
      <i class="bi bi-info-circle me-1"></i>
      Si el árbitro no está en el padrón (ej: viene del interior), escribí su nombre y usá la opción en rojo. Queda designado pero no le aparece en su panel.
    </p>
  </ModalBase>

  <!-- HISTORIAL: partidos de ese equipo y categoría con ese árbitro en el año -->
  <ModalBase
    :show="!!historial"
    :titulo="historial ? `${historial.arbitro.apellido}, ${historial.arbitro.nombre} · ${historial.equipo}` : ''"
    icono="bi-arrow-repeat"
    color-icono="bg-danger-subtle text-danger"
    max-width="460px"
    :z-index="(Number(zIndex) || 1040) + 20"
    @close="historial = null"
  >
    <template v-if="historial">
      <p class="small text-muted text-center">
        {{ historial.cantidad }} {{ historial.cantidad === 1 ? 'partido' : 'partidos' }} con {{ historial.equipo }} en esta categoría en el {{ repeticiones?.torneo || 'torneo' }}.
        Si lo designás en este, sería la {{ historial.cantidad + 1 }}ª vez.
      </p>
      <ul class="list-group list-group-flush border rounded-3 small">
        <li v-for="(x, i) in historial.partidos" :key="i" class="list-group-item">
          <div class="d-flex flex-wrap gap-2 align-items-center">
            <span class="fw-bold text-nowrap">{{ fechaLarga(x.fecha) }}</span>
            <span class="text-break flex-grow-1">{{ x.local }} vs. {{ x.visitante }}</span>
            <span v-if="x.estado !== 'publicado'" class="badge text-bg-light border">Sin publicar</span>
          </div>
          <div v-if="x.cancha" class="text-muted"><i class="bi bi-geo-alt me-1"></i>{{ x.cancha }}</div>
        </li>
      </ul>
    </template>
  </ModalBase>
</template>

<script setup>
import { ref, computed, watch } from 'vue'
import ModalBase from '@/components/ModalBase.vue'

// Elegir árbitro (o persona de mesa / observador) para un partido.
//  - v-model:busqueda: texto del buscador (el filtrado lo hace CargaPartidos)
//  - arbitros: lista ya filtrada
//  - asignar: árbitro elegido (null = sin asignar) · sin-arbitro: "Sin Árbitro" · externo: nombre escrito a mano
const props = defineProps({
  show: { type: Boolean, default: false },
  titulo: { type: String, default: '' },
  zIndex: { type: [Number, String], default: undefined },
  busqueda: { type: String, default: '' },
  arbitros: { type: Array, default: () => [] },
  permiteSinArbitro: { type: Boolean, default: false },
  // Opción de árbitro externo (nombre a mano): solo para árbitro 1 y 2
  permiteExterno: { type: Boolean, default: false },
  textoSinArbitro: { type: String, default: 'Sin Árbitro' },
  // Opción de segundo delegado técnico: { modo: 'delegado' | 'delegado_2', nombre } o null
  segundoDelegado: { type: Object, default: null },
  // Repetición de equipos (árbitro 1 y 2): { umbral, porArbitro: { id: [{ equipo, cantidad, ultima }] } } o null
  repeticiones: { type: Object, default: null }
})

const repeticionesDe = (a) => props.repeticiones?.porArbitro?.[a.id] || []
// Historial abierto: { arbitro, equipo, cantidad, partidos }
const historial = ref(null)
const fechaLarga = (f) => (f ? String(f).slice(0, 10).split('-').reverse().join('/') : '')

// Al cerrar el selector se cierra también el historial
watch(() => props.show, (visible) => { if (!visible) historial.value = null })

const emit = defineEmits([
  'close', 'asignar', 'sin-arbitro', 'externo', 'update:busqueda',
  'segundo-delegado', 'delegado-principal', 'quitar-segundo-delegado'
])

const texto = computed({
  get: () => props.busqueda,
  set: (valor) => emit('update:busqueda', valor)
})
</script>

<style scoped>
.lista-arbitros {
  max-height: 50vh;
  overflow-y: auto;
}

.opcion-arbitro {
  display: block;
  width: 100%;
  text-align: left;
  background: var(--o-tarjeta, #fff);
  border: none;
  border-bottom: 1px solid var(--o-borde, #f1f3f5);
  padding: 8px 12px;
  font-size: 0.85rem;
  color: var(--o-texto, #212529);
  cursor: pointer;
}

.opcion-arbitro:hover {
  background: var(--o-rojo-fondo, #fef2f2);
}

/* Veces que ya dirigió a cada equipo del partido (misma categoría, en el año) */
.repeticion {
  font-size: 0.72rem;
  font-weight: 600;
  cursor: pointer;
}

/* La fila del árbitro: el nombre asigna, las etiquetas abren el historial */
.opcion-con-repeticiones {
  cursor: default;
}

.boton-nombre {
  background: none;
  border: none;
  padding: 0;
  color: inherit;
  font: inherit;
  cursor: pointer;
}
</style>
