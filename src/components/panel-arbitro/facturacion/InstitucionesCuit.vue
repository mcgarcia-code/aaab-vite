<template>
  <div class="full-screen-wrapper px-3 px-md-4">
    <div class="admin-panel animate__animated animate__fadeIn">

      <div class="card shadow border-0 w-100 mx-auto bg-white mb-4 radio-12 overflow-hidden">

        <!-- HEADER RESPONSIVO -->
        <div class="card-header bg-white py-3 d-flex flex-column flex-md-row justify-content-between align-items-md-center border-bottom gap-3">
          <p class="seccion-descripcion">Datos fiscales de clubes · Total: {{ filtrados.length }} {{ filtrados.length === 1 ? 'club' : 'clubes' }}</p>

          <div class="d-flex flex-wrap gap-2 align-items-center justify-content-center">
            <BotonHerramienta tipo="limpiar" :disabled="!hayFiltros" @click="limpiarFiltros" />
            <BotonHerramienta tipo="actualizar" :cargando="cargando" @click="cargarDatos" />
          </div>
        </div>

        <div class="card-body p-3 bg-white">

          <!-- SPINNER DE CARGA -->
          <EstadoCargando v-if="cargando" texto="Cargando clubes" />

          <template v-else>
            <div v-if="!errorCarga" class="barra-filtros mb-3">
              <input v-model="filtros.busqueda" type="search" class="form-control campo-filtro shadow-none" placeholder="Buscar por club, CUIT, email o celular" aria-label="Buscar por club, CUIT, email o celular">
              <select v-model="filtros.forma_de_pago" class="form-select campo-filtro shadow-none" aria-label="Filtrar por forma de pago">
                <option value="">Todas las formas de pago</option>
                <option v-for="f in opcionesDe('forma_de_pago')" :key="f" :value="f">{{ f }}</option>
              </select>
              <select v-model="filtros.condicion" class="form-select campo-filtro shadow-none" aria-label="Filtrar por condición de IVA">
                <option value="">Todas las condiciones de IVA</option>
                <option v-for="c in opcionesDe('condicion')" :key="c" :value="c">{{ c }}</option>
              </select>
            </div>

            <ListaRegistros :filas="institucionesPaginadas" :columnas="COLUMNAS" icono="bi-building" :error="errorCarga" :vacio="instituciones.length ? 'No hay clubes con esos filtros' : 'Todavía no hay clubes cargados'" @reintentar="cargarDatos">
              <template #club="{ fila: i }"><span class="fw-bold">{{ i.club }}</span></template>
              <template #cuit="{ fila: i }">
                <div v-if="dato(i, 'cuit')" class="text-nowrap">{{ dato(i, 'cuit') }}<button type="button" class="btn btn-link btn-sm text-secondary p-0 ms-2" title="Copiar CUIT" :aria-label="`Copiar CUIT de ${i.club}`" @click="copiarAlPortapapeles(dato(i, 'cuit'), 'CUIT')"><i class="bi bi-copy" aria-hidden="true"></i></button></div>
                <div v-else>Sin CUIT</div>
                <div class="text-muted small">{{ dato(i, 'condicion') || 'Condición de IVA sin cargar' }}</div>
              </template>
              <template #pago="{ fila: i }"><span class="d-lg-none text-muted">Forma de pago: </span>{{ dato(i, 'forma_de_pago') || '-' }}</template>
              <template #contacto="{ fila: i }">
                <div v-if="dato(i, 'email')">{{ dato(i, 'email') }}<button type="button" class="btn btn-link btn-sm text-secondary p-0 ms-2" title="Copiar Email" :aria-label="`Copiar Email de ${i.club}`" @click="copiarAlPortapapeles(dato(i, 'email'), 'Email')"><i class="bi bi-copy" aria-hidden="true"></i></button></div>
                <div v-if="dato(i, 'celular')" class="text-nowrap">{{ dato(i, 'celular') }}<button type="button" class="btn btn-link btn-sm text-secondary p-0 ms-2" title="Copiar Celular" :aria-label="`Copiar Celular de ${i.club}`" @click="copiarAlPortapapeles(dato(i, 'celular'), 'Celular')"><i class="bi bi-copy" aria-hidden="true"></i></button></div>
                <span v-if="!dato(i, 'email') && !dato(i, 'celular')" class="text-muted">Sin contacto</span>
              </template>
              <template #acciones="{ fila: i }">
                <button v-if="dato(i, 'email')" type="button" class="btn btn-light btn-sm border rounded-pill fw-bold px-3" :aria-label="`Enviar un email a ${i.club}`" @click="enviarFactura(dato(i, 'email'))"><i class="bi bi-envelope me-1" aria-hidden="true"></i>Email</button>
                <button v-if="dato(i, 'celular')" type="button" class="btn btn-light btn-sm border rounded-pill fw-bold px-3" :aria-label="`Escribir por WhatsApp a ${i.club}`" @click="enviarWhatsapp(dato(i, 'celular'))"><i class="bi bi-whatsapp text-success me-1" aria-hidden="true"></i>WhatsApp</button>
              </template>
            </ListaRegistros>

            <!-- PAGINACIÓN -->
            <BarraPaginacion v-model="paginaActual" :total="totalPaginas" class="mt-4 mb-3" />
          </template>

        </div>
      </div>

      <!-- Alerta de contacto original restaurada -->
      <div class="alert alert-secondary mt-4 border-0 shadow-sm mx-auto w-100 radio-12">
        <div class="d-flex align-items-center">
          <i class="bi bi-info-square-fill me-3 fs-3 text-secondary opacity-75"></i>
          <div class="small text-dark lh-sm">
            Consultas a <a href="mailto:facturas@arbitroshandball.com.ar" class="text-danger fw-bold text-decoration-none">facturas@arbitroshandball.com.ar</a>
          </div>
        </div>
      </div>

    </div>

  </div>
