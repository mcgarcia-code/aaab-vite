// src/api/auth.js
import { esAppInstalada } from '@/utils/app'

const USER_TOKEN = 'token_aaab'
const USER_KEY = 'user_aaab'
// Cuentas con sesión iniciada en este dispositivo (para cambiar de una a otra sin volver a escribir la clave).
// [{ clave, token, user }]. La cuenta activa es la de USER_TOKEN / USER_KEY.
const CUENTAS_KEY = 'cuentas_aaab'
const LIMITE_INACTIVIDAD = 60 * 60 * 1000 // 60 minutos
const REINICIO_MINIMO = 5000 // el timer se reinicia como mucho cada 5 s (no en cada movimiento del mouse)
const EVENTOS_ACTIVIDAD = ['mousemove', 'keydown', 'click', 'touchstart', 'scroll']

// Dónde vive la sesión:
// - Navegador: sessionStorage → se cierra al cerrar la pestaña y por 60 min de inactividad.
// - App instalada: localStorage → queda abierta como cualquier app del celular, hasta "Cerrar sesión".
const EN_APP = esAppInstalada()
const almacen = () => (EN_APP ? localStorage : sessionStorage)

const leerClave = (clave) => {
  try {
    return almacen().getItem(clave)
  } catch {
    return null
  }
}

const leerJson = (clave) => {
  const valor = leerClave(clave)
  if (!valor || valor === 'undefined') return null
  try {
    return JSON.parse(valor)
  } catch {
    return null
  }
}

// Panel al que va cada tipo de cuenta
export const rutaDe = (user) => {
  if (user?.rol === 'alumno_curso') return '/panel-curso'
  return user?.esAutoridad ? '/panel-admin' : '/panel-arbitro'
}

// Identifica la cuenta: el id solo no alcanza (árbitros y usuarios del panel están en tablas distintas)
const claveCuenta = (user) => {
  const tipo = user?.rol === 'alumno_curso' ? 'curso' : user?.esAutoridad ? 'admin' : 'arbitro'
  return `${tipo}-${user?.id ?? ''}`
}

const leerCuentas = () => {
  const cuentas = leerJson(CUENTAS_KEY)
  return Array.isArray(cuentas) ? cuentas.filter(c => c?.token && c?.user) : []
}

const guardarCuentas = (cuentas) => {
  try {
    if (cuentas.length) almacen().setItem(CUENTAS_KEY, JSON.stringify(cuentas))
    else almacen().removeItem(CUENTAS_KEY)
  } catch {
    // Sin almacenamiento: solo queda la sesión activa
  }
}

// Agrega o actualiza una cuenta en la lista (la activa queda primera)
const recordarCuenta = (token, user) => {
  if (!token || !user) return
  const clave = claveCuenta(user)
  guardarCuentas([{ clave, token, user }, ...leerCuentas().filter(c => c.clave !== clave)])
}

const activar = (cuenta) => {
  almacen().setItem(USER_KEY, JSON.stringify(cuenta.user))
  almacen().setItem(USER_TOKEN, cuenta.token)
}

const borrarSesionActiva = () => {
  try {
    almacen().removeItem(USER_KEY)
    almacen().removeItem(USER_TOKEN)
  } catch {
    // Sin almacenamiento: no hay nada guardado que borrar
  }
}

let temporizador = null
let ultimoReinicio = 0
let escuchando = false

// Por inactividad (solo en el navegador) se cierran todas las cuentas del dispositivo
const programarCierre = () => {
  clearTimeout(temporizador)
  ultimoReinicio = Date.now()
  temporizador = setTimeout(() => {
    sessionStorage.setItem('aviso_sesion', 'inactividad')
    auth.logout({ todas: true })
  }, LIMITE_INACTIVIDAD)
}

const alHaberActividad = () => {
  if (Date.now() - ultimoReinicio >= REINICIO_MINIMO) programarCierre()
}

