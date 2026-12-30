<template>
  <div class="dark-background-section py-5 animate__animated animate__fadeIn">
    <div class="container my-5">

      <div class="text-center mb-5">
        <h1 class="fw-bold text-white display-5">Escuela de Formación Arbitral</h1>
        <p class="lead text-white-50">{{ curso.subtitulo }}</p>
        <nav class="d-inline-flex gap-2 mt-2" aria-label="Cursos de la escuela">
          <RouterLink v-for="(m, clave) in MODALIDADES_CURSO" :key="clave" :to="`/escuela-arbitros/curso-${clave}`" class="btn rounded-pill fw-bold px-3 px-sm-4" :class="clave === modalidad ? 'btn-danger' : 'btn-outline-light'">{{ m.etiqueta }}</RouterLink>
        </nav>
      </div>

      <div class="row g-4 justify-content-center mb-5">

        <div class="col-lg-5">
          <div class="card h-100 border-0 rounded-4 shadow-lg course-card overflow-hidden">
            <div class="position-relative">
              <img :src="curso.info.image" class="card-img-top" :alt="nombreCurso" style="height: 250px; object-fit: cover;" />
              <div class="position-absolute top-0 start-0 w-100 h-100" style="background: linear-gradient(to bottom, transparent 60%, rgba(0,0,0,0.6));"></div>
            </div>

            <div class="card-body p-4 d-flex flex-column text-dark">
              <h3 class="card-title fw-bold mb-2">{{ curso.info.title }}</h3>
              <p class="card-text text-muted mb-4 flex-grow-1">{{ curso.info.description }}</p>

              <div v-if="datosCurso.length" class="d-flex flex-column gap-3 mb-4 bg-light p-3 rounded-3 border border-light-subtle">
                <div v-for="d in datosCurso" :key="d.etiqueta" class="d-flex justify-content-between align-items-center small">
                  <span class="text-muted fw-bold d-flex align-items-center gap-2">
                    <i class="bi text-danger" :class="d.icono"></i> {{ d.etiqueta }}
                  </span>
                  <span class="fw-bold text-dark">{{ d.valor }}</span>
                </div>
              </div>

              <div class="mt-auto">
                <div v-if="totalModulos" class="alert alert-secondary small d-flex align-items-center gap-2 mb-3 shadow-sm border-secondary-subtle">
                  <i class="bi bi-info-circle-fill text-secondary fs-5"></i>
                  <span>Para aprobar se deben completar los <strong>{{ totalModulos }} módulos</strong>.</span>
                </div>

                <div class="row g-2">
                  <div v-if="curso.info.detailsLink" class="col">
                    <a :href="curso.info.detailsLink" target="_blank" rel="noopener noreferrer" class="btn btn-light border shadow-sm w-100 btn-sm py-2 fw-bold">Ver Programa</a>
                  </div>
                  <div v-if="curso.info.scheduleLink" class="col">
                    <a :href="curso.info.scheduleLink" target="_blank" rel="noopener noreferrer" class="btn btn-light border shadow-sm w-100 btn-sm py-2 fw-bold">Cronograma</a>
                  </div>
                  <!-- Si no se pudieron consultar las fechas, el botón queda: la página de inscripción las vuelve a revisar -->
                  <div v-if="inscripcion || errorInscripciones" class="col-12 mt-2">
                    <p v-if="inscripcion" class="small fw-bold text-center mb-2" :class="inscripcion.estado === 'abierta' ? 'text-success' : 'text-muted'">
                      <i class="bi me-1" :class="inscripcion.estado === 'abierta' ? 'bi-unlock-fill' : 'bi-calendar-event'"></i>{{ textoInscripcion(inscripcion) }}
                    </p>
                    <RouterLink v-if="!inscripcion || inscripcion.estado === 'abierta'" :to="RUTA_INSCRIPCION[modalidad]" class="btn btn-danger rounded-pill btn-enroll w-100 py-2 fw-bold shadow-sm">Inscribirme</RouterLink>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        <div v-if="curso.materias.length" class="col-lg-7">
          <div class="row g-3">
            <div v-for="(materia, index) in curso.materias" :key="index" class="col-md-6">
              <div class="card h-100 border-0 rounded-4 shadow-sm bg-light materia-card">
                <div class="card-body p-4 text-dark d-flex flex-column">
                  <div class="d-flex align-items-center gap-2 mb-2">
                    <i :class="['bi', materia.icon, 'fs-3 text-danger']"></i>
                    <h5 class="card-title fw-bold mb-0 lh-sm">{{ materia.title }}</h5>
                  </div>
                  <p class="card-text text-muted small mb-3 flex-grow-1">{{ materia.description }}</p>
                  <p class="fw-bold text-dark small mb-0 mt-auto d-flex align-items-center gap-1">
                    <i class="bi bi-check2-circle text-success fs-6"></i> {{ materia.details }}
                  </p>
                </div>
              </div>
            </div>

            <div v-if="curso.practica" class="col-12 mt-4">
              <div class="card border-0 bg-danger rounded-4 text-white shadow-lg p-2">
                <div class="card-body d-flex flex-column flex-sm-row align-items-center gap-4 text-center text-sm-start">
                  <div class="flex-shrink-0">
                    <i class="bi bi-arrow-right-circle-fill display-5 opacity-75"></i>
                  </div>
                  <div>
                    <h5 class="fw-bold mb-2">Práctica Arbitral Supervisada</h5>
                    <p class="mb-0 small text-white opacity-75 fw-bold">
                      {{ curso.practica }}
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div v-if="curso.docentes.length" class="row mt-5">
        <div class="col-12 mb-4 text-center">
          <h2 class="fw-bold text-white border-bottom border-danger pb-2 d-inline-block text-uppercase espaciado-1">Cuerpo Docente</h2>
        </div>

        <div v-for="profe in curso.docentes" :key="profe.name" class="col-lg-6 mb-3">
          <div class="card bg-dark border-secondary rounded-4 h-100 docente-horizontal-card">
            <div class="card-body d-flex align-items-center p-4 gap-3">
              <div class="flex-shrink-0">
                <img loading="lazy" decoding="async"
                  :src="profe.image"
                  :alt="profe.name"
                  class="rounded-circle border border-2 border-danger shadow-sm"
                  style="width: 75px; height: 75px; object-fit: cover;"
                />
              </div>
              <div>
                <h5 class="fw-bold text-white mb-0">{{ profe.name }}</h5>
                <p class="text-danger small fw-bold mb-2 text-uppercase">{{ profe.role }}</p>
                <p class="card-text text-white-50 small mb-0 fst-italic">"{{ profe.bio }}"</p>
              </div>
            </div>
          </div>
        </div>

        <div v-if="curso.staffInvitado" class="col-lg-8 mx-auto mt-4">
          <div class="card bg-dark border-danger rounded-4 h-100 docente-horizontal-card shadow-lg">
            <div class="card-body d-flex flex-column flex-sm-row align-items-center p-4 gap-4">
              <div class="flex-shrink-0 d-none d-sm-flex align-items-center justify-content-center bg-dark border border-danger text-danger rounded-circle" style="width: 60px; height: 60px;">
                <i :class="['bi', curso.staffInvitado.icon, 'fs-2']"></i>
              </div>
              <div class="text-center text-sm-start">
                <h5 class="fw-bold text-white mb-0">{{ curso.staffInvitado.name }}</h5>
                <p class="text-danger small fw-bold mb-2 text-uppercase">{{ curso.staffInvitado.role }}</p>
                <p class="card-text text-white-50 small mb-0 fst-italic">"{{ curso.staffInvitado.bio }}"</p>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div v-if="faqs.length" class="row mt-5 pt-4">
        <div class="col-12 mb-4 text-center">
          <h2 class="fw-bold text-white border-bottom border-danger pb-2 d-inline-block text-uppercase espaciado-1">Preguntas Frecuentes</h2>
        </div>
        <div class="col-lg-10 mx-auto">
          <div class="accordion accordion-flush rounded-4 overflow-hidden shadow-lg" id="faqAccordion" data-bs-theme="dark">
            <div v-for="(faq, index) in faqs" :key="index" class="accordion-item border-secondary bg-dark">
              <h2 class="accordion-header">
                <button
                  class="accordion-button collapsed fw-bold py-3"
                  type="button"
                  data-bs-toggle="collapse"
                  :data-bs-target="'#collapse' + index"
                >
                  <i :class="['bi', faq.icon, 'me-3 text-danger fs-5']"></i>
                  {{ faq.q }}
                </button>
              </h2>
              <div :id="'collapse' + index" class="accordion-collapse collapse" data-bs-parent="#faqAccordion">
                <div class="accordion-body text-white-50 small lh-lg">
                  {{ faq.a }}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

    </div>
  </div>
