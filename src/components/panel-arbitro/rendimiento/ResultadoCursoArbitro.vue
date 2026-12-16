<template>
  <!-- Curso de árbitros que hizo (por DNI): estado final y la observación que dejó la Escuela -->
  <div v-if="curso" class="estado-final rounded-3 p-3 mb-4" :class="ESTADOS[curso.estado].clase">
    <div class="d-flex align-items-center gap-3">
      <i class="bi fs-2 flex-shrink-0" :class="ESTADOS[curso.estado].icono"></i>
      <div class="min-w-0">
        <div class="etiqueta-estado">Curso de árbitros {{ curso.anio }}<span v-if="MODALIDADES_CURSO[curso.modalidad]"> · {{ MODALIDADES_CURSO[curso.modalidad].corta }}</span></div>
        <div class="fw-bold fs-5">{{ ESTADOS[curso.estado].etiqueta }}</div>
        <div v-if="curso.fecha" class="small opacity-75">{{ fechaLargaClase(curso.fecha) }}</div>
      </div>
    </div>
    <div v-if="curso.observacion" class="observacion-final mt-3">
      <div class="etiqueta-estado mb-1">Observación</div>
      <div class="texto-multilinea">{{ curso.observacion }}</div>
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import { api } from '@/api/api'
import { fechaLargaClase } from '@/composables/useCronogramaCurso'
import { MODALIDADES_CURSO } from '@/composables/useCursoArbitro'

const ESTADOS = {
  aprobado: { etiqueta: 'Aprobado', icono: 'bi-trophy-fill', clase: 'estado-aprobado' },
  desaprobado: { etiqueta: 'Desaprobado', icono: 'bi-x-octagon-fill', clase: 'estado-desaprobado' },
  pendiente: { etiqueta: 'Pendiente', icono: 'bi-hourglass-split', clase: 'estado-pendiente' },
}

const curso = ref(null)

// Si no hizo el curso (o falla la carga) no se muestra nada
onMounted(async () => {
  const res = await api.get({ entity: 'perfil_curso_arbitro', action: 'obtenerMiCursoComoArbitro', payload: {} })
  const c = res?.ok ? res.payload?.curso : null
  curso.value = c && ESTADOS[c.estado] ? c : null
})
</script>

<style scoped>
.min-w-0 { min-width: 0; }
.estado-final { border: 1px solid; }
.estado-aprobado { background: var(--o-verde-fondo, #d1e7dd); border-color: var(--o-verde-borde, #a3cfbb); color: var(--o-verde-texto, #0f5132); }
.estado-desaprobado { background: var(--o-rojo-fondo, #f8d7da); border-color: var(--o-rojo-borde, #f1aeb5); color: var(--o-rojo-texto, #842029); }
.estado-pendiente { background: var(--o-superficie, #f8f9fa); border-color: var(--o-borde, #dee2e6); color: var(--o-texto-medio, #495057); }
.etiqueta-estado { font-size: 0.7rem; font-weight: 800; text-transform: uppercase; letter-spacing: 0.03em; opacity: 0.8; }
.observacion-final { background: rgba(255, 255, 255, 0.6); border-radius: 8px; padding: 8px 12px; color: var(--o-texto, #212529); font-size: 0.9rem; }
.texto-multilinea { white-space: pre-wrap; word-break: break-word; }
</style>
