<template>
  <div class="avisos-app" aria-live="polite">
    <!-- Sin conexión -->
    <div v-if="sinConexion" class="aviso aviso-oscuro" role="status">
      <i class="bi bi-wifi-off" aria-hidden="true"></i>
      <span class="flex-grow-1">Sin conexión. Lo que ya tenías abierto sigue funcionando; los datos nuevos se cargan al volver la señal.</span>
    </div>

    <!-- Versión nueva: se aplica sola al cambiar de sección. Se avisa solo a quien lleva horas en la misma pantalla de un panel -->
    <div v-if="mostrarVersion" class="aviso" role="status">
      <i class="bi bi-arrow-repeat text-danger" aria-hidden="true"></i>
      <span class="flex-grow-1">Hay una versión nueva del sitio.</span>
      <button type="button" class="btn btn-danger rounded-pill btn-sm fw-bold" @click="actualizar">Actualizar</button>
      <button type="button" class="btn-close" aria-label="Más tarde" title="Más tarde" @click="pantallaVieja = false"></button>
    </div>

    <!-- Instalar la app (solo dentro de los paneles) -->
    <div v-else-if="mostrarInstalar" class="aviso" role="status">
      <img src="/android-chrome-192x192.png" alt="" class="icono-app">
      <span class="flex-grow-1">
        <strong class="d-block">Instalá la app de la AAAB</strong>
        <template v-if="esIos">Tocá <i class="bi bi-box-arrow-up" aria-label="Compartir"></i> y después <strong>“Agregar a inicio”</strong>.</template>
        <template v-else>Abrila como una app y usala aunque se corte la señal.</template>
      </span>
      <button v-if="!esIos" type="button" class="btn btn-danger rounded-pill btn-sm fw-bold" @click="instalar">Instalar</button>
      <button type="button" class="btn-close" aria-label="No mostrar por ahora" title="No mostrar por ahora" @click="descartarInstalacion"></button>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, watch, onMounted, onBeforeUnmount } from 'vue'
import { useRoute } from 'vue-router'
import { useRegisterSW } from 'virtual:pwa-register/vue'
import { esAppInstalada } from '@/utils/app'
import { activarVersion, hayVersionNueva, usarRegistro } from '@/utils/version'

// Avisos de la app instalable (PWA): versión nueva, sin conexión e invitación a instalar.
const route = useRoute()

// ─── Service worker: actualizaciones ───────────────────────
// Busca una versión nueva publicada: al abrir, cada 15 minutos, cuando la app vuelve
// a primer plano y al cambiar de sección (como mucho una vez cada 2 minutos).
// Aplicarla es tarea de utils/version.js
const CADA_15_MIN = 15 * 60 * 1000
const ESPERA_MINIMA = 2 * 60 * 1000
const AVISAR_DESPUES_DE = 2 * 60 * 60 * 1000
let registroSW = null
let ultimaBusqueda = 0

const buscarVersionNueva = (forzar = false) => {
  if (!registroSW || !navigator.onLine) return
  if (!forzar && Date.now() - ultimaBusqueda < ESPERA_MINIMA) return
  ultimaBusqueda = Date.now()
  registroSW.update().catch(() => {
    // Sin conexión o servidor caído: se vuelve a intentar en la próxima búsqueda
  })
}

let enPantallaDesde = Date.now()
const pantallaVieja = ref(false)
const mostrarVersion = computed(() => pantallaVieja.value && route.path.startsWith('/panel-'))

useRegisterSW({
  onNeedReload: () => {}, // sin esto se recargarían también las otras pestañas abiertas
  onRegisteredSW(_url, registro) {
    if (!registro) return
    registroSW = registro
    usarRegistro(registro)
    ultimaBusqueda = Date.now()
    setInterval(() => {
      buscarVersionNueva(true)
      if (hayVersionNueva() && Date.now() - enPantallaDesde > AVISAR_DESPUES_DE) {
        pantallaVieja.value = true
        enPantallaDesde = Date.now() // si lo cierra, se vuelve a avisar recién en otras 2 horas
      }
    }, CADA_15_MIN)
  }
})
const actualizar = async () => {
  await activarVersion()
  window.location.reload()
}

