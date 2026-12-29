import { api, listaDe } from '@/api/api'
import { auth } from '@/api/auth'
import {
  AAAB_TV_CON_SERVIDOR, AAAB_TV_CLIPS_EN_NAVEGADOR, AAAB_TV_MOTIVO_RECHAZO, AAAB_TV_COLECCIONES_LIBRES,
  AAAB_TV_COLECCION_VARIOS_GRUPOS, AAAB_TV_ARBITRO_DECISION, AAAB_TV_SANCION_OTRA, AAAB_TV_COMENTARIOS_DECISION, DESTINO_AAAB_TV
} from '@/api/aaabTvEventos'
import { useRecorteClips } from '@/composables/useRecorteClips'
import { participaEnComentariosDe, idGrupoDe, SANCION_OTRA, MAX_SANCION_ESCRITA, SANCIONES_SIN_SERVIDOR } from '@/utils/aaabTv'


// =====================================================================
// AAAB TV · panel de botones, canales, clips, autorización, comentarios, dibujos, listas,
// colecciones oficiales y publicación.
//
// Igual que los eventos (api/aaabTvEventos.js), dos formas con las mismas funciones:
// - Con servidor (VITE_AAAB_TV_SERVIDOR=true): todo va al servicio Go de la VPS (repo Backend-Go,
//   VITE_GO_BASE_URL): los datos (entity 'aaab_tv') y el video, que la VPS corta y sirve.
// - Sin servidor (maqueta): todo queda en este navegador.
//
// Canales: el canal público (idGrupo null) y uno por cada grupo de la asociación (idGrupo = id del grupo).
// Un clip se publica en uno o más canales ("destinos") y el coordinador general autoriza cada uno
// por separado: puede quedar autorizado en un canal y no en otro. Lo que publica el propio
// coordinador general (o el admin) sale autorizado: eso lo decide el backend por el token.
//
// Usuarios: los árbitros vienen de registro_arbitro y las autoridades de usuarios_admin, así que un
// mismo id puede ser de los dos. Por eso todo lo que tiene autor lleva idAutor + tipoAutor.
//
// Contrato con el servicio Go (entity 'aaab_tv'; el usuario, su tipo y su rol salen del token):
//   GET  obtenerPanel        {}                                   → [{ id, nombre, color, antes?, despues? }] | null
//                                                                   antes / despues: segundos del clip de ese botón (sin ellos, 10 y 10)
//   POST guardarPanel        { botones }                          → botones guardados
//   GET  listarCanales       {}                                   → [{ idGrupo, nombre }]: el público y el del grupo del árbitro
//                                                                   (observadores y coordinadores, todos)
//   GET  listarClips         {}                                   → clips autorizados en los canales que ve, los propios en
//                                                                   cualquier estado y aquellos donde es árbitro involucrado
//                                                                   (si están autorizados en algún canal)
//   POST borrarClip          { id }                               → true (el autor mientras todo esté pendiente; la coordinación general, siempre)
//   GET  listarClipsAdmin    {}                                   → todos los clips (coordinador general)
//   POST editarClip          { id, titulo, descripcion, decision, arbitros, destinos: [{ idGrupo, estado, motivo? }] } → clip
//                              Con VITE_AAAB_TV_EDITAR_CANALES, destinos es la lista completa: el Go agrega los canales
//                              nuevos y quita los que no vienen (tiene que quedar al menos uno)
//   POST cambiarEstadoDestino { id, idGrupo, estado, motivo? }    → clip actualizado
//                                                                   motivo: por qué no se autorizó (solo con no_autorizado;
//                                                                   se manda con VITE_AAAB_TV_MOTIVO_RECHAZO)
//   POST guardarAnotaciones  { idClip, anotaciones }              → clip actualizado (el autor o el coordinador general)
//   POST cambiarSituacionClip { id, etiqueta, color }             → clip actualizado (el autor o el coordinador general; con
//                              VITE_AAAB_TV_CAMBIAR_SITUACION). Si el clip salió de un evento, el Go cambia también
//                              nombre y color de ese tag (id_tag) en tv_eventos.tags, para las estadísticas del partido
//   GET  listarComentarios   { idClip }                           → [comentario]
//   POST agregarComentario   { idClip, texto, segundo, idPadre }  → comentario (solo rol 2 y 4, coordinador general y admin)
//   Con VITE_AAAB_TV_COMENTARIOS_DECISION:
//     participantes de un clip (de análisis o video externo): quien lo publicó, la coordinación general, los
//     árbitros autorizados y el coordinador de cada grupo donde se publicó. Solo ellos comentan y responden
//     listarComentarios: a los participantes, todos; al resto, solo el comentario final (si hay)
//     agregarComentario  { idClip, texto, segundo, idPadre, final?: true, decision? } → comentario
//       final: solo la coordinación general, sin idPadre y con decision ('correcta'|'incorrecta'|'a_revisar'):
//       guarda la decisión en el clip y cierra la conversación (después nadie más comenta)
//       En una secuencia (la etiqueta empieza con "Secuencia") va sin decision: cierra la conversación y el clip queda sin valorar
//       (con VITE_AAAB_TV_CERRAR_SECUENCIA)
//     borrarComentario del comentario final (coordinación general): la conversación se vuelve a abrir
//     el clip trae puedeComentar (bool: participa y no está cerrada) y comentariosCerrados (bool)
//     GET  listarAutorizadosComentar {}                          → [idArbitro] (coordinación general)
//     POST cambiarAutorizadoComentar { idArbitro, autorizado }   → [idArbitro] (coordinación general)
//                                                                   segundo: momento del clip al que se refiere, o null
//                                                                   idPadre: comentario al que responde, o null (un solo nivel)
//   POST borrarComentario    { id }                               → true (el autor, o el coordinador general; borra sus respuestas)
//   POST registrarVista      { idClip }                           → true (una por usuario y clip: actualiza la fecha si ya existía)
//   GET  listarVistas        { idClip }                           → [{ idUsuario, tipoUsuario, nombre, vistoEl }] (coordinador general)
//   listarClips devuelve en cada clip vistoPorMi (bool); listarClipsAdmin, cantidadVistas (número)
//   GET  listarListas        {}                                   → [{ id, nombre, idsClips }] del usuario
//   POST guardarLista        { id?, nombre }                      → lista (alta o cambio de nombre)
//   POST borrarLista         { id }                               → true
//   POST cambiarClipEnLista  { idLista, idClip, incluir }         → lista actualizada
//   GET  listarColecciones   {}                                   → colecciones oficiales de los canales que ve
//   GET  listarColeccionesAdmin {}                                → todas (coordinador general)
//   POST guardarColeccion    { id?, nombre, descripcion, idGrupo, idsClips }  → colección (coordinador general)
//                              Con VITE_AAAB_TV_COLECCIONES_LIBRES manda además autorizarEnCanal: true y los clips
//                              pueden ser de cualquier canal: el Go los autoriza en el canal de la colección
//                              Con VITE_AAAB_TV_COLECCION_VARIOS_GRUPOS manda idsGrupos: [null] (todos) o [id, id...]
//                              en lugar de idGrupo, y la colección vuelve con canales: [{ idGrupo, nombre }]
//   POST borrarColeccion     { id }                               → true (coordinador general)
//   POST iniciarSubida       { nombre, tamanio, tipo, huella }    → { idVideo, urlVps, tokenSubida, tamanioParte, listo }
//   POST publicarClips       { idVideo, partido, fecha, idEvento, destinos: [idGrupo|null],
//                              camaras: [{ idVideo, nombre, desfase }],
//                              clips: [{ idTag, inicio, fin, titulo, descripcion, etiqueta, color, decision, arbitros: [id] }] }
//                                                                → { cantidad, clips }
//   Con VITE_AAAB_TV_CLIPS_EN_NAVEGADOR, publicarClips no lleva idVideo ni camaras: cada clip se corta en el
//   navegador (sin recodificar: puede arrancar 1-2 s antes, el final es exacto) y se sube aparte:
//                            { recortadoEnNavegador: true, partido, fecha, idEvento, destinos,
//                              clips: [{ idVideo, idTag, inicio, fin, ..., angulos: [{ idVideo, nombre }] }] }
//   inicio y fin siguen siendo los del partido; el Go corta el tramo [duración - (fin - inicio), duración]
//   del video de cada clip (y de cada ángulo), así el clip queda exacto
//   POST publicarVideoExterno { idVideo, titulo, descripcion, etiqueta, color, partido, fecha, destinos, decision, arbitros }
//                                                                → { cantidad: 1, clips: [clip] } (el video entero es el clip)
//   GET  listarGruposPublicacion {}                              → [{ idGrupo, nombre }] todos los grupos activos
//                                                                   (rol 2 y 4, coordinador general y admin: para elegir dónde publicar)
// Avisos (los genera el backend): al autor cuando se autoriza un canal de su clip y cuando le comentan el clip;
// a los árbitros involucrados cuando un clip donde aparecen queda autorizado
// Subida por partes (entity 'videos', a urlVps con Authorization: Bearer <tokenSubida>; hoy es el mismo token del login):
//   POST estadoSubida        { idVideo }                          → { partesRecibidas: [numero] }
//   POST subirParte          FormData: idVideo, numero, parte     → { numero }
//   POST completarSubida     { idVideo }                          → { idVideo, duracion }
// Clip: { id, titulo, descripcion, etiqueta, color, partido, fecha, inicio, fin, origen, idAutor, tipoAutor, autor,
//         publicadoEl, urlVideo, urlHls, urlMiniatura, procesado, decision, arbitros: [{ id, nombre }],
//         angulos: [{ nombre, urlVideo, urlHls }], anotaciones: [anotación], destinos: [{ idGrupo, nombre, estado, motivo }] }
//   procesado: false mientras la VPS lo corta; errorProceso: true si no pudo cortarlo (dejó de reintentar)
//   origen: 'analisis' (cortado de un partido) | 'externo' (video subido entero desde "Subir video")
//   decision: 'correcta' | 'incorrecta' | 'a_revisar' | null (valoración de la decisión arbitral del clip)
//   jugada: { zona, arbitro, sancion, sancionCorrecta } | null — datos de la jugada (arbitro: id de un involucrado; claves de ZONAS_CANCHA
//     y SANCIONES en composables/useAaabTv.js; cada uno puede ser null). sancionCorrecta: la que correspondía
//   estado de cada destino: 'pendiente' | 'autorizado' | 'no_autorizado'
//   anotación (dibujo sobre el video): { id, segundo, formas: [{ tipo: 'flecha'|'linea'|'circulo'|'libre', color, puntos: [[x, y]] }] }
//     segundo: dentro del clip (desde su inicio); x e y entre 0 y 1 (proporción del cuadro)
// Comentario: { id, idClip, idPadre, idAutor, tipoAutor, autor, esCoordinacion, texto, segundo, creadoEl, esFinal, decision }
//   segundo: del clip, o null. esFinal / decision: el comentario final de la coordinación general
// Colección: { id, nombre, descripcion, idGrupo, nombreCanal, idsClips, actualizadoEl }
// =====================================================================

