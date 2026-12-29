import { api, listaDe } from '@/api/api'

// =====================================================================
// AAAB TV · "Mis eventos": sesiones de análisis guardadas para retomarlas después
// (ej. marcar en vivo hoy desde el celular y mañana cargar el video en la computadora).
//
// Dos formas con las mismas funciones; la pantalla no sabe cuál usa:
// - Con servidor (VITE_AAAB_TV_SERVIDOR=true en .env): servicio Go (VITE_GO_BASE_URL). Los eventos son del
//   usuario logueado y se ven desde cualquier dispositivo.
// - Sin servidor (maqueta): se guardan en este navegador.
//
// Contrato con el backend (entity 'aaab_tv'; el dueño sale del token, nunca del payload):
//   GET  listarEventos   {}                 → [{ id, partido, fecha, modo, cantidadTags, tagsSinSincronizar, guardadoEl }]
//   GET  obtenerEvento   { id }             → evento completo (abajo)
//   POST guardarEvento   { evento }         → evento guardado (alta o modificación por id: upsert)
//   POST borrarEvento    { id }             → true
// Evento completo:
//   { id: string (lo genera el front, UUID), partido: string, fecha: 'aaaa-mm-dd', modo: 'vivo' (siempre en vivo; los eventos viejos pueden traer 'video'),
//     tags: [{ id, idBoton, nombre, color, origen: 'video'|'vivo', segundoReloj: number|null,
//              segundo: number|null, titulo, descripcion, seleccionado, publicado }],
//     reloj: { acumulado: number },          // segundos del en vivo al guardar
//     sincronizacion: number|null,           // segundo del video en el que arrancó el en vivo
//     arbitros: [{ id, nombre }],            // árbitros del partido (cada clip arranca con ellos al valorarlo)
//     guardadoEl: ISO 8601 (lo pone el servidor) }
// =====================================================================

export const AAAB_TV_CON_SERVIDOR = import.meta.env.VITE_AAAB_TV_SERVIDOR === 'true'

// Mejoras que necesitan cambios en el servicio Go: se prenden en el .env cuando el back las tenga.
// En la maqueta (sin servidor) funcionan siempre.
// - VITE_AAAB_TV_CLIPS_EN_NAVEGADOR: al publicar se cortan los clips en el navegador y se sube cada uno
//   (no el partido entero). El Go los vuelve a cortar exactos, alineados al final (corte_inicio / corte_fin)
// - VITE_AAAB_TV_MOTIVO_RECHAZO: al no autorizar un canal se puede escribir el motivo, que ve el autor
export const AAAB_TV_CLIPS_EN_NAVEGADOR = AAAB_TV_CON_SERVIDOR && import.meta.env.VITE_AAAB_TV_CLIPS_EN_NAVEGADOR === 'true'
export const AAAB_TV_MOTIVO_RECHAZO = !AAAB_TV_CON_SERVIDOR || import.meta.env.VITE_AAAB_TV_MOTIVO_RECHAZO === 'true'
// Editar un clip agregando o quitando canales (el Go hoy solo cambia el estado de los que ya tiene)
export const AAAB_TV_EDITAR_CANALES = !AAAB_TV_CON_SERVIDOR || import.meta.env.VITE_AAAB_TV_EDITAR_CANALES === 'true'
// Colecciones con clips de cualquier canal: al guardar, el Go los autoriza en el canal de la colección
export const AAAB_TV_COLECCIONES_LIBRES = !AAAB_TV_CON_SERVIDOR || import.meta.env.VITE_AAAB_TV_COLECCIONES_LIBRES === 'true'
// Una colección para varios grupos (el Go guarda los canales de la colección; si no, una colección por grupo)
export const AAAB_TV_COLECCION_VARIOS_GRUPOS = !AAAB_TV_CON_SERVIDOR || import.meta.env.VITE_AAAB_TV_COLECCION_VARIOS_GRUPOS === 'true'
// Quién tomó la decisión en la jugada de un clip publicado (el Go lo guarda en lugar del equipo).
// Apagado, el dato queda en el análisis pero no viaja al publicar
export const AAAB_TV_ARBITRO_DECISION = !AAAB_TV_CON_SERVIDOR || import.meta.env.VITE_AAAB_TV_ARBITRO_DECISION === 'true'
// Sanciones "Pérdida de posesión" y "Otra" (escrita a mano) en la jugada de un clip publicado. El Go todavía no las acepta
// (falta una migración nueva y los campos sancionOtra / sancionCorrectaOtra; la 004 es la de situación y comentarios).
// Apagado, esas sanciones quedan en el análisis pero no viajan al publicar
export const AAAB_TV_SANCION_OTRA = !AAAB_TV_CON_SERVIDOR || import.meta.env.VITE_AAAB_TV_SANCION_OTRA === 'true'
// La coordinación general borra cualquier clip, en cualquier estado (el autor, solo mientras todo está pendiente)
export const AAAB_TV_BORRAR_ADMIN = !AAAB_TV_CON_SERVIDOR || import.meta.env.VITE_AAAB_TV_BORRAR_ADMIN === 'true'
// Cambiar la situación (etiqueta y color) de un clip ya publicado: el autor o la coordinación general
// (acción cambiarSituacionClip del Go). Antes de publicar, el tag se cambia en el evento y no necesita esto
export const AAAB_TV_CAMBIAR_SITUACION = !AAAB_TV_CON_SERVIDOR || import.meta.env.VITE_AAAB_TV_CAMBIAR_SITUACION === 'true'
// Comentarios para llegar a una decisión: comentan quien publicó el clip (solo en los suyos), la coordinación
// general (en todos), las personas autorizadas (pestaña "Quiénes comentan") y el coordinador de cada grupo donde
// se publicó el clip. La coordinación general cierra con un comentario final que fija la decisión.
// Apagado: como antes (comentan observadores, coordinadores y la coordinación general en cualquier clip)
export const AAAB_TV_COMENTARIOS_DECISION = !AAAB_TV_CON_SERVIDOR || import.meta.env.VITE_AAAB_TV_COMENTARIOS_DECISION === 'true'
// Comentario final sin decisión en las secuencias (clips unidos: la etiqueta es "Secuencia" o "Secuencia · 7 metros"). El Go todavía exige una decisión.
// Apagado: la conversación de una secuencia no se puede cerrar
export const AAAB_TV_CERRAR_SECUENCIA = !AAAB_TV_CON_SERVIDOR || import.meta.env.VITE_AAAB_TV_CERRAR_SECUENCIA === 'true'

