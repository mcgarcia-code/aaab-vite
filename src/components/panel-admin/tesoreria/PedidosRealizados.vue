<template>
  <div class="full-screen-wrapper px-3 px-md-4">
    <div class="admin-panel animate__animated animate__fadeIn">

      <div class="card shadow border-0 w-100 mx-auto bg-white mb-4 radio-12 overflow-hidden">

        <div class="card-header bg-white py-3 d-flex flex-column flex-md-row justify-content-between align-items-md-center border-bottom gap-3">
          <p class="seccion-descripcion">Solicitudes y entregas · Total: {{ comprasFiltradas.length }} {{ comprasFiltradas.length === 1 ? 'pedido' : 'pedidos' }}<template v-if="deuda"> · Falta cobrar {{ pesos(deuda) }}</template></p>

          <div class="d-flex flex-wrap gap-2 align-items-center justify-content-center mt-2 mt-md-0">
            <BotonHerramienta tipo="limpiar" :disabled="!hayFiltros" @click="limpiarFiltros" />
            <BotonHerramienta tipo="actualizar" :cargando="cargando" @click="obtenerPedidos()" />
            <BotonHerramienta tipo="excel" @click="exportarExcel" />
          </div>
        </div>

        <div class="card-body p-3 bg-white">
          <EstadoCargando v-if="cargando" texto="Cargando pedidos" />

          <template v-else>
            <div class="barra-filtros mb-3">
              <input v-model="busqueda" type="search" class="form-control campo-filtro shadow-none" placeholder="Buscar por árbitro, prenda, talle o número" aria-label="Buscar por árbitro, prenda, talle o número">
              <select v-model="anio" class="form-select campo-filtro shadow-none" aria-label="Filtrar por año">
                <option value="">Todos los años</option>
                <option v-for="a in aniosDisponibles" :key="a" :value="a">{{ a }}</option>
              </select>
            </div>

            <PestanasSeccion v-model="pestana" :pestanas="pestanas" class="mb-3" />

            <EstadoVacio v-if="!paginados.length" :error="errorCarga" icono="bi-cart-x" titulo="No hay pedidos con esos filtros" @reintentar="obtenerPedidos()" />
            <ul v-else class="list-unstyled d-flex flex-column gap-2 mb-0">
              <CompraIndumentaria
                v-for="c in paginados" :key="c.id" :compra="c" :ocupado="procesando === c.id"
                @ver-arbitro="verArbitro" @gestionar="enGestion = $event" @pago="cambiarPago" @avanzar="avanzar" @devuelto="marcarDevuelto"
                @comprobante="visto = $event" @confirmar-pago="confirmarPago" @rechazar-pago="aRechazar = { ...$event.informado, persona: $event.arbitro }"
              />
            </ul>

            <BarraPaginacion v-model="paginaActual" :total="totalPaginas" class="mt-4 mb-3" />
          </template>
        </div>
      </div>
    </div>

    <GestionarCompra :compra="enGestion" :guardando="!!procesando" @close="enGestion = null" @guardar="guardarGestion" />
    <ModalMedioPago :pedido="enPago" :guardando="!!procesando" @close="enPago = null" @guardar="guardarPago" />
    <ModalRechazarPago :pago="aRechazar" entity="pagos_informados_indumentaria" accion="rechazarPagoPedido" @close="aRechazar = null" @rechazado="alRechazar" />
    <VisorArchivo
      :show="!!visto"
      :id="visto?.informado.id || 0"
      entity="pagos_informados_indumentaria"
      accion="verComprobantePedido"
      icono="bi-receipt"
      :titulo="`Comprobante de ${visto?.arbitro || ''}`"
      :nombre="`comprobante-pedido-${visto?.id || ''}`"
      @close="visto = null"
    />
  </div>
</template>

<script setup>
import { ref, computed, inject, onMounted, watch } from 'vue'
import { useRoute } from 'vue-router'
import { api } from '@/api/api'
import EstadoCargando from '@/components/comunes/EstadoCargando.vue'
import EstadoVacio from '@/components/comunes/EstadoVacio.vue'
import BotonHerramienta from '@/components/comunes/BotonHerramienta.vue'
import BarraPaginacion from '@/components/comunes/BarraPaginacion.vue'
import PestanasSeccion from '@/components/comunes/PestanasSeccion.vue'
import CompraIndumentaria from '@/components/panel-admin/tesoreria/CompraIndumentaria.vue'
import GestionarCompra from '@/components/panel-admin/tesoreria/GestionarCompra.vue'
import VisorArchivo from '@/components/comunes/VisorArchivo.vue'
import ModalRechazarPago from '@/components/comunes/pagos/ModalRechazarPago.vue'
import { useModulosAdmin } from '@/composables/useModulosAdmin'
import ModalMedioPago from '@/components/panel-admin/tesoreria/ModalMedioPago.vue'
import { usePaginacion } from '@/composables/usePaginacion'
import { anioActual, conAnioActual } from '@/utils/anios'
import { PESTANAS_PEDIDOS, agruparCompras, coincideCompra, estadoPedido, pesos, siguientePaso } from '@/utils/indumentaria'
import { cargarExcelJS } from '@/utils/librerias'
import { useHead } from '@unhead/vue'

