<template>
  <div class="table-responsive border rounded-3">
    <table class="table mb-0 align-middle tabla-balance">
      <thead>
        <tr><th v-for="(c, i) in columnas" :key="c" scope="col" :class="i ? 'text-end' : 'fija'">{{ c }}</th></tr>
      </thead>
      <tbody>
        <tr v-for="f in filas" :key="f.texto" :class="f.tipo">
          <th scope="row" class="fija">{{ f.texto }}</th>
          <td v-for="(v, i) in f.celdas" :key="i" class="text-end text-nowrap" :class="{ 'text-danger': v < 0 }">{{ textoCelda(v, f.enDolares) }}</td>
        </tr>
      </tbody>
    </table>
  </div>
</template>

<script setup>
import { textoCelda } from '@/utils/balance'

// filas: [{ texto, celdas (montos o null), tipo: 'total' | 'detalle' | '', enDolares }]
defineProps({
  columnas: { type: Array, required: true },
  filas: { type: Array, required: true }
})
</script>

<style scoped>
.tabla-balance { font-size: 0.85rem; }
.tabla-balance th, .tabla-balance td { padding: 0.55rem 0.75rem; }
.tabla-balance thead th { font-size: 0.75rem; text-transform: uppercase; color: var(--bs-secondary-color); background: var(--bs-tertiary-bg); }
.tabla-balance tbody th { font-weight: 400; }
.tabla-balance .detalle th { padding-left: 1.5rem; }
.tabla-balance .total > * { font-weight: 700; background: var(--bs-tertiary-bg); }
/* El nombre queda a la vista al correr la tabla hacia el costado */
.fija { position: sticky; left: 0; z-index: 1; min-width: 150px; background: var(--bs-body-bg); }
</style>
