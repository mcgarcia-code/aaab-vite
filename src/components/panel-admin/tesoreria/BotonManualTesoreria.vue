<template>
  <a
    v-if="pagina"
    :href="`/manuales/manual-tesoreria.pdf#page=${pagina}`"
    target="_blank"
    rel="noopener"
    class="boton-manual btn btn-sm rounded-pill d-inline-flex align-items-center gap-1 text-nowrap flex-shrink-0 ms-auto"
    title="Abrir el manual de Tesorería (PDF)"
  >
    <i class="bi bi-question-circle" aria-hidden="true"></i>
    Manual
  </a>
</template>

<script setup>
import { computed } from 'vue'
import { useRoute } from 'vue-router'

// En qué página del manual (public/manuales/manual-tesoreria.pdf) empieza cada sección. Si se cambia el PDF, revisar los números
const PAGINAS = {
  'tesoreria/datos-personales': 4,
  'tesoreria/aportes-pagos': 5,
  'tesoreria/aportes-pagos/valores': 6,
  'tesoreria/aportes-pagos/viaticos': 8,
  'tesoreria/aportes-pagos/cuenta': 9,
  'tesoreria/aportes-pagos/verificar': 10,
  'tesoreria/aportes-pagos/recargos': 11,
  'tesoreria/aportes-pagos/movimientos': 12,
  'tesoreria/aportes-pagos/cierres': 14,
  'tesoreria/aportes-pagos/atrasos': 15,
  'tesoreria/aportes-pagos/estado-cuenta': 16,
  'tesoreria/pagos-curso': 18,
  'tesoreria/ingresos-egresos': 21,
  'tesoreria/balance': 23,
  'tesoreria/indumentaria': 25,
  'curso-arbitros/pagos-curso': 18
}

const route = useRoute()

// Las pantallas internas sin capítulo propio (Stock, Pedidos) abren el de su sección
const pagina = computed(() => {
  const ruta = route.path.replace('/panel-admin/', '')
  const seccion = Object.keys(PAGINAS).filter(s => ruta === s || ruta.startsWith(`${s}/`)).sort((a, b) => b.length - a.length)[0]
  return PAGINAS[seccion] || null
})
</script>

<style scoped>
.boton-manual {
  min-height: 36px;
  padding-inline: 14px;
  background: var(--t-barra-elevado);
  color: var(--t-barra-texto);
}
.boton-manual:hover, .boton-manual:focus-visible {
  background: var(--t-barra-elevado-hover);
  color: var(--t-barra-texto);
}
</style>
