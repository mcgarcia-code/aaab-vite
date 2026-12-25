<template>
  <div class="container-fluid py-0 animate__animated animate__fadeIn">

    <div class="card shadow border-0 overflow-hidden mx-auto mb-4 w-100 radio-15">

      <div class="card-header bg-white py-3 d-flex flex-column flex-md-row justify-content-between align-items-md-center border-bottom gap-2">
        <p class="seccion-descripcion">Estado de tus solicitudes · Total: {{ pedidosFiltradas.length }} {{ pedidosFiltradas.length === 1 ? 'pedido' : 'pedidos' }}</p>

        <div class="header-actions d-flex flex-wrap gap-2 align-items-center justify-content-center mt-2 mt-md-0">
          <BotonHerramienta tipo="actualizar" :cargando="cargando" @click="obtenerPedidos" />

          <BotonHerramienta tipo="nuevo" texto="Nuevo pedido" icono="bi-cart-plus" @click="$router.push('/panel-arbitro/indumentaria/nuevo')" />
        </div>
      </div>

      <div class="card-body bg-white p-3 p-md-4">

        <div class="mb-4">
          <div class="input-group shadow-sm rounded-pill overflow-hidden border border-secondary-subtle">
            <span class="input-group-text bg-light border-0 text-muted ps-4"><i class="bi bi-search"></i></span>
            <input aria-label="Buscar por prenda o estado"
              v-model="busqueda"
              type="text"
              class="form-control border-0 py-2 py-md-3 bg-light shadow-none input-filtro-custom"
              placeholder="Buscar por prenda o estado..."
            >
          </div>
        </div>

        <EstadoCargando v-if="cargando" texto="Cargando tus pedidos" />

        <EstadoVacio v-else-if="pedidosPaginados.length === 0" :error="errorCarga" @reintentar="obtenerPedidos" icono="bi-bag"
                     titulo="Sin resultados" mensaje="No se encontraron pedidos." />

        <!-- Un renglón por compra, con las prendas que se pidieron juntas -->
        <ul v-else class="list-unstyled d-flex flex-column gap-2 mb-0">
          <li v-for="c in pedidosPaginados" :key="c.id" class="border rounded-3 p-3 bg-white">
            <div class="d-flex justify-content-between align-items-start gap-2 mb-2">
              <div>
                <div class="fw-bold">Pedido #{{ c.id }}</div>
                <div class="small text-muted">{{ c.fecha || 'Sin fecha' }}</div>
              </div>
              <div v-if="c.activas.length" class="text-end">
                <div class="fw-bold">{{ pesos(c.total) }}</div>
                <span class="estado-pill" :class="c.debe > 0 ? 'estado-ambar' : 'estado-verde'">{{ c.debe > 0 ? (c.debe < c.total ? `Falta pagar ${pesos(c.debe)}` : 'Falta pagar') : 'Pagado' }}</span>
              </div>
            </div>
            <ul class="list-unstyled mb-0">
              <li v-for="p in c.prendas" :key="p.id" class="prenda py-2">
                <div class="d-flex justify-content-between align-items-center gap-2">
                  <div class="small text-break"><strong>{{ p.unidades }}x {{ p.nombre }}</strong> ({{ p.talle || '-' }}) · {{ pesos(p.total) }}</div>
                  <div class="d-flex flex-wrap justify-content-end align-items-center gap-2 flex-shrink-0">
                    <span class="estado-pill" :class="estadoPedido(p.estado).clase">{{ estadoPedido(p.estado).etiqueta }}</span>
                    <button v-if="['creado', 'en proceso'].includes(p.estado)" type="button" class="btn btn-sm btn-outline-danger rounded-pill fw-bold px-3" :aria-label="`Cancelar ${p.nombre}`" @click="abrirModalCancelar(p)">Cancelar</button>
                  </div>
                </div>
                <div v-if="p.estado === 'rechazado' && p.motivo_rechazo" class="small text-muted text-break"><strong>Motivo del rechazo:</strong> {{ p.motivo_rechazo }}</div>
              </li>
            </ul>
          </li>
        </ul>

        <!-- Paginación -->
        <BarraPaginacion v-model="paginaActual" :total="totalPaginas" class="mt-4" />

      </div>
    </div>

  </div>
