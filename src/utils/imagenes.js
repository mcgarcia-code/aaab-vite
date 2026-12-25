const LADO_MAX = 1800 // px del lado más largo

// Celulares viejos sin createImageBitmap: se lee con una imagen común
const leerImagen = async (original) => {
  try {
    return await createImageBitmap(original, { imageOrientation: 'from-image' })
  } catch {
    const url = URL.createObjectURL(original)
    try {
      const img = new Image()
      img.src = url
      await img.decode()
      return img
    } finally {
      URL.revokeObjectURL(url)
    }
  }
}

// Achica la foto antes de subirla (una de 4 MB queda en unos 300 KB) y la deja en JPG.
// Tira un error si el archivo no se puede leer como imagen
export const comprimirImagen = async (original) => {
  const bitmap = await leerImagen(original)
  const escala = Math.min(1, LADO_MAX / Math.max(bitmap.width, bitmap.height))
  const canvas = document.createElement('canvas')
  canvas.width = Math.round(bitmap.width * escala)
  canvas.height = Math.round(bitmap.height * escala)
  const ctx = canvas.getContext('2d')
  ctx.fillStyle = '#ffffff'
  ctx.fillRect(0, 0, canvas.width, canvas.height)
  ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height)
  bitmap.close?.()
  const blob = await new Promise(resolver => canvas.toBlob(resolver, 'image/jpeg', 0.85))
  if (!blob) throw new Error('sin imagen')
  const nombre = original.name.replace(/\.[^.]+$/, '') + '.jpg'
  return new File([blob], nombre, { type: 'image/jpeg' })
}

const MAX_BYTES = 5 * 1024 * 1024

// Deja listo para subir un comprobante: el PDF tal cual y la foto achicada. Tira un error con el mensaje para mostrar
export const prepararArchivo = async (original) => {
  if (original.type === 'application/pdf') {
    if (original.size > MAX_BYTES) throw new Error('El PDF supera los 5 MB. Probá con una foto.')
    return original
  }
  if (!original.type.startsWith('image/')) throw new Error('Ese archivo no es una foto ni un PDF.')
  try {
    return await comprimirImagen(original)
  } catch {
    throw new Error('No se pudo leer la foto. Probá con otra (JPG o PNG) o con un PDF.')
  }
}
