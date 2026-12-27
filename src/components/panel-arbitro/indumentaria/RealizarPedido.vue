<template>
  <!-- Usamos px-3 y px-md-4 para el padding lateral responsivo -->
  <div class="full-screen-wrapper px-3 px-md-4">
    <div class="admin-panel animate__animated animate__fadeIn">

      <div class="card shadow border-0 overflow-hidden mx-auto mb-4 w-100 radio-15">

        <div class="card-header bg-white py-3 d-flex flex-column flex-md-row justify-content-between align-items-md-center border-bottom gap-3">
          <p class="seccion-descripcion">Armá tu pedido de temporada</p>

          <div class="d-flex flex-wrap gap-2 align-items-center justify-content-center mt-2 mt-md-0">
            <BotonHerramienta tipo="enlace" texto="Pedidos" icono="bi-clock-history" @click="$router.push('/panel-arbitro/indumentaria/mis-pedidos')" />

            <BotonHerramienta tipo="nuevo" texto="Ver carrito" icono="bi-cart" :cantidad="totalArticulosCarrito" @click="mostrarCarrito = true" />
          </div>
        </div>

        <div class="card-body bg-white p-3 p-md-4">

          <div class="mb-4">
            <div class="barra-filtros">
              <input v-model="busqueda" type="search" class="form-control campo-filtro shadow-none" placeholder="Buscar prenda o modelo" aria-label="Buscar prenda o modelo">
            </div>
          </div>

          <div class="row g-3">
            <div v-for="(prenda, key) in stockPaginado" :key="key" class="col-12 col-md-4 col-lg-3 text-center">
              <div class="card h-100 shadow-sm bg-light hover-card overflow-hidden radio-12" style="border: 1px solid var(--o-borde, #e2e8f0);">

                <!-- Usamos clamp() para que la altura vaya de 150px a 180px fluidamente -->
                <div class="bg-white position-relative contenedor-imagen-superior" style="height: clamp(150px, 30vw, 180px);">
                  <div
                    class="d-flex align-items-center justify-content-center h-100 cursor-zoom"
                    @click="abrirZoom(obtenerImagenActual(prenda))"
                  >
                    <img loading="lazy" decoding="async"
                      :src="obtenerImagenActual(prenda)"
                      class="img-fluid foto-prenda animate__animated animate__fadeIn animate__faster"
                      alt="Indumentaria"
                    >
                    <div class="zoom-icon-overlay">
                      <i class="bi bi-search texto-16px"></i>
                    </div>
                  </div>

                  <template v-if="obtenerTotalImagenes(prenda) > 1">
                    <button type="button" aria-label="Foto anterior" title="Foto anterior" @click.stop="cambiarFoto(prenda, -1)" class="btn-nav-foto start-0 ms-1">
                      <i class="bi bi-chevron-left"></i>
                    </button>
                    <button type="button" aria-label="Foto siguiente" title="Foto siguiente" @click.stop="cambiarFoto(prenda, 1)" class="btn-nav-foto end-0 me-1">
                      <i class="bi bi-chevron-right"></i>
                    </button>
                    <div class="indicador-fotos">
                      {{ (prenda.fotoActualIndex || 0) + 1 }} / {{ obtenerTotalImagenes(prenda) }}
                    </div>
                  </template>
                </div>

                <div class="card-body p-3 d-flex flex-column flex-grow-1">
                  <h6 class="fw-bold text-dark mb-1 text-uppercase texto-085 lh-12">{{ prenda.descripcion }}</h6>
                  <h5 class="fw-bold text-danger mb-2 mb-md-3">$ {{ prenda.precio_general }}</h5>

                  <div class="mt-auto">
                    <div class="row g-2 mb-2 text-start">
                      <div class="col-7">
                        <label class="fw-bold text-muted d-block mb-1 texto-07">Talle:</label>
                        <select aria-label="Talle" v-model="prenda.itemSeleccionado" @change="validarCantidad(prenda)" class="form-select form-select-sm rounded-pill shadow-sm border-secondary-subtle bg-white">
                          <option v-for="(t, k) in prenda.items" :key="k" :value="k">
                            {{ t.talle }}
                          </option>
                        </select>
                      </div>
                      <div class="col-5">
                        <label class="fw-bold text-muted d-block mb-1 texto-07">Cant:</label>

                        <div class="d-flex align-items-center rounded-pill shadow-sm border border-secondary-subtle bg-white overflow-hidden p-0" style="height: 31px;">
                          <button
                            type="button" aria-label="Restar uno"
                            class="btn btn-light border-0 text-muted p-0 d-flex align-items-center justify-content-center flex-shrink-0"
                            style="width: 28px; height: 100%; background: transparent;"
                            @click="prenda.cantidadSeleccionada > 1 ? (prenda.cantidadSeleccionada--, validarCantidad(prenda)) : null"
                          >
                            <i class="bi bi-dash-lg texto-16px"></i>
                          </button>

                          <input :aria-label="`Cantidad de ${prenda.descripcion}`"
                            type="number"
                            v-model.number="prenda.cantidadSeleccionada"
                            min="1"
                            :max="permitePedidoSinStock(prenda) ? 99 : obtenerStockMaximo(prenda)"
                            @input="validarCantidad(prenda)"
                            class="form-control border-0 text-center p-0 shadow-none bg-transparent hide-arrows fw-bold text-dark texto-085"
                           
                           style="min-width: 0;">

                          <button
                            type="button" aria-label="Sumar uno"
                            class="btn btn-light border-0 text-muted p-0 d-flex align-items-center justify-content-center flex-shrink-0"
                            style="width: 28px; height: 100%; background: transparent;"
                            @click="prenda.cantidadSeleccionada < (permitePedidoSinStock(prenda) ? 99 : obtenerStockMaximo(prenda)) ? (prenda.cantidadSeleccionada++, validarCantidad(prenda)) : null"
                          >
                            <i class="bi bi-plus-lg texto-16px"></i>
                          </button>
                        </div>
                      </div>

                      <div class="col-12 mt-1 text-center">
                        <span v-if="obtenerStockMaximo(prenda) > 0" class="estado-pill estado-verde">
                          Disp: {{ obtenerStockMaximo(prenda) }}
                        </span>
                        <span v-else-if="permitePedidoSinStock(prenda)" class="estado-pill estado-ambar">
                          A Pedido (Demora de fábrica)
                        </span>
                        <span v-else class="estado-pill estado-rojo">
                          Agotado Definitivamente
                        </span>
                      </div>
                    </div>

                    <button
                      @click="agregarAlCarrito(prenda)"
                      :disabled="obtenerStockMaximo(prenda) <= 0 && !permitePedidoSinStock(prenda)"
                      :class="['btn btn-sm w-100 rounded-pill fw-bold shadow-sm py-2 d-flex align-items-center justify-content-center gap-1 mt-2', (obtenerStockMaximo(prenda) <= 0 && permitePedidoSinStock(prenda)) ? 'btn-warning text-dark' : 'btn-danger text-white']"
                    >
                      <i :class="['bi', (obtenerStockMaximo(prenda) > 0 || permitePedidoSinStock(prenda)) ? 'bi-cart-plus' : 'bi-cart-x']" style="font-size: 16px;"></i>
                      {{ obtenerStockMaximo(prenda) > 0 ? 'Agregar' : (permitePedidoSinStock(prenda) ? 'Encargar' : 'Sin stock') }}
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>

          <div v-if="stockPaginado.length === 0" class="text-center p-5 bg-light rounded border mt-3" style="border-radius: 12px !important;">
            <i class="bi bi-box-seam text-muted" style="font-size: 48px;"></i>
            <p class="text-muted mt-2 mb-0 fw-bold">No se encontraron prendas.</p>
          </div>

          <BarraPaginacion v-model="paginaActual" :total="totalPaginas" :subir="false" class="mt-4" />

        </div>
      </div>

      <!-- Alerta Info -->
      <div class="alert alert-secondary mt-4 border-0 shadow-sm mx-auto w-100 radio-12">
        <div class="d-flex align-items-center">
          <i class="bi bi-info-square-fill me-3 fs-3 text-secondary opacity-75"></i>
          <div class="small text-dark lh-sm">
            Por dudas o consultas enviar e-mail a <a href="mailto:tesoreria@arbitroshandball.com.ar" class="text-danger fw-bold text-decoration-none">tesoreria@arbitroshandball.com.ar</a>
          </div>
        </div>
      </div>

    </div>

