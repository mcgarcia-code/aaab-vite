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
          <div class="barra-filtros">
            <input v-model="busqueda" type="search" class="form-control campo-filtro shadow-none" placeholder="Buscar por prenda o estado" aria-label="Buscar por prenda o estado">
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
                <span v-if="c.enRevision" class="estado-pill estado-azul">Pago en revisión</span>
                <span v-else class="estado-pill" :class="c.debe > 0 ? 'estado-ambar' : 'estado-verde'">{{ c.debe > 0 ? (c.debe < c.total ? `Falta pagar ${pesos(c.debe)}` : 'Falta pagar') : 'Pagado' }}</span>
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
            <p v-if="c.informado?.estado === 'rechazado' && c.debe > 0" class="small text-danger text-break mt-2 mb-0"><strong>No se confirmó el pago que informaste:</strong> {{ c.informado.motivo }}</p>
            <div v-if="c.enRevision" class="d-flex flex-wrap justify-content-between align-items-center gap-2 mt-2">
              <span class="small text-muted">Informaste una transferencia del {{ fechaArg(c.informado.fecha) }}. Te avisamos cuando esté confirmada.</span>
              <div class="d-flex flex-wrap gap-2">
                <button type="button" class="btn btn-light btn-sm border rounded-pill fw-bold px-3" @click="visto = c.informado">Ver comprobante</button>
                <button type="button" class="btn btn-light btn-sm border rounded-pill text-danger fw-bold px-3" @click="cancelarAviso(c)">Cancelar aviso</button>
              </div>
            </div>
            <div v-else-if="c.debe > 0 && cuenta" class="text-end mt-2">
              <button type="button" class="btn btn-danger btn-sm rounded-pill fw-bold px-3" @click="aPagar = c"><i class="bi bi-bank me-1" aria-hidden="true"></i>Informar pago</button>
            </div>
          </li>
        </ul>

        <!-- Paginación -->
        <BarraPaginacion v-model="paginaActual" :total="totalPaginas" class="mt-4" />

      </div>
    </div>

    <ModalInformarPago v-if="cuenta" :show="!!aPagar" :cuenta="cuenta" :compra="aPagar" @close="aPagar = null" @informado="alInformar" />
    <VisorArchivo
      :show="!!visto"
      :id="visto?.id || 0"
      entity="pagos_informados_indumentaria"
      accion="verMiComprobantePedido"
      icono="bi-receipt"
      titulo="Tu comprobante"
      :nombre="`comprobante-pedido-${visto?.id_compra || ''}`"
      @close="visto = null"
    />
  </div>
</template>


<script setup>
import EstadoCargando from '@/components/comunes/EstadoCargando.vue'
import BotonHerramienta from '@/components/comunes/BotonHerramienta.vue'
import EstadoVacio from '@/components/comunes/EstadoVacio.vue'
import VisorArchivo from '@/components/comunes/VisorArchivo.vue'
import ModalInformarPago from '@/components/comunes/pagos/ModalInformarPago.vue'
import { fechaArg } from '@/utils/fechas'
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
  const [res, pagos] = await Promise.all([
    api.get({ entity: 'indumentaria', action: 'obtenerPedidosArbitro' }),
    api.get({ entity: 'pagos_informados_indumentaria', action: 'obtenerMisPagosPedidos' })
  ])
  if (res.ok) {
    cuenta.value = pagos.ok ? pagos.payload.cuenta : null
    pedidos.value = agruparCompras(res.payload || [], pagos.ok ? pagos.payload.informados : [])
  } else errorCarga.value = true
  cargando.value = false
}

// Pago por transferencia: lo informa con el comprobante y Tesorería lo confirma
const cuenta = ref(null) // sin cuenta cargada no se puede informar
const aPagar = ref(null)
const visto = ref(null)
const alInformar = () => {
  aPagar.value = null
  obtenerPedidos()
}
const cancelarAviso = (compra) => notificar({
  titulo: 'Cancelar el aviso de pago',
  mensaje: `El pedido #${compra.id} vuelve a figurar sin pagar. Hacelo solo si no transferiste o si lo cargaste mal.`,
  tipo: 'danger',
  textoConfirmar: 'Cancelar aviso',
  textoCancelar: 'Volver',
  alConfirmar: async () => {
    const res = await api.post({ entity: 'pagos_informados_indumentaria', action: 'cancelarPagoPedidoInformado', payload: { id: compra.informado.id } })
    if (!res.ok) toast({ titulo: 'No se canceló', mensaje: res.message || 'Probá de nuevo.', tipo: 'danger' })
    obtenerPedidos()
  }
})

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
.prenda { border-top: 1px solid var(--o-borde, #e2e8f0); }
</style>