export const auth = {
  setUser(userData) {
    almacen().setItem(USER_KEY, JSON.stringify(userData.arbitro))
    almacen().setItem(USER_TOKEN, userData.token)
    recordarCuenta(userData.token, userData.arbitro)
    window.dispatchEvent(new Event('storage'))
    this.startInactivityTimer()
  },

  // Actualiza solo los datos del usuario en sesión, sin tocar el token.
  updateUser(arbitro) {
    almacen().setItem(USER_KEY, JSON.stringify(arbitro))
    const token = leerClave(USER_TOKEN)
    const clave = claveCuenta(arbitro)
    guardarCuentas(leerCuentas().map(c => (c.clave === clave ? { clave, token: token || c.token, user: arbitro } : c)))
    window.dispatchEvent(new Event('storage'))
  },

  // Cuentas con sesión iniciada en este dispositivo: [{ clave, user, activa }].
  // Una sesión iniciada antes de que existiera la lista se suma sola.
  cuentas() {
    const token = leerClave(USER_TOKEN)
    const user = this.getUser()
    if (token && user && !leerCuentas().some(c => c.clave === claveCuenta(user))) recordarCuenta(token, user)
    const claveActiva = user ? claveCuenta(user) : null
    return leerCuentas().map(c => ({ clave: c.clave, user: c.user, activa: c.clave === claveActiva }))
  },

  // Pasa a otra cuenta guardada y abre su panel desde cero (así no se mezclan permisos ni datos)
  cambiarCuenta(clave) {
    const cuenta = leerCuentas().find(c => c.clave === clave)
    if (!cuenta) return
    activar(cuenta)
    recordarCuenta(cuenta.token, cuenta.user)
    window.location.href = rutaDe(cuenta.user)
  },

  // Abre el login para sumar otra cuenta sin cerrar la actual
  agregarCuenta() {
    window.location.href = '/login-arbitro?agregar=1'
  },

  getUser() {
    const user = leerClave(USER_KEY)
    if (!user || user === 'undefined') return null
    try {
      return JSON.parse(user)
    } catch {
      return null
    }
  },

  getToken() {
    return leerClave(USER_TOKEN)
  },

  isLoggedIn() {
    return !!leerClave(USER_TOKEN)
  },

  // Cierra la cuenta activa. Si quedan otras en el dispositivo, pasa a la siguiente;
  // con { todas: true } (o si no queda ninguna) cierra todo y va al login.
  logout({ todas = false } = {}) {
    const user = this.getUser()
    const restantes = todas ? [] : leerCuentas().filter(c => !user || c.clave !== claveCuenta(user))
    borrarSesionActiva()
    guardarCuentas(restantes)
    this.stopInactivityTimer()
    if (restantes.length) {
      activar(restantes[0])
      window.dispatchEvent(new Event('storage'))
      window.location.href = rutaDe(restantes[0].user)
      return
    }
    window.dispatchEvent(new Event('storage'))
    window.location.href = '/login-arbitro'
  },

  // Cierra la sesión tras 60 min sin actividad (solo en el navegador; en la app la sesión queda abierta).
  // Los listeners se registran una sola vez.
  startInactivityTimer() {
    if (EN_APP) return
    programarCierre()
    if (escuchando) return
    EVENTOS_ACTIVIDAD.forEach(evento => window.addEventListener(evento, alHaberActividad, { passive: true }))
    escuchando = true
  },

  stopInactivityTimer() {
    clearTimeout(temporizador)
    EVENTOS_ACTIVIDAD.forEach(evento => window.removeEventListener(evento, alHaberActividad))
    escuchando = false
  },

  // Motivo por el que se cerró la sesión (para mostrarlo en el login una sola vez)
  tomarAvisoSesion() {
    const aviso = sessionStorage.getItem('aviso_sesion')
    sessionStorage.removeItem('aviso_sesion')
    return aviso
  }
}