<!-- ========================================== -->
    <!-- ZOOM DE IMAGEN -->
    <!-- ========================================== -->
    <Teleport to="body">
      <div v-if="imagenZoom" class="modal-zoom-overlay animate__animated animate__fadeIn cursor-pointer" @click="imagenZoom = null" style="z-index: 20000;">
        <button type="button" aria-label="Cerrar imagen" title="Cerrar imagen" class="btn-cerrar-zoom shadow" @click.stop="imagenZoom = null">
          <i class="bi bi-x-lg"></i>
        </button>
        <img :src="imagenZoom" class="img-zoom-full animate__animated animate__zoomIn" alt="Prenda ampliada" @click.stop style="cursor: default;">
      </div>
    </Teleport>

    <!-- ========================================== -->
    <!-- MODAL CARRITO -->
    <!-- ========================================== -->
    <ModalBase
      :show="mostrarCarrito"
      @close="mostrarCarrito = false"
      titulo="Tu Pedido"
      icono="shopping_cart_checkout"
      colorIcono="bg-danger text-white"
      maxWidth="450px"
    >
      <div v-if="carrito.length === 0" class="text-center py-5 text-muted bg-light rounded border">
        <i class="bi bi-cart-x fs-1 mb-2"></i>
        <p class="m-0">El carrito está vacío</p>
      </div>

      <div v-else class="contenedor-items-carrito px-1 text-start">
        <div v-for="(p, i) in carrito" :key="i" class="d-flex justify-content-between align-items-center border-bottom py-2">
          <div>
            <div class="fw-bold small text-dark">{{ p.descripcion }}</div>
            <div class="text-muted extra-small">Talle: <strong>{{ p.talle }}</strong> | Cant: <strong>{{ p.cantidadSolicitada }}</strong> | ${{ p.precio * p.cantidadSolicitada }}</div>
          </div>
          <button type="button" aria-label="Quitar del carrito" title="Quitar del carrito" @click="carrito.splice(i, 1)" class="btn btn-sm text-danger border-0 p-1">
            <i class="bi bi-trash texto-18px"></i>
          </button>
        </div>
        <div class="d-flex justify-content-between mt-3 fw-bold fs-5 text-danger bg-danger-subtle p-2 rounded">
          <span>TOTAL:</span><span>$ {{ totalCarrito }}</span>
        </div>
      </div>

      <template #footer>
        <button @click="mostrarCarrito = false" class="btn btn-light w-100 rounded-pill fw-bold border texto-08">Seguir mirando</button>
        <button v-if="carrito.length > 0" @click="confirmarPedido" class="btn btn-danger w-100 rounded-pill fw-bold shadow" style="font-size: 0.8rem;">Finalizar</button>
      </template>
    </ModalBase>

    <!-- ========================================== -->
    <!-- MODAL PAGO -->
    <!-- ========================================== -->
    <ModalBase
      :show="mostrarPago"
      @close="mostrarPago = false"
      titulo="Confirmar pedido"
      icono="account_balance_wallet"
      colorIcono="bg-danger text-white"
      maxWidth="450px"
    >
      <div class="small text-muted mb-4 text-start bg-light p-3 rounded border">
        <div class="d-flex justify-content-between border-bottom pb-2 mb-2">
          <span>Total del pedido:</span>
          <strong class="text-danger fs-6">$ {{ totalCarrito }}</strong>
        </div>
        <span v-if="cuenta">Podés transferirlo ahora o más adelante.</span>
        <span v-else>Tesorería te va a decir cómo pagarlo.</span>
      </div>

      <div v-if="cuenta" class="text-start">
        <DatosCuentaCobro :cuenta="cuenta" class="mb-3" />
        <span class="small fw-bold mb-1 d-block">¿Ya transferiste? Adjuntá el comprobante</span>
        <CampoArchivo v-model="comprobante" etiqueta="Adjuntar comprobante" />
        <div v-if="comprobante" class="mt-3">
          <label for="fechaTransferencia" class="small fw-bold mb-1">Fecha de la transferencia *</label>
          <input id="fechaTransferencia" v-model="fechaPago" type="date" :max="hoyISO()" class="form-control shadow-none">
        </div>
        <p class="small text-muted mt-3 mb-0">Si no lo tenés ahora, lo informás después desde «Pedidos».</p>
      </div>

      <template #footer>
        <button @click="mostrarPago = false" class="btn btn-light rounded-pill px-4 fw-bold flex-grow-1" style="background: var(--o-chip, #e2e8f0); border: 1px solid var(--o-borde, #e2e8f0);">Cancelar</button>
        <button @click="realizarPedidoFinal" class="btn btn-danger rounded-pill px-4 fw-bold shadow-sm flex-grow-1" :disabled="cargando">
          <span v-if="cargando" class="spinner-border spinner-border-sm me-1"></span>
          {{ cargando ? 'Procesando' : 'Confirmar' }}
        </button>
      </template>
    </ModalBase>

  </div>
