<template>
  <div>
    <div class="card-body p-3 bg-white">
      <slot name="antes"></slot>

      <div class="barra-filtros mb-3">
        <input v-model="filtros.busqueda" type="search" class="form-control campo-filtro shadow-none" placeholder="Buscar por nombre o grupo" aria-label="Buscar por nombre o grupo">
        <select v-model="filtros.grupo" class="form-select campo-filtro shadow-none" aria-label="Filtrar por grupo">
          <option value="">Todos los grupos</option>
          <option v-for="g in GRUPOS" :key="g" :value="g">{{ g }}</option>
        </select>
        <select v-model="filtros.subgrupo" class="form-select campo-filtro shadow-none" aria-label="Filtrar por subgrupo">
          <option value="">Todos los subgrupos</option>
          <option v-for="sg in SUBGRUPOS" :key="sg" :value="sg">{{ sg }}</option>
        </select>
      </div>

      <PestanasSeccion v-if="modoReunion" v-model="filtros.asistencia" :pestanas="pestanasAsistencia" class="mb-3" />

      <!-- Escritorio: tabla -->
      <div class="d-none d-md-block table-responsive border rounded shadow-sm">
        <table class="table table-hover align-middle mb-0 texto-085">
          <thead class="table-light">
            <tr>
              <th class="py-3 ps-3 text-uppercase text-muted texto-075">Árbitro</th>
              <th class="py-3 text-uppercase text-muted texto-075">Grupo</th>
              <th v-if="!modoReunion" class="py-3 text-uppercase text-muted texto-075">Reuniones</th>
              <slot v-if="modoReunion" name="encabezado-extra"></slot>
              <th v-if="modoReunion" class="py-3 text-uppercase text-muted texto-075">Asistencia <span class="fw-normal text-lowercase">(se guarda sola)</span></th>
              <th class="py-3 pe-3"><span class="visually-hidden">Acciones</span></th>
            </tr>
          </thead>

          <tbody>
            <tr v-if="cargandoInicial || cargandoArbitros">
              <td :colspan="columnas">
                <EstadoCargando texto="Cargando datos" />
              </td>
            </tr>
            <tr v-else-if="!arbitrosPaginados.length">
              <td :colspan="columnas" class="border-0">
                <EstadoVacio :error="errorArbitros" @reintentar="$emit('reintentar')" icono="bi-search" titulo="No se encontraron árbitros" />
              </td>
            </tr>
            <tr
              v-else
              v-for="a in arbitrosPaginados"
              :key="a.id"
              :class="{
                'fila-presente': modoReunion && asistencias[a.id] === 'presente',
                'fila-ausente':  modoReunion && asistencias[a.id] === 'ausente',
              }"
            >
              <td class="ps-3">
                <div class="fw-bold">{{ a.apellido }}, {{ a.nombre }}</div>
                <div class="text-muted small">#{{ a.id }}</div>
              </td>
              <td>{{ [a.nombre_grupo || a.grupo, a.subgrupo].filter(Boolean).join(' · ') || '-' }}</td>

              <td v-if="!modoReunion">
                <div class="d-flex align-items-center gap-2">
                  <ResumenAsistencia :resumen="resumenAsistencia(a.id)" />
                </div>
              </td>

              <slot v-if="modoReunion" name="celda-extra" :arbitro="a"></slot>

              <td v-if="modoReunion">
                <div class="d-flex align-items-center gap-3">
                  <div class="form-check form-check-inline mb-0">
                    <input
                      type="radio"
                      :id="`pres-${a.id}`"
                      :name="`asist-${a.id}`"
                      value="presente"
                      v-model="asistencias[a.id]"
                      @change="emit('guardar', a)"
                      :disabled="!!guardando[a.id]"
                      class="form-check-input radio-presente"
                    >
                    <label :for="`pres-${a.id}`" class="form-check-label fw-bold text-success">✓ Presente</label>
                  </div>
                  <div class="form-check form-check-inline mb-0">
                    <input
                      type="radio"
                      :id="`aus-${a.id}`"
                      :name="`asist-${a.id}`"
                      value="ausente"
                      v-model="asistencias[a.id]"
                      @change="emit('guardar', a)"
                      :disabled="!!guardando[a.id]"
                      class="form-check-input radio-ausente"
                    >
                    <label :for="`aus-${a.id}`" class="form-check-label fw-bold text-secondary">✗ Ausente</label>
                  </div>
                  <span class="estado-indicator">
                    <span v-if="guardando[a.id]"       class="spinner-border spinner-border-sm text-danger" role="status"></span>
                    <i    v-else-if="guardadoOk[a.id]" class="bi bi-check-circle-fill text-success"></i>
                  </span>
                </div>
              </td>
              <td class="pe-3 text-end"><button type="button" class="btn btn-light btn-sm border rounded-pill fw-bold px-3" :aria-label="`Historial de ${a.nombre} ${a.apellido}`" @click="emit('ver-historial', a)">Historial</button></td>
            </tr>
          </tbody>
        </table>
      </div>

      <!-- Celular: tarjetas -->
      <div class="d-md-none">
        <EstadoCargando v-if="cargandoInicial || cargandoArbitros" texto="Cargando datos" />
        <template v-else>
          <div
            v-for="a in arbitrosPaginados"
            :key="'mob-'+a.id"
            class="card shadow-sm mb-3 border-light-subtle rounded-3"
            :class="{
              'border-success border-2':   modoReunion && asistencias[a.id] === 'presente',
              'border-secondary border-2': modoReunion && asistencias[a.id] === 'ausente',
            }"
          >
            <div class="card-header bg-white border-bottom-0 pb-1 px-3 pt-3 d-flex justify-content-between align-items-start rounded-top-3">
              <div class="fw-bold">{{ a.apellido }}, {{ a.nombre }}</div>
              <div class="d-flex align-items-center gap-2">
                <div class="small text-muted fw-bold font-monospace">#{{ a.id }}</div>
                <span v-if="modoReunion && guardando[a.id]"    class="spinner-border spinner-border-sm text-danger"></span>
                <i v-else-if="modoReunion && guardadoOk[a.id]" class="bi bi-check-circle-fill text-success fs-6"></i>
              </div>
            </div>
            <div class="card-body pt-0 px-3 pb-3">
              <div class="d-flex justify-content-between text-dark mb-2 border-bottom border-secondary-subtle pb-2">
                <span class="small">
                  <strong>Grupo:</strong> {{ a.grupo }}
                  <template v-if="a.subgrupo"> / {{ a.subgrupo }}</template>
                </span>
                <span class="small"><strong>Reuniones:</strong> {{ resumenAsistencia(a.id).total }}</span>
              </div>

              <slot v-if="modoReunion" name="tarjeta-extra" :arbitro="a"></slot>

              <div v-if="!modoReunion" class="d-flex gap-2">
                <div class="flex-grow-1 bg-light p-2 rounded border border-light-subtle">
                  <ResumenAsistencia :resumen="resumenAsistencia(a.id)" :mobile="true" />
                </div>
                <button type="button" @click="emit('ver-historial', a)" class="btn btn-light btn-sm border rounded-pill fw-bold px-3 align-self-center" :aria-label="`Ver el historial de ${a.nombre} ${a.apellido}`">
                  Historial
                </button>
              </div>

              <div v-else class="d-flex gap-2">
                <label
                  :for="`presm-${a.id}`"
                  class="toggle-asist flex-grow-1 d-flex align-items-center justify-content-center py-2 rounded-2 fw-bold small"
                  :class="asistencias[a.id] === 'presente'
                    ? 'bg-success text-white border border-success'
                    : 'bg-white text-success border border-success'"
                >
                  <input type="radio" :id="`presm-${a.id}`" :name="`asistm-${a.id}`" value="presente"
                    v-model="asistencias[a.id]" @change="emit('guardar', a)" :disabled="!!guardando[a.id]" class="visually-hidden">
                  ✓ Presente
                </label>
                <label
                  :for="`ausm-${a.id}`"
                  class="toggle-asist flex-grow-1 d-flex align-items-center justify-content-center py-2 rounded-2 fw-bold small"
                  :class="asistencias[a.id] === 'ausente'
                    ? 'bg-secondary text-white border border-secondary'
                    : 'bg-white text-secondary border border-secondary'"
                >
                  <input type="radio" :id="`ausm-${a.id}`" :name="`asistm-${a.id}`" value="ausente"
                    v-model="asistencias[a.id]" @change="emit('guardar', a)" :disabled="!!guardando[a.id]" class="visually-hidden">
                  ✗ Ausente
                </label>
              </div>
            </div>
          </div>

          <EstadoVacio v-if="!arbitrosPaginados.length" :error="errorArbitros" @reintentar="$emit('reintentar')" icono="bi-search" titulo="No se encontraron árbitros" />
        </template>
      </div>

      <BarraPaginacion v-model="paginaActual" :total="totalPaginas" class="mt-4 mb-3" />
    </div>
  </div>
