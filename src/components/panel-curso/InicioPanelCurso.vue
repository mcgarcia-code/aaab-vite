<template>
  <div class="inicio-grid py-3 animate__animated animate__fadeIn">

    <!-- ============ PRÓXIMA CLASE ============ -->
    <section class="area-hero">
      <!-- De baja: entra solo a ver su recorrido -->
      <div v-if="!cargando && estado === 'baja'" class="alert alert-secondary mb-3" role="status">
        <div class="fw-bold">Estás dado/a de baja del curso</div>
        <div v-if="motivoBaja" class="small text-break">Motivo: {{ motivoBaja }}</div>
        <div class="small">Podés seguir viendo tu recorrido. Ante cualquier consulta comunicate con la coordinación.</div>
      </div>
      <div v-if="cargando" class="tarjeta-hero placeholder-glow" aria-hidden="true">
        <span class="placeholder col-5 rounded mb-3"></span>
        <div class="d-flex gap-3 align-items-center mb-3">
          <span class="placeholder rounded-3" style="width: 64px; height: 76px;"></span>
          <div class="flex-grow-1">
            <span class="placeholder col-10 rounded mb-2"></span>
            <span class="placeholder col-6 rounded"></span>
          </div>
        </div>
        <span class="placeholder col-12 rounded-3" style="height: 46px;"></span>
      </div>

      <div v-else-if="proximaClase" class="tarjeta-hero">
        <div class="d-flex justify-content-between align-items-center gap-2 mb-3">
          <span class="hero-label">Próxima clase</span>
          <span v-if="textoRelativo(proximaClase.fecha)" class="hero-pill">{{ textoRelativo(proximaClase.fecha) }}</span>
        </div>

        <div class="d-flex gap-3 align-items-center mb-3">
          <div class="bloque-fecha">
            <span class="bloque-dia">{{ diaSemana(proximaClase.fecha) }}</span>
            <span class="bloque-numero">{{ proximaClase.fecha.substring(8, 10) }}</span>
            <span class="bloque-mes">{{ MESES_CORTOS[Number(proximaClase.fecha.substring(5, 7)) - 1] }}</span>
          </div>

          <div class="d-flex flex-column gap-1 min-w-0">
            <span class="hero-partido">{{ proximaClase.titulo || 'Clase del curso' }}</span>
            <span class="hero-dato"><i class="bi bi-clock"></i>{{ horarioClase(proximaClase) || 'Horario a confirmar' }}</span>
            <span class="hero-dato flex-wrap">
              <i class="bi bi-geo-alt"></i>
              <span class="text-break">{{ proximaClase.lugar || (proximaClase.modalidad === 'virtual' ? 'Virtual' : 'Lugar a confirmar') }}</span>
              <a v-if="proximaClase.enlace" :href="proximaClase.enlace" target="_blank" rel="noopener noreferrer" class="link-mapa">Entrar a la clase</a>
            </span>
          </div>
        </div>

        <RouterLink to="/panel-curso/agenda" class="btn btn-danger w-100 rounded-3 fw-bold py-2 d-flex align-items-center justify-content-center gap-2">
          Ver agenda <i class="bi bi-chevron-right"></i>
        </RouterLink>
      </div>

      <div v-else-if="errorCarga" class="tarjeta-hero">
        <EstadoError titulo="No se pudo cargar tu inicio" @reintentar="cargarInicio" />
      </div>

      <div v-else class="tarjeta-hero d-flex align-items-center gap-3">
        <div class="bloque-fecha bloque-fecha-vacio">
          <i class="bi bi-calendar-x fs-3"></i>
        </div>
        <div class="flex-grow-1">
          <span class="hero-label d-block mb-1">Próxima clase</span>
          <span class="hero-dato d-block">No hay clases próximas cargadas.</span>
          <RouterLink to="/panel-curso/agenda" class="link-hero">Ver agenda</RouterLink>
        </div>
      </div>

      <!-- Aprobó el curso: próximo paso -->
      <RouterLink v-if="aprobado" :to="ITEM_REGISTRO_ARBITRO.to" class="aviso-registro mt-3">
        <i class="bi bi-patch-check-fill"></i>
        <span class="flex-grow-1">
          <span class="d-block fw-bold">Registrarme como árbitro</span>
          <span class="d-block small">¡Aprobaste el curso! Completá tu registro con tu email personal.</span>
        </span>
        <i class="bi bi-chevron-right"></i>
      </RouterLink>
    </section>

    <!-- ============ MI CURSO (cómo voy y qué me falta) ============ -->
    <section v-if="situacion" class="area-curso">
      <MiCursoInicio :situacion="situacion" />
    </section>

    <!-- ============ ACCESOS RÁPIDOS ============ -->
    <section class="area-rapidos">
      <AccesosRapidos :disponibles="accesosDisponibles" :predeterminados="accesosPredeterminados" :clave-almacenamiento="claveAccesos" />
    </section>

    <!-- ============ AVISOS Y EVENTOS ============ -->
    <aside v-if="!errorCarga" class="area-avisos">
      <div class="tarjeta-avisos">
        <h2 class="titulo-avisos mb-3">Avisos y eventos</h2>

        <PestanasAvisos v-model="tabActiva" :pestanas="tabs" />

        <div class="avisos-scroll">
          <EstadoCargando v-if="cargando" texto="Cargando avisos" />

          <template v-else>
            <!-- CLASES -->
            <div v-show="tabActiva === 'clases'" :class="{ 'lista-recortada': !expandidos.includes('clases') }">
              <RouterLink v-for="c in otrasClases" :key="c.id" to="/panel-curso/agenda" class="evento text-decoration-none">
                <div class="cal-box">
                  <span class="day">{{ c.fecha.substring(8, 10) }}</span>
                  <span class="month">{{ MESES_CORTOS[Number(c.fecha.substring(5, 7)) - 1] }}</span>
                </div>
                <div class="event-info">
                  <strong>{{ c.titulo || 'Clase del curso' }}</strong>
                  <p class="mb-0">{{ horarioClase(c) || 'Horario a confirmar' }} · {{ c.lugar || (c.modalidad === 'virtual' ? 'Virtual' : 'Lugar a confirmar') }}</p>
                </div>
              </RouterLink>
              <p v-if="!otrasClases.length" class="empty-msg">{{ proximaClase ? 'No hay más clases cargadas por ahora.' : 'No hay clases próximas cargadas.' }}</p>
            </div>
            <BotonVerTodos v-if="tabActiva === 'clases'" :cantidad="otrasClases.length" :expandido="expandidos.includes('clases')" @alternar="alternarExpandido('clases')" />

            <!-- CUMPLEAÑOS -->
            <div v-show="tabActiva === 'cumpleanos'" :class="{ 'lista-recortada': !expandidos.includes('cumpleanos') }">
              <div v-for="c in cumpleanosProximos" :key="c.nombre + c.dia" class="evento">
                <div :class="['cal-box', { 'today-bg': c.esHoy }]">
                  <span class="day">{{ String(c.dia).padStart(2, '0') }}</span>
                  <span class="month">{{ c.esHoy ? 'HOY' : MESES_CORTOS[new Date().getMonth()] }}</span>
                </div>
                <div class="event-info">
                  <strong>{{ c.nombre }}<template v-if="c.soyYo"> (vos)</template></strong>
                  <p class="mb-0">{{ c.esHoy ? '¡Cumple años hoy!' : textoRelativoCumple(c.dia) }}</p>
                </div>
              </div>
              <p v-if="!cumpleanosProximos.length" class="empty-msg">No hay más cumpleaños de alumnos regulares este mes.</p>
            </div>
            <BotonVerTodos v-if="tabActiva === 'cumpleanos'" :cantidad="cumpleanosProximos.length" :expandido="expandidos.includes('cumpleanos')" @alternar="alternarExpandido('cumpleanos')" />
          </template>
        </div>
      </div>
    </aside>

  </div>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import { MESES_CORTOS } from '@/utils/fechas'