</template>

<script setup>
import BotonHerramienta from '@/components/comunes/BotonHerramienta.vue'
import CampoArchivo from '@/components/comunes/CampoArchivo.vue'
import DatosCuentaCobro from '@/components/comunes/pagos/DatosCuentaCobro.vue'
import { hoyISO } from '@/utils/solicitudesInstitucionales'
import { ref, onMounted, onUnmounted, computed, watch, inject } from 'vue'
import { normalizarTexto } from '@/utils/texto'
import BarraPaginacion from '@/components/comunes/BarraPaginacion.vue'
import { api } from '@/api/api'
import { useHead } from '@unhead/vue'
import ModalBase from '@/components/ModalBase.vue'

useHead({
  title: 'Realizar Pedido | AAAB',
  meta: [
    { name: 'description', content: 'Realizá tu pedido de indumentaria para los torneos de la Asociación Argentina de Árbitros de Balonmano.' },
    { property: 'og:title', content: 'Realizar Pedido | AAAB' },
    { property: 'og:image', content: 'https://arbitroshandball.com.ar/logo.png' },
    { property: 'og:type', content: 'website' }
  ],
})

const toast = inject('toast')

const listaAgrupada = ref([])
const busqueda = ref('')
const carrito = ref([])
const mostrarCarrito = ref(false)
const mostrarPago = ref(false)
const cargando = ref(false)
const imagenZoom = ref(null)