</template>

<script setup>
import { computed, onMounted } from 'vue'
import { useHead } from '@unhead/vue'
import { CURSOS_ESCUELA } from '@/utils/cursosEscuela'
import { MODALIDADES_CURSO } from '@/composables/useCursoArbitro'
import { useInscripcionesCurso } from '@/composables/useInscripcionesCurso'
import { fechaArg } from '@/utils/fechas'
import { textoInscripcion, RUTA_INSCRIPCION } from '@/utils/inscripcionesCurso'

// modalidad: 'anual' o 'intensivo' (la define la ruta)
const props = defineProps({
  modalidad: { type: String, default: 'anual' },
})

const curso = computed(() => CURSOS_ESCUELA[props.modalidad])
const nombreCurso = computed(() => MODALIDADES_CURSO[props.modalidad].etiqueta)
const totalModulos = computed(() => curso.value.materias.length + (curso.value.practica ? 1 : 0))
// El valor sale de lo cargado en Pagos del curso; mientras no esté, el texto de cursosEscuela.js
const { inscripciones, error: errorInscripciones, cargar } = useInscripcionesCurso()
const inscripcion = computed(() => inscripciones.value?.[props.modalidad])
const arancel = computed(() => inscripcion.value?.arancel?.texto || curso.value.info.price)
const faqs = computed(() => curso.value.faqs.map(f => ({ ...f, a: f.a.replace('{arancel}', arancel.value) })))
onMounted(cargar)