import { useHead } from '@unhead/vue'
import { api } from '@/api/api'
import { auth } from '@/api/auth'
import AccesosRapidos from '@/components/comunes/AccesosRapidos.vue'
import { CLAVE_PRECARGA_REGISTRO, precargaRegistroArbitro } from '@/composables/useCursoArbitro'
import { horarioClase } from '@/composables/useCronogramaCurso'
import { useModulosCurso, ITEM_REGISTRO_ARBITRO } from '@/composables/useModulosCurso'
import EstadoCargando from '@/components/comunes/EstadoCargando.vue'
import PestanasAvisos from '@/components/comunes/PestanasAvisos.vue'
import EstadoError from '@/components/comunes/EstadoError.vue'
import BotonVerTodos from '@/components/comunes/BotonVerTodos.vue'
import MiCursoInicio from '@/components/panel-curso/MiCursoInicio.vue'

useHead({ title: 'Inicio Curso | AAAB' })

const DIAS_CORTOS = ['DOM', 'LUN', 'MAR', 'MIÉ', 'JUE', 'VIE', 'SÁB']

const cargando = ref(true)
const estado = ref('')
const motivoBaja = ref('')
const proximasClases = ref([])
const cumpleanos = ref([])
// Mi curso: seguimiento propio y lo próximo (null si no es regular o si falló)
const situacion = ref(null)

const { gruposModulos, accesosRapidos, aprobado } = useModulosCurso(estado)

// Accesos rápidos personalizables: todos los módulos + datos y credencial
const accesosDisponibles = computed(() => [
  ...gruposModulos.value.flatMap(g => g.items),
  { to: '/panel-curso/datos-curso', title: 'Datos personales', icon: 'bi bi-person-lines-fill' },
  { to: '/panel-curso/credencial-curso', title: 'Credencial digital', icon: 'bi bi-person-badge' }
])
const accesosPredeterminados = accesosRapidos.map(a => a.to)
const claveAccesos = `panelCurso.accesos.${auth.getUser()?.id ?? 'anonimo'}`