const ordenTalles = { 'XXS': 1, 'XS': 2, 'S': 3, 'M': 4, 'L': 5, 'XL': 6, 'XXL': 7, '3XL': 8, '4XL': 9 }

const anchoPantalla = ref(window.innerWidth)
const actualizarAncho = () => { anchoPantalla.value = window.innerWidth }

const paginaActual = ref(1)
const registrosPorPagina = computed(() => anchoPantalla.value <= 768 ? 5 : 12)

const manejarEsc = (e) => {
  if (e.key === 'Escape' && imagenZoom.value) {
    imagenZoom.value = null
  }
}

const permitePedidoSinStock = (prenda) => {
  if (!prenda) return false
  return prenda.admite_encargo === true || prenda.admite_encargo === 1
}

const obtenerImagenActual = (prenda) => {
  const fotos = prenda.archivo_imagen ? prenda.archivo_imagen.split(",") : []
  const index = prenda.fotoActualIndex || 0
  const archivo = fotos[index]?.trim() || fotos[0]?.trim()

  if (archivo) {
    return prenda.folder_imagenes + encodeURIComponent(archivo)
  }
  return "https://placehold.co/400x400?text=Indumentaria"
}

const obtenerTotalImagenes = (prenda) => {
  return prenda.archivo_imagen && prenda.archivo_imagen.trim() !== ''
          ? prenda.archivo_imagen.split(",").length
          : 0
}

