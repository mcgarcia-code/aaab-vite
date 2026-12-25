<template>
  <div class="container-fluid py-4 d-flex justify-content-center animate__animated animate__fadeIn">

    <EstadoCargando v-if="cargando" texto="Generando credencial oficial" class="w-100" style="max-width: 750px;" />

    <div v-else-if="!arbitro.id" class="card border-0 shadow w-100" style="max-width: 750px;"><EstadoError titulo="No se pudo cargar tu credencial" @reintentar="cargarDatos" /></div>

    <div v-else class="w-100 d-flex flex-column gap-4" style="max-width: 750px;">

      <!-- Contenedor Principal del Carnet -->
      <div ref="credencialRef" class="card border-0 shadow-lg position-relative overflow-hidden mx-auto w-100" style="border-radius: 16px;">

        <!-- Marca de agua de fondo -->
        <div class="watermark-center">{{ añoActual }}</div>

        <div class="row g-0 h-100 position-relative z-1">

          <!-- LADO NEGRO (Foto y Estado) -->
          <div class="col-12 col-md-4 d-flex flex-column align-items-center justify-content-center p-4 p-md-5" style="background-color: #1a1a1a;">
            <div class="foto-wrap shadow-lg">
              <img
                class="w-100 h-100 object-fit-cover"
                style="border-radius: 12px;"
                :src="urlFoto"
                @error="e => e.target.src = FOTO_SIN_FOTO_ROJA" alt="Foto del árbitro"
              >
            </div>

            <div class="badge rounded-pill px-3 py-2 mt-4 d-inline-flex align-items-center gap-2 shadow-sm texto-075 espaciado-05"
                 :class="arbitro.es_activo == 1 ? 'bg-success' : 'bg-danger'"
                >
              <i :class="arbitro.es_activo == 1 ? 'bi bi-check-circle-fill' : 'bi bi-x-circle-fill'"></i>
              {{ arbitro.es_activo == 1 ? 'ACTIVO' : 'INACTIVO' }}
            </div>
          </div>

          <!-- LADO BLANCO (Información) -->
          <div class="col-12 col-md-8 bg-white d-flex flex-column p-4 p-md-5 text-center text-md-start">

            <div class="d-flex align-items-center justify-content-center justify-content-md-start gap-3 mb-4 text-secondary fw-bold small">
              <img :src="logo" alt="Logo AAAB" style="height: 80px; width: auto; object-fit: contain;">
              <span>CREDENCIAL DIGITAL</span>
            </div>

            <div class="d-flex flex-column gap-3 flex-grow-1">
              <div>
                <span class="text-secondary fw-bold d-block mb-1 texto-075">APELLIDO Y NOMBRE</span>
                <h1 class="fw-black text-dark m-0" style="font-size: clamp(1.5rem, 5vw, 2rem); line-height: 1.1;">
                  {{ (arbitro.apellido || '').toUpperCase() }}, {{ arbitro.nombre }}
                </h1>
              </div>

              <div class="d-flex flex-column flex-md-row align-items-center align-items-md-start mt-2">
                <div class="text-center text-md-start">
                  <span class="text-secondary fw-bold d-block mb-1 texto-075">DOCUMENTO</span>
                  <span class="fw-bolder text-dark" style="font-size: 1.5rem;">{{ arbitro.dni }}</span>
                </div>

                <!-- Línea divisoria nativa de Bootstrap (Solo en escritorio) -->
                <div class="vr d-none d-md-block mx-4 text-secondary opacity-25"></div>

                <div class="text-center text-md-start mt-3 mt-md-0">
                  <span class="text-secondary fw-bold d-block mb-1 texto-075">GRUPO</span>
                  <span class="fw-bolder text-danger" style="font-size: 1.5rem;">{{ arbitro.grupo }}</span>
                </div>
              </div>
            </div>

            <div class="d-flex flex-column flex-md-row align-items-center justify-content-md-between gap-3 mt-4 mt-md-auto pt-4">
              <div v-if="arbitro.codigo_credencial" class="bg-white p-2 border rounded shadow-sm">
                <qrcode-vue :value="`https://arbitroshandball.com.ar/credencial/${arbitro.codigo_credencial}`" :size="90" level="M" />
              </div>
              <div class="text-center text-md-start fw-bold texto-065 lh-12" style="color: var(--o-texto-medio, #444);">
                ASOCIACIÓN ARGENTINA<br>DE ÁRBITROS DE HANDBALL
              </div>
              <div class="text-center text-md-end fw-bold text-muted texto-075">
                VENCE: 31/12/{{ añoActual }}
              </div>
            </div>

          </div>
        </div>
      </div>

      <!-- Botón Descargar -->
      <div class="d-flex justify-content-center w-100 mt-2">
        <button class="btn btn-danger rounded-pill fw-bold shadow py-3 w-100 d-flex justify-content-center align-items-center btn-download" @click="descargar" :disabled="procesando">
          <span v-if="procesando" class="spinner-border spinner-border-sm me-2"></span>
          <i v-else class="bi bi-download me-2"></i>
          {{ procesando ? 'Procesando...' : 'Descargar imagen' }}
        </button>
      </div>

    </div>
  </div>
