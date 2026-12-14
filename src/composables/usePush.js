// Notificaciones push en este dispositivo (panel del árbitro y panel del curso: el back sabe de quién es por el token).
// estado:
//  'cargando' | 'activo' | 'inactivo'
//  'bloqueado'       → el permiso fue negado: hay que habilitarlo desde el navegador
//  'instalar-ios'    → iPhone/iPad: solo funciona con la app instalada en la pantalla de inicio
//  'no-soportado'    → el navegador no tiene push
//  'no-configurado'  → el servidor todavía no tiene el push configurado
import { ref, computed } from 'vue'
import { api } from '@/api/api'
import { esAppInstalada } from '@/utils/app'

const estado = ref('cargando')
const procesando = ref(false)

const esIOS = () =>
  /iphone|ipad|ipod/i.test(navigator.userAgent) ||
  (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)

const soportaPush = () => 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window

// La clave VAPID viaja en base64url; el navegador la pide como bytes
const claveABytes = (base64) => {
  const relleno = '='.repeat((4 - (base64.length % 4)) % 4)
  const binario = atob((base64 + relleno).replace(/-/g, '+').replace(/_/g, '/'))
  return Uint8Array.from(binario, c => c.charCodeAt(0))
}

// El service worker se registra en AvisosApp; si todavía no está listo, se espera un poco
const registroServiceWorker = async () => {
  const registro = await navigator.serviceWorker.getRegistration()
  if (registro) return registro
  return Promise.race([
    navigator.serviceWorker.ready,
    new Promise((_, rechazar) => setTimeout(() => rechazar(new Error('Service worker no disponible')), 8000))
  ])
}

const nombreDispositivo = () => {
  const ua = navigator.userAgent
  const sistema = /android/i.test(ua) ? 'Android' : esIOS() ? 'iPhone/iPad' : /windows/i.test(ua) ? 'Windows' : /mac/i.test(ua) ? 'Mac' : 'Otro'
  const navegador = /edg\//i.test(ua) ? 'Edge' : /samsungbrowser/i.test(ua) ? 'Samsung' : /chrome|crios/i.test(ua) ? 'Chrome' : /firefox|fxios/i.test(ua) ? 'Firefox' : /safari/i.test(ua) ? 'Safari' : 'Navegador'
  return `${sistema} · ${navegador}${esAppInstalada() ? ' (app)' : ''}`
}

const guardarEnServidor = async (suscripcion) => {
  const datos = suscripcion.toJSON()
  const resultado = await api.post({
    entity: 'push',
    action: 'guardarSuscripcionPush',
    payload: { endpoint: datos.endpoint, keys: datos.keys, dispositivo: nombreDispositivo() }
  })
  if (!resultado.ok) throw new Error(resultado.message || 'No se pudo guardar la suscripción')
}

export function usePush() {
  const cargarEstado = async () => {
    if (!soportaPush()) {
      estado.value = esIOS() && !esAppInstalada() ? 'instalar-ios' : 'no-soportado'
      return
    }
    if (Notification.permission === 'denied') {
      estado.value = 'bloqueado'
      return
    }
    try {
      const registro = await registroServiceWorker()
      const suscripcion = await registro.pushManager.getSubscription()
      if (suscripcion && Notification.permission === 'granted') {
        estado.value = 'activo'
        // Se vuelve a mandar: por si el servidor la borró o el dispositivo pasó a otro árbitro
        guardarEnServidor(suscripcion).catch(err => console.error('Error al sincronizar la suscripción push:', err))
      } else {
        estado.value = 'inactivo'
      }
    } catch (err) {
      console.error('Error al consultar el push:', err)
      estado.value = 'no-soportado'
    }
  }

  // Tiene que llamarse desde un toque del usuario (el navegador pide permiso)
  const activar = async () => {
    procesando.value = true
    try {
      const resultado = await api.get({ entity: 'push', action: 'obtenerClavePush', payload: {} })
      // Error al consultar ≠ push sin configurar en el servidor (clave null)
      if (!resultado.ok) throw new Error(resultado.message || 'No se pudo consultar el servidor')
      const clave = resultado.payload?.clave
      if (!clave) {
        estado.value = 'no-configurado'
        return false
      }
      const permiso = await Notification.requestPermission()
      if (permiso !== 'granted') {
        estado.value = permiso === 'denied' ? 'bloqueado' : 'inactivo'
        return false
      }
      const registro = await registroServiceWorker()
      let suscripcion = await registro.pushManager.getSubscription()
      if (!suscripcion) {
        suscripcion = await registro.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: claveABytes(clave) })
      }
      await guardarEnServidor(suscripcion)
      estado.value = 'activo'
      return true
    } finally {
      procesando.value = false
    }
  }

  const desactivar = async () => {
    procesando.value = true
    try {
      await quitarDeEsteDispositivo()
      estado.value = 'inactivo'
    } finally {
      procesando.value = false
    }
  }

  return {
    estado,
    procesando,
    activo: computed(() => estado.value === 'activo'),
    cargarEstado,
    activar,
    desactivar
  }
}

// Borra la suscripción de este dispositivo (en el servidor y en el navegador).
// Se usa al desactivar y al cerrar sesión, para que no le lleguen avisos del árbitro que salió.
export const quitarDeEsteDispositivo = async () => {
  if (!soportaPush()) return
  const registro = await navigator.serviceWorker.getRegistration()
  const suscripcion = registro ? await registro.pushManager.getSubscription() : null
  if (!suscripcion) return
  try {
    await api.post({ entity: 'push', action: 'borrarSuscripcionPush', payload: { endpoint: suscripcion.endpoint } })
  } finally {
    await suscripcion.unsubscribe()
  }
}