</template>

<script setup>
import { computed, inject, useSlots, defineComponent, h } from 'vue'
import EstadoCargando from '@/components/comunes/EstadoCargando.vue'
import EstadoVacio from '@/components/comunes/EstadoVacio.vue'
import BarraPaginacion from '@/components/comunes/BarraPaginacion.vue'
import PestanasSeccion from '@/components/comunes/PestanasSeccion.vue'

// Árbitros de las reuniones: tabla (escritorio) y tarjetas (celular), con filtros y paginación.
// Sin reunión elegida muestra el total de presentes/ausentes de cada árbitro; con una reunión,
// la asistencia de esa reunión para marcar.
// El estado viene de useAsistenciaReuniones, que la pantalla comparte con provide('asistenciaReuniones').
// Slots para una columna extra en modo reunión: encabezado-extra, celda-extra y tarjeta-extra ({ arbitro }).
const emit = defineEmits(['ver-historial', 'guardar', 'reintentar'])

const {
  filtros, pestanasAsistencia, GRUPOS, SUBGRUPOS, modoReunion,
  cargandoInicial, cargandoArbitros, errorArbitros, arbitrosPaginados, asistencias, guardando, guardadoOk,
  resumenAsistencia, paginaActual, totalPaginas
} = inject('asistenciaReuniones')