const proximaClase = computed(() => proximasClases.value[0] || null)

// La próxima clase ya está destacada arriba: en Avisos solo van las siguientes
const otrasClases = computed(() => proximasClases.value.slice(1))

// Cumpleaños del mes: solo el de hoy y los que faltan (los que ya pasaron no se muestran)
const cumpleanosProximos = computed(() => {
  const hoy = new Date().getDate()
  return cumpleanos.value.filter(c => c.esHoy || Number(c.dia) >= hoy)
})

// ─── Avisos: pestañas ────────────────────────────────────────────
const tabActiva = ref('clases')
const tabs = computed(() => [
  { clave: 'clases', etiqueta: 'Clases', cantidad: otrasClases.value.length },
  { clave: 'cumpleanos', etiqueta: 'Cumples', cantidad: cumpleanosProximos.value.length }
])

// Pestañas desplegadas con "Ver todos" (solo celular: ahí la lista no scrollea por dentro)
const expandidos = ref([])
const alternarExpandido = (clave) => {
  expandidos.value = expandidos.value.includes(clave)
    ? expandidos.value.filter(c => c !== clave)
    : [...expandidos.value, clave]
}

// ─── Fechas ──────────────────────────────────────────────────────
const fechaLocal = (iso) => {
  const [a, m, d] = String(iso).split('-').map(Number)
  return new Date(a, m - 1, d)
}

const diaSemana = (iso) => DIAS_CORTOS[fechaLocal(iso).getDay()]

const diasHasta = (fecha) => {
  const hoy = new Date()
  hoy.setHours(0, 0, 0, 0)
  return Math.round((fecha - hoy) / 86400000)
}

const textoRelativo = (iso) => {
  const dias = diasHasta(fechaLocal(iso))
  if (dias <= 0) return 'Hoy'
  if (dias === 1) return 'Mañana'
  return `En ${dias} días`
}

// Cumpleaños del mes que todavía no llegaron: "Mañana", "En 3 días"
const textoRelativoCumple = (dia) => {
  const hoy = new Date()
  const dias = diasHasta(new Date(hoy.getFullYear(), hoy.getMonth(), dia))
  return dias === 1 ? 'Mañana' : `En ${dias} días`
}

// ─── Datos del inicio ────────────────────────────────────────────
const errorCarga = ref(false)
const cargarInicio = async () => {
  cargando.value = true
  errorCarga.value = false
  try {
    const res = await api.get({ entity: 'perfil_curso_arbitro', action: 'obtenerInicioCurso', payload: {} })
    if (!res?.ok) throw new Error(res?.message)
    estado.value = res.payload.estado
    motivoBaja.value = res.payload.motivoBaja || ''
    proximasClases.value = res.payload.proximasClases || []
    cumpleanos.value = res.payload.cumpleanos || []
    situacion.value = res.payload.situacion || null
    // Si alguien cumple hoy, se abre directamente esa pestaña
    if (cumpleanos.value.some(c => c.esHoy)) tabActiva.value = 'cumpleanos'
    // Alumno aprobado: deja listos sus datos para precargar el registro de árbitros
    if (res.payload.precargaArbitro) {
      sessionStorage.setItem(CLAVE_PRECARGA_REGISTRO, JSON.stringify(precargaRegistroArbitro(res.payload.precargaArbitro)))
    }
  } catch (e) {
    console.error('cargarInicio:', e)
    errorCarga.value = true
  } finally {
    cargando.value = false
  }
}

onMounted(cargarInicio)
</script>

<style scoped src="@/assets/css/inicio.css"></style>
<style scoped>
/* ============ LAYOUT (mobile first) ============ */
/* Celular: próxima clase → mi curso → accesos → avisos */
.inicio-grid {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  grid-template-areas:
    "hero"
    "curso"
    "rapidos"
    "avisos";
  gap: 24px;
}
.area-curso { grid-area: curso; }

/* Escritorio: próxima clase y Mi curso a la izquierda, avisos a la derecha (los avisos no flotan),
   los accesos rápidos debajo a todo el ancho */
@media (min-width: 992px) {
  .inicio-grid {
    grid-template-columns: minmax(0, 2fr) minmax(0, 1fr);
    grid-template-areas:
      "hero avisos"
      "curso avisos"
      "rapidos rapidos";
    align-items: start;
  }
  .area-avisos { align-self: stretch; }
}

.aviso-registro {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 14px 16px;
  border-radius: 16px;
  background: var(--o-verde-fondo, #ecfdf5);
  border: 1px solid var(--o-verde-borde, #a7f3d0);
  color: var(--o-verde-texto, #065f46);
  text-decoration: none;
}
.aviso-registro > .bi:first-child { font-size: 1.5rem; color: var(--o-verde-texto, #059669); }
.aviso-registro:hover { background: var(--o-verde-fondo, #d1fae5); color: #064e3b; }
</style>
