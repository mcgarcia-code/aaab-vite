<template>
  <div class="public-wrapper">
    <section class="hero-section">
      <div class="overlay"></div>

      <div class="container position-relative z-2">

        <div class="row align-items-center g-5 mb-5 pt-4">

          <div class="col-12 col-md-7 text-center text-md-start animate__animated animate__fadeInLeft">

            <div class="d-inline-flex align-items-center gap-2 px-3 py-2 rounded-pill bg-danger bg-opacity-10 text-danger border border-danger border-opacity-25 fw-bold small mb-4">
              <i class="bi bi-megaphone pulse-icon texto-16px" aria-hidden="true"></i>
              ÚLTIMA ACTUALIZACIÓN
            </div>

            <h1 class="display-5 display-md-3 fw-bold text-white mb-3 text-shadow">
              Designaciones
            </h1>

            <p class="lead text-white-50 mb-4 mx-auto mx-md-0" style="max-width: 90%;">
              ¡Grandes noticias! Ya se encuentran disponibles las designaciones para los partidos del fin de semana. Revisá tu horario y sede.
            </p>

            <div class="bg-white border rounded-4 p-3 d-inline-flex align-items-center text-start gap-3 mb-4 shadow-sm w-100" style="max-width: 350px;">
              <div class="bg-danger text-white rounded-3 d-flex align-items-center justify-content-center flex-shrink-0" style="width: 48px; height: 48px;">
                <i class="bi bi-calendar-event fs-4" aria-hidden="true"></i>
              </div>
              <div>
                <span class="d-block small fw-bold text-muted text-uppercase mb-1">Semana</span>
                <span class="d-block fs-5 text-dark fw-bold lh-1">{{ designacionPrincipal ? designacionPrincipal.label : etiquetaPlaceholder }}</span>
              </div>
            </div>

            <div v-if="errorCarga" role="alert">
              <p class="text-white fw-bold mb-1"><i class="bi bi-wifi-off text-warning me-2" aria-hidden="true"></i>No se pudieron cargar las designaciones.</p>
              <button type="button" class="btn btn-outline-light fw-bold rounded-pill px-4 mt-2" @click="fetchDesignaciones"><i class="bi bi-arrow-clockwise me-2" aria-hidden="true"></i>Reintentar</button>
            </div>
            <div v-else>
              <button
                type="button"
                @click="descargar(designacionPrincipal.semanaAtras)"
                class="btn btn-danger rounded-pill btn-lg fw-bold px-4 py-3 d-inline-flex align-items-center justify-content-center gap-2 shadow-lg w-100 btn-download"
                style="max-width: 350px;"
                :class="{ 'disabled-link': !designacionPrincipal }"
                :disabled="!designacionPrincipal || descargando !== null"
              >
                <span v-if="descargando === designacionPrincipal?.semanaAtras" class="spinner-border spinner-border-sm"></span>
                <i v-else class="bi bi-cloud-download" aria-hidden="true"></i>
                <span>Descargar Designaciones</span>
              </button>
            </div>

          </div>

          <div class="col-12 col-md-5 text-center text-md-end animate__animated animate__fadeInRight">
            <img loading="lazy" decoding="async"
              :src="designacionesImg"
              alt="Designaciones en tu celular"
              class="img-fluid hero-img shadow-lg"
              style="max-width: 320px;"
            />
          </div>
        </div>

        <div v-if="historialDesignaciones.length > 0" class="animate__animated animate__fadeInUp animate__delay-1s mt-5 pt-5 border-top border-secondary border-opacity-50">

          <div class="text-center text-md-start mb-4">
            <h3 class="fw-bold text-white mb-1">Historial de Designaciones</h3>
            <p class="text-white-50 small">Consultá los archivos de las jornadas anteriores.</p>
          </div>

          <div class="row g-3">
            <div v-for="item in historialDesignaciones" :key="item.semanaAtras" class="col-12 col-md-6 col-lg-3">
              <div class="card h-100 border-0 rounded-4 p-3 shadow-sm history-card">
                <div class="d-flex align-items-center mb-3 flex-grow-1">
                  <i class="bi bi-clock-history text-danger me-2 fs-5" aria-hidden="true"></i>
                  <span class="text-dark fw-bold small">{{ item.label }}</span>
                </div>
                <button
                  type="button"
                  @click="descargar(item.semanaAtras)"
                  class="btn btn-outline-dark btn-sm w-100 fw-bold rounded-pill d-flex align-items-center justify-content-center gap-2 mt-auto"
                  :disabled="descargando !== null"
                >
                  <span v-if="descargando === item.semanaAtras" class="spinner-border spinner-border-sm"></span>
                  <i v-else class="bi bi-download texto-16px" aria-hidden="true"></i>
                  Descargar
                </button>
              </div>
            </div>
          </div>

        </div>

      </div>
    </section>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import { useHead } from '@unhead/vue'
import { api } from '@/api/api'
import designacionesImg from '@/assets/fotos/designaciones-mobile.png'