const alVolverAlFrente = () => {
  if (document.visibilityState === 'visible') buscarVersionNueva()
}
watch(() => route.path, () => {
  enPantallaDesde = Date.now()
  pantallaVieja.value = false
  buscarVersionNueva()
})

// ─── Conexión ──────────────────────────────────────────────
const sinConexion = ref(typeof navigator !== 'undefined' && !navigator.onLine)
const alCambiarConexion = () => { sinConexion.value = !navigator.onLine }

// ─── Instalación ───────────────────────────────────────────
const CLAVE_DESCARTE = 'aaab.instalar.descartado'
const DIAS_SIN_INSISTIR = 30

const esIos = /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)
const yaInstalada = esAppInstalada()
const eventoInstalacion = ref(null)

const descartadoReciente = () => {
  try {
    const fecha = Number(localStorage.getItem(CLAVE_DESCARTE) || 0)
    return Date.now() - fecha < DIAS_SIN_INSISTIR * 24 * 60 * 60 * 1000
  } catch {
    return false
  }
}
const descartado = ref(descartadoReciente())

const mostrarInstalar = computed(() =>
  !yaInstalada && !descartado.value && route.path.startsWith('/panel-') && (esIos || !!eventoInstalacion.value)
)

const alPoderInstalar = (e) => {
  e.preventDefault()
  eventoInstalacion.value = e
}

const instalar = async () => {
  const evento = eventoInstalacion.value
  if (!evento) return
  evento.prompt()
  await evento.userChoice.catch(() => null)
  eventoInstalacion.value = null
}

const descartarInstalacion = () => {
  descartado.value = true
  try {
    localStorage.setItem(CLAVE_DESCARTE, String(Date.now()))
  } catch {
    // Sin almacenamiento: se vuelve a ofrecer en la próxima visita
  }
}

onMounted(() => {
  window.addEventListener('online', alCambiarConexion)
  window.addEventListener('offline', alCambiarConexion)
  window.addEventListener('beforeinstallprompt', alPoderInstalar)
  window.addEventListener('appinstalled', descartarInstalacion)
  document.addEventListener('visibilitychange', alVolverAlFrente)
})
onBeforeUnmount(() => {
  window.removeEventListener('online', alCambiarConexion)
  window.removeEventListener('offline', alCambiarConexion)
  window.removeEventListener('beforeinstallprompt', alPoderInstalar)
  window.removeEventListener('appinstalled', descartarInstalacion)
  document.removeEventListener('visibilitychange', alVolverAlFrente)
})
</script>

<style scoped>
/* Arriba de la barra inferior del celular; en escritorio, abajo a la izquierda */
.avisos-app {
  position: fixed;
  left: 12px;
  right: 12px;
  bottom: calc(76px + env(safe-area-inset-bottom));
  z-index: 1080;
  display: flex;
  flex-direction: column;
  gap: 8px;
  pointer-events: none;
}
@media (min-width: 992px) {
  .avisos-app { left: 24px; right: auto; bottom: 24px; width: 420px; }
}

.aviso {
  pointer-events: auto;
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 10px 12px;
  border-radius: 16px;
  background: var(--o-tarjeta, #fff);
  border: 1px solid var(--o-borde, #e2e8f0);
  box-shadow: 0 10px 28px rgba(15, 23, 42, 0.18);
  font-size: 0.85rem;
  color: var(--o-texto, #0f172a);
}
.aviso > .bi { font-size: 1.25rem; }
.aviso-oscuro { background: #0f172a; border-color: var(--o-texto, #0f172a); color: #e2e8f0; }
.icono-app { width: 36px; height: 36px; border-radius: 8px; flex-shrink: 0; }
</style>