const cambiarFoto = (prenda, delta) => {
  const total = obtenerTotalImagenes(prenda)
  if (total <= 1) return
  let current = prenda.fotoActualIndex || 0
  current = (current + delta + total) % total
  prenda.fotoActualIndex = current
}

const obtenerStockMaximo = (prenda) => {
  const talleInfo = prenda.items[prenda.itemSeleccionado]
  return talleInfo ? talleInfo.cantidad : 0
}

const validarCantidad = (prenda) => {
  const max = obtenerStockMaximo(prenda)
  const permiteSinStock = permitePedidoSinStock(prenda)

  if (!permiteSinStock && prenda.cantidadSeleccionada > max) {
    prenda.cantidadSeleccionada = max
  }
  if (prenda.cantidadSeleccionada < 1) {
    prenda.cantidadSeleccionada = 1
  }
}

const abrirZoom = (url) => { imagenZoom.value = url }

const cargarStock = async () => {
  const respuesta = await api.get({
    entity: 'indumentaria',
    action: 'obtenerStock'
  })
  if (respuesta.ok) {
    listaAgrupada.value = (respuesta.payload || []).map(prenda => {
      prenda.items.sort((a, b) => (ordenTalles[a.talle] || 99) - (ordenTalles[b.talle] || 99))
      return {
        ...prenda,
        itemSeleccionado: 0,
        cantidadSeleccionada: 1,
        fotoActualIndex: 0
      }
    })
  }
}


const stockFiltrado = computed(() => {
  return listaAgrupada.value
    .filter(p => normalizarTexto(p.descripcion).includes(normalizarTexto(busqueda.value)))
    .sort((a, b) => a.descripcion.localeCompare(b.descripcion))
})

const totalPaginas = computed(() => Math.ceil(stockFiltrado.value.length / registrosPorPagina.value) || 1)
const stockPaginado = computed(() => {
  const inicio = (paginaActual.value - 1) * registrosPorPagina.value
  const stock = stockFiltrado.value.slice(inicio, inicio + registrosPorPagina.value)
  return stock
})


watch(paginaActual, () => {
  window.scrollTo({ top: 0, behavior: 'smooth' })
})

watch(busqueda, () => { paginaActual.value = 1 })
watch(totalPaginas, (nuevo) => {
  if (nuevo === 0) paginaActual.value = 1
  else if (paginaActual.value > nuevo) paginaActual.value = nuevo
})

const totalCarrito = computed(() => {
  return carrito.value.reduce((total, p) => total + (p.precio * p.cantidadSolicitada), 0)
})

const totalArticulosCarrito = computed(() => {
  return carrito.value.reduce((total, p) => total + p.cantidadSolicitada, 0)
})