useHead({
  title: 'Pedidos Realizados | AAAB',
  meta: [{ name: 'description', content: 'Administración de pedidos de indumentaria.' }],
})

const toast = inject('toast')
const notificar = inject('notificar')

const compras = ref([])
const cargando = ref(false)
const errorCarga = ref(false)
const busqueda = ref('')
const anio = ref(anioActual())
const pestana = ref('todos')
const paginaActual = ref(1)
const procesando = ref(0) // id de la compra que se está guardando
const enGestion = ref(null)
const enPago = ref(null) // { compra, prendas, monto, devolucion, informado }: falta la fecha y el medio
const visto = ref(null) // compra de la que se mira el comprobante
const aRechazar = ref(null)
const { cargarPendientes } = useModulosAdmin()

// recargar: vuelve a pedir la lista sin taparla con "Cargando"
const obtenerPedidos = async ({ recargar = false } = {}) => {
  if (!recargar) cargando.value = true
  const [res, pagos] = await Promise.all([
    api.get({ entity: 'indumentaria', action: 'obtenerPedidos' }),
    api.get({ entity: 'pagos_informados_indumentaria', action: 'obtenerPagosPedidos' })
  ])
  if (res.ok) compras.value = agruparCompras(res.payload || [], pagos.ok ? pagos.payload : [])
  errorCarga.value = !res.ok
  cargando.value = false
}

const aniosDisponibles = computed(() => conAnioActual(compras.value.map(c => c.anio)))
const coincidentes = computed(() => compras.value.filter(c => (!anio.value || c.anio === anio.value) && coincideCompra(c, busqueda.value)))
const pestanas = computed(() => PESTANAS_PEDIDOS.map(p => ({ clave: p.clave, etiqueta: p.etiqueta, cantidad: coincidentes.value.filter(p.cumple).length })))
const comprasFiltradas = computed(() => coincidentes.value.filter(PESTANAS_PEDIDOS.find(p => p.clave === pestana.value).cumple))
const deuda = computed(() => comprasFiltradas.value.reduce((t, c) => t + c.debe, 0))
const { totalPaginas, paginados } = usePaginacion(comprasFiltradas, 15, paginaActual)
watch([busqueda, anio, pestana], () => { paginaActual.value = 1 })

const hayFiltros = computed(() => !!busqueda.value.trim() || anio.value !== anioActual() || pestana.value !== 'todos')
const limpiarFiltros = () => {
  busqueda.value = ''
  anio.value = anioActual()
  pestana.value = 'todos'
}
const verArbitro = (nombre) => {
  busqueda.value = nombre
  anio.value = ''
  pestana.value = 'todos'
}

const guardar = async (compra, action, payload, titulo, entity = 'indumentaria') => {
  if (procesando.value) return false
  procesando.value = compra.id
  const res = await api.post({ entity, action, payload })
  if (res.ok) toast({ titulo, mensaje: `${compra.arbitro} · Pedido #${compra.id}`, tipo: 'success' })
  else toast({ titulo: 'No se guardó', mensaje: res.message || 'No se pudo actualizar el pedido.', tipo: 'danger' })
  await obtenerPedidos({ recargar: true })
  cargarPendientes()
  procesando.value = 0
  return res.ok
}

const idsDe = (prendas) => prendas.map(p => p.id)

const avanzar = (compra) => {
  const { estado, prendas } = siguientePaso(compra)
  const hacer = () => guardar(compra, 'actualizarPedido', { ids: idsDe(prendas), estado }, estado === 'aceptado' ? 'Pedido aceptado' : 'Pedido entregado')
  if (estado === 'entregado' && prendas.some(p => !p.pagado)) {
    notificar({
      titulo: 'Todavía no está pagado',
      mensaje: `${compra.arbitro} debe ${pesos(compra.debe)}. ¿Lo marcás como entregado igual?`,
      tipo: 'danger',
      textoConfirmar: 'ENTREGAR',
      alConfirmar: hacer
    })
    return
  }
  hacer()
}

const guardarGestion = async (cambios) => {
  const ok = await guardar(enGestion.value, 'actualizarPedido', cambios, `Estado: ${estadoPedido(cambios.estado).etiqueta}`)
  if (ok) enGestion.value = null
}

