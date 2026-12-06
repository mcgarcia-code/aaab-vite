<template>
  <div class="full-screen-wrapper px-3 px-md-4">
    <div class="admin-panel animate__animated animate__fadeIn">

      <div class="card shadow border-0 w-100 mx-auto bg-white mb-4 radio-12 overflow-hidden">

        <div class="card-header bg-white py-3 d-flex flex-column flex-md-row justify-content-between align-items-md-center border-bottom gap-3">
          <p class="seccion-descripcion">Parejas que arman los coordinadores · {{ parejasFiltradas.length }} parejas</p>

          <div class="d-flex flex-wrap gap-2 align-items-center justify-content-center mt-2 mt-md-0">
            <BotonHerramienta tipo="actualizar" :cargando="cargando" @click="cargar" />
          </div>
        </div>

        <div class="card-body p-2 p-md-3 bg-white">
          <div class="input-group input-group-sm mb-3 buscador">
            <span class="input-group-text bg-white"><i class="bi bi-search text-muted"></i></span>
            <input
              id="buscar-pareja"
              v-model="busqueda"
              type="search"
              class="form-control shadow-none"
              placeholder="Buscar por árbitro o grupo..."
              aria-label="Buscar por árbitro o grupo"
            >
          </div>

          <EstadoCargando v-if="cargando" texto="Cargando parejas" />

          <EstadoVacio
            v-else-if="!parejasFiltradas.length"
            icono="bi-people"
            :titulo="busqueda ? 'No hay parejas con esa búsqueda' : 'Todavía no hay parejas armadas'"
            :mensaje="busqueda ? '' : 'Las arman los coordinadores desde Orden de mérito.'"
          />

          <template v-else>
            <!-- Celular -->
            <ul class="list-unstyled d-md-none d-flex flex-column gap-2 mb-0">
              <li v-for="p in parejasFiltradas" :key="p.id" class="border rounded-3 p-3">
                <div v-for="lado in [1, 2]" :key="lado" class="d-flex justify-content-between gap-2" :class="{ 'border-top border-dashed pt-2 mt-2': lado === 2 }">
                  <span class="fw-bold small text-break">{{ p['arbitro' + lado] }}</span>
                  <span class="badge rounded-pill text-bg-light border align-self-start text-nowrap">{{ p['grupo' + lado] || 'Sin grupo' }}</span>
                </div>
                <div v-if="p.grupo1 !== p.grupo2" class="small text-primary mt-2"><i class="bi bi-arrow-left-right me-1"></i>Pareja de dos grupos</div>
                <div class="small text-muted mt-2">Armada por {{ p.creado_por || '—' }} · {{ fechaArg(p.creado) }}</div>
              </li>
            </ul>

            <!-- Computadora -->
            <div class="d-none d-md-block table-responsive border rounded shadow-sm">
              <table class="table table-hover align-middle mb-0 texto-08">
                <thead class="table-light">
                  <tr>
                    <th class="text-uppercase text-muted">Árbitro</th>
                    <th class="text-uppercase text-muted">Grupo</th>
                    <th class="text-uppercase text-muted">Compañero</th>
                    <th class="text-uppercase text-muted">Grupo</th>
                    <th class="text-uppercase text-muted">Armada por</th>
                    <th class="text-uppercase text-muted">Fecha</th>
                  </tr>
                </thead>
                <tbody>
                  <tr v-for="p in parejasFiltradas" :key="p.id">
                    <td class="fw-bold">{{ p.arbitro1 }}</td>
                    <td>{{ p.grupo1 || '—' }}</td>
                    <td class="fw-bold">{{ p.arbitro2 }}</td>
                    <td>
                      {{ p.grupo2 || '—' }}
                      <span v-if="p.grupo1 !== p.grupo2" class="badge rounded-pill text-bg-primary ms-1" title="Los árbitros son de grupos distintos">Dos grupos</span>
                    </td>
                    <td>{{ p.creado_por || '—' }}</td>
                    <td>{{ fechaArg(p.creado) }}</td>
                  </tr>
                </tbody>
              </table>
            </div>
          </template>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, inject, onMounted } from 'vue'
import { useHead } from '@unhead/vue'
import { api } from '@/api/api'
import BotonHerramienta from '@/components/comunes/BotonHerramienta.vue'
import EstadoCargando from '@/components/comunes/EstadoCargando.vue'
import EstadoVacio from '@/components/comunes/EstadoVacio.vue'
import { fechaArg } from '@/utils/fechas'
import { normalizarTexto } from '@/utils/texto'

// Parejas arbitrales que arman los coordinadores. Solo lectura (admin, designaciones y secretaría).
useHead({
  title: 'Parejas arbitrales | AAAB',
  meta: [{ name: 'description', content: 'Parejas arbitrales armadas por los coordinadores.' }]
})

const toast = inject('toast')

const parejas = ref([])
const cargando = ref(false)
const busqueda = ref('')

const parejasFiltradas = computed(() => {
  const texto = normalizarTexto(busqueda.value)
  if (!texto) return parejas.value
  return parejas.value.filter(p => normalizarTexto(`${p.arbitro1} ${p.arbitro2} ${p.grupo1} ${p.grupo2}`).includes(texto))
})

const cargar = async () => {
  cargando.value = true
  try {
    const resultado = await api.get({ entity: 'orden_merito', action: 'obtenerParejasArbitrales', payload: {} })
    if (!resultado.ok) throw new Error(resultado.message || 'Error del servidor')
    parejas.value = resultado.payload || []
  } catch (err) {
    console.error('Error al cargar parejas:', err)
    toast({ titulo: 'Error', mensaje: 'No se pudieron cargar las parejas.', tipo: 'danger' })
  } finally {
    cargando.value = false
  }
}

onMounted(cargar)
</script>

<style scoped>
.texto-08 { font-size: 0.8rem; }
.buscador { max-width: 420px; }
.border-dashed { border-top-style: dashed !important; }
</style>