</template>

<script setup>
import BotonHerramienta from '@/components/comunes/BotonHerramienta.vue'
import EstadoCargando from '@/components/comunes/EstadoCargando.vue'
import ListaRegistros from '@/components/comunes/ListaRegistros.vue'
import { hayFiltrosPuestos } from '@/utils/filtros'
import { ref, reactive, onMounted, computed, watch, inject } from 'vue'
import BarraPaginacion from '@/components/comunes/BarraPaginacion.vue'
import { usePaginacion } from '@/composables/usePaginacion'
import { coincideEnTexto } from '@/utils/texto'
import { abrirWhatsApp } from '@/utils/whatsapp'
import { api, listaDe } from '@/api/api'
import { useHead } from '@unhead/vue'

useHead({
  title: 'Instituciones y CUITs | AAAB',
  meta: [
    { name: 'description', content: 'Accedé al listado de instituciones y CUITs para realizar la facturación.' },
    { property: 'og:title', content: 'Instituciones y CUITs | AAAB' },
    { property: 'og:description', content: 'Accedé al listado de instituciones y CUITs para realizar la facturación.' },
    { property: 'og:image', content: 'https://arbitroshandball.com.ar/logo.png' },
    { property: 'og:type', content: 'website' }
  ],
})

const toast = inject('toast')
const mostrarToast = (mensaje, tipo = 'success') => {
  toast({ mensaje, tipo })
}

const instituciones = ref([])
const cargando = ref(false)

const COLUMNAS = [
  { clave: 'club', titulo: 'Club' }, { clave: 'cuit', titulo: 'CUIT y condición' },
  { clave: 'pago', titulo: 'Forma de pago' }, { clave: 'contacto', titulo: 'Contacto' }
]
const filtros = reactive({ busqueda: '', forma_de_pago: '', condicion: '' })
const hayFiltros = computed(() => hayFiltrosPuestos(filtros))

// Hay datos viejos guardados con el texto "NULL": cuentan como vacíos
const dato = (inst, campo) => {
  const valor = String(inst[campo] || '').trim()
  return valor.toUpperCase() === 'NULL' ? '' : valor
}
const opcionesDe = (campo) => [...new Set(instituciones.value.map(i => dato(i, campo)).filter(Boolean))].sort((a, b) => a.localeCompare(b, 'es'))

const paginaActual = ref(1)
const registrosPorPagina = 10

const limpiarFiltros = () => Object.assign(filtros, { busqueda: '', forma_de_pago: '', condicion: '' })

const errorCarga = ref(false)
const cargarDatos = async () => {
  cargando.value = true
  errorCarga.value = false
  try {
    const res = await api.get({
      entity: 'facturacion',
      action: 'getInstitucionesCuit',
      payload: {}
    })
    instituciones.value = listaDe(res)
    errorCarga.value = !res?.ok
  } catch (err) {
    console.error("Error al cargar instituciones:", err)
    errorCarga.value = true
  } finally {
    cargando.value = false
  }
}

const copiarAlPortapapeles = async (texto, etiqueta) => {
  if (!texto || texto === 'NULL' || texto.trim() === '') return
  try {
    await navigator.clipboard.writeText(texto.trim())
    mostrarToast(`${etiqueta} copiado: ${texto}`)
  } catch (err) {
    console.error('Error al copiar:', err)
    mostrarToast('No se pudo copiar el texto', 'danger')
  }
}

const enviarFactura = (emailClub) => {
  if (!emailClub || String(emailClub).toUpperCase() === 'NULL' || emailClub.trim() === '') return
  const destinatario = emailClub.trim()
  const cc = "aaabfacturas@gmail.com"
  const subject = "Envío de Factura - Arbitraje AAAB"
  const body = "Estimados,\n\nAdjuntamos la factura correspondiente.\n\nSaludos cordiales."
  const mailtoLink = `mailto:${destinatario}?cc=${cc}&subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`

  window.open(mailtoLink, '_self')
}

const enviarWhatsapp = (celular) => {
  if (!celular || celular === 'NULL' || celular.trim() === '') return
  abrirWhatsApp(celular, 'Hola, ¿Cómo estás? Me comunico por el envío de facturación de arbitraje de Handball.')
}

// El CUIT se encuentra con o sin guiones
const filtrados = computed(() => instituciones.value
  .filter(i =>
    ['forma_de_pago', 'condicion'].every(campo => !filtros[campo] || dato(i, campo) === filtros[campo]) &&
    coincideEnTexto([i.club, i.cuit, String(i.cuit || '').replace(/\D/g, ''), i.email, i.celular], filtros.busqueda))
  .sort((a, b) => (a.club || '').localeCompare(b.club || '')))

const { totalPaginas, paginados: institucionesPaginadas } = usePaginacion(filtrados, registrosPorPagina, paginaActual)

watch(filtros, () => { paginaActual.value = 1 })

onMounted(cargarDatos)
</script>
