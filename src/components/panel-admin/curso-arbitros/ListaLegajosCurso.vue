<template>
  <EstadoVacio v-if="!legajos.length" :error="error" icono="bi-search" titulo="No hay inscriptos con esos filtros" @reintentar="emit('reintentar')" />

  <template v-else>
    <!-- Tabla (escritorio) -->
    <div class="d-none d-md-block table-responsive border rounded shadow-sm">
      <table class="table table-hover align-middle mb-0 texto-085">
        <thead class="table-light">
          <tr>
            <th class="py-3 ps-3 text-uppercase text-muted texto-075">Inscripto</th>
            <th class="py-3 text-uppercase text-muted texto-075">Curso</th>
            <th class="py-3 text-uppercase text-muted texto-075">Inscripción</th>
            <th class="py-3 text-uppercase text-muted texto-075">Estado</th>
            <th class="py-3 pe-3"><span class="visually-hidden">Acciones</span></th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="l in legajos" :key="l.id">
            <td class="ps-3">
              <div class="d-flex align-items-center gap-2">
                <span class="avatar" aria-hidden="true">{{ iniciales(l) }}</span>
                <div>
                  <div class="fw-bold">{{ l.apellido }}, {{ l.nombre }}</div>
                  <div class="text-muted small">DNI {{ l.dni || '-' }}</div>
                  <span v-if="l.anterior" class="badge text-bg-light border" :title="AYUDA_ANTERIOR">Curso anterior</span>
                </div>
              </div>
            </td>
            <td class="text-nowrap">{{ curso(l) }}</td>
            <td class="text-nowrap">{{ fechaArg(l.fecha_registro, '-') }}</td>
            <td>
              <span class="estado-pill" :class="estado(l).clase">{{ estado(l).etiqueta }}</span>
              <div v-if="l.motivo_estado" class="text-muted small text-truncate motivo mt-1" :title="l.motivo_estado">{{ l.motivo_estado }}</div>
            </td>
            <td class="pe-3">
              <div class="d-flex justify-content-end gap-2">
                <button v-if="puedeAlta(l)" type="button" class="btn btn-success btn-sm rounded-pill fw-bold px-3 text-nowrap" :aria-label="`Dar de alta: ${l.nombre} ${l.apellido}`" @click="emit('alta', l)">Dar de alta</button>
                <button v-for="a in ACCIONES" :key="a.evento" type="button" class="btn btn-light btn-sm border rounded-pill fw-bold px-3 text-nowrap" :aria-label="`${a.texto}: ${l.nombre} ${l.apellido}`" @click="emit(a.evento, l)">{{ a.texto }}</button>
              </div>
            </td>
          </tr>
        </tbody>
      </table>
    </div>

    <!-- Tarjetas (celular) -->
    <ul class="d-md-none list-unstyled d-flex flex-column gap-2 mb-0">
      <li v-for="l in legajos" :key="`mob-${l.id}`" class="border rounded-3 p-3 bg-white">
        <div class="d-flex justify-content-between align-items-start gap-2">
          <div class="text-break">
            <div class="fw-bold">{{ l.apellido }}, {{ l.nombre }}</div>
            <div class="small text-muted">DNI {{ l.dni || '-' }} · {{ curso(l) }}</div>
            <span v-if="l.anterior" class="badge text-bg-light border" :title="AYUDA_ANTERIOR">Curso anterior</span>
          </div>
          <span class="estado-pill flex-shrink-0" :class="estado(l).clase">{{ estado(l).etiqueta }}</span>
        </div>
        <div v-if="l.motivo_estado" class="small text-muted text-break mt-1">{{ l.motivo_estado }}</div>
        <button v-if="puedeAlta(l)" type="button" class="btn btn-success btn-sm rounded-pill fw-bold w-100 mt-3" @click="emit('alta', l)">Dar de alta</button>
        <div class="d-flex gap-2" :class="puedeAlta(l) ? 'mt-2' : 'mt-3'">
          <button v-for="a in ACCIONES" :key="a.evento" type="button" class="btn btn-light btn-sm border rounded-pill fw-bold flex-fill" :aria-label="`${a.texto}: ${l.nombre} ${l.apellido}`" @click="emit(a.evento, l)">{{ a.texto }}</button>
        </div>
      </li>
    </ul>
  </template>
</template>

<script setup>
import EstadoVacio from '@/components/comunes/EstadoVacio.vue'
import { ESTADOS_CURSO, MODALIDADES_CURSO } from '@/composables/useCursoArbitro'
import { fechaArg } from '@/utils/fechas'
import { iniciales } from '@/utils/legajos'

defineProps({
  legajos: { type: Array, required: true }, // los de la página actual
  error: { type: Boolean, default: false }
})
const emit = defineEmits(['ficha', 'editar', 'estado', 'alta', 'reintentar'])

const ACCIONES = [{ evento: 'ficha', texto: 'Ver ficha' }, { evento: 'editar', texto: 'Editar' }, { evento: 'estado', texto: 'Estado' }]
const AYUDA_ANTERIOR = 'Esta persona después se anotó en otro curso: el legajo actual es el otro'
const puedeAlta = (l) => l.estado === 'inscripto' && !l.anterior
const estado = (l) => ESTADOS_CURSO[l.estado] || { etiqueta: l.estado, clase: 'estado-gris' }
const curso = (l) => [MODALIDADES_CURSO[l.modalidad_curso]?.corta, l.anio_curso].filter(Boolean).join(' ') || '-'
</script>

<style scoped>
.avatar {
  display: grid;
  place-items: center;
  flex: none;
  width: 38px;
  height: 38px;
  border-radius: 50%;
  background: var(--o-chip, #eef1f5);
  color: var(--o-texto-medio, #475569);
  font-size: 0.8rem;
  font-weight: 800;
}
.motivo { max-width: 260px; }
</style>