const ENTIDAD = 'aaab_tv'
const ENTIDAD_VPS = 'videos'
const INTENTOS_POR_PARTE = 3
export const NOMBRE_CANAL_PUBLICO = 'Canal público'
// Canales de una colección: [{ idGrupo, nombre }]. Con el Go de un canal por colección viene solo idGrupo
export const canalesDeColeccion = (coleccion) => (coleccion?.canales?.length
  ? coleccion.canales
  : [{ idGrupo: coleccion?.idGrupo ?? null, nombre: coleccion?.nombreCanal || NOMBRE_CANAL_PUBLICO }])

// Quiénes pueden publicar: en el panel árbitro, observadores y coordinadores; en el panel admin,
// el coordinador general y el admin (que además autorizan)
const ROLES_PUBLICAN = [2, 4]   // observador, coordinador
const ROLES_AUTORIDAD_PUBLICAN = ['coordinador general', 'admin']
// El coordinador general y el admin: lo que publican sale autorizado en todos los canales elegidos
export const publicaAutorizado = (usuario = auth.getUser() || {}) =>
  !!usuario.esAutoridad && ROLES_AUTORIDAD_PUBLICAN.includes(String(usuario.rol || '').toLowerCase())
export const esRolPublicador = (usuario = auth.getUser() || {}) =>
  publicaAutorizado(usuario) || (!usuario.esAutoridad && ROLES_PUBLICAN.includes(Number(usuario.rol)))