const slots = useSlots()
const columnas = computed(() => 7 + (modoReunion.value && slots['encabezado-extra'] ? 1 : 0))

// Totales de reuniones de un árbitro (presentes y ausentes)
const ResumenAsistencia = defineComponent({
  props: { resumen: Object, mobile: Boolean },
  setup(props) {
    return () => {
      const r = props.resumen ?? { presentes: 0, ausentes: 0 }
      const items = []
      if (r.presentes > 0) items.push({ label: 'Presentes', short: 'pres.', clase: 'estado-verde',   icon: 'bi-person-check-fill', count: r.presentes })
      if (r.ausentes  > 0) items.push({ label: 'Ausentes',  short: 'aus.',  clase: 'estado-naranja', icon: 'bi-person-dash-fill',  count: r.ausentes  })
      if (!items.length) {
        return h('div', { class: 'd-flex gap-1 flex-wrap' }, [
          h('span', { class: 'estado-pill estado-gris', title: 'Sin registro' }, '0')
        ])
      }
      return h('div', { class: 'd-flex gap-1 flex-wrap' }, items.map(k =>
        h('span', { class: `estado-pill ${k.clase}`, title: k.label },
          props.mobile ? `${k.count} ${k.short}` : [h('i', { class: `bi ${k.icon} me-1` }), String(k.count)]
        )
      ))
    }
  },
})
</script>

<style scoped>
.fila-presente           { background-color: var(--o-verde-fondo, #f0fdf4) !important; }
.fila-ausente            { background-color: var(--o-superficie, #f9fafb) !important; }
.radio-presente { accent-color: var(--o-verde-texto, #198754); }
.radio-ausente  { accent-color: var(--o-texto-suave, #6c757d); }
.estado-indicator { display: inline-flex; align-items: center; justify-content: center; width: 20px; height: 20px; flex-shrink: 0; }
.toggle-asist { cursor: pointer; transition: background-color 0.15s ease, color 0.15s ease; user-select: none; font-size: 0.85rem; }
.toggle-asist:active { opacity: 0.82; }
</style>