</template>


<script setup>
import EstadoCargando from '@/components/comunes/EstadoCargando.vue'
import BotonHerramienta from '@/components/comunes/BotonHerramienta.vue'
import EstadoVacio from '@/components/comunes/EstadoVacio.vue'
import { ref, computed, onMounted, watch, inject } from 'vue'
import { agruparCompras, estadoPedido, pesos } from '@/utils/indumentaria'
import { normalizarTexto } from '@/utils/texto'
import BarraPaginacion from '@/components/comunes/BarraPaginacion.vue'
import { usePaginacion } from '@/composables/usePaginacion'
import { api } from '@/api/api'
import { useHead } from '@unhead/vue'

useHead({
  title: 'Mis Pedidos | AAAB',
  meta: [
    { name: 'description', content: 'Seguimiento de tus solicitudes de indumentaria.' },
    { property: 'og:title', content: 'Mis Pedidos | AAAB' },
    { property: 'og:image', content: 'https://arbitroshandball.com.ar/logo.png' },
    { property: 'og:type', content: 'website' }
  ],
})

const notificar = inject('notificar')
const toast = inject('toast')

const pedidos = ref([])
const busqueda = ref('')
const cargando = ref(false)

const paginaActual = ref(1)
const registrosPorPagina = 10


const pedidosFiltradas = computed(() => {
  const buscado = normalizarTexto(busqueda.value)
  return pedidos.value.filter(c => c._buscar.includes(buscado) || c.prendas.some(p => normalizarTexto(estadoPedido(p.estado).etiqueta).includes(buscado)))
})

const { totalPaginas, paginados: pedidosPaginados } = usePaginacion(pedidosFiltradas, registrosPorPagina, paginaActual)


watch(busqueda, () => { paginaActual.value = 1 })

const errorCarga = ref(false)
const obtenerPedidos = async () => {
  cargando.value = true
  errorCarga.value = false
  const res = await api.get({ entity: 'indumentaria', action: 'obtenerPedidosArbitro' })
  if (res.ok) pedidos.value = agruparCompras(res.payload || [])
  else errorCarga.value = true
  cargando.value = false
}

// Acciones del modal usando la alerta global
const abrirModalCancelar = (prenda) => {
  notificar({
    titulo: 'Cancelar Pedido',
    mensaje: `¿Querés cancelar ${prenda.nombre} (${prenda.talle || '-'}) del pedido? No se puede deshacer.`,
    tipo: 'danger',
    alConfirmar: async () => {
      cargando.value = true
      try {
        const res = await api.post({
          entity: 'indumentaria',
          action: 'actualizarPedido',
          payload: { id: prenda.id, estado: 'cancelado' }
        })

        if (res.ok) {
          toast({ titulo: 'Pedido cancelado', mensaje: 'El pedido ha sido cancelado con éxito.', tipo: 'success' })
          await obtenerPedidos()
        } else {
          toast({ titulo: 'Error', mensaje: res.message || 'No se pudo cancelar el pedido.', tipo: 'danger' })
        }
      } catch {
        toast({ titulo: 'Error de Red', mensaje: 'Ocurrió un problema al conectar con el servidor.', tipo: 'danger' })
      } finally {
        cargando.value = false
      }
    }
  })
}

onMounted(obtenerPedidos)
</script>

<style scoped>

.input-filtro-custom {
  font-size: 1rem !important;
  height: auto !important;
}
.input-filtro-custom:focus {
  outline: none;
}

.prenda { border-top: 1px solid var(--o-borde, #e2e8f0); }
</style>
