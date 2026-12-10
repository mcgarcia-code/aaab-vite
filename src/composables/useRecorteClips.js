import { ref } from 'vue'
// Solo la dirección de los archivos (no se cargan hasta que se corta el primer clip)
import urlCore from '@ffmpeg/core?url'
import urlWasm from '@ffmpeg/core/wasm?url'

// Recorte de clips en el propio dispositivo con ffmpeg (versión para navegador, ffmpeg.wasm).
// - No se sube nada: el video se lee del archivo elegido.
// - El archivo se "monta" con WORKERFS: ffmpeg lee solo los pedazos que necesita, así que sirve
//   para videos de varios GB sin cargarlos enteros en memoria.
// - Corte exacto: cada clip se recodifica (H.264 + AAC, MP4) y arranca justo en el inicio ajustado.
//   Si el navegador no puede recodificar ese video, se copia tal cual (-c copy): es rápido pero arranca
//   en el fotograma clave anterior (puede empezar 1 o 2 s antes).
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

// Extensión del archivo original (solo para la copia sin recodificar, que sale en el mismo formato)
const extensionDe = (nombre) => {
  const m = String(nombre).toLowerCase().match(/\.([a-z0-9]{2,4})$/)
  return m ? m[1] : 'mp4'
}

// Corte exacto: buscar el inicio y recodificar (ultrafast: prioriza velocidad en el navegador)
const argumentosExacto = (entrada, clip, salida) => [
  '-ss', String(clip.inicio),
  '-i', entrada,
  '-t', String(clip.duracion),
  '-map', '0:v:0', '-map', '0:a:0?',
  '-c:v', 'libx264', '-preset', 'ultrafast', '-crf', '22', '-pix_fmt', 'yuv420p',
  '-c:a', 'aac', '-b:a', '128k',
  '-movflags', '+faststart',
  salida
]

// Respaldo: copia tal cual, desde el fotograma clave anterior al inicio
const argumentosCopia = (entrada, clip, salida) => [
  '-ss', String(clip.inicio),
  '-i', entrada,
  '-t', String(clip.duracion),
  '-map', '0:v:0', '-map', '0:a:0?',
  '-c', 'copy',
  '-avoid_negative_ts', 'make_zero',
  salida
]

export function useRecorteClips() {
  const recortando = ref(false)
  const progreso = ref('')

  // archivo: el File del video. clips: [{ nombre, inicio, duracion }] (nombre sin extensión)
  // exacto: recodifica para arrancar justo en el inicio (más lento); si no, copia sin recodificar
  // Devuelve [{ nombre, datos: Uint8Array }]
  const recortar = async (archivo, clips, { exacto = true } = {}) => {
    recortando.value = true
    progreso.value = ffmpeg ? 'Preparando...' : 'Descargando la herramienta de recorte (solo la primera vez)...'
    const ext = extensionDe(archivo.name)
    let montado = false
    let f = null
    try {
      f = await obtenerFfmpeg()
      try { await f.createDir(CARPETA) } catch { /* ya existe */ }
      await f.mount('WORKERFS', { files: [archivo] }, CARPETA)
      montado = true

      const entrada = `${CARPETA}/${archivo.name}`
      const resultado = []
      for (const [i, clip] of clips.entries()) {
        const texto = `Recortando clip ${i + 1} de ${clips.length}`
        progreso.value = `${texto}...`
        // Avance de la recodificación del clip actual (0 a 1)
        const alAvanzar = ({ progress }) => {
          if (progress > 0 && progress <= 1) progreso.value = `${texto} · ${Math.round(progress * 100)}%`
        }
        f.on('progress', alAvanzar)
        try {
          // Exacto: recodificado desde el inicio justo. Si no se pidió o falla, copia sin recodificar
          let salida = `salida-${i}.mp4`
          let codigo = exacto ? await f.exec(argumentosExacto(entrada, clip, salida)) : 1
          if (codigo !== 0) {
            await f.deleteFile(salida).catch(() => {})
            salida = `salida-${i}.${ext}`
            codigo = await f.exec(argumentosCopia(entrada, clip, salida))
          }
          if (codigo !== 0) throw new Error(`No se pudo recortar el clip ${i + 1}.`)
          const datos = await f.readFile(salida)
          await f.deleteFile(salida)
          resultado.push({ nombre: `${clip.nombre}.${salida.split('.').pop()}`, datos })
        } finally {
          f.off('progress', alAvanzar)
        }
      }
      return resultado
    } finally {
      if (montado) await f.unmount(CARPETA).catch(() => {})
      recortando.value = false
      progreso.value = ''
    }
  }

  return { recortando, progreso, recortar }
}
