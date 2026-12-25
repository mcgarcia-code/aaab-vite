<template>
  <div v-if="docentes.length" class="border rounded-3 p-3 mt-2">
    <span class="small fw-bold d-block">Rol de cada persona en esta clase</span>
    <p class="small text-muted mb-2">Con el rol se genera su crédito en Aportes cuando la clase ya se dictó.</p>
    <div v-for="d in docentes" :key="d.id" class="fila d-flex flex-wrap align-items-center justify-content-between gap-2 py-2">
      <label :for="`rol-${d.id}`" class="small fw-semibold text-break">{{ d.nombre }}</label>
      <select :id="`rol-${d.id}`" :value="d.idRol || ''" class="form-select form-select-sm shadow-none selector-rol" @change="cambiar(d.id, $event.target.value)">
        <option value="">Sin rol: no genera crédito</option>
        <option v-for="r in opcionesDe(d)" :key="r.id" :value="r.id">{{ nombreRol(r.etiqueta) }}</option>
      </select>
    </div>
    <p v-if="!roles.length" class="small text-danger mb-0">No hay roles para elegir. Se cargan en Tesorería → Aportes y pagos → Valores y porcentaje, dentro de «Curso de Árbitros».</p>
  </div>
</template>

<script setup>
import { nombreRol } from '@/utils/rolesCurso'

// docentes: [{ id, nombre, idRol, rol }] · roles: [{ id, etiqueta }] (ítems de "Curso de Árbitros" en Valores y porcentaje)
const docentes = defineModel({ type: Array, required: true })
const props = defineProps({ roles: { type: Array, required: true } })

// Si el rol que tenía se eliminó de Valores, se sigue viendo en esta clase
const opcionesDe = (d) => (d.idRol && !props.roles.some(r => r.id === d.idRol) ? [...props.roles, { id: d.idRol, etiqueta: d.rol || 'Rol eliminado' }] : props.roles)

const cambiar = (id, valor) => {
  docentes.value = docentes.value.map(d => (d.id === id ? { ...d, idRol: Number(valor) || null } : d))
}
</script>

<style scoped>
.fila + .fila { border-top: 1px solid var(--bs-border-color); }
.selector-rol { max-width: 260px; }
</style>