// Tipo de usuario: 'admin' (usuarios_admin) o 'arbitro' (registro_arbitro)
export const tipoUsuario = (usuario = auth.getUser() || {}) => (usuario.esAutoridad ? 'admin' : 'arbitro')
// ¿Es el usuario logueado? Compara id y tipo (un id solo puede repetirse entre árbitros y autoridades)
export const esUsuarioActual = (id, tipo = 'arbitro') => {
  const usuario = auth.getUser() || {}
  return id !== null && id !== undefined && String(id) === String(usuario.id) && (tipo || 'arbitro') === tipoUsuario(usuario)
}
// ¿El árbitro logueado está entre los involucrados del clip?
export const estaInvolucrado = (clip) => {
  const usuario = auth.getUser() || {}
  return !usuario.esAutoridad && (clip.arbitros || []).some(a => String(a.id) === String(usuario.id))
}
// ¿El árbitro logueado es el que tomó la decisión de la jugada ("Quién tomó la decisión")?
export const decidioYo = (clip) => {
  const usuario = auth.getUser() || {}
  const quien = clip?.jugada?.arbitro
  return !usuario.esAutoridad && quien !== null && quien !== undefined && String(quien) === String(usuario.id)
}

// ─── Quién participa en los comentarios de un clip (VITE_AAAB_TV_COMENTARIOS_DECISION) ───
// El Go lo manda resuelto en el clip (puedeComentar); la maqueta lo calcula con esto (regla en utils/aaabTv.js).
// autorizados: ids de los árbitros autorizados a comentar
// En la maqueta no se sabe qué grupos coordina: se toma su propio grupo
export const participaEnComentarios = (clip, autorizados = [], usuario = auth.getUser() || {}) =>
  participaEnComentariosDe(clip, autorizados, usuario, [idGrupoDe(usuario)].filter(g => g !== null))

export const nombreGrupo = (g) => (g.subgrupo ? `${g.nombre} ${g.subgrupo}` : g.nombre)

const comoLista = (res) => (res?.ok ? { ok: true, payload: listaDe(res) } : res)

// Grupos de la asociación (los mismos de Secretaría): cada uno es un canal.
// Ojo: 'grupos.obtenerGrupos' a un árbitro del panel le devuelve solo los grupos que coordina
// (vacío para un observador). Por eso con servidor se usa 'aaab_tv.listarGruposPublicacion',
// y en la maqueta se le suma el grupo propio, que viene en la sesión
const listarGrupos = async () => {
  const res = await api.getCacheado({ entity: 'grupos', action: 'obtenerGrupos' })
  if (!res?.ok && !res?.success) return { ok: false, payload: null, message: res?.message || 'No se pudieron cargar los grupos.' }
  return {
    ok: true,
    payload: listaDe({ ok: true, payload: res.payload }).map(g => ({ idGrupo: Number(g.id), nombre: nombreGrupo(g) }))
  }
}

// Identifica el archivo sin leerlo entero (un hash de varios GB tardaría minutos):
// el mismo archivo elegido de nuevo da la misma huella, y la subida puede retomarse
const huellaDe = (archivo) => `${archivo.name}|${archivo.size}|${archivo.lastModified}`

// ─── Subida de un video a la VPS, por partes ──────────────────
// alProgresar(fraccion 0..1). control: { cancelado } — si se pone en true, la subida se detiene
// después de la parte en curso (lo que ya subió queda en la VPS y se retoma al volver a publicar).
// Devuelve { ok, payload: { idVideo }, message } o { ok: false, cancelado: true, message }
const SUBIDA_CANCELADA = {
  ok: false, payload: null, cancelado: true,
  message: 'Subida cancelada. Si volvés a publicar el mismo video, sigue desde donde quedó.'
}
// extra: datos que se suman al pedido de permiso (ej. { idEvaluacion } para los clips de una observación)
export const subirVideo = async (archivo, alProgresar, control = {}, extra = {}) => {
  const pedirPermiso = () => api.post({
    entity: ENTIDAD,
    action: 'iniciarSubida',
    payload: { ...extra, nombre: archivo.name, tamanio: archivo.size, tipo: archivo.type, huella: huellaDe(archivo) }
  }, DESTINO_AAAB_TV)

  const permiso = await pedirPermiso()
  if (!permiso?.ok) return permiso
  const { idVideo, urlVps, tamanioParte, listo } = permiso.payload
  let tokenSubida = permiso.payload.tokenSubida
  // Ya estaba subido (mismo archivo): no se vuelve a subir
  if (listo) {
    alProgresar?.(1)
    return { ok: true, payload: { idVideo } }
  }

  // Llama a la VPS; si venció el token de subida, pide otro y repite una vez
  const enVps = async (llamada) => {
    let res = await llamada({ baseUrl: urlVps, token: tokenSubida })
    if (res?.permisoVencido) {
      const nuevo = await pedirPermiso()
      if (!nuevo?.ok) return nuevo
      tokenSubida = nuevo.payload.tokenSubida
      res = await llamada({ baseUrl: urlVps, token: tokenSubida })
    }
    return res
  }

  const estado = await enVps(destino => api.post({ entity: ENTIDAD_VPS, action: 'estadoSubida', payload: { idVideo } }, destino))
  if (!estado?.ok) return estado
  const recibidas = new Set(estado.payload?.partesRecibidas ?? [])

  const totalPartes = Math.max(1, Math.ceil(archivo.size / tamanioParte))
  for (let numero = 0; numero < totalPartes; numero++) {
    if (control.cancelado) return SUBIDA_CANCELADA
    if (!recibidas.has(numero)) {
      const parte = archivo.slice(numero * tamanioParte, (numero + 1) * tamanioParte)
      let res = null
      for (let intento = 1; intento <= INTENTOS_POR_PARTE && !res?.ok; intento++) {
        res = await enVps(destino => {
          // El FormData se arma en cada intento: api.postFile le agrega entity y action
          const datos = new FormData()
          datos.set('idVideo', idVideo)
          datos.set('numero', String(numero))
          datos.set('parte', parte)
          return api.postFile({ entity: ENTIDAD_VPS, action: 'subirParte', payload: datos }, destino)
        })
      }
      if (!res?.ok) return { ...res, message: res?.message || 'Se cortó la subida del video. Volvé a publicar para seguir desde donde quedó.' }
    }
    alProgresar?.((numero + 1) / totalPartes)
  }

  if (control.cancelado) return SUBIDA_CANCELADA
  const fin = await enVps(destino => api.post({ entity: ENTIDAD_VPS, action: 'completarSubida', payload: { idVideo } }, destino))
  if (!fin?.ok) return fin
  return { ok: true, payload: { idVideo } }
}

