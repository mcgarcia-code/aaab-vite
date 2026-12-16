<template>
  <!-- Inicio del alumno: cómo va en el curso, qué le falta para aprobar y lo próximo.
       Mismas reglas que la planilla de la coordinación (incluidos los ajustes a mano). -->
  <div v-if="fila" class="tarjeta-mi-curso">
    <div class="d-flex justify-content-between align-items-center gap-2 mb-3">
      <span class="titulo-mi-curso"><i class="bi bi-mortarboard me-2"></i>Mi curso</span>
      <RouterLink to="/panel-curso/mi-progreso" class="link-mi-curso">Ver mi progreso <i class="bi bi-chevron-right"></i></RouterLink>
    </div>

    <!-- Nota final -->
    <div class="nota-final mb-3" :class="NOTA_FINAL[fila.notaFinal].clase">
      <div class="d-flex align-items-center gap-2">
        <i class="bi fs-4" :class="ICONO_NOTA[fila.notaFinal]"></i>
        <div class="min-w-0">
          <div class="etiqueta-chica">Nota final del curso</div>
          <div class="fw-bold">{{ TEXTO_NOTA[fila.notaFinal] }}</div>
        </div>
      </div>
      <div v-if="situacion.motivoEstado" class="observacion mt-2">{{ situacion.motivoEstado }}</div>
    </div>

    <!-- Requisitos -->
    <div class="etiqueta-chica mb-2">Para aprobar el curso</div>
    <ul class="list-unstyled mb-3 requisitos">
      <li v-for="r in requisitos" :key="r.clave" class="d-flex align-items-center gap-2">
        <i class="bi flex-shrink-0" :class="ICONO_ESTADO[r.estado]"></i>
        <span class="flex-grow-1 min-w-0">{{ r.etiqueta }}</span>
        <span class="valor-requisito flex-shrink-0" :class="CLASE_ESTADO[r.estado]">{{ r.valor }}</span>
      </li>
    </ul>
    <div class="resumen-falta mb-3" :class="debe.length ? 'falta' : 'completo'">
      <template v-if="debe.length">Te falta: <strong>{{ debe.map(d => d.etiqueta.toLowerCase()).join(', ') }}</strong>.</template>
      <template v-else-if="fila.notaFinal === 'pendiente'">Tenés todo cumplido. La coordinación va a cargar tu nota final.</template>
      <template v-else>Curso terminado.</template>
    </div>
    <BotonCertificadoCurso v-if="fila.notaFinal === 'aprobado'" clase="btn-success w-100 mb-3" />

    <!-- Apto médico y lo próximo -->
    <div class="d-flex flex-column gap-2">
      <RouterLink v-if="apto" to="/panel-curso/datos-curso" class="fila-dato">
        <i class="bi bi-heart-pulse"></i>
        <span class="flex-grow-1 min-w-0">Apto médico {{ apto.temporada }}</span>
        <span class="estado-pill" :class="apto.clase">{{ apto.texto }}</span>
      </RouterLink>
      <RouterLink v-if="situacion.proximoMini" to="/panel-curso/agenda?pestana=mini" class="fila-dato">
        <i class="bi bi-people"></i>
        <span class="flex-grow-1 min-w-0 text-break">Mini: {{ situacion.proximoMini.titulo }}</span>
        <span class="texto-fecha flex-shrink-0">{{ fechaCorta(situacion.proximoMini.fecha) }}<template v-if="situacion.proximoMini.hora"> · {{ situacion.proximoMini.hora }}</template></span>
      </RouterLink>
      <RouterLink v-if="situacion.proximoExamen" to="/panel-curso/examenes-curso" class="fila-dato">
        <i class="bi bi-journal-check"></i>
        <span class="flex-grow-1 min-w-0 text-break">Examen: {{ situacion.proximoExamen.titulo }}</span>
        <span class="texto-fecha flex-shrink-0">{{ fechaCorta(situacion.proximoExamen.fecha) }}</span>
      </RouterLink>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import { api } from '@/api/api'
import BotonCertificadoCurso from '@/components/panel-curso/BotonCertificadoCurso.vue'
import { armarSeguimiento, queDebe, NOTA_FINAL, RESULTADOS } from '@/composables/useSeguimientoCurso'
import { ASISTENCIA_MINIMA } from '@/composables/useAsistenciaCurso'
import { MESES_CORTOS } from '@/utils/fechas'

const props = defineProps({
  // obtenerInicioCurso.situacion: { seguimiento, motivoEstado, proximoMini, proximoExamen } o null
  situacion: { type: Object, default: null },
})

const fila = computed(() => (props.situacion ? armarSeguimiento(props.situacion.seguimiento)[0] || null : null))
const debe = computed(() => (fila.value ? queDebe(fila.value) : []))

const TEXTO_NOTA = { aprobado: '¡Aprobaste el curso!', desaprobado: 'Desaprobado', pendiente: 'Pendiente' }
const ICONO_NOTA = { aprobado: 'bi-trophy-fill', desaprobado: 'bi-x-octagon-fill', pendiente: 'bi-hourglass-split' }
const ICONO_ESTADO = { ok: 'bi-check-circle-fill text-success', mal: 'bi-x-circle-fill text-danger', falta: 'bi-circle text-muted' }
const CLASE_ESTADO = { ok: 'text-success', mal: 'text-danger', falta: 'text-muted' }