const agregarAlCarrito = (prenda) => {
  const itemTalle = prenda.items[prenda.itemSeleccionado]
  const permiteSinStock = permitePedidoSinStock(prenda)
  const precio_general = prenda.precio_general
  if (!itemTalle) {
    toast({ titulo: 'Sin talles', mensaje: 'Esta prenda todavía no tiene talles cargados.', tipo: 'warning' })
    return
  }
  if (itemTalle.cantidad <= 0 && !permiteSinStock) {
    toast({ titulo: 'Agotado', mensaje: 'Lo sentimos, este modelo no admite encargos.', tipo: 'danger' })
    return
  }

  const itemExistente = carrito.value.find(p => p.id_item === prenda.id_item && p.id_talle === itemTalle.id)

  if (itemExistente) {
    // NUEVA VALIDACIÓN: Calculamos cuánto habría en total si lo agregamos
    const nuevaCantidadTotal = itemExistente.cantidadSolicitada + prenda.cantidadSeleccionada

    // Comparamos contra el stock real de la base
    if (!permiteSinStock && nuevaCantidadTotal > itemTalle.cantidad) {
      toast({
        titulo: 'Stock Insuficiente',
        mensaje: `Solo hay ${itemTalle.cantidad} en stock. Ya tenés ${itemExistente.cantidadSolicitada} en el carrito.`,
        tipo: 'warning'
      })
      return // Cortamos acá, no dejamos que se agregue
    }

    if (nuevaCantidadTotal > 99) {
      toast({ titulo: 'Cantidad máxima', mensaje: 'Podés pedir hasta 99 de cada prenda y talle.', tipo: 'warning' })
      return
    }

    // Si pasó la validación, actualizamos la cantidad
    itemExistente.cantidadSolicitada = nuevaCantidadTotal
  } else {
    // Validación de seguridad por si es la primera vez que lo agrega
    if (!permiteSinStock && prenda.cantidadSeleccionada > itemTalle.cantidad) {
       toast({
         titulo: 'Stock Insuficiente',
         mensaje: `Solo quedan ${itemTalle.cantidad} unidades en stock.`,
         tipo: 'warning'
       })
       return
    }

    carrito.value.push({
      id_item: prenda.id_item,
      id_talle: itemTalle.id,
      descripcion: prenda.descripcion,
      precio: precio_general,
      permiteSinStock: permiteSinStock,
      talle: itemTalle.talle,
      cantidadActual: itemTalle.cantidad,
      cantidadSolicitada: prenda.cantidadSeleccionada
    })
  }

  mostrarCarrito.value = true
}

const confirmarPedido = () => {
  mostrarCarrito.value = false
  comprobante.value = null
  fechaPago.value = hoyISO()
  mostrarPago.value = true
}

// El pago es opcional al pedir: si adjunta el comprobante, queda informado junto con el pedido
const cuenta = ref(null)
const comprobante = ref(null)
const fechaPago = ref('')
const cargarCuenta = async () => {
  const res = await api.get({ entity: 'pagos_informados_indumentaria', action: 'obtenerMisPagosPedidos' })
  cuenta.value = res.ok ? res.payload.cuenta : null
}
const informarPago = async (idCompra) => {
  const datos = new FormData()
  datos.append('payload', JSON.stringify({ id_compra: idCompra, fecha: fechaPago.value }))
  datos.append('archivo', comprobante.value)
  return api.postFile({ entity: 'pagos_informados_indumentaria', action: 'informarPagoPedido', payload: datos })
}

const realizarPedidoFinal = async () => {
  if (comprobante.value && (!fechaPago.value || fechaPago.value > hoyISO())) {
    toast({ titulo: 'Revisá la fecha', mensaje: 'Indicá qué día hiciste la transferencia.', tipo: 'warning' })
    return
  }
  cargando.value = true
  try {
    const respuesta = await api.post({
      entity: 'indumentaria',
      action: 'crearPedidoMultiple',
      payload: { items: carrito.value, total: totalCarrito.value, conComprobante: !!comprobante.value }
    })

    if (respuesta.ok) {
      const pago = comprobante.value ? await informarPago(respuesta.payload.id_compra) : null
      if (pago && !pago.ok) toast({ titulo: 'Pedido recibido, pero falta el pago', mensaje: `${pago.message || 'No se pudo guardar el comprobante.'} Informalo desde «Pedidos».`, tipo: 'warning' })
      else toast({ titulo: '¡Pedido Recibido!', mensaje: pago ? 'Tu pago queda en revisión. Te avisamos cuando esté confirmado.' : 'Cuando lo pagues, informalo desde «Pedidos».', tipo: 'success' })
      carrito.value = []
      mostrarPago.value = false
      await cargarStock()
    } else {
      toast({ titulo: 'No se registró el pedido', mensaje: respuesta.message || 'No pudimos procesar tu pedido.', tipo: 'danger' })
      await cargarStock() // pudo cambiar el precio o el stock
    }
  } catch{
    toast({ titulo: 'Error de Red', mensaje: 'Error al conectar.', tipo: 'danger' })
  } finally {
    cargando.value = false
  }
}