const cambiarPago = (compra) => {
  if (compra.debe > 0) {
    enPago.value = { compra, prendas: compra.activas.filter(p => !p.pagado), monto: compra.debe, devolucion: false }
    return
  }
  notificar({
    titulo: '¿Quitar el pago?',
    mensaje: `El pedido #${compra.id} de ${compra.arbitro} vuelve a figurar sin pagar.`,
    tipo: 'danger',
    textoConfirmar: 'QUITAR',
    alConfirmar: () => guardar(compra, 'marcarPagoPedido', { ids: idsDe(compra.activas), pagado: false }, 'Pago quitado')
  })
}
const marcarDevuelto = (compra) => {
  enPago.value = { compra, prendas: compra.prendas.filter(p => p.pagado && !compra.activas.includes(p)), monto: compra.devolver, devolucion: true }
}
// Lo que avisó el árbitro desde la web
const confirmarPago = (compra) => {
  enPago.value = { compra, prendas: [], monto: compra.informado.monto, devolucion: false, informado: compra.informado }
}
const alRechazar = async () => {
  aRechazar.value = null
  await obtenerPedidos({ recargar: true })
  cargarPendientes()
}
const guardarPago = async ({ medio, fecha }) => {
  const { compra, prendas, devolucion, informado } = enPago.value
  if (informado) {
    if (await guardar(compra, 'confirmarPagoPedido', { id: informado.id, fecha }, 'Pago confirmado', 'pagos_informados_indumentaria')) enPago.value = null
    return
  }
  const ok = await guardar(compra, 'marcarPagoPedido', { ids: idsDe(prendas), medio, fecha, ...(devolucion ? { devolucion } : { pagado: true }) }, devolucion ? 'Devolución registrada' : 'Pago registrado')
  if (ok) enPago.value = null
}

const exportarExcel = async () => {
  const prendas = comprasFiltradas.value.flatMap(c => c.prendas.map(p => ({ ...p, id_compra: c.id })))
  if (prendas.length === 0) {
    toast({ titulo: 'Tabla Vacía', mensaje: 'No hay datos para exportar.', tipo: 'warning' })
    return
  }

  // --- HOJA 1: RESUMEN PROVEEDOR (FABRICAR) ---
  // Lo entregado ya se fabricó
  const pedidosAProducir = prendas.filter(p =>
    !['rechazado', 'cancelado', 'entregado'].includes(p.estado) &&
    Number(p.cantidad_encargada) > 0
  )

  const mapaAgrupado = {}
  pedidosAProducir.forEach(p => {
    const key = `${p.nombre}_${p.talle}`
    if (!mapaAgrupado[key]) {
      mapaAgrupado[key] = {
        'Prenda / Modelo': p.nombre,
        'Talle': p.talle,
        'Cantidad a Fabricar': 0
      }
    }
    mapaAgrupado[key]['Cantidad a Fabricar'] += Number(p.cantidad_encargada)
  })

  const datosHoja1 = Object.values(mapaAgrupado)
    .sort((a, b) => a['Prenda / Modelo'].localeCompare(b['Prenda / Modelo']))

  // --- HOJA 2: DETALLE INDIVIDUAL A COBRAR ---
  const pedidosActivosDetalle = prendas.filter(p =>
    !['rechazado', 'cancelado'].includes(p.estado)
  )

  const datosHoja2 = pedidosActivosDetalle.map(p => {
    const nombreArbitro = `${p.apellido}, ${p.nombre}`
    const cantidadTotal = Number(p.cantidad) + Number(p.cantidad_encargada)
    const montoCalculado = cantidadTotal * p.precioUnitario

    return {
      'Árbitro': nombreArbitro,
      'Detalle del Pedido': `${cantidadTotal}x ${p.nombre} (Talle: ${p.talle})`,
      'Prendas Totales': cantidadTotal,
      'Monto Total a Cobrar': `$${montoCalculado}`,
      'Estado(s)': p.estado.toUpperCase(),
      'Pagado': p.pagado ? 'SÍ' : 'NO',
      'Nro(s) de Pedido': `#${p.id_compra}`,
      'Fecha de Registro': p.fecha_creacion || 'S/F'
    }
  })

  datosHoja2.sort((a, b) => a['Árbitro'].localeCompare(b['Árbitro']))

  // --- GENERACIÓN DEL ARCHIVO ---
  const wb = new (await cargarExcelJS()).Workbook()

  // Helper para cargar un array de objetos en una hoja
  const cargarHoja = (nombreHoja, datos) => {
    const ws = wb.addWorksheet(nombreHoja)
    const claves = Object.keys(datos[0] || {})
    ws.columns = claves.map(clave => ({ header: clave, key: clave, width: 22 }))
    datos.forEach(fila => ws.addRow(fila))
    if (claves.length) ws.getRow(1).font = { bold: true }
  }

  cargarHoja('Resumen Proveedor (Fabricar)', datosHoja1)
  cargarHoja('Detalle Individual a Cobrar', datosHoja2)

  // Descargar
  const buffer = await wb.xlsx.writeBuffer()
  const blob = new Blob([buffer], {
    type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
  })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = 'Reporte_Pedidos_AAAB.xlsx'
  link.click()
  URL.revokeObjectURL(url)
}

const route = useRoute()
onMounted(() => {
  // Desde el pendiente del Inicio: los nuevos de cualquier año (el contador cuenta todos los años)
  if (route.query.pendientes) {
    pestana.value = route.query.pendientes === 'pagos' ? 'verificar' : 'nuevos'
    anio.value = ''
  }
  obtenerPedidos()
})
</script>
