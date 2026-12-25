<template>
  <div class="full-screen-wrapper px-3 px-md-4">
    <div class="admin-panel animate__animated animate__fadeIn">

      <div class="card shadow border-0 w-100 mx-auto bg-white mb-4 radio-12 overflow-hidden">

        <div class="card-header bg-white py-3 d-flex flex-wrap justify-content-between align-items-center border-bottom gap-2">
          <!-- Dentro del panel el título ya está en el header del panel -->
          <p v-if="enPanel" class="seccion-descripcion">Celulares de árbitros · {{ arbitrosFiltrados.length }} {{ arbitrosFiltrados.length === 1 ? 'contacto' : 'contactos' }}</p>
          <div v-else class="border-start border-danger border-5 ps-3">
            <h4 class="text-danger fw-bold m-0 d-flex align-items-center gap-2 fs-5">
              <i class="bi bi-person-badge-fill me-1"></i> Contactos
            </h4>
            <span class="text-muted small d-block mt-1">Celulares de árbitros · {{ arbitrosFiltrados.length }} {{ arbitrosFiltrados.length === 1 ? 'contacto' : 'contactos' }}</span>
          </div>

          <div class="d-flex flex-wrap gap-2 align-items-center">
            <BotonHerramienta tipo="limpiar" :disabled="!hayFiltros" @click="limpiarFiltros" />

            <BotonHerramienta tipo="actualizar" :cargando="cargando" @click="cargarDatos" />
          </div>
        </div>

        <div class="filtros-contactos bg-light p-3 border-bottom">
          <input v-model="filtros.busqueda" type="search" aria-label="Buscar contacto" class="form-control control-barra shadow-none" placeholder="Buscar por nombre, apellido o grupo...">
          <select v-model="filtros.grupo" aria-label="Filtrar por grupo" class="form-select control-barra shadow-none">
            <option value="">Todos los grupos</option>
            <template v-for="g in grupos" :key="g.nombre">
              <option :value="claveGrupo(g.nombre)">{{ g.nombre }}</option>
              <option v-for="s in g.subgrupos" :key="s" :value="claveGrupo(g.nombre, s)">{{ g.nombre }} · {{ s }}</option>
            </template>
          </select>
        </div>

        <div class="card-body p-0 bg-white">
          <EstadoCargando v-if="cargando" texto="Cargando contactos" />
          <template v-else>

          <EstadoVacio v-if="!arbitrosPaginados.length" icono="bi-search" titulo="No se encontraron contactos" :error="errorCarga" @reintentar="cargarDatos" />

          <ul v-else class="lista-contactos">
            <li v-for="a in arbitrosPaginados" :key="a.id" class="contacto">
              <div class="contacto-datos">
                <span class="contacto-nombre">
                  {{ a.apellido }}, {{ a.nombre }}
                  <span v-if="a.es_activo == 0" class="estado-pill estado-gris ms-1">INACTIVO</span>
                </span>
                <span class="contacto-grupo">{{ [a.grupo, a.subgrupo].filter(Boolean).join(' · ') || 'Sin grupo' }}</span>
              </div>
              <span class="contacto-numero">{{ a.celular || 'Sin número' }}</span>
              <div v-if="a.celular" class="contacto-acciones">
                <a :href="`tel:${soloNumero(a.celular)}`" class="boton-contacto" title="Llamar" :aria-label="`Llamar a ${a.nombre} ${a.apellido}`"><i class="bi bi-telephone"></i></a>
                <button type="button" class="boton-contacto" title="Copiar número" :aria-label="`Copiar el número de ${a.nombre} ${a.apellido}`" @click="copiarAlPortapapeles(a.celular)"><i class="bi bi-copy"></i></button>
                <button type="button" class="boton-contacto boton-whatsapp" title="Enviar WhatsApp" :aria-label="`Escribirle por WhatsApp a ${a.nombre} ${a.apellido}`" @click="abrirWhatsApp(a.celular)"><i class="bi bi-whatsapp"></i></button>
              </div>
            </li>
          </ul>

          <BarraPaginacion v-model="paginaActual" :total="totalPaginas" class="mt-4 mb-3" />

          </template>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { hayFiltrosPuestos } from '@/utils/filtros'
