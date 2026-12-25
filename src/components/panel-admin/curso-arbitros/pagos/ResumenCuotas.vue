<template>
  <div>
    <div class="row g-2 mb-4">
      <div v-for="t in totales" :key="t.etiqueta" class="col-12 col-sm-6 col-lg-3">
        <div class="border rounded-3 px-3 py-2 py-sm-3 h-100 d-flex d-sm-block justify-content-between align-items-center">
          <span class="small text-muted d-block">{{ t.etiqueta }}</span>
          <strong class="total text-nowrap" :class="t.clase">{{ dinero(t.monto) }}</strong>
        </div>
      </div>
    </div>

    <h2 class="titulo-bloque">Por cuota</h2>
    <ListaRegistros :filas="filasCuotas" :columnas="COLUMNAS_CUOTAS" icono="bi-calendar-check" vacio="Todavía no hay valores cargados">
      <template #cuota="{ fila: f }"><span class="fw-bold">{{ MESES[f.mes - 1] }}</span></template>
      <template #pagaron="{ fila: f }"><span class="d-lg-none text-muted">Pagaron: </span>{{ f.pagaron }} de {{ f.alumnos }}</template>
      <template #esperado="{ fila: f }"><span class="d-lg-none text-muted">A cobrar: </span>{{ dinero(f.esperado) }}</template>
      <template #vencido="{ fila: f }"><span class="d-lg-none text-muted">Vencido: </span><span :class="{ 'text-danger fw-bold': f.vencido > 0 }">{{ dinero(f.vencido) }}</span></template>
      <template #porVencer="{ fila: f }"><span class="d-lg-none text-muted">Por vencer: </span>{{ dinero(f.porVencer) }}</template>
      <template #cobrado="{ fila: f }"><span class="d-lg-none text-muted">Cobrado: </span><strong>{{ dinero(f.cobrado) }}</strong></template>
    </ListaRegistros>
    <p class="small text-muted mt-2 mb-4">Las becas ya están descontadas. Quienes no pagan esa cuota (por beca, baja o porque entraron después) no se cuentan.</p>

    <h2 class="titulo-bloque">Lo que entró, por fecha de pago</h2>
    <ListaRegistros :filas="filasIngresos" :columnas="COLUMNAS_INGRESOS" icono="bi-cash-stack" vacio="Todavía no hay pagos registrados">
      <template #mes="{ fila: f }"><span class="fw-bold mes">{{ nombreMes(f.mes) }}</span></template>
      <template #efectivo="{ fila: f }"><span class="d-lg-none text-muted">Efectivo: </span>{{ dinero(f.efectivo) }}</template>
      <template #transferencia="{ fila: f }"><span class="d-lg-none text-muted">Transferencia: </span>{{ dinero(f.transferencia) }}</template>
      <template #total="{ fila: f }"><span class="d-lg-none text-muted">Total: </span><strong>{{ dinero(f.total) }}</strong></template>
    </ListaRegistros>
  </div>
</template>

<script setup>
import { computed } from 'vue'
import ListaRegistros from '@/components/comunes/ListaRegistros.vue'
import { dinero, nombreMes } from '@/utils/aportes'
import { sumar } from '@/utils/cuotasCurso'
import { MESES } from '@/utils/fechas'

// cuotas: resumenPorCuota. ingresos: ingresosPorMes
const props = defineProps({
  cuotas: { type: Array, required: true },
  ingresos: { type: Array, required: true }
})

const COLUMNAS_CUOTAS = [
  { clave: 'cuota', titulo: 'Cuota' },
  { clave: 'pagaron', titulo: 'Pagaron' },
  { clave: 'esperado', titulo: 'A cobrar' },
  { clave: 'cobrado', titulo: 'Cobrado' },
  { clave: 'vencido', titulo: 'Vencido' },
  { clave: 'porVencer', titulo: 'Por vencer' }
]
const COLUMNAS_INGRESOS = [
  { clave: 'mes', titulo: 'Mes' },
  { clave: 'efectivo', titulo: 'Efectivo' },
  { clave: 'transferencia', titulo: 'Transferencia' },
  { clave: 'total', titulo: 'Total' }
]

const filasCuotas = computed(() => props.cuotas.map(c => ({ ...c, id: c.mes })))
const filasIngresos = computed(() => props.ingresos.map(i => ({ ...i, id: i.mes })))
const total = (campo) => sumar(props.cuotas.map(c => c[campo]))
const totales = computed(() => [
  { etiqueta: 'A cobrar en el año', monto: total('esperado') },
  { etiqueta: 'Cobrado', monto: total('cobrado'), clase: 'text-success' },
  { etiqueta: 'Vencido', monto: total('vencido'), clase: total('vencido') > 0 ? 'text-danger' : '' },
  { etiqueta: 'Por vencer', monto: total('porVencer') }
])
</script>

<style scoped>
.total { font-size: 1.15rem; }
.titulo-bloque { font-size: 1rem; font-weight: 700; margin-bottom: 0.75rem; }
.mes { display: inline-block; }
.mes::first-letter { text-transform: uppercase; }
</style>
