<template>
  <EstadoVacio v-if="!filas.length" :error="error" :icono="icono" :titulo="vacio" @reintentar="emit('reintentar')" />

  <template v-else>
    <!-- Tabla (escritorio) -->
    <div class="d-none d-lg-block table-responsive border rounded shadow-sm">
      <table class="table table-hover align-middle mb-0 texto-085">
        <thead class="table-light">
          <tr>
            <th v-for="(c, i) in columnas" :key="c.clave" class="py-3 text-uppercase text-muted texto-075" :class="{ 'ps-3': !i }">{{ c.titulo }}</th>
            <th v-if="$slots.estado" class="py-3 text-uppercase text-muted texto-075">Estado</th>
            <th class="py-3 pe-3"><span class="visually-hidden">Acciones</span></th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="f in filas" :key="f.id">
            <td v-for="(c, i) in columnas" :key="c.clave" class="celda" :class="{ 'ps-3': !i }"><slot :name="c.clave" :fila="f"></slot></td>
            <td v-if="$slots.estado"><slot name="estado" :fila="f"></slot></td>
            <td class="pe-3"><div class="d-flex justify-content-end gap-2 text-nowrap"><slot name="acciones" :fila="f"></slot></div></td>
          </tr>
        </tbody>
      </table>
    </div>

    <!-- Tarjetas (celular): la primera columna es el título -->
    <ul class="d-lg-none list-unstyled d-flex flex-column gap-2 mb-0">
      <li v-for="f in filas" :key="`mob-${f.id}`" class="border rounded-3 p-3 bg-white">
        <div class="d-flex justify-content-between align-items-start gap-2">
          <div class="text-break"><slot :name="columnas[0].clave" :fila="f"></slot></div>
          <div class="flex-shrink-0 text-end"><slot name="estado" :fila="f"></slot></div>
        </div>
        <div v-for="c in columnas.slice(1)" :key="c.clave" class="small text-break mt-2"><slot :name="c.clave" :fila="f"></slot></div>
        <div class="acciones d-flex flex-wrap gap-2 mt-3"><slot name="acciones" :fila="f"></slot></div>
      </li>
    </ul>
  </template>
</template>

<script setup>
import EstadoVacio from '@/components/comunes/EstadoVacio.vue'

// Lista de las secciones del panel, igual en todas: tabla en escritorio y tarjetas en celular.
// columnas: [{ clave, titulo }]. Cada clave es un slot ({ fila }); además hay slots "estado" (opcional) y "acciones"
defineProps({
  filas: { type: Array, required: true }, // las de la página actual, con id
  columnas: { type: Array, required: true },
  vacio: { type: String, required: true }, // mensaje si no hay ninguna
  icono: { type: String, default: 'bi-search' },
  error: { type: Boolean, default: false }
})
const emit = defineEmits(['reintentar'])
</script>

<style scoped>
.celda { overflow-wrap: break-word; }
.celda:first-child { min-width: 160px; }
/* Celular: los botones con texto se reparten el ancho; los de solo ícono, no */
.acciones :deep(.btn:not(.solo-icono)) { flex: 1 1 auto; }
</style>