// Sube varios videos uno detrás de otro (la cámara principal y las extra), con un solo progreso
// pesado por tamaño. Devuelve { ok, payload: [idVideo, ...] en el mismo orden }
const subirVideos = async (archivos, alProgresar, control = {}) => {
  const total = archivos.reduce((s, a) => s + a.size, 0) || 1
  let hecho = 0
  const ids = []
  for (const archivo of archivos) {
    const res = await subirVideo(archivo, (f) => alProgresar?.((hecho + f * archivo.size) / total), control)
    if (!res?.ok) return res
    hecho += archivo.size
    ids.push(res.payload.idVideo)
  }
  return { ok: true, payload: ids }
}

// ─── Publicación cortando en el navegador (VITE_AAAB_TV_CLIPS_EN_NAVEGADOR) ───
// Cada clip (y cada ángulo) se corta del archivo local sin recodificar y se sube como un video chico:
// en vez de los GB del partido, unos MB por clip. Se corta y se sube de a un clip, para no llenar la memoria.
// camaras: [{ archivo, nombre, desfase }]. Devuelve { ok, payload: [{ ...clip, idVideo, angulos: [{ idVideo, nombre }] }] }
const PARTE_CORTE = 0.1   // del progreso de cada clip: cortar es rápido, lo que tarda es subir
const subirClipsCortados = async ({ archivo, camaras, clips, alProgresar, control }) => {
  const { recortar } = useRecorteClips()
  const subidos = []
  for (const [i, clip] of clips.entries()) {
    if (control.cancelado) return SUBIDA_CANCELADA
    const avance = (f) => alProgresar?.((i + f) / clips.length)
    // La cámara principal y cada ángulo, con su desfase (un ángulo que queda fuera de su video no se sube)
    const tramos = [
      { archivo, nombre: `clip-${clip.id}`, inicio: clip.inicio, fin: clip.fin },
      ...camaras.map((cam, j) => ({
        archivo: cam.archivo, nombre: `clip-${clip.id}-angulo-${j + 1}`, camara: cam,
        inicio: clip.inicio + cam.desfase, fin: clip.fin + cam.desfase
      }))
    ]
    // Un clip unido ya viene armado (de varias partes): se sube tal cual, sin las otras cámaras
    const cortados = clip.archivoListo ? [{ archivo: clip.archivoListo }] : []
    for (const tramo of clip.archivoListo ? [] : tramos) {
      const inicio = Math.max(0, tramo.inicio)
      if (tramo.fin - inicio <= 0) continue
      try {
        const [pedazo] = await recortar(tramo.archivo, [{ nombre: tramo.nombre, inicio, duracion: tramo.fin - inicio }])
        // Misma fecha que el original: si se vuelve a publicar, el mismo corte da la misma huella y la subida se retoma
        const cortado = new File([pedazo.datos], pedazo.nombre, { type: tramo.archivo.type || 'video/mp4', lastModified: tramo.archivo.lastModified })
        cortados.push({ archivo: cortado, camara: tramo.camara })
      } catch {
        return { ok: false, payload: null, message: `No se pudo cortar el clip ${i + 1} en este dispositivo. Probá desde una computadora.` }
      }
    }
    avance(PARTE_CORTE)
    const subida = await subirVideos(cortados.map(c => c.archivo), (f) => avance(PARTE_CORTE + f * (1 - PARTE_CORTE)), control)
    if (!subida?.ok) return subida
    const [idVideo, ...idsAngulos] = subida.payload
    subidos.push({
      ...clip,
      idVideo,
      angulos: cortados.slice(1).map((c, j) => ({ idVideo: idsAngulos[j], nombre: c.camara.nombre }))
    })
  }
  return { ok: true, payload: subidos }
}

// ─── Con servidor ─────────────────────────────────────────────
const pedir = (action, payload = {}) => api.get({ entity: ENTIDAD, action, payload }, DESTINO_AAAB_TV)
const enviar = (action, payload = {}) => api.post({ entity: ENTIDAD, action, payload }, DESTINO_AAAB_TV)
const idsDe = (arbitros) => (arbitros || []).map(a => a.id)
// Jugada para el servidor: sin el equipo (ya no se usa) y con el árbitro que decidió solo si el Go lo acepta
const jugadaDe = (jugada) => {
  if (!jugada) return null
  const { zona = null, arbitro = null } = jugada
  // Sin AAAB_TV_SANCION_OTRA el Go no conoce "perdida_posesion" ni "otra": no viajan
  const sancionValida = (clave) => (!AAAB_TV_SANCION_OTRA && SANCIONES_SIN_SERVIDOR.includes(clave) ? null : clave || null)
  const sancion = sancionValida(jugada.sancion)
  const sancionCorrecta = sancionValida(jugada.sancionCorrecta)
  const escrita = (clave, texto) => (clave === SANCION_OTRA ? String(texto || '').trim().slice(0, MAX_SANCION_ESCRITA) || null : null)
  const datos = {
    zona, sancion, sancionCorrecta,
    ...(AAAB_TV_ARBITRO_DECISION ? { arbitro } : {}),
    ...(AAAB_TV_SANCION_OTRA ? { sancionOtra: escrita(sancion, jugada.sancionOtra), sancionCorrectaOtra: escrita(sancionCorrecta, jugada.sancionCorrectaOtra) } : {})
  }
  return Object.values(datos).some(v => v !== null && v !== undefined) ? datos : null
}
// Motivo de un "no autorizado" (en cualquier otro estado no va)
const motivoDe = (estado, motivo) =>
  (AAAB_TV_MOTIVO_RECHAZO && estado === 'no_autorizado' && motivo?.trim() ? motivo.trim().slice(0, 500) : null)
// Lo que se manda de cada clip al publicar
const datosClip = (c) => ({
  idTag: c.id, inicio: c.inicio, fin: c.fin, titulo: c.titulo, descripcion: c.descripcion,
  etiqueta: c.nombre, color: c.color, decision: c.decision || null, arbitros: idsDe(c.arbitros), jugada: jugadaDe(c.jugada)
})