// Semana más reciente (semanaAtras = 0): { label, semanaAtras }
const designacionPrincipal = ref(null)

// Estado para el historial (las anteriores a la principal)
const historialDesignaciones = ref([])

// Texto del recuadro de fecha mientras no hay datos cargados
const etiquetaPlaceholder = ref('Cargando...')

// semanaAtras que se está descargando (null si no hay ninguna en curso)
const descargando = ref(null)

useHead({
  title: 'Designaciones | AAAB',
  meta: [
    { name: 'description', content: 'Consultá las designaciones de los partidos del fin de semana.' },
    { property: 'og:title', content: 'Designaciones | AAAB' },
    { property: 'og:description', content: 'Consultá las designaciones de los partidos del fin de semana.' },
    { property: 'og:image', content: 'https://arbitroshandball.com.ar/logo.png' },
    { property: 'og:type', content: 'website' }
  ],
})

const errorCarga = ref(false)
const fetchDesignaciones = async () => {
  errorCarga.value = false
  etiquetaPlaceholder.value = 'Cargando...'
  try {
    const res = await api.get({
      entity: 'designaciones',
      action: 'obtenerHistorialDesignaciones'
    })
    if (!res?.ok) throw new Error(res?.message || 'Sin respuesta')

    const lista = Array.isArray(res.payload) ? res.payload : []
    const principal = lista.find(item => item.semanaAtras === 0)

    if (principal) {
      designacionPrincipal.value = principal
      historialDesignaciones.value = lista.filter(item => item.semanaAtras !== 0).slice(0, 4)
    } else {
      // Sin designaciones publicadas para la semana en curso: mostramos
      // "Próximamente" y el historial completo de semanas anteriores.
      designacionPrincipal.value = null
      etiquetaPlaceholder.value = 'Próximamente'
      historialDesignaciones.value = lista.slice(0, 4)
    }
  } catch (error) {
    console.error("Error cargando designaciones", error)
    etiquetaPlaceholder.value = 'Información no disponible'
    errorCarga.value = true
  }
}

const descargar = async (semanaAtras) => {
  descargando.value = semanaAtras
  try {
    await api.getFile({
      entity: 'designaciones',
      action: 'descargarDesignaciones',
      payload: { semanaAtras }
    }, 'designaciones.pdf')
  } catch (error) {
    console.error('Error al descargar las designaciones', error)
  } finally {
    descargando.value = null
  }
}

onMounted(fetchDesignaciones)
</script>

<style scoped>
/* ====================================================
   FONDO GENERAL Y SECCIÓN
   ==================================================== */
.public-wrapper {
  width: 100%;
  min-height: 100vh;
  /* Lo que entra animado desde los costados no agranda la página */
  overflow-x: clip;
  /* Fondo institucional azulado */
  background-color: #0f172a;
  font-family: 'segoe ui', Tahoma, Verdana, sans-serif;
}

.hero-section {
  position: relative;
  min-height: 100vh;
  background-image: url('../../assets/fotos/designaciones-hero.webp');
  background-position: center;
  background-size: cover;
  background-attachment: fixed;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 100px 0 60px 0;
}

/* Capa de degradado oscuro azulado sobre la imagen de fondo */
.overlay {
  position: absolute;
  top: 0; left: 0; width: 100%; height: 100%;
  /* Mismo tono azul oscuro (15, 23, 42) con un sutil degradado de opacidad */
  background: linear-gradient(135deg, rgba(15, 23, 42, 0.95) 0%, rgba(15, 23, 42, 0.85) 100%);
  z-index: 1;
}

.text-shadow {
  text-shadow: 0 4px 10px rgba(0,0,0,0.5);
}

/* ====================================================
   ANIMACIONES Y EFECTOS
   ==================================================== */
.pulse-icon {
  animation: pulse 2s infinite;
}

@keyframes pulse {
  0% { transform: scale(1); opacity: 1; }
  50% { transform: scale(1.2); opacity: 0.7; }
  100% { transform: scale(1); opacity: 1; }
}

.hero-img {
  border-radius: 16px;
  transform: perspective(800px) rotateY(-5deg) rotateX(5deg);
  transition: transform 0.5s ease;
}

.hero-img:hover {
  transform: perspective(800px) rotateY(0deg) rotateX(0deg);
}

.btn-download {
  transition: all 0.3s ease;
}

.btn-download:hover {
  transform: translateY(-3px);
  box-shadow: 0 10px 20px rgba(220, 38, 38, 0.4) !important;
}

.disabled-link {
  background: #475569 !important;
  color: #94a3b8 !important;
  border-color: #475569 !important;
  cursor: not-allowed;
  pointer-events: none;
}

.history-card {
  transition: all 0.3s ease;
  border: 1px solid #e2e8f0 !important;
}

.history-card:hover {
  border-color: #dc2626 !important;
  transform: translateY(-4px);
  box-shadow: 0 10px 15px -3px rgba(0, 0, 0, 0.2) !important;
}
</style>
