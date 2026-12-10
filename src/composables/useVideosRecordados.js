import { auth } from '@/api/auth'

// Videos recordados de AAAB TV (Revisar evento): el navegador guarda una referencia al archivo
// elegido (no el video, que sigue en la computadora del usuario) para volver a abrirlo sin buscarlo.
// - Solo en navegadores con la API de archivos (Chrome y Edge de computadora). En el resto
//   (celular, Firefox, Safari) no se recuerda nada y se elige el archivo como siempre.
// - La referencia queda en IndexedDB, por usuario, evento y cámara.
// - El permiso de lectura lo da el usuario: si el navegador ya lo tiene, el video se abre solo;
//   si no, hace falta un toque (abrirRecordado dentro de un clic) para que lo vuelva a pedir.

const BASE = 'aaab-tv'
const ALMACEN = 'videos'

export const recordarDisponible = typeof window !== 'undefined' && 'showOpenFilePicker' in window && 'indexedDB' in window

// Clave de un video: usuario + evento + cámara ('principal' o el id de la cámara extra)
export const claveVideo = (idEvento, camara = 'principal') => {
  const usuario = auth.getUser() || {}
  return [usuario.esAutoridad ? 'admin' : 'arbitro', usuario.id ?? 'anonimo', idEvento, camara].join('|')
}

const abrirBase = () => new Promise((resolver, rechazar) => {
  const pedido = indexedDB.open(BASE, 1)
  pedido.onupgradeneeded = () => pedido.result.createObjectStore(ALMACEN)
  pedido.onsuccess = () => resolver(pedido.result)
  pedido.onerror = () => rechazar(pedido.error)
})

// Una operación sobre el almacén: 'get', 'put' o 'delete'
const operar = async (metodo, ...argumentos) => {
  const base = await abrirBase()
  try {
    return await new Promise((resolver, rechazar) => {
      const pedido = base.transaction(ALMACEN, metodo === 'get' ? 'readonly' : 'readwrite').objectStore(ALMACEN)[metodo](...argumentos)
      pedido.onsuccess = () => resolver(pedido.result)
      pedido.onerror = () => rechazar(pedido.error)
    })
  } finally {
    base.close()
  }
}

// Abre el selector de archivos del sistema. Devuelve { archivo, referencia } o null si se canceló
export const elegirConSelector = async () => {
  try {
    const [referencia] = await window.showOpenFilePicker({
      types: [{ description: 'Video', accept: { 'video/*': ['.mp4', '.mov', '.m4v', '.webm', '.mkv'] } }],
      excludeAcceptAllOption: false,
      multiple: false
    })
    return { archivo: await referencia.getFile(), referencia }
  } catch (e) {
    if (e?.name === 'AbortError') return null
    throw e
  }
}

export const recordar = async (clave, referencia) => {
  if (!recordarDisponible || !clave || !referencia) return
  try { await operar('put', referencia, clave) } catch { /* sin almacenamiento: no se recuerda */ }
}

export const olvidar = async (clave) => {
  if (!recordarDisponible || !clave) return
  try { await operar('delete', clave) } catch { /* nada que borrar */ }
}

// El video recordado para esa clave: { nombre, listo } (listo = ya hay permiso y se puede abrir sin tocar) o null
export const consultarRecordado = async (clave) => {
  if (!recordarDisponible || !clave) return null
  try {
    const referencia = await operar('get', clave)
    if (!referencia) return null
    const permiso = await referencia.queryPermission({ mode: 'read' })
    return { nombre: referencia.name, listo: permiso === 'granted' }
  } catch {
    return null
  }
}

// Devuelve el File del video recordado, o null si no hay, se negó el permiso o el archivo ya no está
// (en ese caso se olvida). Sin permiso previo, llamarla desde un clic: el navegador lo pide
export const abrirRecordado = async (clave, { pedirPermiso = true } = {}) => {
  if (!recordarDisponible || !clave) return null
  let referencia = null
  try {
    referencia = await operar('get', clave)
    if (!referencia) return null
    let permiso = await referencia.queryPermission({ mode: 'read' })
    if (permiso !== 'granted' && pedirPermiso) permiso = await referencia.requestPermission({ mode: 'read' })
    if (permiso !== 'granted') return null
    return await referencia.getFile()
  } catch (e) {
    // El archivo se movió o se borró: no tiene sentido seguir recordándolo
    if (referencia && e?.name === 'NotFoundError') await olvidar(clave)
    return null
  }
}
