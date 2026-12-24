<template>
  <EstadoVacio v-if="!arbitros.length" :error="error" icono="bi-search" titulo="No hay árbitros con esos filtros" @reintentar="emit('reintentar')" />

  <template v-else>
    <!-- Tabla (escritorio) -->
    <div class="d-none d-md-block table-responsive border rounded shadow-sm">
      <table class="table table-hover align-middle mb-0 texto-085">
        <thead class="table-light">
          <tr>
            <th class="py-3 ps-3 text-uppercase text-muted texto-075">Árbitro</th>
            <th class="py-3 text-uppercase text-muted texto-075">Grupo</th>
            <th class="py-3 text-uppercase text-muted texto-075">Rol</th>
            <th class="py-3 text-uppercase text-muted texto-075">Estado</th>
            <th class="py-3 text-uppercase text-muted texto-075">Apto médico</th>
            <th class="py-3 pe-3"><span class="visually-hidden">Acciones</span></th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="a in filas" :key="a.id">
            <td class="ps-3">
              <div class="d-flex align-items-center gap-2">
                <span class="avatar" aria-hidden="true">{{ iniciales(a) }}</span>
                <div>
                  <div class="fw-bold">{{ a.apellido }}, {{ a.nombre }}</div>
                  <div class="text-muted small">DNI {{ a.dni || '-' }}</div>
                </div>
              </div>
            </td>
            <td>{{ nombreGrupo(a) || '-' }}</td>
            <td>{{ nombreRol(a.rol) }}</td>
            <td><span class="estado-pill" :class="a.estado.clase">{{ a.estado.texto }}</span></td>
            <td><span class="estado-pill" :class="a.apto.clase">{{ a.apto.texto }}</span></td>
            <td class="pe-3">
              <div class="d-flex justify-content-end gap-2">
                <button type="button" class="btn btn-light btn-sm border rounded-pill fw-bold px-3 text-nowrap" :aria-label="`Ver ficha de ${a.nombre} ${a.apellido}`" @click="emit('ficha', a.id)">Ver ficha</button>
                <button type="button" class="btn btn-light btn-sm border rounded-pill fw-bold px-3" :aria-label="`Editar a ${a.nombre} ${a.apellido}`" @click="emit('editar', a.id)">Editar</button>
              </div>
            </td>
          </tr>
        </tbody>
      </table>
    </div>

    <!-- Tarjetas (celular) -->
    <ul class="d-md-none list-unstyled d-flex flex-column gap-2 mb-0">
      <li v-for="a in filas" :key="`mob-${a.id}`" class="border rounded-3 p-3 bg-white">
        <div class="d-flex justify-content-between align-items-center gap-2">
          <div class="text-break">
            <div class="fw-bold">{{ a.apellido }}, {{ a.nombre }}</div>
            <div class="small text-muted">{{ [nombreGrupo(a), nombreRol(a.rol)].filter(Boolean).join(' · ') }}</div>
          </div>
          <button type="button" class="btn btn-light border rounded-pill fw-bold px-3 flex-shrink-0" :aria-label="`Ver ficha de ${a.nombre} ${a.apellido}`" @click="emit('ficha', a.id)">Ver ficha</button>
        </div>
        <div class="d-flex flex-wrap gap-1 mt-2">
          <span class="estado-pill" :class="a.estado.clase">{{ a.estado.texto }}</span>
          <span class="estado-pill" :class="a.apto.clase">Apto: {{ a.apto.texto }}</span>
        </div>
      </li>
    </ul>
  </template>
</template>

<script setup>
import { computed } from 'vue'
import EstadoVacio from '@/components/comunes/EstadoVacio.vue'
import { estadoApto, estadoLegajo, iniciales, nombreGrupo, nombreRol } from '@/utils/legajos'

const props = defineProps({
  arbitros: { type: Array, required: true }, // los de la página actual
  error: { type: Boolean, default: false }
})
const emit = defineEmits(['ficha', 'editar', 'reintentar'])

const filas = computed(() => props.arbitros.map(a => ({ ...a, estado: estadoLegajo(a), apto: estadoApto(a) })))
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
</style>