const conServidor = {
  obtenerPanel: () => pedir('obtenerPanel'),
  guardarPanel: (botones) => enviar('guardarPanel', { botones }),

  listarCanales: async () => comoLista(await pedir('listarCanales')),
  listarGruposPublicacion: async () => comoLista(await pedir('listarGruposPublicacion')),

  listarClips: async () => comoLista(await pedir('listarClips')),
  borrarClip: (id) => enviar('borrarClip', { id }),

  listarClipsAdmin: async () => comoLista(await pedir('listarClipsAdmin')),
  editarClip: ({ id, titulo, descripcion, decision, arbitros, jugada, destinos }) =>
    enviar('editarClip', {
      id, titulo, descripcion, decision, arbitros: idsDe(arbitros), jugada: jugadaDe(jugada),
      destinos: destinos.map(d => ({ idGrupo: d.idGrupo, estado: d.estado, motivo: motivoDe(d.estado, d.motivo) }))
    }),
  cambiarEstadoDestino: (id, idGrupo, estado, motivo = null) =>
    enviar('cambiarEstadoDestino', { id, idGrupo, estado, motivo: motivoDe(estado, motivo) }),
  guardarAnotaciones: (idClip, anotaciones) => enviar('guardarAnotaciones', { idClip, anotaciones }),
  cambiarSituacionClip: ({ id, etiqueta, color }) => enviar('cambiarSituacionClip', { id, etiqueta, color }),

  listarComentarios: async (idClip) => comoLista(await pedir('listarComentarios', { idClip })),
  // final: { decision } para el comentario final de la coordinación general (con VITE_AAAB_TV_COMENTARIOS_DECISION)
  agregarComentario: (idClip, texto, segundo = null, idPadre = null, final = null) =>
    enviar('agregarComentario', { idClip, texto, segundo, idPadre, ...(AAAB_TV_COMENTARIOS_DECISION && final ? { final: true, decision: final.decision } : {}) }),
  borrarComentario: (id) => enviar('borrarComentario', { id }),
  listarAutorizadosComentar: async () => comoLista(await pedir('listarAutorizadosComentar')),
  cambiarAutorizadoComentar: (idArbitro, autorizado) => enviar('cambiarAutorizadoComentar', { idArbitro, autorizado }),

  registrarVista: (idClip) => enviar('registrarVista', { idClip }),
  listarVistas: async (idClip) => comoLista(await pedir('listarVistas', { idClip })),

  listarListas: async () => comoLista(await pedir('listarListas')),
  guardarLista: ({ id, nombre }) => enviar('guardarLista', { id: id ?? null, nombre }),
  borrarLista: (id) => enviar('borrarLista', { id }),
  cambiarClipEnLista: (idLista, idClip, incluir) => enviar('cambiarClipEnLista', { idLista, idClip, incluir }),

  listarColecciones: async () => comoLista(await pedir('listarColecciones')),
  listarColeccionesAdmin: async () => comoLista(await pedir('listarColeccionesAdmin')),
  // idsGrupos: [null] (todos) o los grupos; sin colecciones de varios grupos se manda solo el primero
  guardarColeccion: ({ id, nombre, descripcion, idsGrupos, idsClips }) =>
    enviar('guardarColeccion', {
      id: id ?? null,
      nombre,
      descripcion,
      ...(AAAB_TV_COLECCION_VARIOS_GRUPOS ? { idsGrupos } : { idGrupo: idsGrupos[0] }),
      idsClips,
      ...(AAAB_TV_COLECCIONES_LIBRES ? { autorizarEnCanal: true } : {})
    }),
  borrarColeccion: (id) => enviar('borrarColeccion', { id }),


  // archivo: el video del evento (partido completo o un tiempo); camaras: [{ archivo, nombre, desfase }]
  publicarClips: async ({ archivo, camaras = [], partido, fecha, idEvento, destinos, clips, alProgresar, control }) => {
    if (AAAB_TV_CLIPS_EN_NAVEGADOR) {
      const cortados = await subirClipsCortados({ archivo, camaras, clips, alProgresar, control })
      if (!cortados?.ok) return cortados
      return enviar('publicarClips', {
        recortadoEnNavegador: true,
        partido,
        fecha,
        idEvento: idEvento || null,
        destinos,
        clips: cortados.payload.map(c => ({ ...datosClip(c), idVideo: c.idVideo, angulos: c.angulos }))
      })
    }
    const subida = await subirVideos([archivo, ...camaras.map(c => c.archivo)], alProgresar, control)
    if (!subida?.ok) return subida
    const [idVideo, ...idsCamaras] = subida.payload
    return enviar('publicarClips', {
      idVideo,
      partido,
      fecha,
      idEvento: idEvento || null,
      destinos,
      camaras: camaras.map((c, i) => ({ idVideo: idsCamaras[i], nombre: c.nombre, desfase: c.desfase })),
      clips: clips.map(datosClip)
    })
  },

  // Video externo (ej. una jugada que llegó por WhatsApp): se sube entero y es un solo clip
  publicarVideoExterno: async ({ archivo, titulo, descripcion, etiqueta, color, partido, fecha, destinos, decision, arbitros, jugada, alProgresar, control }) => {
    const subida = await subirVideo(archivo, alProgresar, control)
    if (!subida?.ok) return subida
    return enviar('publicarVideoExterno', {
      idVideo: subida.payload.idVideo, titulo, descripcion, etiqueta, color, partido, fecha, destinos,
      decision: decision || null, arbitros: idsDe(arbitros), jugada: jugadaDe(jugada)
    })
  },

  // Los cambios se ven al volver a cargar: no hay aviso entre pestañas
  alCambiarEnOtraPestana: () => {}
}

