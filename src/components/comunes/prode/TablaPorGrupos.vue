<template>
  <div class="row g-3">
    <div v-for="g in grupos" :key="g.nombre" class="col-12 col-lg-6">
      <section class="border rounded-3 p-3 h-100">
        <div class="d-flex justify-content-between align-items-center gap-2 mb-2">
          <h2 class="subtitulo-tarjeta mb-0">{{ g.nombre }}</h2>
          <span class="small text-muted text-nowrap">{{ g.filas.length }} {{ g.filas.length === 1 ? 'participante' : 'participantes' }}</span>
        </div>
        <ol class="list-unstyled mb-0">
          <li v-for="f in visibles(g)" :key="f.id" class="renglon" :class="{ 'fw-bold': f.yo || gana(f), propio: f.yo }">
            <span class="puesto">{{ f.puestoGrupo }}.º</span>
            <span class="flex-grow-1 text-break">{{ f.arbitro }}{{ f.yo ? ' (vos)' : '' }} <i v-if="gana(f)" class="bi bi-trophy-fill text-warning" title="Primer puesto del grupo" aria-hidden="true"></i></span>
            <span class="text-nowrap">{{ f.puntos }} {{ f.puntos === 1 ? 'punto' : 'puntos' }}</span>
          </li>
        </ol>
        <button v-if="g.filas.length > PRIMEROS" type="button" class="btn btn-link btn-sm p-0 mt-2" :aria-expanded="abiertos.includes(g.nombre)" @click="alternar(g.nombre)">
          {{ abiertos.includes(g.nombre) ? 'Ver menos' : `Ver los ${g.filas.length}` }}
        </button>
      </section>
    </div>
  </div>
</template>

<script setup>
import { ref, computed } from 'vue'
import { tablaPorGrupos } from '@/utils/prode'

const props = defineProps({
  filas: { type: Array, required: true } // la tabla general: [{ id, puesto, arbitro, grupo, yo, puntos }]
})

const PRIMEROS = 5
const grupos = computed(() => tablaPorGrupos(props.filas))
const gana = (f) => f.puestoGrupo === 1 && f.puntos > 0

const abiertos = ref([])
const alternar = (nombre) => {
  abiertos.value = abiertos.value.includes(nombre) ? abiertos.value.filter(n => n !== nombre) : [...abiertos.value, nombre]
}
// Cerrado: los primeros, y la fila propia aunque esté más abajo
const visibles = (g) => (abiertos.value.includes(g.nombre) ? g.filas : g.filas.filter((f, i) => i < PRIMEROS || f.yo))
</script>

<style scoped>
.renglon { display: flex; align-items: baseline; gap: 10px; padding: 7px 8px; border-bottom: 1px solid var(--bs-border-color); }
.renglon:last-child { border-bottom: 0; }
.propio { background: var(--bs-danger-bg-subtle); border-radius: 6px; }
.puesto { width: 34px; flex-shrink: 0; }
</style>