// Cada requisito: ok (cumplido), mal (desaprobado o por debajo del mínimo) o falta (todavía sin datos)
const requisitos = computed(() => {
  const f = fila.value
  if (!f) return []
  const porcentaje = (clave, etiqueta, datos) => ({
    clave,
    etiqueta: `${etiqueta} (mínimo ${ASISTENCIA_MINIMA}%)`,
    valor: datos.porcentaje === null || datos.porcentaje === undefined ? 'Sin datos' : `${datos.porcentaje}%`,
    estado: datos.porcentaje === null || datos.porcentaje === undefined ? 'falta' : datos.porcentaje >= ASISTENCIA_MINIMA ? 'ok' : 'mal',
  })
  const resultado = (clave, etiqueta, valor) => ({
    clave,
    etiqueta,
    valor: valor === 'pendiente' ? 'Sin rendir' : RESULTADOS[valor]?.etiqueta || valor,
    estado: valor === 'aprobado' ? 'ok' : valor === 'pendiente' ? 'falta' : 'mal',
  })
  return [
    porcentaje('clases', 'Asistencia a clases', f.asistencia),
    ...(f.alumno.modalidadCurso === 'anual' ? [porcentaje('mini', 'Asistencia a mini', f.mini)] : []),
    resultado('final', 'Teórico final', f.final),
    resultado('practico', 'Práctico', f.practico),
    resultado('fisico', 'Físico', f.fisico),
  ]
})

// Apto médico de la temporada (lo sube en Datos personales)
const datosApto = ref(null)
onMounted(async () => {
  const res = await api.get({ entity: 'aptos_medicos', action: 'obtenerMiAptoMedico', payload: {} })
  if (res?.ok) datosApto.value = res.payload
})
const apto = computed(() => {
  const a = datosApto.value
  if (!a) return null
  if (a.vigente) return { temporada: a.temporada, texto: 'Aprobado', clase: 'estado-verde' }
  if (a.actual?.estado === 'pendiente') return { temporada: a.temporada, texto: 'En revisión', clase: 'estado-ambar' }
  if (a.actual?.estado === 'rechazado') return { temporada: a.temporada, texto: 'Rechazado', clase: 'estado-rojo' }
  return { temporada: a.temporada, texto: 'Falta subirlo', clase: 'estado-rojo' }
})

const DIAS = ['dom', 'lun', 'mar', 'mié', 'jue', 'vie', 'sáb']
const fechaCorta = (f) => {
  const d = new Date(`${String(f).slice(0, 10)}T12:00:00`)
  return `${DIAS[d.getDay()]} ${d.getDate()} ${MESES_CORTOS[d.getMonth()].toLowerCase()}`
}
</script>

<style scoped>
.min-w-0 { min-width: 0; }
.tarjeta-mi-curso {
  background: var(--o-tarjeta, #fff);
  border: 1px solid var(--o-borde, #e2e8f0);
  border-radius: 16px;
  padding: 16px;
  box-shadow: 0 1px 3px rgba(15, 23, 42, 0.06);
}
.titulo-mi-curso { font-size: 0.8rem; font-weight: 800; text-transform: uppercase; letter-spacing: 0.04em; color: var(--o-texto, #0f172a); }
.link-mi-curso { font-size: 0.8rem; font-weight: 700; color: #dc2626; text-decoration: none; white-space: nowrap; }
.etiqueta-chica { font-size: 0.7rem; font-weight: 800; text-transform: uppercase; letter-spacing: 0.03em; color: var(--o-texto-suave, #64748b); }
.nota-final { border-radius: 12px; padding: 10px 12px; border: 1px solid var(--o-borde, #e2e8f0); background: var(--o-superficie, #f8fafc); color: var(--o-texto, #0f172a); }
.nota-final.estado-verde { background: var(--o-verde-fondo, #d1e7dd); border-color: var(--o-verde-borde, #a3cfbb); color: var(--o-verde-texto, #0f5132); }
.nota-final.estado-rojo { background: var(--o-rojo-fondo, #f8d7da); border-color: var(--o-rojo-borde, #f1aeb5); color: var(--o-rojo-texto, #842029); }
.nota-final .etiqueta-chica { color: inherit; opacity: 0.8; }
.observacion { background: rgba(255, 255, 255, 0.6); border-radius: 8px; padding: 6px 10px; font-size: 0.85rem; color: var(--o-texto, #212529); white-space: pre-wrap; word-break: break-word; }
.requisitos li { font-size: 0.88rem; padding: 6px 0; border-bottom: 1px dashed var(--o-borde, #e2e8f0); color: var(--o-texto, #0f172a); }
.requisitos li:last-child { border-bottom: 0; }
.valor-requisito { font-weight: 700; font-size: 0.82rem; }
.resumen-falta { font-size: 0.85rem; border-radius: 10px; padding: 8px 12px; }
.resumen-falta.falta { background: var(--o-rojo-fondo, #fef2f2); color: var(--o-rojo-texto, #991b1b); }
.resumen-falta.completo { background: var(--o-verde-fondo, #f0fdf4); color: var(--o-verde-texto, #166534); }
.fila-dato {
  display: flex; align-items: center; gap: 10px; text-decoration: none; font-size: 0.85rem;
  color: var(--o-texto, #0f172a); border: 1px solid var(--o-borde, #e2e8f0); border-radius: 10px; padding: 8px 12px;
}
.fila-dato:hover { border-color: #dc2626; }
.fila-dato > .bi { color: #dc2626; }
.texto-fecha { font-size: 0.78rem; color: var(--o-texto-suave, #64748b); font-weight: 600; }
</style>