// ─── Sin servidor (este navegador) ────────────────────────────
// Los clips, comentarios y colecciones se comparten entre los usuarios de este navegador (así se puede
// publicar con uno y autorizar con otro). El video local no se guarda: solo se ve en la sesión en la que
// se publicó. Cada árbitro ve el canal público y el de su grupo (id_grupo de la sesión); el coordinador
// ve todos. Los avisos los genera el backend (acá no hay).
const CLAVE_CLIPS = 'aaabTv.clips'
const CLAVE_COMENTARIOS = 'aaabTv.comentarios'
const CLAVE_COLECCIONES = 'aaabTv.colecciones'
const CLAVE_VISTAS = 'aaabTv.vistas'
const CLAVE_AUTORIZADOS = 'aaabTv.autorizadosComentar'
const publico = (estado) => [{ idGrupo: null, nombre: NOMBRE_CANAL_PUBLICO, estado }]
const CLIPS_EJEMPLO = [
  {
    id: 'ej-1', titulo: 'Descalificación por golpe en la cara al lanzador',
    descripcion: 'El defensor llega tarde al bloqueo y golpea con el antebrazo en la cara del lanzador en suspensión. Regla 8:5.',
    etiqueta: 'Red/Blue Card', color: 'rojo', partido: 'River vs. SAG Villa Ballester', fecha: '2026-11-15',
    inicio: 1114, fin: 1130, idAutor: null, autor: 'Ejemplo', publicadoEl: '2026-11-15T21:00:00',
    decision: 'correcta', destinos: publico('autorizado')
  },
  {
    id: 'ej-2', titulo: '2 minutos por agarre al pivote desde atrás',
    descripcion: 'El pivote gana la posición y el defensor lo toma de la cintura impidiendo el giro. 2 minutos y 7 metros.',
    etiqueta: '2 minutos', color: 'naranja', partido: 'Ferro vs. Dorrego', fecha: '2026-11-08',
    inicio: 3367, fin: 3383, idAutor: null, autor: 'Ejemplo', publicadoEl: '2026-11-08T22:00:00',
    decision: 'a_revisar', destinos: publico('no_autorizado')
  },
  {
    id: 'ej-3', titulo: 'Ventaja bien aplicada en el contraataque',
    descripcion: 'Falta leve en mitad de cancha: la pareja espera y el extremo convierte. Regla 13:2.',
    etiqueta: 'Play on', color: 'verde', partido: 'Sedalo vs. CID Moreno', fecha: '2026-11-01',
    inicio: 1440, fin: 1456, idAutor: null, autor: 'Ejemplo', publicadoEl: '2026-11-01T20:30:00',
    decision: 'correcta', destinos: publico('pendiente')
  }
]
// Los ejemplos que ya estaban guardados toman la etiqueta actual (su moderación se respeta)
const ETIQUETA_EJEMPLO = Object.fromEntries(CLIPS_EJEMPLO.map(c => [c.id, c.etiqueta]))
// Clips guardados con la versión anterior (un solo estado, sin canales): pasan al canal público
const ESTADO_ANTERIOR = { publico: 'autorizado', no_publico: 'no_autorizado', pendiente: 'pendiente' }

const leer = (clave, defecto) => {
  try {
    return JSON.parse(localStorage.getItem(clave) || 'null') ?? defecto
  } catch {
    return defecto
  }
}
const escribir = (clave, valor) => {
  try {
    localStorage.setItem(clave, JSON.stringify(valor))
    return true
  } catch {
    return false
  }
}
const nuevoId = () => `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`

// Maqueta: una "subida" de ~1,5 s con progreso, que se puede cancelar. Devuelve false si se canceló
const simularSubida = async (alProgresar, control = {}) => {
  const PASOS = 10
  for (let paso = 1; paso <= PASOS; paso++) {
    if (control.cancelado) return false
    await new Promise(r => setTimeout(r, 150))
    alProgresar?.(paso / PASOS)
  }
  return !control.cancelado
}
const nombreDe = (u) => `${u.nombre || ''} ${u.apellido || ''}`.trim()
const ahoraIso = () => new Date().toISOString()

// Grupo del árbitro logueado (null si no tiene) y si puede entrar a un canal:
// observadores y coordinadores entran a todos; el resto, al público y al de su grupo
const ROLES_VEN_TODOS = [2, 4]   // observador, coordinador
const idGrupoUsuario = () => {
  const idGrupo = (auth.getUser() || {}).id_grupo
  return idGrupo === null || idGrupo === undefined || idGrupo === '' ? null : Number(idGrupo)
}
const puedeVerCanal = (idGrupo) =>
  idGrupo === null ||
  ROLES_VEN_TODOS.includes(Number((auth.getUser() || {}).rol)) ||
  (idGrupoUsuario() !== null && Number(idGrupo) === idGrupoUsuario())

// El grupo propio sale de la sesión (id_grupo, grupo, subgrupo): no depende de 'grupos.obtenerGrupos'
const sumarGrupoPropio = (lista) => {
  const idGrupo = idGrupoUsuario()
  if (idGrupo === null || lista.some(g => g.idGrupo === idGrupo)) return lista
  const usuario = auth.getUser() || {}
  return [...lista, { idGrupo, nombre: nombreGrupo({ nombre: usuario.grupo || `Grupo ${idGrupo}`, subgrupo: usuario.subgrupo }) }]
}
const listarGruposMaqueta = async () => {
  const grupos = await listarGrupos()
  return { ok: true, payload: sumarGrupoPropio(grupos.ok ? grupos.payload : []) }
}
const nombreCanalDe = async (idGrupo) => {
  if (idGrupo === null) return NOMBRE_CANAL_PUBLICO
  const grupos = await listarGruposMaqueta()
  return grupos.payload.find(g => g.idGrupo === idGrupo)?.nombre || `Grupo ${idGrupo}`
}

