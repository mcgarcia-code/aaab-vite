<template>
  <div class="full-screen-wrapper px-3 px-md-4">
    <div class="admin-panel animate__animated animate__fadeIn">
      <div class="card shadow border-0 w-100 mx-auto bg-white mb-4 radio-12 overflow-hidden">

        <div class="card-header bg-white py-3 d-flex flex-column flex-md-row justify-content-between align-items-md-center border-bottom gap-3">
          <p class="seccion-descripcion">Partidos publicados con alguien de tu grupo · Total: {{ partidos.length }} {{ partidos.length === 1 ? 'partido' : 'partidos' }}</p>
          <div class="d-flex flex-wrap gap-2 align-items-center justify-content-center mt-2 mt-md-0">
            <BotonHerramienta tipo="limpiar" :disabled="!hayFiltros" @click="limpiarFiltros" />
            <BotonHerramienta tipo="actualizar" :cargando="cargando" @click="cargar" />
          </div>
        </div>

        <div class="card-body p-2 p-md-3 bg-light">
          <div class="d-flex justify-content-between align-items-center gap-2 mb-3">
            <button type="button" class="btn btn-outline-secondary btn-sm shadow-sm" :disabled="cargando" @click="cambiarSemana(1)">
              <i class="bi bi-chevron-left"></i> <span class="fw-bold small">Semana anterior</span>
            </button>
            <span class="text-muted small fw-bold text-center">{{ labelSemana }}</span>
            <button type="button" class="btn btn-outline-secondary btn-sm shadow-sm" :disabled="cargando || (semanaAtras <= 0 && !hayPosteriores)" @click="cambiarSemana(-1)">
              <span class="fw-bold small">Semana siguiente</span> <i class="bi bi-chevron-right"></i>
            </button>
          </div>

          <EstadoCargando v-if="cargando" texto="Cargando designaciones" />
          <EstadoError v-else-if="errorCarga" @reintentar="cargar" />
          <EstadoVacio v-else-if="!grupos.length" icono="bi-people" titulo="No tenés grupos asignados" mensaje="Pedile a Secretaría que te asigne el grupo que coordinás." />
          <EstadoVacio v-else-if="!partidos.length" icono="bi-calendar-x" titulo="No hay partidos de tu grupo en esta semana" mensaje="Aparecen cuando se publican las designaciones." />

          <template v-else>
            <div class="barra-filtros mb-3">
              <input v-model="filtros.busqueda" type="search" class="form-control campo-filtro shadow-none" placeholder="Buscar cancha, equipo o persona" aria-label="Buscar cancha, equipo o persona">
              <select v-if="grupos.length > 1" v-model="filtros.grupo" class="form-select campo-filtro shadow-none" aria-label="Filtrar por grupo" @change="filtros.persona = ''">
                <option value="">Todos mis grupos</option>
                <option v-for="g in grupos" :key="g.id" :value="g.id">{{ nombreGrupo(g) }}</option>
              </select>
              <select v-model="filtros.persona" class="form-select campo-filtro shadow-none" aria-label="Filtrar por árbitro">
                <option value="">Todos los árbitros del grupo</option>
                <option v-for="a in personas" :key="a.id" :value="a.id">{{ a.nombre }} ({{ a.cantidad }})</option>
              </select>
              <select v-model="filtros.confirmacion" class="form-select campo-filtro shadow-none" aria-label="Filtrar por confirmación">
                <option value="">Confirmados y sin confirmar</option>
                <option value="sin_confirmar">Falta confirmar</option>
                <option value="confirmado">Confirmaron todos</option>
              </select>
            </div>

            <div class="small text-muted d-flex flex-wrap align-items-center gap-3 mb-3">
              <span><span class="muestra-grupo"></span> de tu grupo</span>
              <span><i class="bi bi-check-circle-fill text-success"></i> confirmó</span>
              <span><i class="bi bi-eye-fill text-info"></i> la vio</span>
              <span><i class="bi bi-hourglass-split text-warning"></i> no la vio</span>
            </div>

            <EstadoVacio v-if="!filtrados.length" icono="bi-search" titulo="No hay partidos con esos filtros" />
            <template v-else>
              <PestanasSeccion v-model="dia" :pestanas="dias" class="mb-3" />

              <section v-for="c in canchas" :key="c.nombre" class="mb-3 border rounded shadow-sm bg-white overflow-hidden">
                <div class="encabezado-cancha d-flex align-items-center gap-2 px-3 py-2">
                  <i class="bi bi-geo-alt"></i>
                  <span class="fw-bold text-uppercase">{{ c.nombre }}</span>
                  <a v-if="c.linkMapa" :href="c.linkMapa" target="_blank" rel="noopener noreferrer" class="link-mapa" title="Ver ubicación en Google Maps">Mapa</a>
                  <span class="badge bg-white text-dark rounded-pill ms-auto">{{ c.partidos.length }}</span>
                </div>

                <!-- Escritorio -->
                <div class="d-none d-md-block table-responsive">
                  <table class="table align-middle mb-0 tabla-grupo">
                    <thead class="table-light">
                      <tr>
                        <th class="col-hora">Hora</th>
                        <th>Categoría</th>
                        <th>Partido</th>
                        <th>Árbitro 1</th>
                        <th>Árbitro 2</th>
                        <th>Observador</th>
                        <th>Del. técnico</th>
                        <th>Mesa</th>
                      </tr>
                    </thead>
                    <tbody>
                      <tr v-for="p in c.partidos" :key="p.id" :class="{ suspendido: Number(p.suspendido) }">
                        <td class="fw-bold">{{ p.horario || '—' }}</td>
                        <td>{{ p.categoria_division || '—' }}</td>
                        <td>
                          <span class="equipos">{{ p.local || '—' }} <span class="text-muted">vs.</span> {{ p.visitante || '—' }}</span>
                          <span v-if="Number(p.suspendido)" class="badge text-bg-danger ms-1">Suspendido</span>
                        </td>
                        <td><PersonaDesignada :partido="p" :lugar="1" /></td>
                        <td><PersonaDesignada :partido="p" :lugar="2" /></td>
                        <td><PersonaDesignada :partido="p" lugar="observador" /></td>
                        <td>
                          <PersonaDesignada :partido="p" lugar="delegado" />
                          <PersonaDesignada v-if="p.delegado_2" :partido="p" lugar="delegado_2" />
                        </td>
                        <td>
                          <PersonaDesignada v-if="p.planillero || !p.cronometrista" :partido="p" lugar="planillero" />
                          <PersonaDesignada v-if="p.cronometrista" :partido="p" lugar="cronometrista" />
                        </td>
                      </tr>
                    </tbody>
                  </table>
                </div>

                <!-- Celular -->
                <div class="d-md-none">
                  <div v-for="p in c.partidos" :key="'cel-' + p.id" class="p-3 border-top" :class="{ suspendido: Number(p.suspendido) }">
                    <div class="d-flex justify-content-between gap-2 mb-1">
                      <span class="fw-bold text-nowrap"><i class="bi bi-clock text-danger"></i> {{ p.horario || '—' }}</span>
                      <span class="small text-muted text-end">{{ p.categoria_division }}</span>
                    </div>
                    <div class="fw-bold mb-2">
                      <span class="equipos">{{ p.local || '—' }} <span class="text-muted">vs.</span> {{ p.visitante || '—' }}</span>
                      <span v-if="Number(p.suspendido)" class="badge text-bg-danger ms-1">Suspendido</span>
                    </div>
                    <div v-for="x in personasDe(p)" :key="x.lugar" class="d-flex align-items-baseline gap-2 small mb-1">
                      <span class="text-muted funcion">{{ x.funcion }}</span>
                      <PersonaDesignada :partido="p" :lugar="x.lugar" />
                    </div>
                  </div>
                </div>
              </section>
            </template>
          </template>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, reactive, computed, watch, onMounted } from 'vue'
