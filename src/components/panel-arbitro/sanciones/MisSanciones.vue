<template>
  <div class="container-fluid py-0 animate__animated animate__fadeIn">

    <div class="card shadow border-0 overflow-hidden mx-auto mb-4 w-100 radio-15">
      <!-- Header de la Tarjeta -->
      <div class="card-header bg-white py-3 d-flex flex-column flex-md-row justify-content-between align-items-md-center border-bottom gap-3">
        <p class="seccion-descripcion">Consultá tus sanciones · Total: {{ sancionesFiltradas.length }} {{ sancionesFiltradas.length === 1 ? 'sanción' : 'sanciones' }}</p>

        <div class="d-flex flex-wrap gap-2 align-items-center justify-content-center">
          <BotonHerramienta tipo="limpiar" :disabled="!hayFiltros" @click="limpiarFiltros" />
          <BotonHerramienta tipo="actualizar" :cargando="cargando" @click="obtenerSancionesLocales" />
        </div>
      </div>

      <div v-if="!cargando && !errorCarga" class="px-3 pt-3">
        <div class="barra-filtros mb-3">
          <input v-model="busqueda" type="search" class="form-control campo-filtro shadow-none" placeholder="Buscar por sanción, motivo, artículo o fecha" aria-label="Buscar por sanción, motivo, artículo o fecha">
        </div>
        <PestanasSeccion v-model="pestana" :pestanas="pestanas" />
      </div>

      <div class="card-body bg-white p-3">
        <EstadoCargando v-if="cargando" texto="Cargando tus sanciones" />
        <EstadoVacio v-else-if="sancionesFiltradas.length === 0" :error="errorCarga" @reintentar="obtenerSancionesLocales" icono="bi-patch-check"
                     :titulo="hayFiltros ? 'No hay sanciones con esos filtros' : 'No tenés sanciones'" />

        <div v-else>
          <ListaRegistros :filas="sancionesPaginadas" :columnas="COLUMNAS" vacio="">
            <template #sancion="{ fila: s }">
              <div class="fw-bold">{{ s.sancion }}</div>
              <div v-if="s.articulo" class="text-muted small">Art. {{ s.articulo }}</div>
            </template>
            <template #motivo="{ fila: s }">{{ s.motivo }}</template>
            <template #vigencia="{ fila: s }">
              <template v-if="s.desde_formateada">
                <div>Desde el {{ s.desde_formateada }}</div>
                <div v-if="s.es_indefinido == 1" class="fw-bold">Por tiempo indefinido</div>
                <div v-else-if="s.hasta_formateada" class="fw-bold">Hasta el {{ s.hasta_formateada }}</div>
              </template>
              <span v-else class="text-muted">Sin fechas todavía</span>
            </template>
            <template #estado="{ fila: s }"><span :class="obtenerClaseEstado(s.estado_dinamico)">{{ obtenerTextoEstado(s.estado_dinamico) }}</span></template>
            <template #acciones="{ fila: s }">
              <button v-if="s.estado_dinamico == 3" type="button" class="btn btn-danger btn-sm rounded-pill fw-bold px-3" @click="abrirDescargo(s)">{{ s.tiene_nuevos ? 'Mensaje nuevo' : 'Hacer descargo' }}</button>
              <button v-else type="button" class="btn btn-light btn-sm border rounded-pill fw-bold px-3" @click="abrirDescargo(s)">Historial</button>
              <button v-if="s.estado_dinamico == 1" type="button" class="btn btn-danger btn-sm rounded-pill fw-bold px-3" @click="abrirApelar(s)">Apelar</button>
            </template>
          </ListaRegistros>

          <!-- Paginación -->
          <BarraPaginacion v-model="paginaActual" :total="totalPaginas" class="py-4" />
        </div>
      </div>
    </div>

    <ModalBase
      :show="mostrarModalDescargo"
      :hay-cambios="!!nuevoMensaje.trim() || adjuntosDescargo > 0"
      mensaje-cambios="Escribiste un descargo o adjuntaste archivos que todavía no enviaste. Si salís se pierden."
      @close="mostrarModalDescargo = false; obtenerSancionesLocales()"
      icono="forum"
      maxWidth="600px"
    >
      <template #header>
        <div class="text-center">
          <div>Proceso de Descargo</div>
          <div class="text-muted small">Sanción Art. {{ sancionActiva?.articulo }}</div>
        </div>
      </template>

      <div class="chat-container bg-light border rounded p-3 mb-3 overflow-y-auto" style="height: 300px;">
        <EstadoCargando v-if="cargandoDescargos" texto="Cargando mensajes" />
        <EstadoError v-else-if="errorDescargos" @reintentar="cargarDescargos(sancionActiva.id)" />
        <div v-else-if="historialDescargos.length === 0" class="text-center text-muted mt-4">
          {{ sancionActiva?.estado_dinamico == 3 ? 'No hay mensajes aún. Enviá tu descargo inicial.' : 'No se registraron descargos durante el proceso.' }}
        </div>

        <div v-for="d in historialDescargos" :key="d.id" class="mb-3 d-flex flex-column" :class="d.emisor_tipo === 'arbitro' ? 'align-items-end' : 'align-items-start'">
          <div :class="d.emisor_tipo === 'arbitro' ? 'bg-secondary text-white' : 'bg-white border text-dark'" class="p-2 rounded shadow-sm" style="max-width: 85%;">
            <div class="small fw-bold mb-1">{{ d.emisor_tipo === 'arbitro' ? 'Yo' : 'Tribunal de Ética' }}</div>
            <div>{{ d.mensaje }}</div>

            <div v-if="d.archivos && d.archivos.length > 0" class="mt-2 border-top pt-2" :class="d.emisor_tipo === 'arbitro' ? 'border-light' : 'border-secondary'">
              <div v-for="arc in d.archivos" :key="arc.url_completa" class="small mb-1">
                <div v-if="arc.archivo_nombre.match(/\.(jpeg|jpg|gif|png)$/i)" class="mt-1">
                   <a :href="arc.url_completa" target="_blank" rel="noopener noreferrer" title="Ver imagen completa">
                     <img loading="lazy" decoding="async" :src="arc.url_completa" class="img-thumbnail cursor-pointer" :alt="arc.archivo_nombre" style="max-height: 80px; max-width: 100%; object-fit: cover;">
                   </a>
                </div>
                <div v-else>
                  <a :href="arc.url_completa" target="_blank" rel="noopener noreferrer" :class="d.emisor_tipo === 'arbitro' ? 'text-white text-decoration-underline' : 'text-danger'">
                    <i class="bi bi-paperclip"></i> {{ arc.archivo_nombre }}
                  </a>
                </div>
              </div>
            </div>
            <div class="text-end texto-07" style="opacity: 0.8; margin-top: 4px;">{{ d.fecha_formateada }}</div>
          </div>
        </div>
      </div>

      <template v-if="sancionActiva?.estado_dinamico == 3">
        <div class="row g-2">
          <div class="col-12">
            <textarea aria-label="Escribí tu descargo o respuesta aquí" v-model="nuevoMensaje" class="form-control" rows="3" placeholder="Escribí tu descargo o respuesta aquí"></textarea>
          </div>
          <div class="col-12">
            <input type="file" ref="fileInput" multiple @change="adjuntosDescargo = $event.target.files.length" class="form-control form-control-sm" accept=".pdf,.jpg,.jpeg,.png,.doc,.docx">
            <small class="text-muted">Podés adjuntar múltiples archivos.</small>
          </div>
        </div>
      </template>
      <template v-else>
        <div class="alert alert-secondary text-center small mb-0 border-0 shadow-sm rounded">
          <i class="bi bi-info-circle-fill me-1"></i> El proceso disciplinario se encuentra finalizado. El chat es de solo lectura.
        </div>
      </template>

      <template #footer>
        <div v-if="sancionActiva?.estado_dinamico == 3" class="w-100 d-flex justify-content-end gap-2">
          <button @click="enviarDescargo" class="btn btn-danger rounded-pill fw-bold" :disabled="enviandoDescargo || (!nuevoMensaje && !fileInput?.files?.length)">
            <span v-if="enviandoDescargo" class="spinner-border spinner-border-sm me-1"></span>
            Enviar descargo
          </button>
        </div>
        <div v-else class="w-100 d-flex justify-content-center">
           <button @click="mostrarModalDescargo = false; obtenerSancionesLocales()" class="btn btn-light border rounded-pill px-4 fw-bold shadow-sm">Cerrar</button>
        </div>
      </template>
    </ModalBase>

    <ModalBase
      :show="mostrarModalApelar"
      @close="mostrarModalApelar = false"
      icono="gavel"
      maxWidth="550px"
      colorIcono="bg-danger text-white"
    >
      <template #header>
        <div class="text-center">
          <div>Apelar a Comisión Directiva</div>
        </div>
      </template>

      <div class="text-center p-3">
        <div class="mb-4">
          <i class="bi bi-envelope text-danger" style="font-size: 50px;"></i>
        </div>
        <p class="fs-6 text-dark">
          Para apelar esta sanción ante la Comisión Directiva, debés enviar un e-mail formal detallando los motivos de tu apelación.
        </p>
        <div class="bg-light p-3 rounded border shadow-sm my-3">
          <span class="d-block small text-muted text-uppercase fw-bold mb-1">Enviar correo electrónico a:</span>
          <a href="mailto:secretaria@arbitroshandball.com.ar" class="fs-5 fw-bold text-danger text-decoration-none">
            secretaria@arbitroshandball.com.ar
          </a>
        </div>
        <p class="small text-muted m-0">No olvides incluir tu nombre completo y el número de sanción (ID #{{ sancionActiva?.id }}).</p>
      </div>

      <template #footer>
        <div class="w-100 d-flex justify-content-center">
          <button @click="mostrarModalApelar = false" class="btn btn-danger rounded-pill px-5 fw-bold shadow-sm">
            Entendido
          </button>
        </div>
      </template>
    </ModalBase>

  </div>
</template>

<script setup>
import BotonHerramienta from '@/components/comunes/BotonHerramienta.vue'
import PestanasSeccion from '@/components/comunes/PestanasSeccion.vue'
import EstadoCargando from '@/components/comunes/EstadoCargando.vue'
import EstadoVacio from '@/components/comunes/EstadoVacio.vue'
import EstadoError from '@/components/comunes/EstadoError.vue'
import { ref, computed, onMounted, watch, inject } from 'vue'
import { PESTANAS_SANCIONES, coincideTexto } from '@/utils/sanciones'
import BarraPaginacion from '@/components/comunes/BarraPaginacion.vue'
import ListaRegistros from '@/components/comunes/ListaRegistros.vue'
import { usePaginacion } from '@/composables/usePaginacion'
import { auth } from '@/api/auth'
import { api, listaDe } from '@/api/api'
import ModalBase from '@/components/ModalBase.vue'

const toast = inject('toast')

const arbitro = ref(auth.getUser() || {})
const sanciones = ref([])
const cargando = ref(false)

// "Descargos nuevos" es solo para el Tribunal
const PESTANAS = PESTANAS_SANCIONES.filter(p => p.clave !== 'descargos')
const busqueda = ref('')
const pestana = ref('todas')
const paginaActual = ref(1)
const registrosPorPagina = 10

// Chat / Descargos
const mostrarModalDescargo = ref(false)
const sancionActiva = ref(null)
const historialDescargos = ref([])
const cargandoDescargos = ref(false)
const errorDescargos = ref(false)
const nuevoMensaje = ref('')
const enviandoDescargo = ref(false)
const fileInput = ref(null)
const adjuntosDescargo = ref(0)

// Modal Apelar
const mostrarModalApelar = ref(false)

const hayFiltros = computed(() => !!busqueda.value.trim() || pestana.value !== 'todas')
const limpiarFiltros = () => {
  busqueda.value = ''
  pestana.value = 'todas'
}

const COLUMNAS = [{ clave: 'sancion', titulo: 'Sanción' }, { clave: 'motivo', titulo: 'Motivo' }, { clave: 'vigencia', titulo: 'Vigencia' }]

const obtenerTextoEstado = (estado_dinamico) => {
  if (estado_dinamico == 1) return 'Vigente'
  if (estado_dinamico == 2) return 'Cumplida'
  if (estado_dinamico == 3) return 'En proceso'
  if (estado_dinamico == 4) return 'Anulada'
  return 'Desconocido'
}

const obtenerClaseEstado = (estado_dinamico) => {
  if (estado_dinamico == 1) return 'estado-pill estado-vigente'
  if (estado_dinamico == 2) return 'estado-pill estado-cumplida'
  if (estado_dinamico == 3) return 'estado-pill estado-en-proceso'
  if (estado_dinamico == 4) return 'estado-pill estado-anulada'
  return 'estado-pill estado-default'
}

const coincidentes = computed(() => sanciones.value.filter(s => coincideTexto(s, busqueda.value)))
const pestanas = computed(() => PESTANAS.map(({ clave, etiqueta, cumple }) => ({ clave, etiqueta, cantidad: coincidentes.value.filter(cumple).length })))
const sancionesFiltradas = computed(() => coincidentes.value.filter(PESTANAS.find(p => p.clave === pestana.value).cumple))

const { totalPaginas, paginados: sancionesPaginadas } = usePaginacion(sancionesFiltradas, registrosPorPagina, paginaActual)


watch([busqueda, pestana], () => { paginaActual.value = 1 })

const errorCarga = ref(false)
const obtenerSancionesLocales = async () => {
  cargando.value = true
  errorCarga.value = false
  try {
    const idEmisor = arbitro.value.id || arbitro.value.id_arbitro
    const res = await api.get({ entity: 'sanciones', action: 'obtenerSancionesArbitro', payload: { id_arbitro: idEmisor } })
    sanciones.value = listaDe(res)
    errorCarga.value = !res?.ok
  } catch (err) {
    console.error(err)
    errorCarga.value = true
  } finally {
    cargando.value = false
  }
}

// --- Funciones Apelar ---
const abrirApelar = (sancion) => {
  sancionActiva.value = sancion
  mostrarModalApelar.value = true
}

// --- Funciones de Descargo ---
const abrirDescargo = async (sancion) => {
  sancionActiva.value = sancion
  nuevoMensaje.value = ''
  adjuntosDescargo.value = 0
  mostrarModalDescargo.value = true
  await cargarDescargos(sancion.id)

  // Limpiamos globo rojo al abrir
  if (sancion.tiene_nuevos) {
      sancion.tiene_nuevos = false
  }
}

const cargarDescargos = async (id_sancion) => {
  cargandoDescargos.value = true
  errorDescargos.value = false
  try {
    const res = await api.get({ entity: 'sanciones', action: 'obtenerDescargos', payload: { id_sancion } })
    historialDescargos.value = listaDe(res)
    errorDescargos.value = !res?.ok
  } catch (error) {
    console.error(error)
    errorDescargos.value = true
  } finally {
    cargandoDescargos.value = false
  }
}

const convertirABase64 = (file) => {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.readAsDataURL(file)
    reader.onload = () => resolve({ nombre: file.name, base64: reader.result })
    reader.onerror = error => reject(error)
  })
}