const enNavegador = (clavePanel, claveListas) => {
  const leerClips = () => {
    const guardados = leer(CLAVE_CLIPS, null)
    if (!guardados) return CLIPS_EJEMPLO.map(c => ({ ...c, destinos: c.destinos.map(d => ({ ...d })) }))
    return guardados.map(c => {
      const clip = ETIQUETA_EJEMPLO[c.id] ? { ...c, etiqueta: ETIQUETA_EJEMPLO[c.id] } : { ...c }
      if (!Array.isArray(clip.destinos)) clip.destinos = publico(ESTADO_ANTERIOR[clip.estado] || 'pendiente')
      delete clip.estado
      return clip
    })
  }
  const sinEspacio = { ok: false, payload: null, message: 'No hay espacio para guardar en este navegador.' }
  const noEncontrado = { ok: false, payload: null, message: 'El clip ya no existe.' }

  // Aplica un cambio a un clip y devuelve el clip actualizado
  const modificarClip = (id, cambiar) => {
    const lista = leerClips()
    const clip = lista.find(c => c.id === id)
    if (!clip) return noEncontrado
    cambiar(clip)
    return escribir(CLAVE_CLIPS, lista) ? { ok: true, payload: { ...clip } } : sinEspacio
  }

  const leerListas = () => leer(claveListas(), [])
  const guardarListas = (listas) => escribir(claveListas(), listas)

  // Clip nuevo en cada canal elegido (destinos: [idGrupo | null]): pendiente, o autorizado
  // si lo publica el coordinador general o el admin
  const armarClip = async (datos, destinos) => {
    const autor = auth.getUser() || {}
    const estado = publicaAutorizado(autor) ? 'autorizado' : 'pendiente'
    const conNombre = await Promise.all(destinos.map(async idGrupo => ({ idGrupo, nombre: await nombreCanalDe(idGrupo), estado })))
    return {
      id: nuevoId(), anotaciones: [], ...datos,
      idAutor: autor.id ?? null, tipoAutor: tipoUsuario(autor), autor: nombreDe(autor), publicadoEl: ahoraIso(),
      destinos: conNombre
    }
  }
  const guardarNuevos = (nuevos) => (escribir(CLAVE_CLIPS, [...nuevos, ...leerClips()])
    ? { ok: true, payload: { cantidad: nuevos.length, clips: nuevos } }
    : sinEspacio)

  // Lo que ve un usuario en el portal: autorizados en sus canales, los propios, y los autorizados
  // en cualquier canal donde es árbitro involucrado ("Mis clips")
  const veClip = (c) =>
    c.destinos.some(d => d.estado === 'autorizado' && puedeVerCanal(d.idGrupo)) ||
    esUsuarioActual(c.idAutor, c.tipoAutor) ||
    (estaInvolucrado(c) && c.destinos.some(d => d.estado === 'autorizado'))

  const leerColecciones = () => leer(CLAVE_COLECCIONES, [])
  // Árbitros autorizados a comentar: [idArbitro]
  const leerAutorizados = () => leer(CLAVE_AUTORIZADOS, []).map(Number)

  // Vistas: { idClip: [{ idUsuario, tipoUsuario, nombre, vistoEl }] } (una por usuario y clip)
  const leerVistas = () => leer(CLAVE_VISTAS, {})
  const vioElClip = (vistas, idClip) => (vistas[idClip] || []).some(v => esUsuarioActual(v.idUsuario, v.tipoUsuario))

  return {
    obtenerPanel: async () => ({ ok: true, payload: leer(clavePanel(), null) }),
    guardarPanel: async (botones) => (escribir(clavePanel(), botones) ? { ok: true, payload: botones } : sinEspacio),

    // El canal público y el del grupo del árbitro (el coordinador, todos)
    listarCanales: async () => {
      const grupos = await listarGruposMaqueta()
      return { ok: true, payload: [{ idGrupo: null, nombre: NOMBRE_CANAL_PUBLICO }, ...grupos.payload.filter(g => puedeVerCanal(g.idGrupo))] }
    },
    listarGruposPublicacion: listarGruposMaqueta,

    listarClips: async () => {
      const vistas = leerVistas()
      return { ok: true, payload: leerClips().filter(veClip).map(c => ({ ...c, vistoPorMi: vioElClip(vistas, c.id) })) }
    },
    borrarClip: async (id) => {
      escribir(CLAVE_CLIPS, leerClips().filter(c => c.id !== id))
      return { ok: true, payload: true }
    },

    listarClipsAdmin: async () => {
      const vistas = leerVistas()
      return {
        ok: true,
        payload: leerClips().map(c => ({ ...c, cantidadVistas: (vistas[c.id] || []).length, vistoPorMi: vioElClip(vistas, c.id) }))
      }
    },
    editarClip: async ({ id, titulo, descripcion, decision, arbitros, jugada, destinos }) => {
      const nombres = await Promise.all(destinos.map(d => nombreCanalDe(d.idGrupo)))
      return modificarClip(id, (clip) => {
        Object.assign(clip, { titulo, descripcion, decision: decision || null, arbitros: arbitros || [], jugada: jugada || null })
        // Lista completa: se agregan los canales nuevos y se quitan los que no vienen
        clip.destinos = destinos.map((cambio, i) => {
          const actual = clip.destinos.find(d => String(d.idGrupo) === String(cambio.idGrupo))
          return { ...(actual || { idGrupo: cambio.idGrupo, nombre: nombres[i] }), estado: cambio.estado, motivo: motivoDe(cambio.estado, cambio.motivo) }
        })
      })
    },
    cambiarEstadoDestino: async (id, idGrupo, estado, motivo = null) => modificarClip(id, (clip) => {
      clip.destinos = clip.destinos.map(d => (String(d.idGrupo) === String(idGrupo) ? { ...d, estado, motivo: motivoDe(estado, motivo) } : d))
    }),
    guardarAnotaciones: async (idClip, anotaciones) => modificarClip(idClip, (clip) => { clip.anotaciones = anotaciones }),
    cambiarSituacionClip: async ({ id, etiqueta, color }) => modificarClip(id, (clip) => Object.assign(clip, { etiqueta, color })),

    // A quien no participa del clip solo le llega el comentario final
    listarComentarios: async (idClip) => {
      const delClip = leer(CLAVE_COMENTARIOS, []).filter(c => c.idClip === idClip)
      const clip = leerClips().find(c => c.id === idClip)
      return { ok: true, payload: participaEnComentarios(clip, leerAutorizados()) ? delClip : delClip.filter(c => c.esFinal) }
    },
    agregarComentario: async (idClip, texto, segundo = null, idPadre = null, final = null) => {
      const usuario = auth.getUser() || {}
      const clip = leerClips().find(c => c.id === idClip)
      const delClip = leer(CLAVE_COMENTARIOS, []).filter(c => c.idClip === idClip)
      if (!participaEnComentarios(clip, leerAutorizados(), usuario)) {
        return { ok: false, payload: null, message: 'Comentan quien publicó el clip, la coordinación general y las personas autorizadas.' }
      }
      if (delClip.some(c => c.esFinal)) return { ok: false, payload: null, message: 'La coordinación general ya cerró la conversación con la decisión final.' }
      if (final && (!publicaAutorizado(usuario) || idPadre)) return { ok: false, payload: null, message: 'Solo la coordinación general pone el comentario final.' }
      const comentario = {
        id: nuevoId(), idClip, idPadre, idAutor: usuario.id ?? null, tipoAutor: tipoUsuario(usuario), autor: nombreDe(usuario),
        esCoordinacion: !!usuario.esAutoridad, texto, segundo: idPadre ? null : segundo, creadoEl: ahoraIso(),
        esFinal: !!final, decision: final?.decision ?? null
      }
      if (!escribir(CLAVE_COMENTARIOS, [...leer(CLAVE_COMENTARIOS, []), comentario])) return sinEspacio
      if (final) await modificarClip(idClip, (c) => { c.decision = final.decision })
      return { ok: true, payload: comentario }
    },
    listarAutorizadosComentar: async () => ({ ok: true, payload: leerAutorizados() }),
    cambiarAutorizadoComentar: async (idArbitro, autorizado) => {
      const resto = leerAutorizados().filter(id => id !== Number(idArbitro))
      const lista = autorizado ? [...resto, Number(idArbitro)] : resto
      return escribir(CLAVE_AUTORIZADOS, lista) ? { ok: true, payload: lista } : sinEspacio
    },
    // Borra el comentario y sus respuestas
    borrarComentario: async (id) => {
      escribir(CLAVE_COMENTARIOS, leer(CLAVE_COMENTARIOS, []).filter(c => c.id !== id && c.idPadre !== id))
      return { ok: true, payload: true }
    },

    registrarVista: async (idClip) => {
      const usuario = auth.getUser() || {}
      const vistas = leerVistas()
      const otras = (vistas[idClip] || []).filter(v => !esUsuarioActual(v.idUsuario, v.tipoUsuario))
      vistas[idClip] = [...otras, { idUsuario: usuario.id ?? null, tipoUsuario: tipoUsuario(usuario), nombre: nombreDe(usuario), vistoEl: ahoraIso() }]
      escribir(CLAVE_VISTAS, vistas)
      return { ok: true, payload: true }
    },
    listarVistas: async (idClip) => ({
      ok: true,
      payload: [...(leerVistas()[idClip] || [])].sort((a, b) => String(b.vistoEl).localeCompare(String(a.vistoEl)))
    }),

    listarListas: async () => ({ ok: true, payload: leerListas() }),
    guardarLista: async ({ id, nombre }) => {
      const listas = leerListas()
      const existente = id ? listas.find(l => l.id === id) : null
      const lista = existente ? Object.assign(existente, { nombre }) : { id: nuevoId(), nombre, idsClips: [] }
      if (!existente) listas.push(lista)
      return guardarListas(listas) ? { ok: true, payload: { ...lista } } : sinEspacio
    },
    borrarLista: async (id) => {
      guardarListas(leerListas().filter(l => l.id !== id))
      return { ok: true, payload: true }
    },
    cambiarClipEnLista: async (idLista, idClip, incluir) => {
      const listas = leerListas()
      const lista = listas.find(l => l.id === idLista)
      if (!lista) return { ok: false, payload: null, message: 'La lista ya no existe.' }
      lista.idsClips = incluir
        ? [...new Set([...lista.idsClips, idClip])]
        : lista.idsClips.filter(id => id !== idClip)
      return guardarListas(listas) ? { ok: true, payload: { ...lista } } : sinEspacio
    },

    // Colecciones oficiales: las arma el coordinador general para un canal; las ve quien ve ese canal
    listarColecciones: async () => ({
      ok: true, payload: leerColecciones().filter(c => canalesDeColeccion(c).some(k => puedeVerCanal(k.idGrupo)))
    }),
    listarColeccionesAdmin: async () => ({ ok: true, payload: leerColecciones() }),
    guardarColeccion: async ({ id, nombre, descripcion, idsGrupos, idsClips }) => {
      // Como el Go con autorizarEnCanal: los clips que no estaban en un canal de la colección quedan autorizados ahí
      const canales = await Promise.all(idsGrupos.map(async idGrupo => ({ idGrupo, nombre: await nombreCanalDe(idGrupo) })))
      const lista = leerClips()
      lista.filter(c => idsClips.some(x => String(x) === String(c.id))).forEach(clip => {
        canales.forEach(({ idGrupo, nombre: nombreCanal }) => {
          const actual = clip.destinos.find(d => String(d.idGrupo) === String(idGrupo))
          if (actual) actual.estado = 'autorizado'
          else clip.destinos.push({ idGrupo, nombre: nombreCanal, estado: 'autorizado' })
        })
      })
      escribir(CLAVE_CLIPS, lista)
      const colecciones = leerColecciones()
      const datos = {
        nombre, descripcion, idGrupo: canales[0].idGrupo, nombreCanal: canales[0].nombre, canales, idsClips, actualizadoEl: ahoraIso()
      }
      const existente = id ? colecciones.find(c => c.id === id) : null
      const coleccion = existente ? Object.assign(existente, datos) : { id: nuevoId(), ...datos }
      if (!existente) colecciones.push(coleccion)
      return escribir(CLAVE_COLECCIONES, colecciones) ? { ok: true, payload: { ...coleccion } } : sinEspacio
    },
    borrarColeccion: async (id) => {
      escribir(CLAVE_COLECCIONES, leerColecciones().filter(c => c.id !== id))
      return { ok: true, payload: true }
    },


    // En la maqueta no se sube nada: cada clip lleva inicio y fin dentro del video local
    publicarClips: async ({ partido, fecha, destinos, clips, alProgresar, control }) => {
      if (!(await simularSubida(alProgresar, control))) return SUBIDA_CANCELADA
      const nuevos = await Promise.all(clips.map(c => armarClip({
        titulo: c.titulo, descripcion: c.descripcion, etiqueta: c.nombre, color: c.color, idTag: c.id,
        partido, fecha, inicio: c.inicio, fin: c.fin, origen: 'analisis',
        decision: c.decision || null, arbitros: c.arbitros || [], jugada: c.jugada || null
      }, destinos)))
      return guardarNuevos(nuevos)
    },

    // Video externo: un solo clip con el video entero
    publicarVideoExterno: async ({ titulo, descripcion, etiqueta, color, partido, fecha, duracion, destinos, decision, arbitros, jugada, alProgresar, control }) => {
      if (!(await simularSubida(alProgresar, control))) return SUBIDA_CANCELADA
      const clip = await armarClip({
        titulo, descripcion, etiqueta, color, partido, fecha, inicio: 0, fin: duracion, origen: 'externo',
        decision: decision || null, arbitros: arbitros || [], jugada: jugada || null
      }, destinos)
      return guardarNuevos([clip])
    },

    // Si se modera, se comenta o se arma una colección desde otra pestaña, se avisa para recargar
    alCambiarEnOtraPestana: (alCambiar) => {
      window.addEventListener('storage', (e) => {
        if ([CLAVE_CLIPS, CLAVE_COLECCIONES].includes(e.key)) alCambiar()
      })
    }
  }
}

// clavePanel / claveListas: funciones que devuelven la clave de localStorage del usuario logueado
export const crearRepositorioClips = (clavePanel, claveListas) =>
  AAAB_TV_CON_SERVIDOR ? conServidor : enNavegador(clavePanel, claveListas)