import { useHead } from '@unhead/vue'
import { api } from '@/api/api'
import BotonHerramienta from '@/components/comunes/BotonHerramienta.vue'
import EstadoCargando from '@/components/comunes/EstadoCargando.vue'
import EstadoError from '@/components/comunes/EstadoError.vue'
import EstadoVacio from '@/components/comunes/EstadoVacio.vue'
import PestanasSeccion from '@/components/comunes/PestanasSeccion.vue'
import PersonaDesignada from '@/components/panel-arbitro/coordinadores/PersonaDesignada.vue'
import { personasDe, nombreGrupo, filtrarPartidos, resumenPersonas, pestanasDias, agruparPorCancha } from '@/utils/designacionesGrupo'

useHead({
  title: 'Designaciones de mi grupo | AAAB',
  meta: [{ name: 'description', content: 'Partidos donde están designados los árbitros del grupo que coordinás.' }]
})

// Solo lectura: el back manda los partidos publicados donde hay alguien de los grupos que coordina
const partidos = ref([])
const grupos = ref([])
const labelSemana = ref('')
const semanaAtras = ref(0)
const hayPosteriores = ref(false)
const cargando = ref(true)
const errorCarga = ref(false)

const cargar = async () => {
  cargando.value = true
  errorCarga.value = false
  try {
    const res = await api.get({
      entity: 'coordinadores',
      action: 'obtenerDesignacionesMisGrupos',
      payload: { semanaAtras: semanaAtras.value }
    })
    if (!res.ok || !res.payload) throw new Error(res.message || 'Sin respuesta')
    partidos.value = res.payload.designaciones
    grupos.value = res.payload.grupos
    labelSemana.value = res.payload.labelSemana
    hayPosteriores.value = res.payload.hayPosteriores
    // El árbitro elegido puede no tener partidos en la semana nueva
    if (!personas.value.some(a => a.id === filtros.persona)) filtros.persona = ''
  } catch (err) {
    console.error('Error al cargar las designaciones del grupo:', err)
    errorCarga.value = true
  } finally {
    cargando.value = false
  }
}

