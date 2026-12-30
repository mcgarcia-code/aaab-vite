<template>
  <div>
    <p class="small text-muted mb-3 d-flex flex-wrap gap-3">
      <span v-for="e in LEYENDA_CUOTAS" :key="e.clave" class="d-inline-flex align-items-center gap-1"><span class="cuota cuota-chica" :class="e.clase"><i class="bi" :class="e.icono" aria-hidden="true"></i></span>{{ e.etiqueta }}</span>
    </p>

    <!-- ESCRITORIO -->
    <div class="d-none d-lg-block table-responsive border rounded shadow-sm">
      <table class="table table-hover align-middle mb-0 texto-085">
        <thead class="table-light">
          <tr>
            <th class="py-3 ps-3 text-uppercase text-muted texto-075">Alumno</th>
            <th v-for="mes in meses" :key="mes" class="py-3 text-center text-muted texto-075" :title="nombreCuota(mes)">{{ nombreCuotaCorto(mes) }}</th>
            <th class="py-3 text-uppercase text-muted texto-075">Vencido</th>
            <th class="py-3 pe-3"><span class="visually-hidden">Acciones</span></th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="a in alumnos" :key="a.id">
            <td class="ps-3 col-alumno">
              <span class="fw-bold d-block">{{ a.alumno }}</span>
              <span v-if="a.estado === 'baja'" class="small fw-bold text-danger d-block">{{ textoBaja(a) }}</span>
              <span class="small text-muted">{{ detalle(a) }}</span>
            </td>
            <td v-for="mes in meses" :key="mes" class="text-center px-1">
              <span v-if="cuota(a, mes)" class="cuota" :class="estadoCuota(cuota(a, mes)).clase" :title="titulo(cuota(a, mes))"><i class="bi" :class="estadoCuota(cuota(a, mes)).icono" aria-hidden="true"></i><span class="visually-hidden">{{ titulo(cuota(a, mes)) }}</span></span>
              <span v-else class="text-muted" title="No le corresponde">-</span>
            </td>
            <td class="text-nowrap"><strong :class="a.vencido > 0 ? 'text-danger' : 'text-muted'">{{ dinero(a.vencido) }}</strong></td>
            <td class="pe-3">
              <div class="d-flex justify-content-end gap-2 text-nowrap">
                <button v-if="puedePagar(a)" type="button" class="btn btn-light btn-sm border rounded-pill fw-bold px-3" :aria-label="`Registrar pago de ${a.alumno}`" @click="emit('pagar', a)">Pago</button>
                <button type="button" class="btn btn-light btn-sm border rounded-pill fw-bold px-3" :aria-label="`Meses y beca de ${a.alumno}`" @click="emit('condicion', a)">Ajustar</button>
              </div>
            </td>
          </tr>
        </tbody>
      </table>
    </div>

    <!-- CELULAR -->
    <ul class="d-lg-none list-unstyled d-flex flex-column gap-2 mb-0">
      <li v-for="a in alumnos" :key="a.id" class="border rounded-3 p-3 bg-white">
        <div class="d-flex justify-content-between gap-2">
          <div class="text-break"><span class="fw-bold d-block">{{ a.alumno }}</span><span v-if="a.estado === 'baja'" class="small fw-bold text-danger d-block">{{ textoBaja(a) }}</span><span class="small text-muted">{{ detalle(a) }}</span></div>
          <div v-if="a.vencido > 0" class="text-end flex-shrink-0"><strong class="text-danger">{{ dinero(a.vencido) }}</strong><span class="small text-muted d-block">Vencido</span></div>
        </div>
        <div class="d-flex flex-wrap gap-2 mt-3">
          <span v-for="c in a.cuotas" :key="c.mes" class="text-center" :title="titulo(c)">
            <span class="cuota" :class="estadoCuota(c).clase"><i class="bi" :class="estadoCuota(c).icono" aria-hidden="true"></i><span class="visually-hidden">{{ titulo(c) }}</span></span>
            <span class="d-block texto-075 text-muted" aria-hidden="true">{{ nombreCuotaCorto(c.mes) }}</span>
          </span>
        </div>
        <div class="d-flex gap-2 mt-3">
          <button v-if="puedePagar(a)" type="button" class="btn btn-light btn-sm border rounded-pill fw-bold flex-fill" :aria-label="`Registrar pago de ${a.alumno}`" @click="emit('pagar', a)">Registrar pago</button>
          <button type="button" class="btn btn-light btn-sm border rounded-pill fw-bold flex-fill" :aria-label="`Meses y beca de ${a.alumno}`" @click="emit('condicion', a)">Meses y beca</button>
        </div>
      </li>
    </ul>
  </div>
</template>

<script setup>
import { MODALIDADES_CURSO } from '@/composables/useCursoArbitro'
import { dinero, porcentaje } from '@/utils/aportes'
import { LEYENDA_CUOTAS, estadoCuota, nombreCuota, nombreCuotaCorto } from '@/utils/cuotasCurso'
import { MESES, fechaArg } from '@/utils/fechas'

// alumnos: los de la página. meses: los que se cobran en alguno de los dos cursos
defineProps({
  alumnos: { type: Array, required: true },
  meses: { type: Array, required: true }
})
const emit = defineEmits(['pagar', 'condicion'])

const cuota = (a, mes) => a.cuotas.find(c => c.mes === mes)
const puedePagar = (a) => a.cuotas.some(c => c.debe > 0)

const detalle = (a) => [
  MODALIDADES_CURSO[a.modalidad]?.corta || 'Sin curso',
  a.desdeManual && `Desde ${MESES[a.desdeManual - 1].toLowerCase()}`,
  (a.hastaManual || a.hasta < 12) && `Hasta ${MESES[(a.hastaManual || a.hasta) - 1].toLowerCase()}`,
  a.beca > 0 && `Beca ${porcentaje(a.beca)}`,
  a.sinMatricula && 'Sin matrícula'
].filter(Boolean).join(' · ')

const textoBaja = (a) => (a.fechaBaja ? `Baja el ${fechaArg(a.fechaBaja)}` : 'Baja')

const titulo = (c) => {
  const estado = `${nombreCuota(c.mes)}: ${estadoCuota(c).etiqueta.toLowerCase()}`
  if (c.estado === 'becada') return estado
  if (c.estado === 'parcial') return `${estado}, faltan ${dinero(c.debe)} de ${dinero(c.valor)}`
  return `${estado}, ${dinero(c.valor)}`
}
</script>

<style scoped>
.col-alumno { min-width: 170px; }
.cuota {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 2rem;
  height: 2rem;
  border-radius: 0.5rem;
}
.cuota-chica { width: 1.4rem; height: 1.4rem; font-size: 0.75rem; }
.cuota-verde { background: var(--bs-success-bg-subtle); color: var(--bs-success-text-emphasis); }
.cuota-ambar { background: var(--bs-warning-bg-subtle); color: var(--bs-warning-text-emphasis); }
.cuota-roja { background: var(--bs-danger-bg-subtle); color: var(--bs-danger-text-emphasis); }
.cuota-gris { background: var(--bs-secondary-bg-subtle); color: var(--bs-secondary-text-emphasis); }
</style>
