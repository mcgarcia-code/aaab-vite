<template>
  <ModalBase
    :show="show"
    :titulo="titulo"
    icono="sports"
    colorIcono="bg-danger text-white"
    maxWidth="560px"
    :zIndex="zIndex"
    @close="emit('close')"
  >
    <!-- Delegado: televisado o interno (cambia lo que se le carga en Aportes) -->
    <div v-if="tipoDelegado" class="mb-3">
      <div class="btn-group btn-group-sm w-100" role="group" aria-label="Tipo de delegado">
        <button
          v-for="t in TIPOS_DELEGADO"
          :key="t.etiqueta"
          type="button"
          class="btn fw-bold"
          :class="tipoDelegado.televisado === t.televisado ? 'btn-dark' : 'btn-outline-secondary'"
          :aria-pressed="tipoDelegado.televisado === t.televisado"
          @click="tipoDelegado.televisado !== t.televisado && emit('tipo-delegado', t.televisado)"
        ><i class="bi me-1" :class="t.icono"></i>{{ t.etiqueta }}</button>
      </div>
      <p class="small text-muted mb-0 mt-1">
        {{ tipoDelegado.televisado ? 'No paga aporte: se le carga un crédito.' : 'Paga aporte, igual que un árbitro.' }}<template v-if="tipoDelegado.nombre"> Asignado: <strong>{{ tipoDelegado.nombre }}</strong>.</template>
      </p>
    </div>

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
      class="form-control campo-filtro shadow-none mb-3"
      placeholder="Buscar por apellido o nombre"
    >

    <PestanasSeccion v-if="pestanas.length" :model-value="pestana" :pestanas="pestanas" llenar class="mb-2" @update:model-value="emit('update:pestana', $event)" />

    <!-- Entre semana se abre en Notas; sábados y domingos, en Nivel -->
    <div v-if="pestanas.length && pestana === 'merito'" class="btn-group btn-group-sm w-100 mb-2" role="group" aria-label="Orden de mérito por">
      <button
        v-for="t in TIPOS_MERITO"
        :key="t.clave"
        type="button"
        class="btn fw-bold"
        :class="tipoMerito === t.clave ? 'btn-dark' : 'btn-outline-secondary'"
        :aria-pressed="tipoMerito === t.clave"
        @click="emit('update:tipoMerito', t.clave)"
      >{{ t.etiqueta }}</button>
    </div>
    <p v-if="pestanas.length && pestana === 'merito' && tipoMerito === 'notas'" class="text-muted small mb-2">
      {{ asamblea ? `Notas de ${asamblea} y su recuperatorio.` : 'Todavía no hay asambleas este año.' }}
    </p>

    <!-- Al escribir se busca en todos los grupos -->
    <select
      v-if="grupos.length"
      :value="grupo"
      aria-label="Grupo"
      class="form-select form-select-sm shadow-none mb-2"
      :disabled="!!texto.trim()"
      @change="emit('update:grupo', $event.target.value)"
    >
      <option value="">Todos los grupos</option>
      <option v-for="g in grupos" :key="g.id" :value="g.id">{{ g.nombre }}</option>
    </select>

    <p v-if="error" class="alert alert-warning small py-2 px-3 mb-2">{{ error }}</p>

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

      <EstadoCargando v-if="cargando" texto="Revisando quién está disponible" />

      <!-- Tocar el nombre asigna; tocar una etiqueta de repetición abre su historial -->
      <template v-for="s in secciones" :key="s.clave">
        <div class="titulo-seccion">{{ s.titulo }} <span class="fw-normal">({{ s.filas.length }})</span></div>
        <div
          v-for="f in s.filas"
          :key="f.arbitro.id"
          class="opcion-arbitro opcion-con-repeticiones d-flex flex-wrap align-items-center justify-content-between gap-1"
          :class="{ 'no-puede': s.noPueden }"
        >
          <button type="button" class="boton-nombre flex-grow-1 text-start" @click="emit('asignar', f.arbitro)">
            <span v-if="f.puesto" class="puesto">{{ f.puesto }}°</span>
            {{ f.arbitro.apellido }}, {{ f.arbitro.nombre }}
            <span v-if="f.enCancha" class="badge rounded-pill text-bg-success ms-1">Ya está en esta cancha</span>
            <span v-if="f.tramo !== null && f.tramo !== undefined" class="detalle"><i class="bi bi-clipboard-check"></i> {{ TRAMOS_NOTAS[f.tramo].texto }}</span>
            <span v-if="f.pareja" class="detalle"><i class="bi bi-people-fill"></i> Pareja: {{ f.pareja }}</span>
            <span v-for="m in f.motivos" :key="m" class="detalle fw-bold">{{ m }}</span>
            <span v-for="n in f.notas" :key="n" class="detalle text-warning-emphasis">{{ n }}</span>
            <span v-for="(x, i) in f.partidos" :key="i" class="detalle">
              <i class="bi bi-clock"></i> {{ x.este ? 'Ya está en este partido' : [x.hora, x.cancha || 'sin cancha'].filter(Boolean).join(' · ') }}
            </span>
            <span v-if="f.mes !== null" class="detalle"><i class="bi bi-calendar3"></i> {{ f.mes === 0 ? 'Ningún partido' : f.mes === 1 ? '1 partido' : `${f.mes} partidos` }} en {{ mes }}</span>
            <span v-if="f.rechazos" class="detalle text-danger-emphasis"><i class="bi bi-x-circle"></i> {{ textoRechazos(f.rechazos) }}</span>
          </button>
          <span v-if="repeticionesDe(f.arbitro).length" class="d-inline-flex flex-wrap gap-1">
            <button
              v-for="r in repeticionesDe(f.arbitro)"
              :key="r.equipo"
              type="button"
              class="badge rounded-pill repeticion border-0"
              :class="r.cantidad >= repeticiones.umbral ? 'text-bg-danger' : 'text-bg-light border'"
              :title="`Ver los ${r.cantidad} partidos de ${r.equipo} en esta categoría en el ${repeticiones.torneo || 'torneo'}`"
              @click="historial = { arbitro: f.arbitro, ...r }"
            >{{ r.equipo }} ×{{ r.cantidad }} <i class="bi bi-chevron-right"></i></button>
          </span>
        </div>
      </template>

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
import EstadoCargando from '@/components/comunes/EstadoCargando.vue'
import PestanasSeccion from '@/components/comunes/PestanasSeccion.vue'
import { TRAMOS_NOTAS } from '@/composables/useOrdenMerito'