</template>

<script setup>
import EstadoCargando from '@/components/comunes/EstadoCargando.vue'
import EstadoError from '@/components/comunes/EstadoError.vue'
import { ref, computed, onMounted } from 'vue'
import { cargarHtml2canvas } from '@/utils/librerias'
import { cargarPerfilArbitro } from '@/composables/usePerfilArbitro'
import { FOTO_SIN_FOTO_ROJA } from '@/utils/fotoPorDefecto'
import QrcodeVue from 'qrcode.vue'
import { useHead } from '@unhead/vue'
import logo from '@/assets/fotos/logo.png'

useHead({
  title: 'Credencial Digital | AAAB',
  meta: [
    { name: 'description', content: 'Accedé a tu credencial digital de la AAAB.' },
    { property: 'og:title', content: 'Credencial Digital | AAAB' },
    { property: 'og:description', content: 'Accedé a tu credencial digital de la AAAB.' },
    { property: 'og:image', content: 'https://arbitroshandball.com.ar/logo.png' },
    { property: 'og:type', content: 'website' }
  ],
})

const credencialRef = ref(null)
const procesando = ref(false)
const cargando = ref(true)

const arbitro = ref({
  nombre: '',
  apellido: '',
  dni: '',
  grupo: '',
  es_activo: 0
})

const añoActual = new Date().getFullYear()

const cargarDatos = async () => {
  cargando.value = true
  try {
    arbitro.value = await cargarPerfilArbitro()
  } catch (error) {
    console.error("Error al conectar con la API:", error)
  } finally {
    cargando.value = false
  }
}

// Foto del carnet: la marca de versión se fija una vez al cargar (evita la caché vieja
// sin volver a descargar la foto cada vez que la vista se redibuja)
const versionFoto = Date.now()
const urlFoto = computed(() => `https://arbitroshandball.com.ar/uploads/carnet-arbitros/${String(arbitro.value.dni).trim()}.webp?t=${versionFoto}`)

onMounted(cargarDatos)

const descargar = async () => {
  if (procesando.value || !credencialRef.value) return
  procesando.value = true
  try {
    const canvas = await (await cargarHtml2canvas())(credencialRef.value, {
      useCORS: true,
      scale: 3,
      backgroundColor: '#ffffff',
    })
    const link = document.createElement('a')
    link.download = `Credencial-${arbitro.value.dni}.png`
    link.href = canvas.toDataURL('image/png', 1.0)
    link.click()
  } catch (e) {
    console.error(e)
  } finally {
    procesando.value = false
  }
}
</script>

<style scoped>
/* ====================================================
   ESTILOS ULTRA ESPECÍFICOS Y MARCA DE AGUA
   ==================================================== */
.watermark-center {
  position: absolute;
  top: 50%;
  left: 50%;
  transform: translate(-50%, -50%);
  font-size: clamp(6rem, 15vw, 12rem);
  font-weight: 900;
  color: rgba(0, 0, 0, 0.03);
  z-index: 0;
  pointer-events: none;
}

.foto-wrap {
  width: clamp(140px, 30vw, 160px);
  height: clamp(140px, 30vw, 160px);
  background: white;
  padding: 8px;
  border-radius: 16px;
}

.fw-black {
  font-weight: 900;
}

/* Efecto hover del botón nativo */
.btn-download {
  max-width: 400px;
  font-size: 1.1rem;
  transition: all 0.3s ease;
}

.btn-download:hover:not(:disabled) {
  background: #a71d2a;
  transform: translateY(-2px);
}

</style>