const datosCurso = computed(() => [
  { icono: 'bi-calendar-check', etiqueta: 'Inicio', valor: curso.value.info.startDate },
  { icono: 'bi-clock', etiqueta: 'Duración', valor: curso.value.info.duration },
  { icono: 'bi-people', etiqueta: 'Modalidad', valor: curso.value.info.modality },
  { icono: 'bi-alarm', etiqueta: 'Horario', valor: curso.value.info.schedule },
  { icono: 'bi-geo-alt', etiqueta: 'Lugar', valor: curso.value.info.place },
  { icono: 'bi-credit-card', etiqueta: 'Arancel', valor: arancel.value },
  { icono: 'bi-calendar-x', etiqueta: 'Fecha máxima de pago', valor: fechaArg(inscripcion.value?.arancel?.vence) },
].filter(d => d.valor))

const titulo = computed(() => `${nombreCurso.value} | Escuela de Formación Arbitral | AAAB`)
useHead({
  title: titulo,
  meta: [
    { name: 'description', content: () => curso.value.descripcionSeo },
    // --- ESTO ES LO QUE LEE WHATSAPP ---
    { property: 'og:title', content: titulo },
    { property: 'og:description', content: () => curso.value.descripcionSeo },
    { property: 'og:image', content: 'https://arbitroshandball.com.ar/logo.png' },
    { property: 'og:type', content: 'website' },
  ],
})
</script>


<style scoped>
/* ====================================================
   FONDO GENERAL Y SECCIÓN
   ==================================================== */
.dark-background-section {
  background-image: linear-gradient(rgba(15, 23, 42, 0.85), rgba(15, 23, 42, 0.85)), url('../../assets/fotos/cursos-background.webp');
  background-size: cover;
  background-position: center;
  background-attachment: fixed;
  min-height: 100vh;
}

/* ====================================================
   EFECTOS HOVER (TARJETAS)
   ==================================================== */
.course-card {
  transition: transform 0.3s ease-in-out, box-shadow 0.3s ease-in-out;
}
.course-card:hover {
  transform: translateY(-8px);
  box-shadow: 0 1rem 3rem rgba(0, 0, 0, 0.4) !important;
}

.materia-card {
  transition: all 0.3s ease;
}
.materia-card:hover {
  transform: translateY(-5px);
  background-color: #ffffff !important;
  box-shadow: 0 0.5rem 1rem rgba(0,0,0,0.15) !important;
}

.docente-horizontal-card {
  transition: all 0.3s ease;
}
.docente-horizontal-card:hover {
  transform: translateX(10px);
  border-color: #dc2626 !important;
}

/* ====================================================
   BOTONES
   ==================================================== */
.btn-enroll {
  transition: all 0.3s ease;
}
.btn-enroll:hover {
  transform: translateY(-2px);
  box-shadow: 0 5px 15px rgba(220, 38, 38, 0.4) !important;
}

</style>