const TIPOS_DELEGADO = [
  { televisado: false, etiqueta: 'Interno', icono: 'bi-person-badge' },
  { televisado: true, etiqueta: 'Televisado', icono: 'bi-tv' }
]
const TIPOS_MERITO = [{ clave: 'nivel', etiqueta: 'Nivel' }, { clave: 'notas', etiqueta: 'Notas' }]

// Elegir árbitro (o persona de mesa / observador) para un partido.
//  - v-model:busqueda: texto del buscador (el filtrado lo hace CargaPartidos)
//  - arbitros: lista ya filtrada por el buscador · secciones: la misma, ordenada y con títulos (useSelectorArbitro)
//  - asignar: árbitro elegido (null = sin asignar) · sin-arbitro: "Sin Árbitro" · externo: nombre escrito a mano
const props = defineProps({
  show: { type: Boolean, default: false },
  titulo: { type: String, default: '' },
  zIndex: { type: [Number, String], default: undefined },
  busqueda: { type: String, default: '' },
  arbitros: { type: Array, default: () => [] },
  secciones: { type: Array, default: () => [] },
  pestanas: { type: Array, default: () => [] },
  pestana: { type: String, default: '' },
  grupos: { type: Array, default: () => [] },
  grupo: { type: String, default: '' },
  tipoMerito: { type: String, default: 'nivel' },
  mes: { type: String, default: '' },
  asamblea: { type: String, default: '' },
  cargando: { type: Boolean, default: false },
  error: { type: String, default: '' },
  permiteSinArbitro: { type: Boolean, default: false },
  // Opción de árbitro externo (nombre a mano): solo para árbitro 1 y 2
  permiteExterno: { type: Boolean, default: false },
  textoSinArbitro: { type: String, default: 'Sin Árbitro' },
  // Opción de segundo delegado técnico: { modo: 'delegado' | 'delegado_2', nombre } o null
  segundoDelegado: { type: Object, default: null },
  // Al elegir un delegado: { televisado, nombre } (nombre = el que ya está asignado) o null
  tipoDelegado: { type: Object, default: null },
  // Repetición de equipos (árbitro 1 y 2): { umbral, porArbitro: { id: [{ equipo, cantidad, ultima }] } } o null
  repeticiones: { type: Object, default: null }
})

const textoRechazos = ({ total, injustificados }) => `${total} ${total === 1 ? 'rechazo' : 'rechazos'} en ${props.mes}` +
  (injustificados ? ` (${injustificados} ${injustificados === 1 ? 'injustificado' : 'injustificados'})` : '')
const repeticionesDe = (a) => props.repeticiones?.porArbitro?.[a.id] || []
// Historial abierto: { arbitro, equipo, cantidad, partidos }
const historial = ref(null)
const fechaLarga = (f) => (f ? String(f).slice(0, 10).split('-').reverse().join('/') : '')

// Al cerrar el selector se cierra también el historial
watch(() => props.show, (visible) => { if (!visible) historial.value = null })

const emit = defineEmits([
  'close', 'asignar', 'sin-arbitro', 'externo', 'update:busqueda', 'update:pestana', 'update:grupo', 'update:tipoMerito',
  'segundo-delegado', 'delegado-principal', 'quitar-segundo-delegado', 'tipo-delegado'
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

/* Título de cada grupo de la lista: queda a la vista al bajar */
.titulo-seccion {
  position: sticky;
  top: 0;
  z-index: 1;
  padding: 6px 12px;
  background: var(--o-superficie, #e2e8f0);
  color: var(--o-texto, #0f172a);
  font-size: 0.75rem;
  font-weight: 700;
}

.puesto {
  display: inline-block;
  min-width: 2em;
  color: #dc2626;
  font-weight: 700;
}

.detalle {
  display: block;
  font-size: 0.75rem;
  color: var(--o-texto-medio, #475569);
}

.no-puede .boton-nombre,
.no-puede .puesto { color: var(--o-texto-medio, #64748b); }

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