const enviarDescargo = async () => {
  const idEmisor = arbitro.value.id || arbitro.value.id_arbitro
  if (!idEmisor) {
    toast({ tipo: 'danger', titulo: 'Error', mensaje: 'No se pudo identificar tu usuario. Volvé a ingresar.' })
    return
  }

  enviandoDescargo.value = true
  try {
    const archivos = await Promise.all([...(fileInput.value?.files || [])].map(convertirABase64))
    const res = await api.post({
      entity: 'sanciones',
      action: 'enviarDescargo',
      payload: { id_sancion: sancionActiva.value.id, emisor_tipo: 'arbitro', emisor_id: idEmisor, mensaje: nuevoMensaje.value, archivos }
    })
    // El texto y los adjuntos se borran solo si el servidor confirmó que los guardó
    if (!res?.ok || res.payload?.success === false) throw new Error(res?.payload?.message || res?.message || '')
    nuevoMensaje.value = ''
    if (fileInput.value) fileInput.value.value = ''
    adjuntosDescargo.value = 0
    toast({ tipo: 'success', titulo: 'Descargo enviado', mensaje: 'El Tribunal de Ética ya lo recibió.' })
    await cargarDescargos(sancionActiva.value.id)
  } catch (error) {
    toast({ tipo: 'danger', titulo: 'No se envió el descargo', mensaje: [error?.message?.replace(/\.$/, ''), 'Lo que escribiste sigue acá: probá de nuevo.'].filter(Boolean).join('. ') })
  } finally {
    enviandoDescargo.value = false
  }
}

onMounted(obtenerSancionesLocales)
</script>