const cambiarSemana = (pasos) => {
  semanaAtras.value += pasos
  cargar()
}

/* ====================================================
   FILTROS
   ==================================================== */
const filtros = reactive({ busqueda: '', grupo: '', persona: '', confirmacion: '' })
const hayFiltros = computed(() => Object.values(filtros).some(Boolean))
const limpiarFiltros = () => Object.assign(filtros, { busqueda: '', grupo: '', persona: '', confirmacion: '' })

const personas = computed(() => resumenPersonas(partidos.value, filtros.grupo))
const filtrados = computed(() => filtrarPartidos(partidos.value, filtros))

/* ====================================================
   DÍAS Y CANCHAS
   ==================================================== */
const dia = ref('')
const dias = computed(() => pestanasDias(filtrados.value))
watch(dias, (nuevos) => {
  if (!nuevos.some(d => d.clave === dia.value)) dia.value = nuevos[0]?.clave || ''
})
const canchas = computed(() => agruparPorCancha(filtrados.value.filter(p => p.fecha === dia.value)))

onMounted(cargar)
</script>

<style scoped>
.encabezado-cancha {
  background: #1f2937;
  color: #fff;
  font-size: 0.85rem;
}

.link-mapa {
  font-size: 0.7rem;
  font-weight: 700;
  color: #fff;
  background: rgba(255, 255, 255, 0.15);
  border-radius: 4px;
  padding: 2px 8px;
  text-decoration: none;
}

.link-mapa:hover { background: rgba(255, 255, 255, 0.3); }

.tabla-grupo {
  font-size: 0.8rem;
  table-layout: fixed;
  min-width: 920px;
}

.tabla-grupo th {
  font-size: 0.7rem;
  text-transform: uppercase;
  color: var(--o-texto-suave, #6c757d);
}

.col-hora { width: 70px; }

.suspendido { background: var(--o-rojo-fondo, #fef2f2); }
.suspendido .equipos { text-decoration: line-through; }

.funcion {
  flex: 0 0 95px;
}

.muestra-grupo {
  display: inline-block;
  width: 14px;
  height: 14px;
  vertical-align: -2px;
  border-radius: 4px;
  border: 1px solid #60a5fa;
  background: var(--o-azul-fondo, #dbeafe);
}
</style>