// Con servidor, AAAB TV no va a api.php sino al servicio Go de la VPS (repo Backend-Go), que usa el mismo
// token del login. Un 401 de ese servicio no cierra la sesión: llega como permisoVencido
export const DESTINO_AAAB_TV = { baseUrl: import.meta.env.VITE_GO_BASE_URL }

const ENTIDAD = 'aaab_tv'

// Resumen para la lista (sin los tags, que pueden ser muchos)
export const resumirEvento = (ev) => ({
  id: ev.id,
  partido: ev.partido,
  fecha: ev.fecha,
  modo: ev.modo,
  cantidadTags: ev.tags.length,
  tagsSinSincronizar: ev.tags.filter(t => t.segundo === null).length,
  guardadoEl: ev.guardadoEl
})

// ─── Con servidor ─────────────────────────────────────────────
const conServidor = {
  listar: async () => {
    const res = await api.get({ entity: ENTIDAD, action: 'listarEventos' }, DESTINO_AAAB_TV)
    return res?.ok ? { ok: true, payload: listaDe(res) } : res
  },
  obtener: (id) => api.get({ entity: ENTIDAD, action: 'obtenerEvento', payload: { id } }, DESTINO_AAAB_TV),
  guardar: (evento) => api.post({ entity: ENTIDAD, action: 'guardarEvento', payload: { evento } }, DESTINO_AAAB_TV),
  borrar: (id) => api.post({ entity: ENTIDAD, action: 'borrarEvento', payload: { id } }, DESTINO_AAAB_TV)
}

// ─── Sin servidor (este navegador) ────────────────────────────
const enNavegador = (clave) => {
  const leer = () => {
    try { return JSON.parse(localStorage.getItem(clave()) || '[]') } catch { return [] }
  }
  const escribir = (lista) => {
    try {
      localStorage.setItem(clave(), JSON.stringify(lista))
      return true
    } catch {
      return false
    }
  }
  const noEncontrado = { ok: false, payload: null, message: 'El evento ya no existe.' }
  return {
    listar: async () => ({ ok: true, payload: leer().map(resumirEvento) }),
    obtener: async (id) => {
      const evento = leer().find(e => e.id === id)
      return evento ? { ok: true, payload: evento } : noEncontrado
    },
    guardar: async (evento) => {
      const guardado = { ...evento, guardadoEl: new Date().toISOString() }
      const lista = [guardado, ...leer().filter(e => e.id !== evento.id)]
      return escribir(lista)
        ? { ok: true, payload: guardado }
        : { ok: false, payload: null, message: 'No hay espacio para guardar en este navegador.' }
    },
    borrar: async (id) => {
      escribir(leer().filter(e => e.id !== id))
      return { ok: true, payload: true }
    }
  }
}

// claveNavegador: función que devuelve la clave de localStorage del usuario logueado
export const crearRepositorioEventos = (claveNavegador) =>
  AAAB_TV_CON_SERVIDOR ? conServidor : enNavegador(claveNavegador)
