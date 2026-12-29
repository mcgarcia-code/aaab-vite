<template>
  <a
    v-if="manuales.length === 1"
    :href="manuales[0].url"
    target="_blank"
    rel="noopener"
    class="boton-manual btn btn-sm rounded-pill d-inline-flex align-items-center gap-1 text-nowrap flex-shrink-0 ms-auto"
    title="Abrir el manual (PDF)"
  >
    <i class="bi bi-question-circle" aria-hidden="true"></i>
    Manual
  </a>

  <!-- Con más de un manual, se elige cuál -->
  <div v-else-if="manuales.length" class="dropdown flex-shrink-0 ms-auto">
    <button type="button" class="boton-manual btn btn-sm rounded-pill d-inline-flex align-items-center gap-1 text-nowrap" data-bs-toggle="dropdown" data-bs-display="static" aria-expanded="false">
      <i class="bi bi-question-circle" aria-hidden="true"></i>
      Manual
      <i class="bi bi-chevron-down small" aria-hidden="true"></i>
    </button>
    <ul class="dropdown-menu dropdown-menu-end shadow">
      <li v-for="m in manuales" :key="m.url">
        <a class="dropdown-item py-2" :href="m.url" target="_blank" rel="noopener"><i class="bi bi-file-earmark-pdf me-2" aria-hidden="true"></i>{{ m.titulo }}</a>
      </li>
    </ul>
  </div>
</template>

<script setup>
import { computed } from 'vue'
import { useRoute } from 'vue-router'

// Botón "Manual" de la barra de arriba, en los dos paneles: aparece solo en las secciones que tienen manual (PDF en public/manuales).
// La versión se cambia al reemplazar un PDF: sin eso, el sitio puede seguir mostrando el anterior unas horas
const VERSION_TESORERIA = '20261228c'
const VERSION_AAAB_TV = '20261228c'

// En qué página del manual de Tesorería empieza cada sección. Si se cambia el PDF, revisar los números
const PAGINAS = {
  'tesoreria/datos-personales': 5,
  'tesoreria/aportes-pagos': 6,
  'tesoreria/aportes-pagos/valores': 7,
  'tesoreria/aportes-pagos/viaticos': 9,
  'tesoreria/aportes-pagos/cuenta': 10,
  'tesoreria/aportes-pagos/verificar': 11,
  'tesoreria/aportes-pagos/recargos': 12,
  'tesoreria/aportes-pagos/movimientos': 13,
  'tesoreria/aportes-pagos/cierres': 15,
  'tesoreria/aportes-pagos/atrasos': 16,
  'tesoreria/aportes-pagos/estado-cuenta': 17,
  'tesoreria/pagos-curso': 19,
  'tesoreria/ingresos-egresos': 22,
  'tesoreria/balance': 24,
  'tesoreria/indumentaria': 26,
  'curso-arbitros/pagos-curso': 19
}

const MANUALES_AAAB_TV = [
  { titulo: 'Para observadores', url: `/manuales/manual-aaab-tv-observadores.pdf?v=${VERSION_AAAB_TV}` },
  { titulo: 'Para árbitros', url: `/manuales/manual-aaab-tv-arbitros.pdf?v=${VERSION_AAAB_TV}` }
]
const RUTAS_AAAB_TV = ['desarrollo-arbitral/aaab-tv', 'aaab-tv']

const route = useRoute()

const manuales = computed(() => {
  const ruta = route.path.replace(/^\/panel-(admin|arbitro)\//, '').replace(/\/$/, '')
  if (RUTAS_AAAB_TV.includes(ruta)) return MANUALES_AAAB_TV
  if (!route.path.startsWith('/panel-admin/')) return []
  // Las pantallas internas sin capítulo propio (Stock, Pedidos) abren el de su sección
  const seccion = Object.keys(PAGINAS).filter(s => ruta === s || ruta.startsWith(`${s}/`)).sort((a, b) => b.length - a.length)[0]
  return seccion ? [{ titulo: 'Tesorería', url: `/manuales/manual-tesoreria.pdf?v=${VERSION_TESORERIA}#page=${PAGINAS[seccion]}` }] : []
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