onMounted(() => {
  window.addEventListener('resize', actualizarAncho)
  window.addEventListener('keydown', manejarEsc)
  cargarStock()
  cargarCuenta()
})

onUnmounted(() => {
  window.removeEventListener('resize', actualizarAncho)
  window.removeEventListener('keydown', manejarEsc)
})
</script>

<style scoped>
/* ====================================================
   1. LAYOUT BASE Y UTILIDADES
   ==================================================== */
.form-select-sm {
  font-size: 0.75rem;
  padding: 0.3rem 0.5rem;
}

/* ====================================================
   3. CARDS TIENDA (PRODUCTOS)
   ==================================================== */
.hover-card {
  transition: all 0.3s ease;
}

/* Efecto hover global (Los celulares lo ignoran automáticamente) */
.hover-card:hover {
  transform: translateY(-5px);
  box-shadow: 0 10px 20px rgba(0,0,0,0.15) !important;
  border-color: var(--o-borde, #cbd5e1) !important;
}

.contenedor-imagen-superior {
  overflow: hidden;
  border-radius: 12px 12px 0 0;
  z-index: 1;
}

.contenedor-imagen-superior:hover .zoom-icon-overlay {
  opacity: 1;
}

.foto-prenda {
  max-width: 150%;
  max-height: 130%;
  object-fit: contain;
  mix-blend-mode: multiply;
  pointer-events: none;
}

/* ====================================================
   4. CONTROLES DE FOTO Y ZOOM
   ==================================================== */
.cursor-zoom {
  cursor: zoom-in;
  width: 100%;
  height: 100%;
}

.zoom-icon-overlay {
  position: absolute;
  top: 10px;
  right: 10px;
  background: rgba(0,0,0,0.05);
  color: var(--o-texto-medio, #666);
  border-radius: 50%;
  width: 28px;
  height: 28px;
  display: flex;
  align-items: center;
  justify-content: center;
  opacity: 0;
  transition: opacity 0.3s;
  z-index: 2;
}

.btn-nav-foto {
  position: absolute;
  top: 50%;
  transform: translateY(-50%);
  background: rgba(255,255,255,0.8);
  border: none;
  border-radius: 50%;
  width: 32px;
  height: 32px;
  display: flex;
  align-items: center;
  justify-content: center;
  color: var(--o-rojo-texto, #dc2626);
  z-index: 10;
  box-shadow: 0 2px 4px rgba(0,0,0,0.1);
}

.indicador-fotos {
  position: absolute;
  bottom: 8px;
  left: 50%;
  transform: translateX(-50%);
  background: rgba(0,0,0,0.5);
  color: white;
  font-size: 0.65rem;
  padding: 2px 10px;
  border-radius: 12px;
  z-index: 5;
}

/* ====================================================
   5. INPUTS NUMÉRICOS PERSONALIZADOS
   ==================================================== */
.hide-arrows::-webkit-outer-spin-button,
.hide-arrows::-webkit-inner-spin-button {
  -webkit-appearance: none;
  margin: 0;
}

.hide-arrows {
  -moz-appearance: textfield;
  appearance: textfield;
}

/* ====================================================
   MODAL ZOOM Y CARRITO
   ==================================================== */
.contenedor-items-carrito {
  max-height: 250px;
  overflow-y: auto;
}

.modal-zoom-overlay {
  position: fixed;
  top: 0;
  left: 0;
  width: 100%;
  height: 100%;
  background: rgba(0,0,0,0.9);
  backdrop-filter: blur(8px);
  z-index: 11000;
  display: flex;
  align-items: center;
  justify-content: center;
}

.img-zoom-full {
  max-width: 95%;
  max-height: 85vh;
  border-radius: 12px;
}

.btn-cerrar-zoom {
  position: absolute;
  top: 20px;
  right: 20px;
  background: white;
  border: none;
  border-radius: 50%;
  width: 40px;
  height: 40px;
  font-size: 1.25rem;
  display: flex;
  align-items: center;
  justify-content: center;
  color: #dc2626;
  z-index: 11001;
}

</style>
