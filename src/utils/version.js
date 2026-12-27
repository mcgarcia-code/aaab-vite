// Versión nueva del sitio: se descarga de fondo y se aplica sola al cambiar de sección, sin avisos.
// Mientras alguien sigue en la misma pantalla no se recarga nada, así no se pierde lo que está haciendo.

const ESPERA_MS = 2500 // si la versión nueva tarda más en activarse, se sigue con la que está
const DESPUES_DE_GUARDAR_MS = 4000 // para que se llegue a leer el "Guardado" antes de recargar

let registro = null // registro del service worker
let otraPestania = false // otra pestaña ya activó la versión nueva: esta sigue con la vieja hasta cambiar de sección
let activando = false
let envios = 0
let ultimoEnvio = 0
const ocupados = new Set()

export const usarRegistro = (nuevo) => {
  registro = nuevo
  const teniaVersion = !!navigator.serviceWorker.controller
  navigator.serviceWorker.addEventListener('controllerchange', () => {
    if (teniaVersion && !activando) otraPestania = true
  })
}

// Algo que se perdería al recargar aunque se cambie de sección (ej. un video subiéndose)
export const marcarOcupado = (clave, ocupado) => {
  if (ocupado) ocupados.add(clave)
  else ocupados.delete(clave)
}

// api.js avisa cuando empieza y cuando termina cada envío
export const empiezaEnvio = () => { envios++ }
export const terminaEnvio = () => {
  envios--
  ultimoEnvio = Date.now()
}

export const hayVersionNueva = () => otraPestania || !!registro?.waiting
export const sePuedeActualizar = () => hayVersionNueva() && !activando && !ocupados.size && !envios && Date.now() - ultimoEnvio > DESPUES_DE_GUARDAR_MS

// Activa la versión descargada. Devuelve si quedó lista para recargar
export const activarVersion = () => {
  const nueva = registro?.waiting
  if (!nueva) return Promise.resolve(otraPestania)
  activando = true
  return new Promise((resolver) => {
    const terminar = (lista) => {
      clearTimeout(limite)
      activando = false
      resolver(lista)
    }
    const limite = setTimeout(() => terminar(false), ESPERA_MS)
    nueva.addEventListener('statechange', () => { if (nueva.state === 'activated') terminar(true) })
    nueva.postMessage({ type: 'SKIP_WAITING' })
  })
}

const seccionDe = (ruta) => ruta.matched.at(-1)?.path

// Al cambiar de sección con una versión nueva lista, la sección que se abre ya carga con esa versión
export const actualizarAlCambiarDeSeccion = (router, ventana = window) => {
  router.beforeResolve(async (to, from) => {
    if (!from.matched.length || seccionDe(to) === seccionDe(from) || !sePuedeActualizar()) return true
    if (!(await activarVersion())) return true
    // Si con "atrás" el navegador revive esta página de la memoria, se recarga: es la versión vieja
    ventana.addEventListener('pageshow', (e) => { if (e.persisted) ventana.location.reload() })
    const { pathname, search, hash } = ventana.location
    // Con "atrás" el navegador ya cambió la dirección: alcanza con recargar, y el historial queda igual
    if (pathname + search + hash === to.fullPath) ventana.location.reload()
    else ventana.location.assign(to.fullPath)
    return new Promise(() => {}) // la página se está yendo: no hace falta dibujar la sección dos veces
  })
}
