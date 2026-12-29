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

// Corta un clip de un video montado (ruta) y lo deja como "salida" en la memoria de ffmpeg
const cortar = (f, ruta, { inicio, duracion }, salida) => f.exec([
  '-ss', String(inicio),
  '-i', ruta,
  '-t', String(duracion),
  '-map', '0:v:0', '-map', '0:a:0?',
  '-c', 'copy',
  '-avoid_negative_ts', 'make_zero',
  salida
])

// Formato de un pedazo ya cortado (códec, tamaño, sonido, rotación…): dos pedazos se pueden pegar sin recodificar
// solo si es el mismo. Con videos distintos (un tiempo grabado con otra cámara o editado) puede cambiar
const FIRMA = 'firma.txt'
const firmaDe = async (f, ruta) => {
  let rotacion = ''
  const alRegistrar = ({ message }) => { rotacion ||= message.match(/rotation of (\S+)/)?.[1] || '' }
  f.on('log', alRegistrar)
  try {
    const codigo = await f.exec(['-i', ruta, '-map', '0:v:0', '-map', '0:a:0?', '-c', 'copy', '-frames:v', '1', '-frames:a', '1', '-f', 'framemd5', FIRMA])
    if (codigo !== 0) return { texto: ruta, conSonido: false }
    const lineas = (await f.readFile(FIRMA, 'utf8')).split('\n').filter(l => l.startsWith('#') && !/^#(software|format|version|stream#)/.test(l))
    return { texto: [...lineas, rotacion].join('\n'), conSonido: lineas.some(l => /^#media_type 1: audio/.test(l)) }
  } finally {
    f.off('log', alRegistrar)
    await f.deleteFile(FIRMA).catch(() => {})
  }
}

// Corta recodificando a un formato común, para pegar pedazos de videos distintos. Es más lento que copiar
const MARCO = 'scale=1280:720:force_original_aspect_ratio=decrease,pad=1280:720:(ow-iw)/2:(oh-ih)/2,setsar=1,fps=30,format=yuv420p'
const convertir = (f, ruta, { inicio, duracion }, conSonido, salida) => f.exec([
  '-ss', String(inicio), '-t', String(duracion), '-i', ruta,
  '-f', 'lavfi', '-t', String(duracion), '-i', 'anullsrc=r=48000:cl=stereo',
  '-map', '0:v:0', '-map', conSonido ? '0:a:0' : '1:a:0',
  '-vf', MARCO, '-c:v', 'libx264', '-preset', 'ultrafast', '-crf', '23',
  '-c:a', 'aac', '-ar', '48000', '-ac', '2', '-t', String(duracion),
  salida
])

// Une varios tramos, en orden, en un solo archivo. tramos: [{ inicio, duracion, ruta }]. Si son del mismo video (o
// de videos con el mismo formato) se copian sin recodificar; si no, se convierten todos al mismo formato
const unir = async (f, tramos, salida, ext, avisar) => {
  const LISTA = 'tramos.txt'
  const partes = tramos.map((_, i) => `parte-${i}.${ext}`)
  const borrar = async () => { for (const temporal of [...partes, LISTA]) await f.deleteFile(temporal).catch(() => {}) }
  try {
    for (const [i, tramo] of tramos.entries()) {
      const codigo = await cortar(f, tramo.ruta, tramo, partes[i])
      if (codigo !== 0) return codigo
    }
    if (new Set(tramos.map(t => t.ruta)).size > 1) {
      const firmas = []
      for (const parte of partes) firmas.push(await firmaDe(f, parte))
      if (new Set(firmas.map(x => x.texto)).size > 1) {
        for (const [i, tramo] of tramos.entries()) {
          avisar(`Los videos tienen distinto formato: convirtiendo la parte ${i + 1} de ${tramos.length} (puede tardar unos minutos)...`)
          await f.deleteFile(partes[i]).catch(() => {})
          const codigo = await convertir(f, tramo.ruta, tramo, firmas[i].conSonido, partes[i])
          if (codigo !== 0) return codigo
        }
      }
    }
    await f.writeFile(LISTA, partes.map(p => `file '${p}'`).join('\n'))
    return await f.exec(['-f', 'concat', '-safe', '0', '-i', LISTA, '-map', '0', '-c', 'copy', salida])
  } finally {
    // Lo que haya quedado en la memoria de ffmpeg (si algo falló, puede faltar algún archivo)
    await borrar()
  }
}

export function useRecorteClips() {
  const recortando = ref(false)
  const progreso = ref('')

  // archivo: el File del video. clips: [{ nombre, inicio, duracion, tramos? }] (nombre sin extensión)
  // tramos: [{ inicio, duracion, archivo? }] de un clip unido: salen todos en un solo video, uno detrás del otro.
  // Cada tramo puede ser de otro video (su archivo; si no trae, el general).
  // Devuelve [{ nombre, datos: Uint8Array }]
  const recortar = async (archivo, clips) => {
    recortando.value = true
    progreso.value = ffmpeg ? 'Preparando...' : 'Descargando la herramienta de recorte (solo la primera vez)...'
    const montados = []
    let f = null
    try {
      f = await obtenerFfmpeg()
      // Cada video en su carpeta (los de los dos tiempos pueden llamarse igual)
      const rutas = new Map()
      for (const a of new Set([archivo, ...clips.flatMap(c => (c.tramos || []).map(t => t.archivo))].filter(Boolean))) {
        const carpeta = `${CARPETA}-${rutas.size}`
        try { await f.createDir(carpeta) } catch { /* ya existe */ }
        await f.mount('WORKERFS', { files: [a] }, carpeta)
        montados.push(carpeta)
        rutas.set(a, `${carpeta}/${a.name}`)
      }
      const ext = extensionDe(archivo.name)
      const resultado = []
      for (const [i, clip] of clips.entries()) {
        progreso.value = `Recortando clip ${i + 1} de ${clips.length}...`
        const salida = `salida-${i}.${ext}`
        const tramos = (clip.tramos?.length ? clip.tramos : [clip]).map(t => ({ ...t, ruta: rutas.get(t.archivo || archivo) }))
        const codigo = tramos.length > 1
          ? await unir(f, tramos, salida, ext, (texto) => { progreso.value = texto })
          : await cortar(f, tramos[0].ruta, tramos[0], salida)
        if (codigo !== 0) throw new Error(`No se pudo recortar el clip ${i + 1}.`)
        const datos = await f.readFile(salida)
        await f.deleteFile(salida)
        resultado.push({ nombre: `${clip.nombre}.${ext}`, datos })
      }
      return resultado
    } finally {
      for (const carpeta of montados) await f.unmount(carpeta).catch(() => {})
      recortando.value = false
      progreso.value = ''
    }
  }

  return { recortando, progreso, recortar }
}
