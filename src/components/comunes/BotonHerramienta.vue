<template>
  <button
    type="button"
    :class="['btn boton-herramienta shadow-sm', config.clase, { 'boton-actualizar': tipo === 'actualizar' }]"
    :disabled="disabled || cargando || ocupado"
    :title="textoFinal"
    :aria-label="textoFinal"
    :aria-busy="ocupado ? 'true' : null"
  >
    <span v-if="ocupado" class="spinner-border spinner-border-sm" aria-hidden="true"></span>
    <i v-else :class="['bi', icono || config.icono]" aria-hidden="true"></i>
    <span :class="soloIconoEnCelular ? 'd-none d-md-inline' : ''">{{ textoFinal }}</span>
    <span v-if="cantidad > 0" :class="['badge rounded-pill', config.clase === 'btn-danger' ? 'text-bg-light' : 'text-bg-danger']">{{ cantidad }}</span>
  </button>
</template>

<script setup>
import { computed, ref, watch, onBeforeUnmount } from 'vue'

// Botones de herramientas de las secciones del panel, siempre iguales:
//  - actualizar: gris, spinner y "Cargando..." mientras carga
//  - limpiar:    gris, se deshabilita si no hay filtros
//  - filtros:    gris, solo en celular (abre el panel de filtros); muestra cuántos hay activos
//  - excel:      verde, spinner mientras genera el archivo
//  - nuevo:      rojo, la acción principal de la sección (Nueva observación, Nuevo pedido…)
// Orden en la barra: Filtros · Limpiar · Actualizar · Excel · Nuevo
const props = defineProps({
  tipo: {
    type: String,
    required: true,
    validator: v => ['actualizar', 'limpiar', 'filtros', 'excel', 'nuevo', 'enlace'].includes(v)
  },
  cargando: { type: Boolean, default: false },
  disabled: { type: Boolean, default: false },
  texto: { type: String, default: '' },
  icono: { type: String, default: '' },
  cantidad: { type: Number, default: 0 },
  soloIconoEnCelular: { type: Boolean, default: true }
})

const TIPOS = {
  actualizar: { icono: 'bi-arrow-clockwise', texto: 'Actualizar', clase: 'btn-light border' },
  limpiar: { icono: 'bi-x-circle', texto: 'Limpiar filtros', clase: 'btn-light border' },
  filtros: { icono: 'bi-funnel', texto: 'Filtros', clase: 'btn-light border' },
  excel: { icono: 'bi-file-earmark-excel', texto: 'Excel', clase: 'btn-success' },
  nuevo: { icono: 'bi-plus-lg', texto: 'Nuevo', clase: 'btn-danger' },
  enlace: { icono: 'bi-arrow-right', texto: 'Ver', clase: 'btn-light border' }
}

const config = computed(() => TIPOS[props.tipo])

// Actualizar muestra "Cargando..." un mínimo de tiempo: si los datos llegan muy rápido, igual se ve que se actualizó
const MINIMO_MS = 800
const actualizando = ref(props.cargando)
let inicio = props.cargando ? Date.now() : 0
let temporizador = null

watch(() => props.cargando, (cargandoAhora) => {
  clearTimeout(temporizador)
  if (cargandoAhora) {
    inicio = Date.now()
    actualizando.value = true
    return
  }
  temporizador = setTimeout(() => { actualizando.value = false }, Math.max(0, MINIMO_MS - (Date.now() - inicio)))
})

onBeforeUnmount(() => clearTimeout(temporizador))
const ocupado = computed(() => (props.tipo === 'actualizar' ? actualizando.value : props.cargando))
const textoFinal = computed(() => (props.tipo === 'actualizar' && ocupado.value ? 'Cargando...' : props.texto || config.value.texto))
</script>

<style scoped>
.boton-herramienta {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  min-height: 40px;
  min-width: 40px;
  padding: 6px 12px;
  border-radius: 12px;
  font-size: 0.85rem;
  font-weight: 600;
  white-space: nowrap;
}

.boton-herramienta .bi { font-size: 1rem; line-height: 1; }

.btn-light.boton-herramienta { color: var(--o-texto, #0f172a); }

/* Mismo ancho con "Actualizar" y con "Cargando...", para que no se corran los botones de al lado */
@media (min-width: 768px) {
  .boton-actualizar { min-width: 126px; }
}
</style>
