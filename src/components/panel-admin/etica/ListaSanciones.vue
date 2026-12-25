<template>
  <EstadoVacio v-if="!sanciones.length" :error="error" icono="bi-search" titulo="No hay sanciones con esos filtros" @reintentar="emit('reintentar')" />

  <template v-else>
    <!-- Tabla (escritorio) -->
    <div class="d-none d-lg-block table-responsive border rounded shadow-sm">
      <table class="table table-hover align-middle mb-0 texto-085">
        <thead class="table-light">
          <tr>
            <th class="py-3 ps-3 text-uppercase text-muted texto-075">Árbitro</th>
            <th class="py-3 text-uppercase text-muted texto-075">Motivo</th>
            <th class="py-3 text-uppercase text-muted texto-075">Sanción</th>
            <th class="py-3 text-uppercase text-muted texto-075">Estado</th>
            <th class="py-3 pe-3"><span class="visually-hidden">Acciones</span></th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="s in sanciones" :key="s.id">
            <td class="ps-3">
              <button type="button" class="boton-nombre fw-bold" title="Ver antecedentes" @click="emit('antecedentes', s)">{{ s.arbitro }}</button>
              <div class="text-muted small">#{{ s.id }} · Cargada el {{ fechaArg(s.fecha_carga, '-') }}</div>
            </td>
            <td class="celda-motivo">
              <div class="fw-semibold">Art. {{ s.articulo }}</div>
              <div class="text-muted small motivo" :title="s.motivo">{{ s.motivo }}</div>
            </td>
            <td>
              <div class="fw-semibold text-nowrap">{{ enProceso(s) ? 'Sin resolver' : s.sancion }}</div>
              <div v-if="periodoSancion(s)" class="text-muted small">{{ periodoSancion(s) }}</div>
            </td>
            <td><span class="estado-pill" :class="estadoSancion(s).clase">{{ estadoSancion(s).texto }}</span></td>
            <td class="pe-3">
              <div class="d-flex justify-content-end gap-2">
                <button type="button" class="btn btn-sm rounded-pill fw-bold px-3 text-nowrap" :class="tieneDescargoNuevo(s) ? 'btn-danger' : 'btn-light border'" :aria-label="`${textoDescargos(s)}: ${s.arbitro}`" @click="emit('descargos', s)">{{ textoDescargos(s) }}</button>
                <button type="button" class="btn btn-light btn-sm border rounded-pill fw-bold px-3" :aria-label="`${textoEditar(s)}: ${s.arbitro}`" @click="emit('editar', s)">{{ textoEditar(s) }}</button>
                <button type="button" class="btn btn-light btn-sm border rounded-pill text-danger" title="Eliminar" :aria-label="`Eliminar la sanción de ${s.arbitro}`" @click="emit('eliminar', s)"><i class="bi bi-trash" aria-hidden="true"></i></button>
              </div>
            </td>
          </tr>
        </tbody>
      </table>
    </div>

    <!-- Tarjetas (celular) -->
    <ul class="d-lg-none list-unstyled d-flex flex-column gap-2 mb-0">
      <li v-for="s in sanciones" :key="`mob-${s.id}`" class="border rounded-3 p-3 bg-white">
        <div class="d-flex justify-content-between align-items-start gap-2">
          <div class="text-break">
            <button type="button" class="boton-nombre fw-bold" title="Ver antecedentes" @click="emit('antecedentes', s)">{{ s.arbitro }}</button>
            <div class="small text-muted">#{{ s.id }} · Art. {{ s.articulo }}</div>
          </div>
          <span class="estado-pill flex-shrink-0" :class="estadoSancion(s).clase">{{ estadoSancion(s).texto }}</span>
        </div>
        <p class="small text-muted text-break motivo my-2">{{ s.motivo }}</p>
        <div v-if="!enProceso(s)" class="small"><strong>{{ s.sancion }}</strong><template v-if="periodoSancion(s)"> · {{ periodoSancion(s) }}</template></div>
        <div class="d-flex gap-2 mt-3">
          <button type="button" class="btn btn-sm rounded-pill fw-bold flex-fill" :class="tieneDescargoNuevo(s) ? 'btn-danger' : 'btn-light border'" @click="emit('descargos', s)">{{ textoDescargos(s) }}</button>
          <button type="button" class="btn btn-light btn-sm border rounded-pill fw-bold flex-fill" @click="emit('editar', s)">{{ textoEditar(s) }}</button>
          <button type="button" class="btn btn-light btn-sm border rounded-pill text-danger px-3" :aria-label="`Eliminar la sanción de ${s.arbitro}`" @click="emit('eliminar', s)"><i class="bi bi-trash" aria-hidden="true"></i></button>
        </div>
      </li>
    </ul>
  </template>
</template>

<script setup>
import EstadoVacio from '@/components/comunes/EstadoVacio.vue'
import { fechaArg } from '@/utils/fechas'
import { enProceso, estadoSancion, periodoSancion, tieneDescargoNuevo } from '@/utils/sanciones'

defineProps({
  sanciones: { type: Array, required: true }, // las de la página actual
  error: { type: Boolean, default: false }
})
const emit = defineEmits(['descargos', 'editar', 'antecedentes', 'eliminar', 'reintentar'])

const textoDescargos = (s) => (tieneDescargoNuevo(s) ? 'Descargo nuevo' : 'Descargos')
const textoEditar = (s) => (enProceso(s) ? 'Resolver' : 'Editar')
</script>

<style scoped>
.boton-nombre { padding: 0; border: 0; background: none; color: inherit; font: inherit; font-weight: 700; text-align: left; }
.boton-nombre:hover { text-decoration: underline; }
.celda-motivo { max-width: 320px; }
.motivo { display: -webkit-box; overflow: hidden; -webkit-box-orient: vertical; -webkit-line-clamp: 2; line-clamp: 2; }
</style>
