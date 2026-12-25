<template>
  <div class="full-screen-wrapper px-3 px-md-4">
    <div class="admin-panel animate__animated animate__fadeIn">
      <div class="card shadow border-0 w-100 mx-auto bg-white mb-4 radio-12 overflow-hidden">

        <div class="card-header bg-white py-3 d-flex justify-content-between align-items-center border-bottom gap-3">
          <p class="seccion-descripcion">Nueva resolución disciplinaria</p>
          <BotonHerramienta tipo="enlace" texto="Ver listado" icono="bi-list-ul" @click="$router.push('/panel-admin/tribunal/sanciones')" />
        </div>

        <div class="card-body p-3 bg-white">
          <div class="row g-3">

            <div class="col-12 col-lg-7">
              <form class="caja" novalidate @submit.prevent="guardar">
                <div class="mb-3">
                  <label for="sancion-arbitro" class="fw-bold text-dark small mb-1">Árbitro *</label>
                  <SelectBuscador id="sancion-arbitro" v-model="form.id_arbitro" :opciones="opciones" :cargando="cargandoArbitros" :deshabilitado="guardando" placeholder="Elegí a la persona" placeholder-busqueda="Buscar por nombre o grupo" />
                </div>
                <div class="mb-3">
                  <label for="sancion-articulo" class="fw-bold text-dark small mb-1">Artículo del reglamento *</label>
                  <input id="sancion-articulo" v-model="form.articulo" type="text" maxlength="100" placeholder="Ej: 42 inc. B" class="form-control shadow-none border-secondary-subtle" :disabled="guardando">
                </div>
                <div class="mb-3">
                  <label for="sancion-motivo" class="fw-bold text-dark small mb-1">Motivo *</label>
                  <textarea id="sancion-motivo" v-model="form.motivo" rows="5" class="form-control shadow-none border-secondary-subtle" placeholder="Qué pasó y por qué se inicia el proceso" :disabled="guardando"></textarea>
                </div>
                <p class="small text-muted"><i class="bi bi-envelope me-1" aria-hidden="true"></i>Queda en proceso y se le avisa al árbitro para que mande su descargo. En el sitio web se publica recién cuando la resolvés.</p>
                <button type="submit" class="btn btn-danger w-100 fw-bold rounded-pill py-2" :disabled="guardando">
                  <span v-if="guardando" class="spinner-border spinner-border-sm me-2"></span>{{ guardando ? 'REGISTRANDO...' : 'REGISTRAR SANCIÓN' }}
                </button>
              </form>
            </div>

            <div class="col-12 col-lg-5">
              <section class="caja">
                <h6 class="fw-bold mb-3">{{ elegido ? `Antecedentes de ${elegido.etiqueta}` : 'Últimas sanciones cargadas' }}</h6>
                <EstadoCargando v-if="cargandoSanciones" texto="Cargando" />
                <EstadoError v-else-if="errorSanciones" @reintentar="cargarSanciones" />
                <AntecedentesSanciones v-else-if="elegido" :sanciones="antecedentes" />
                <p v-else-if="!sanciones.length" class="small text-muted mb-0">Todavía no hay sanciones cargadas.</p>
                <ul v-else class="list-unstyled mb-0">
                  <li v-for="s in sanciones.slice(0, 5)" :key="s.id" class="ultima">
                    <div class="text-break">
                      <div class="fw-semibold">{{ s.arbitro }}</div>
                      <div class="small text-muted">Art. {{ s.articulo }} · {{ s.sancion }}</div>
                    </div>
                    <span class="estado-pill flex-shrink-0" :class="estadoSancion(s).clase">{{ estadoSancion(s).texto }}</span>
                  </li>
                </ul>
              </section>
            </div>

          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { computed, inject, onMounted, ref } from 'vue'
import { useHead } from '@unhead/vue'
import { api, listaDe } from '@/api/api'
import BotonHerramienta from '@/components/comunes/BotonHerramienta.vue'
import EstadoCargando from '@/components/comunes/EstadoCargando.vue'
import EstadoError from '@/components/comunes/EstadoError.vue'
import SelectBuscador from '@/components/comunes/SelectBuscador.vue'
import AntecedentesSanciones from '@/components/panel-admin/etica/AntecedentesSanciones.vue'
import { nombreGrupo } from '@/utils/legajos'
import { estadoSancion } from '@/utils/sanciones'

useHead({ title: 'Cargar Sanción | AAAB' })
const toast = inject('toast')

const formVacio = () => ({ id_arbitro: '', articulo: '', motivo: '' })
const form = ref(formVacio())
const guardando = ref(false)

const opciones = ref([])
const cargandoArbitros = ref(false)
const cargarArbitros = async () => {
  cargandoArbitros.value = true
  const res = await api.get({ entity: 'arbitros', action: 'getArbitros' }).catch(() => null)
  opciones.value = listaDe(res)
    .map(a => ({ valor: a.id, etiqueta: `${a.apellido}, ${a.nombre}`, detalle: [nombreGrupo(a) && `Grupo ${nombreGrupo(a)}`, a.es_activo != 1 && 'Inactivo'].filter(Boolean).join(' · ') }))
    .sort((a, b) => a.etiqueta.localeCompare(b.etiqueta, 'es'))
  cargandoArbitros.value = false
  if (!res?.ok) toast({ titulo: 'Error', mensaje: 'No se pudo cargar la lista de árbitros. Recargá la página.', tipo: 'danger' })
}

// Vienen de la más nueva a la más vieja
const sanciones = ref([])
const cargandoSanciones = ref(false)
const errorSanciones = ref(false)
const cargarSanciones = async () => {
  cargandoSanciones.value = true
  const res = await api.get({ entity: 'sanciones', action: 'obtenerSancionesPanel' }).catch(() => null)
  errorSanciones.value = !res?.ok
  sanciones.value = listaDe(res)
  cargandoSanciones.value = false
}

const elegido = computed(() => opciones.value.find(o => o.valor == form.value.id_arbitro) || null)
const antecedentes = computed(() => sanciones.value.filter(s => s.id_arbitro == form.value.id_arbitro))

const guardar = async () => {
  if (!form.value.id_arbitro || !form.value.articulo.trim() || !form.value.motivo.trim()) {
    toast({ titulo: 'Faltan datos', mensaje: 'Completá el árbitro, el artículo y el motivo.', tipo: 'warning' })
    return
  }
  guardando.value = true
  const res = await api.post({ entity: 'sanciones', action: 'crearSancion', payload: form.value }).catch(() => null)
  guardando.value = false
  if (!res?.ok) {
    toast({ titulo: 'No se pudo registrar', mensaje: res?.message || 'Revisá tu conexión e intentá de nuevo.', tipo: 'danger' })
    return
  }
  toast({ titulo: 'Proceso iniciado', mensaje: 'La sanción se registró y se notificó al árbitro.', tipo: 'success' })
  form.value = formVacio()
  cargarSanciones()
}

onMounted(() => {
  cargarArbitros()
  cargarSanciones()
})
</script>

<style scoped>
.caja { height: 100%; padding: 1rem; border: 1px solid var(--o-borde, #e2e8f0); border-radius: 12px; }
.ultima { display: flex; align-items: flex-start; justify-content: space-between; gap: 0.75rem; padding: 0.65rem 0; border-bottom: 1px solid var(--o-borde, #e2e8f0); }
.ultima:last-child { padding-bottom: 0; border-bottom: 0; }
</style>
