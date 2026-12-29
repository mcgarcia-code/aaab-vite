import { ref } from 'vue'
// Solo la dirección de los archivos (no se cargan hasta que se corta el primer clip)
import urlCore from '@ffmpeg/core?url'
import urlWasm from '@ffmpeg/core/wasm?url'

// Recorte de clips en el propio dispositivo con ffmpeg (versión para navegador, ffmpeg.wasm).
// - No se sube nada: el video se lee del archivo elegido.
// - El archivo se "monta" con WORKERFS: ffmpeg lee solo los pedazos que necesita, así que sirve
//   para videos de varios GB sin cargarlos enteros en memoria.
// - Se copia el video tal cual (-c copy), sin recodificar: es rápido y no pierde calidad.
//   Por eso cada clip arranca en el fotograma clave anterior al inicio (puede empezar 1 o 2 s antes).
// - La herramienta (~30 MB) se sirve desde el propio sitio (@ffmpeg/core, copiada al build por Vite):
//   se descarga la primera vez que se usa y después queda en caché del navegador. No depende de un CDN externo.

const CARPETA = '/entrada'

let ffmpeg = null
let cargandoFfmpeg = null

const obtenerFfmpeg = () => {
  if (ffmpeg) return Promise.resolve(ffmpeg)
  if (!cargandoFfmpeg) {
    cargandoFfmpeg = (async () => {
      const [{ FFmpeg }, { toBlobURL }] = await Promise.all([import('@ffmpeg/ffmpeg'), import('@ffmpeg/util')])
      const instancia = new FFmpeg()
      await instancia.load({
        coreURL: await toBlobURL(urlCore, 'text/javascript'),
        wasmURL: await toBlobURL(urlWasm, 'application/wasm')
      })
      ffmpeg = instancia
      return instancia
    })().catch((e) => {
      cargandoFfmpeg = null
      throw e
    })
  }
  return cargandoFfmpeg
}

// Extensión del archivo original (el clip sale en el mismo formato, porque se copia sin recodificar)
const extensionDe = (nombre) => {
  const m = String(nombre).toLowerCase().match(/\.([a-z0-9]{2,4})$/)
  return m ? m[1] : 'mp4'
}

// Corta un clip del video montado y lo deja como "salida" en la memoria de ffmpeg
const cortar = (f, archivo, { inicio, duracion }, salida) => f.exec([
  '-ss', String(inicio),
  '-i', `${CARPETA}/${archivo.name}`,
  '-t', String(duracion),
  '-map', '0:v:0', '-map', '0:a:0?',
  '-c', 'copy',
  '-avoid_negative_ts', 'make_zero',
  salida
])

export function useRecorteClips() {
  const recortando = ref(false)
  const progreso = ref('')

  // Prepara ffmpeg, monta el video y ejecuta la tarea; al terminar (bien o mal) lo desmonta
  const conVideo = async (archivo, tarea) => {
    recortando.value = true
    progreso.value = ffmpeg ? 'Preparando...' : 'Descargando la herramienta de recorte (solo la primera vez)...'
    let montado = false
    let f = null
    try {
      f = await obtenerFfmpeg()
      try { await f.createDir(CARPETA) } catch { /* ya existe */ }
      await f.mount('WORKERFS', { files: [archivo] }, CARPETA)
      montado = true
      return await tarea(f, extensionDe(archivo.name))
    } finally {
      if (montado) await f.unmount(CARPETA).catch(() => {})
      recortando.value = false
      progreso.value = ''
    }
  }

  // archivo: el File del video. clips: [{ nombre, inicio, duracion }] (nombre sin extensión)
  // Devuelve [{ nombre, datos: Uint8Array }]
  const recortar = (archivo, clips) => conVideo(archivo, async (f, ext) => {
    const resultado = []
    for (const [i, clip] of clips.entries()) {
      progreso.value = `Recortando clip ${i + 1} de ${clips.length}...`
      const salida = `salida-${i}.${ext}`
      const codigo = await cortar(f, archivo, clip, salida)
      if (codigo !== 0) throw new Error(`No se pudo recortar el clip ${i + 1}.`)
      const datos = await f.readFile(salida)
      await f.deleteFile(salida)
      resultado.push({ nombre: `${clip.nombre}.${ext}`, datos })
    }
    return resultado
  })

  // Une varios tramos del mismo video, en orden, en un solo archivo (también sin recodificar: por eso
  // tienen que ser del mismo video). tramos: [{ inicio, duracion }]. Devuelve { nombre, datos: Uint8Array }
  const unir = (archivo, tramos, nombre) => conVideo(archivo, async (f, ext) => {
    const LISTA = 'secuencia.txt'
    const salida = `secuencia.${ext}`
    const partes = []
    try {
      for (const [i, tramo] of tramos.entries()) {
        progreso.value = `Recortando parte ${i + 1} de ${tramos.length}...`
        partes.push(`parte-${i}.${ext}`)
        const codigo = await cortar(f, archivo, tramo, partes[i])
        if (codigo !== 0) throw new Error(`No se pudo recortar la parte ${i + 1}.`)
      }
      progreso.value = 'Uniendo los clips...'
      await f.writeFile(LISTA, partes.map(p => `file '${p}'`).join('\n'))
      const codigo = await f.exec(['-f', 'concat', '-safe', '0', '-i', LISTA, '-map', '0', '-c', 'copy', salida])
      if (codigo !== 0) throw new Error('No se pudieron unir los clips.')
      return { nombre: `${nombre}.${ext}`, datos: await f.readFile(salida) }
    } finally {
      // Lo que haya quedado en la memoria de ffmpeg (si algo falló, puede faltar algún archivo)
      for (const temporal of [...partes, LISTA, salida]) await f.deleteFile(temporal).catch(() => {})
    }
  })

  return { recortando, progreso, recortar, unir }
}