import BotonHerramienta from '@/components/comunes/BotonHerramienta.vue'
import EstadoCargando from '@/components/comunes/EstadoCargando.vue'
import EstadoVacio from '@/components/comunes/EstadoVacio.vue'
import { ref, onMounted, computed, reactive, inject, watch } from 'vue'
import BarraPaginacion from '@/components/comunes/BarraPaginacion.vue'
import { usePaginacion } from '@/composables/usePaginacion'
import { abrirWhatsApp } from '@/utils/whatsapp'
import { coincideEnTexto } from '@/utils/texto'
import { api } from '@/api/api'
import { useHead } from '@unhead/vue'
import { useRoute } from 'vue-router'

const route = useRoute()
const enPanel = computed(() => route.path.startsWith('/panel-arbitro'))

useHead({
  title: 'Contactos Celulares | AAAB',
  meta: [
    { name: 'description', content: 'Lista de contactos celulares de árbitros AAAB.' },
    { property: 'og:title', content: 'Contactos Celulares | AAAB' },
    { property: 'og:description', content: 'Lista de contactos celulares de árbitros AAAB.' },
    { property: 'og:image', content: 'https://arbitroshandball.com.ar/logo.png' },
    { property: 'og:type', content: 'website' }
  ],
})

const arbitros = ref([])

const filtros = reactive({ busqueda: '', grupo: '' })

// Valor del selector: grupo solo, o grupo y subgrupo
const claveGrupo = (grupo, subgrupo = null) => JSON.stringify(subgrupo === null ? [grupo] : [grupo, subgrupo])

// --- VARIABLES DE PAGINACIÓN ---
const paginaActual = ref(1)
const registrosPorPagina = 20

const hayFiltros = computed(() => hayFiltrosPuestos(filtros))
const limpiarFiltros = () => Object.keys(filtros).forEach(k => filtros[k] = '')

const toast = inject('toast')

// --- LÓGICA DE CARGA ---
const cargando = ref(false)

const errorCarga = ref(false)
const cargarDatos = async () => {
  cargando.value = true
  errorCarga.value = false
  try {
    const res = await api.get({
      entity: "arbitros",
      action:"getArbitros"
    })
    arbitros.value = res?.payload || []
    errorCarga.value = !res?.ok
  } catch (err) {
    console.error("Error al cargar datos:", err)
    errorCarga.value = true
  } finally {
    cargando.value = false
  }
}



// Para el enlace tel: solo dígitos y el + inicial
const soloNumero = (numero) => String(numero).replace(/[^\d+]/g, '')

const copiarAlPortapapeles = async (numero) => {
  if (!numero) return
  try {
    await navigator.clipboard.writeText(numero)
    toast({ mensaje: `Número copiado: ${numero}`, tipo: 'success', duracion: 2000 })
  } catch (err) {
    console.error('Error al copiar:', err)
    toast({ mensaje: `No se pudo copiar. El número es ${numero}`, tipo: 'warning' })
  }
}


// Grupos con sus subgrupos, para el selector (salen de los contactos cargados)
const grupos = computed(() => {
  const mapa = new Map()
  for (const a of arbitros.value) {
    if (!a.grupo) continue
    if (!mapa.has(a.grupo)) mapa.set(a.grupo, new Set())
    if (a.subgrupo) mapa.get(a.grupo).add(a.subgrupo)
  }
  const ordenar = (lista) => lista.sort((x, y) => x.localeCompare(y, 'es', { numeric: true }))
  return ordenar([...mapa.keys()]).map(nombre => ({ nombre, subgrupos: ordenar([...mapa.get(nombre)]) }))
})

