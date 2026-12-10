import { api } from '@/api/api'
import { DESTINO_AAAB_TV } from '@/api/aaabTvEventos'
import { subirVideo } from '@/api/aaabTvClips'

// Clips de video de una observación arbitral: los guarda el servicio Go de la VPS (entity 'observaciones_clips');
// la observación sigue en el PHP. El Go le pregunta al PHP qué papel tiene cada usuario en la observación.
// Apagado hasta que Go y PHP lo tengan: VITE_OBSERVACIONES_CLIPS=true
//
// Contrato (todas devuelven { ok, payload, message }):
//   listarClips      { idEvaluacion }                     → { estado, papel, editable, puedeSugerir, clips: [Clip] }
//   agregarClip      { idEvaluacion, idVideo, comentario } → Clip
//   editarComentario { id, comentario }                    → Clip   (si lo edita el observador, se borra la sugerencia)
//   sugerirCambio    { id, sugerencia }                    → Clip   (null la borra; solo coordinación)
//   borrarClip       { id }                                → { id }
// Clip = { id, idEvaluacion, comentario, sugerencia, urlVideo, urlMiniatura, duracion, procesado, errorProceso,
//          autor, creadoEl, editadoEl }
// papel: 'coordinacion' | 'observador' | 'arbitro' | 'coordinador_grupo'. Se puede cambiar solo si está pendiente

export const OBSERVACIONES_CON_CLIPS = import.meta.env.VITE_OBSERVACIONES_CLIPS === 'true' && !!import.meta.env.VITE_GO_BASE_URL

export const MAX_CLIP_MB = 300
export const MAX_CLIPS = 50
export const MAX_COMENTARIO = 2000

const ENTIDAD = 'observaciones_clips'
const pedir = (action, payload) => api.get({ entity: ENTIDAD, action, payload }, DESTINO_AAAB_TV)
const enviar = (action, payload) => api.post({ entity: ENTIDAD, action, payload }, DESTINO_AAAB_TV)

export const listarClips = (idEvaluacion) => pedir('listarClips', { idEvaluacion })
export const editarComentario = (id, comentario) => enviar('editarComentario', { id, comentario: comentario.trim() })
export const sugerirCambio = (id, sugerencia) => enviar('sugerirCambio', { id, sugerencia: sugerencia?.trim() || null })
export const borrarClip = (id) => enviar('borrarClip', { id })

// Problema de un archivo elegido para subir ('' si está bien)
export const problemaDeArchivo = (archivo) => {
  if (!String(archivo.type || '').startsWith('video/')) return 'No es un video.'
  if (archivo.size > MAX_CLIP_MB * 1024 * 1024) return `Pesa más de ${MAX_CLIP_MB} MB: subí solo el clip recortado.`
  return ''
}

// Sube y registra los clips nuevos de una observación, de a uno: [{ archivo, comentario }].
// alProgresar(fraccion 0..1, indice). Devuelve { ok, subidos: n, fallidos: [{ indice, message }] }:
// un clip que falla no frena a los demás
export const subirClipsObservacion = async (idEvaluacion, clips, alProgresar) => {
  const total = clips.reduce((s, c) => s + c.archivo.size, 0) || 1
  let hecho = 0
  let subidos = 0
  const fallidos = []
  for (const [indice, clip] of clips.entries()) {
    const subida = await subirVideo(clip.archivo, (f) => alProgresar?.((hecho + f * clip.archivo.size) / total, indice), {}, { idEvaluacion })
    const res = subida?.ok
      ? await enviar('agregarClip', { idEvaluacion, idVideo: subida.payload.idVideo, comentario: clip.comentario.trim() })
      : subida
    if (res?.ok) subidos++
    else fallidos.push({ indice, message: res?.message || 'No se pudo subir el clip.' })
    hecho += clip.archivo.size
    alProgresar?.(hecho / total, indice)
  }
  return { ok: !fallidos.length, subidos, fallidos }
}