const arbitrosFiltrados = computed(() => {
  const [grupo, subgrupo] = filtros.grupo ? JSON.parse(filtros.grupo) : []
  const filtrados = arbitros.value.filter(a =>
    (!grupo || a.grupo === grupo) && (!subgrupo || a.subgrupo === subgrupo) &&
    coincideEnTexto([a.apellido, a.nombre, a.grupo, a.subgrupo], filtros.busqueda))

  return filtrados.sort((a, b) => {
    const compApellido = (a.apellido || '').localeCompare(b.apellido || '')
    if (compApellido === 0) {
      return (a.nombre || '').localeCompare(b.nombre || '')
    }
    return compApellido
  })
})

// --- CÁLCULOS DE PAGINACIÓN ---
const { totalPaginas, paginados: arbitrosPaginados } = usePaginacion(arbitrosFiltrados, registrosPorPagina, paginaActual)


// Reseteamos la paginación al filtrar
watch(filtros, () => { paginaActual.value = 1 }, { deep: true })

// Ajuste seguro de páginas
watch(totalPaginas, (nuevoTotal) => {
  if (paginaActual.value > nuevoTotal) paginaActual.value = nuevoTotal
  if (paginaActual.value < 1) paginaActual.value = 1
})

onMounted(cargarDatos)
</script>

<style scoped>
/* ====================================================
   ESTILOS GENERALES
   ==================================================== */
.full-screen-wrapper {
  position: relative;
  width: 99vw;
  min-height: 100vh;
  margin-left: 50%;
  transform: translateX(-50%);
  padding-bottom: 120px;
}

.admin-panel {
  width: 100%;
  min-height: 100vh;
  border-radius: 12px;
}

/* ====================================================
   BUSCADOR Y LISTA
   ==================================================== */
.filtros-contactos {
  display: grid;
  gap: 8px;
}

.control-barra {
  height: 40px;
  font-size: 0.85rem;
}

.lista-contactos {
  list-style: none;
  margin: 0;
  padding: 0 16px;
}

.contacto {
  display: grid;
  grid-template-columns: minmax(0, 1fr) auto;
  align-items: center;
  column-gap: 12px;
  padding: 10px 0;
  border-bottom: 1px solid var(--o-borde, #e2e8f0);
}
.contacto:last-child { border-bottom: 0; }

.contacto-datos {
  display: flex;
  flex-direction: column;
  min-width: 0;
}

.contacto-nombre {
  font-size: 0.9rem;
  font-weight: 700;
  color: var(--o-texto, #0f172a);
  text-transform: uppercase;
}

.contacto-grupo,
.contacto-numero {
  font-size: 0.8rem;
  color: var(--o-texto-medio, #475569);
}
.contacto-numero { grid-column: 1; }

.contacto-acciones {
  grid-column: 2;
  grid-row: 1 / span 2;
  display: flex;
  gap: 6px;
}

.boton-contacto {
  width: 40px;
  height: 40px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  border: 1px solid var(--o-borde, #e2e8f0);
  border-radius: 12px;
  background: var(--o-chip, #f1f5f9);
  color: var(--o-texto, #0f172a);
  font-size: 1.05rem;
  text-decoration: none;
}
.boton-contacto:hover { border-color: var(--o-texto-medio, #475569); }
.boton-contacto:focus-visible { outline: 2px solid var(--o-texto, #0f172a); outline-offset: 2px; }
.boton-whatsapp { background: #25d366; border-color: #25d366; color: #fff; }

@media (min-width: 768px) {
  .filtros-contactos { grid-template-columns: minmax(0, 2fr) minmax(0, 1fr); }
  .contacto { grid-template-columns: minmax(0, 1fr) 180px 132px; }
  .contacto-numero { grid-column: 2; font-size: 0.9rem; }
  .contacto-acciones { grid-column: 3; grid-row: 1; }
}
</style>
