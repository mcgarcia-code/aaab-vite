import { reactive, ref, computed, watch, markRaw } from 'vue'
import { auth } from '@/api/auth'
import { crearRepositorioEventos, resumirEvento, AAAB_TV_CON_SERVIDOR, AAAB_TV_CAMBIAR_SITUACION } from '@/api/aaabTvEventos'
import { crearRepositorioClips, esRolPublicador, publicaAutorizado as publicaYaAutorizado } from '@/api/aaabTvClips'
import {
  VENTANA_SEGUNDOS, BOTONES_DEFECTO, ESTADOS_DESTINO, panelDe, huellaDe, limitesDeTag,
  acotarVentana, ventanaDeBoton, ventanaDeTag, cambiarSituacionDeTag, aplicarArbitrosEvento, arbitrosDeTags,
  segundosCronometro, segundosDesdePitazo, segundoEnVideo, normalizarSincronizacion, desfaseCamara,
  MODO_UNIFICADO, PARTES_PARTIDO, errorUnificacion, unificarTags, ordenDeParte, compararTags,
  huellaTiempo, actualizarTagsUnificado, sigueEnAaabTv, esClipUnido, unirTags, corteDeTag, nombreArchivoClip,
  situacionesDe, recalcularUnion, esSecuencia, esNombreDeSecuencia, tituloDeUnion, formatearTiempo
} from '@/utils/aaabTv'
import { useRecorteClips } from '@/composables/useRecorteClips'
import { hoyISO } from '@/utils/solicitudesInstitucionales'
import { marcarOcupado } from '@/utils/version'

// Los cálculos puros están en utils/aaabTv.js; se vuelven a exportar para los componentes
export * from '@/utils/aaabTv'

// =====================================================================
// AAAB TV — Estudio de análisis de partidos + portal de clips
// ---------------------------------------------------------------------
// Los datos (eventos, panel, clips, moderación) y el video van al servicio Go de la VPS,
// a través de api/aaabTvEventos.js y api/aaabTvClips.js. Sin servidor
// (VITE_AAAB_TV_SERVIDOR distinto de 'true') esos mismos archivos guardan todo en el navegador.
//
// Un evento es un tiempo del partido (1º o 2º) y su video. El en vivo arranca con el pitazo inicial
// y no se pausa. Los segundos de los tags y de los clips son siempre del video de ese evento.
// =====================================================================

const nuevoId = () => `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`

const leer = (clave, defecto) => {
  try {
    const valor = JSON.parse(localStorage.getItem(clave) || 'null')
    return valor ?? defecto
  } catch {
    return defecto
  }
}
const guardar = (clave, valor) => {
  try {
    localStorage.setItem(clave, JSON.stringify(valor))
  } catch {
    // Sin almacenamiento (modo privado): funciona igual, solo no se recuerda al recargar
  }
}

// ─── Estado compartido (módulo): sobrevive al cambiar de pestaña dentro del panel ───
// Las autoridades (usuarios_admin) pueden tener el mismo id que un árbitro: sus claves llevan "admin-".
// Los árbitros conservan la clave de siempre, para no perder lo que ya tenían guardado
const idUsuario = () => {
  const usuario = auth.getUser()
  if (!usuario) return 'anonimo'
  return usuario.esAutoridad ? `admin-${usuario.id}` : usuario.id
}
const claveStorage = (nombre) => `aaabTv.${nombre}.${idUsuario()}`

// Panel de botones: sin servidor se lee al instante de este navegador; con servidor arranca con el
// predeterminado y cargarPanel() trae el del usuario (el mismo en el celular y en la computadora)
const botones = ref(panelDe(AAAB_TV_CON_SERVIDOR ? null : leer(claveStorage('panel'), null)))
let panelCargado = !AAAB_TV_CON_SERVIDOR
// Lo último guardado o leído: si el panel no cambió respecto de eso, no se vuelve a guardar
let ultimoPanel = JSON.stringify(botones.value)
let temporizadorPanel = null

const SESION_VACIA = () => ({
  partido: '',
  fecha: hoyISO(),
  modo: 'vivo',
  tags: [],
  // En vivo: el tiempo desde el pitazo (se guarda para no perderlo si se recarga la página).
  // inicioReal: hora (ms) del pitazo con el que se inició. Los tags se ubican con la hora real desde ese pitazo
  reloj: { corriendo: false, acumulado: 0, desde: null, inicioReal: null },
  // Segundo del video en el que se inició el cronómetro (null = todavía no se sincronizó)
  sincronizacion: null,
  // Cámaras extra del mismo partido (otro ángulo): [{ id, nombre, desfase, nombreArchivo }].
  // desfase: segundo de esa cámara cuando la principal está en 0 (null = todavía no se sincronizó).
  // Se guardan con el evento; el archivo no (es local): al reabrirlo se vuelve a elegir y la
  // sincronización se conserva. Al publicar, cada clip lleva también esos ángulos
  camaras: [],
  // Árbitros del partido: [{ id, nombre }]. Se eligen una vez y cada clip los toma al valorarlo
  arbitros: [],
  // Evento guardado del que viene esta sesión (null = todavía no se guardó)
  idEvento: null,
  // Huella de lo que se guardó o abrió por última vez: si la sesión cambió, hay cambios sin guardar
  huellaGuardada: null
})
const sesion = reactive({ ...SESION_VACIA(), ...leer(claveStorage('sesion'), {}) })

// El video no se guarda: es un archivo local que se vuelve a elegir al recargar.
// El File queda fuera del estado reactivo: lo usa el recorte de clips para descargarlos
// idEvento: evento para el que se eligió (al abrir otro evento, ese video no le corresponde)
// parte: en un partido unificado, la parte del partido de la que es el video (cada parte tiene el suyo)
const video = reactive({ url: '', nombre: '', duracion: 0, idEvento: null, parte: null })
let archivoVideo = null

// Archivos de las cámaras extra de esta sesión (no se guardan): id de la cámara → { url, archivo }
const archivosCamara = reactive({})
const soltarArchivosCamara = () => {
  Object.keys(archivosCamara).forEach(id => {
    URL.revokeObjectURL(archivosCamara[id].url)
    delete archivosCamara[id]
  })
}

// "Mis eventos": sesiones guardadas para retomarlas (ej. marcar en vivo hoy y cargar el video mañana).
// Con servidor se ven desde cualquier dispositivo; sin servidor, en este navegador (ver api/aaabTvEventos.js)
const repoEventos = crearRepositorioEventos(() => claveStorage('eventos'))
const eventos = ref([])          // resúmenes, de la lista
const cargandoEventos = ref(false)

watch(sesion, (v) => guardar(claveStorage('sesion'), v), { deep: true })

// Tope del servidor para un clip publicado
const MAX_SEGUNDOS_PUBLICAR = 120
const errorLargo = (clip, segundos) =>
  `“${clip.titulo}” dura ${formatearTiempo(segundos)} y en AAAB TV un clip puede durar hasta ${formatearTiempo(MAX_SEGUNDOS_PUBLICAR)}. Separalo y uní menos clips.`

const copiar = (valor) => JSON.parse(JSON.stringify(valor))
// Id de un evento nuevo: UUID (lo usa el servidor como clave), con respaldo si el navegador no lo tiene
const nuevoIdEvento = () => (globalThis.crypto?.randomUUID ? crypto.randomUUID() : nuevoId())

// ─── Clips de AAAB TV ─────────────────────────────────────────────
// Clips, moderación, comentarios, listas y panel: con servidor o en este navegador (ver api/aaabTvClips.js)
const repoClips = crearRepositorioClips(() => claveStorage('panel'), () => claveStorage('listas'))

// Guardado del panel: 'guardado' | 'guardando' | 'error' (si falla se avisa y se puede reintentar)
const estadoPanel = ref('guardado')
const guardarPanelAhora = async () => {
  clearTimeout(temporizadorPanel)
  estadoPanel.value = 'guardando'
  const res = await repoClips.guardarPanel(copiar(botones.value))
  estadoPanel.value = res?.ok ? 'guardado' : 'error'
  if (res?.ok) ultimoPanel = JSON.stringify(botones.value)
  return res
}

watch(botones, (v) => {
  if (!panelCargado) return   // con servidor: no pisar el panel guardado antes de leerlo
  if (JSON.stringify(v) === ultimoPanel) return
  clearTimeout(temporizadorPanel)
  estadoPanel.value = 'guardando'
  // Con servidor se espera a que termine de editar para no mandar un pedido por cada cambio
  temporizadorPanel = setTimeout(guardarPanelAhora, AAAB_TV_CON_SERVIDOR ? 800 : 0)
}, { deep: true })

const cargarPanel = async () => {
  if (panelCargado) return { ok: true, payload: botones.value }
  const res = await repoClips.obtenerPanel()
  if (!res?.ok) return res
  const lista = panelDe(Array.isArray(res.payload) ? res.payload : null)
  ultimoPanel = JSON.stringify(lista)
  botones.value = lista
  panelCargado = true
  return res
}

// Portal: los clips que el usuario puede ver (el servidor ya los filtra según sus canales)
const clipsVisibles = ref([])
const cargandoClips = ref(false)
// Canales que el usuario ve: [{ idGrupo, nombre }] (el público tiene idGrupo null)
const canales = ref([])
// Grupos en los que se puede publicar: [{ idGrupo, nombre }]
const gruposPublicacion = ref([])
// Listas de reproducción del usuario: [{ id, nombre, idsClips }]
const listasReproduccion = ref([])
// Moderación (coordinador general): todos los clips
const clipsModeracion = ref([])
const cargandoModeracion = ref(false)
// Colecciones oficiales: las del portal (de los canales que ve) y todas, para el coordinador general
const colecciones = ref([])
const coleccionesAdmin = ref([])
// Qué vistas se cargaron alguna vez (para recargar solo esas si cambian en otra pestaña)
const vistasUsadas = { portal: false, moderacion: false }

// Videos locales de esta sesión (maqueta: el video no se sube): id del clip → URL del archivo
const videosDeSesion = reactive({})
// Clips cuya vista ya se registró en esta pestaña (para no mandarla de nuevo cada vez que se abre)
const vistasRegistradas = new Set()
// Subida del video al publicar: null = no hay subida; 0..1 = fracción subida
const progresoSubida = ref(null)
// Subida en curso: se puede cancelar (se detiene después de la parte que está subiendo)
let controlSubida = null
// Con un video elegido o subiéndose, la versión nueva del sitio espera: recargar lo perdería
watch(() => !!video.url || Object.keys(archivosCamara).length > 0 || progresoSubida.value !== null, (ocupado) => marcarOcupado('aaab-tv', ocupado), { immediate: true })
// Mientras se sube un video, cerrar o recargar la pestaña pide confirmación
const avisarAlSalir = (e) => {
  e.preventDefault()
  e.returnValue = ''
}
watch(progresoSubida, (valor, anterior) => {
  if (valor !== null && anterior === null) window.addEventListener('beforeunload', avisarAlSalir)
  if (valor === null && anterior !== null) window.removeEventListener('beforeunload', avisarAlSalir)
})

const cargarEn = async (destino, cargando, listar) => {
  if (cargando) cargando.value = true
  try {
    const res = await listar()
    if (res?.ok) destino.value = res.payload
    return res
  } finally {
    if (cargando) cargando.value = false
  }
}
const cargarClips = () => {
  vistasUsadas.portal = true
  return cargarEn(clipsVisibles, cargandoClips, repoClips.listarClips)
}
const cargarClipsModeracion = () => {
  vistasUsadas.moderacion = true
  return cargarEn(clipsModeracion, cargandoModeracion, repoClips.listarClipsAdmin)
}
const cargarCanales = () => cargarEn(canales, null, repoClips.listarCanales)
const cargarGruposPublicacion = () => cargarEn(gruposPublicacion, null, repoClips.listarGruposPublicacion)
const cargarListasReproduccion = () => cargarEn(listasReproduccion, null, repoClips.listarListas)
const cargarColecciones = () => cargarEn(colecciones, null, repoClips.listarColecciones)
const cargarColeccionesAdmin = () => cargarEn(coleccionesAdmin, null, repoClips.listarColeccionesAdmin)

// Reemplaza un clip actualizado en las vistas cargadas
const actualizarEnVistas = (clip) => {
  for (const vista of [clipsVisibles, clipsModeracion]) {
    vista.value = vista.value.map(c => (c.id === clip.id ? { ...c, ...clip } : c))
  }
}

// Si se modera desde otra pestaña (solo en la maqueta), se recargan las vistas que se usan
repoClips.alCambiarEnOtraPestana(() => {
  if (vistasUsadas.portal) { cargarClips(); cargarColecciones() }
  if (vistasUsadas.moderacion) { cargarClipsModeracion(); cargarColeccionesAdmin() }
})

// Reloj en vivo: se calcula con la hora real, así no se atrasa si la pestaña queda en segundo plano
const ahora = ref(Date.now())
let intervaloReloj = null
const segundosReloj = computed(() => segundosCronometro(sesion.reloj, ahora.value))
// Segundos reales desde el pitazo; sin hora real (eventos viejos), los del cronómetro
const segundosRealesAhora = () => segundosDesdePitazo(sesion.reloj, Date.now(), segundosReloj.value)
const asegurarIntervalo = () => {
  if (sesion.reloj.corriendo && !intervaloReloj) intervaloReloj = setInterval(() => { ahora.value = Date.now() }, 250)
  if (!sesion.reloj.corriendo && intervaloReloj) { clearInterval(intervaloReloj); intervaloReloj = null }
}
asegurarIntervalo()

export function useAaabTv() {
  // ─── Mi panel ─────────────────────────────────────────────
  // antes / despues: segundos del clip antes y después del momento marcado con ese botón
  const agregarBoton = ({ nombre, color, antes = VENTANA_SEGUNDOS, despues = VENTANA_SEGUNDOS }) => {
    botones.value.push({ id: nuevoId(), nombre: nombre.trim(), color, antes: acotarVentana(antes), despues: acotarVentana(despues) })
    return { ok: true }
  }
  const editarBoton = (id, { nombre, color, antes, despues }) => {
    const boton = botones.value.find(b => b.id === id)
    if (!boton) return { ok: true }
    Object.assign(boton, { nombre: nombre.trim(), color })
    // Los predeterminados no guardan tiempos mientras sigan en 10 y 10 (así se reconoce el panel sin tocar)
    const nuevos = { antes: acotarVentana(antes ?? ventanaDeBoton(boton, 'antes')), despues: acotarVentana(despues ?? ventanaDeBoton(boton, 'despues')) }
    if (nuevos.antes !== ventanaDeBoton(boton, 'antes') || nuevos.despues !== ventanaDeBoton(boton, 'despues')) Object.assign(boton, nuevos)
    return { ok: true }
  }
  const borrarBoton = (id) => { botones.value = botones.value.filter(b => b.id !== id) }
  const restablecerBotones = () => { botones.value = BOTONES_DEFECTO.map(b => ({ ...b })) }

  // ─── Video del partido ───────────────────────────────────
  const cargarVideo = (archivo, parte = null) => {
    if (video.url) URL.revokeObjectURL(video.url)
    video.url = URL.createObjectURL(archivo)
    video.nombre = archivo.name
    video.duracion = 0
    video.idEvento = sesion.idEvento
    video.parte = parte
    archivoVideo = archivo
  }
  const soltarVideo = () => {
    if (video.url) URL.revokeObjectURL(video.url)
    Object.assign(video, { url: '', nombre: '', duracion: 0, idEvento: null, parte: null })
    archivoVideo = null
  }
  const archivoDelVideo = () => archivoVideo

  // ─── Cámaras extra ────────────────────────────────────────
  // Le asigna (o vuelve a asignar, al reabrir un evento) el archivo de video a una cámara
  const cargarArchivoCamara = (id, archivo) => {
    if (archivosCamara[id]) URL.revokeObjectURL(archivosCamara[id].url)
    archivosCamara[id] = { url: URL.createObjectURL(archivo), archivo: markRaw(archivo) }
    const camara = sesion.camaras.find(c => c.id === id)
    if (camara) camara.nombreArchivo = archivo.name
  }
  const agregarCamara = (archivo) => {
    const id = nuevoId()
    sesion.camaras.push({ id, nombre: `Cámara ${sesion.camaras.length + 2}`, desfase: null, nombreArchivo: archivo.name })
    cargarArchivoCamara(id, archivo)
    return id
  }
  const quitarCamara = (id) => {
    if (archivosCamara[id]) URL.revokeObjectURL(archivosCamara[id].url)
    delete archivosCamara[id]
    sesion.camaras = sesion.camaras.filter(c => c.id !== id)
  }
  // El archivo cargado de una cámara en esta sesión ({ url, archivo }), o null si falta elegirlo
  const archivoCamara = (id) => archivosCamara[id] || null
  // segundoCamara: lo que muestra esa cámara en el mismo instante en que la principal está en segundoPrincipal
  const sincronizarCamara = (id, segundoCamara, segundoPrincipal) => {
    const camara = sesion.camaras.find(c => c.id === id)
    if (camara) camara.desfase = desfaseCamara(segundoCamara, segundoPrincipal)
  }

  // ─── Tags ─────────────────────────────────────────────────
  // Los tags se marcan siempre en vivo, mirando el partido: se guardan los segundos reales
  // desde el pitazo y se pasan al video al sincronizar (si el evento ya está sincronizado, quedan ubicados)
  const marcarTag = (boton) => {
    const segundoRelojActual = segundosReloj.value
    const segundoReal = segundosRealesAhora()
    const segundo = segundoEnVideo({ segundoReal }, sesion.sincronizacion)
    const tag = {
      id: nuevoId(),
      idBoton: boton.id,
      nombre: boton.nombre,
      color: boton.color,
      origen: 'vivo',
      segundoReloj: segundoRelojActual,
      segundoReal,
      segundo,
      // Los tiempos del botón (10 y 10 si no tiene propios)
      antes: ventanaDeBoton(boton, 'antes'),
      despues: ventanaDeBoton(boton, 'despues'),
      titulo: boton.nombre,
      descripcion: '',
      decision: null,
      arbitros: sesion.arbitros.map(a => ({ ...a })),
      seleccionado: true,
      publicado: false
    }
    sesion.tags.push(tag)
    return tag
  }

  // Valores exactos para un tag (lo usa la línea de tiempo al arrastrar): el momento marcado
  // y/o cuántos segundos antes y después dura el clip, siempre dentro de los límites permitidos
  const fijarTag = (id, { segundo, antes, despues }) => {
    const tag = sesion.tags.find(t => t.id === id)
    if (!tag || tag.segundo === null || esClipUnido(tag)) return
    if (segundo !== undefined) tag.segundo = Math.max(0, Math.round(segundo))
    if (antes !== undefined) tag.antes = acotarVentana(antes)
    if (despues !== undefined) tag.despues = acotarVentana(despues)
  }

  // Ajuste del inicio o del fin de un clip: cuántos segundos antes y después del momento marcado
  const ajustarTag = (id, campo, delta) => {
    const tag = sesion.tags.find(t => t.id === id)
    if (!tag || esClipUnido(tag) || !['antes', 'despues'].includes(campo)) return
    tag[campo] = acotarVentana(ventanaDeTag(tag, campo) + delta)
  }
  const borrarTag = (id) => { sesion.tags = sesion.tags.filter(t => t.id !== id) }

  // Une varios clips en uno solo, que queda en el evento en lugar de ellos (validar antes con errorUnion).
  // Un clip unido no se mueve ni se ajusta: para eso se separa. Devuelve el tag nuevo
  const unirTagsEvento = (tags) => {
    const unido = unirTags(tags, nuevoId())
    const ids = tags.map(t => t.id)
    sesion.tags = [...sesion.tags.filter(t => !ids.includes(t.id)), unido]
    return unido
  }
  // Vuelve a los clips originales, con la valoración que tiene cada uno. Los devuelve
  const separarTag = (id) => {
    const unido = sesion.tags.find(t => t.id === id)
    if (!esClipUnido(unido)) return []
    const originales = copiar(unido.unidos)
    sesion.tags = [...sesion.tags.filter(t => t.id !== id), ...originales]
    return originales
  }

  // Se marcó un botón por otro (ej. "2 minutos" y era "Play on"): el tag pasa a ser de la situación
  // elegida, sin perder el momento, los tiempos ni la valoración
  const cambiarSituacionTag = (id, boton) => {
    // También una de las situaciones de un clip unido: el título del clip acompaña si no se escribió a mano
    const tag = situacionesDe(sesion.tags).find(t => t.id === id)
    if (!tag || !boton?.nombre) return
    const unido = sesion.tags.find(t => esClipUnido(t) && t.unidos.some(x => x.id === id))
    const tituloAutomatico = unido && unido.titulo === tituloDeUnion(unido.unidos)
    cambiarSituacionDeTag(tag, boton)
    if (tituloAutomatico) unido.titulo = tituloDeUnion(unido.unidos)
    if (unido) recalcularUnion(unido)
  }

  // Ajuste fino de un tag (±1 s) por si se marcó un poco antes o después
  const moverTag = (id, delta) => {
    const tag = sesion.tags.find(t => t.id === id)
    if (!tag || tag.segundo === null || esClipUnido(tag)) return
    tag.segundo = Math.max(0, tag.segundo + delta)
  }

  // Árbitros del partido: los toman los clips sin árbitros o con los anteriores del partido.
  // Devuelve cuántos clips cambiaron
  const fijarArbitrosPartido = (lista) => {
    const nuevos = (lista || []).map(a => ({ id: a.id, nombre: a.nombre }))
    const cambiados = aplicarArbitrosEvento(situacionesDe(sesion.tags), nuevos, sesion.arbitros)
    sesion.tags.filter(esClipUnido).forEach(recalcularUnion)
    sesion.arbitros = nuevos
    return cambiados
  }

  // En un partido unificado: por parte y por minuto del partido (cada parte tiene su propio video)
  const tagsOrdenados = computed(() => [...sesion.tags].sort(compararTags))
  const tagsSinSincronizar = computed(() => sesion.tags.filter(t => t.segundo === null))

  // ─── En vivo ───────────────────────────────────
  const iniciarReloj = () => {
    if (sesion.reloj.corriendo) return
    // Primer inicio (o un evento viejo sin hora real): el pitazo fue hace "acumulado" segundos
    if (!sesion.reloj.inicioReal) sesion.reloj.inicioReal = Date.now() - (sesion.reloj.acumulado || 0) * 1000
    sesion.reloj.corriendo = true
    sesion.reloj.desde = Date.now()
    ahora.value = Date.now()
    asegurarIntervalo()
  }
  const pausarReloj = () => {
    if (!sesion.reloj.corriendo) return
    sesion.reloj.acumulado = segundosReloj.value
    sesion.reloj.corriendo = false
    sesion.reloj.desde = null
    asegurarIntervalo()
  }
  const reiniciarReloj = () => {
    sesion.reloj = { corriendo: false, acumulado: 0, desde: null, inicioReal: null }
    asegurarIntervalo()
  }

  // Cronómetro → video: el segundo del video en el que arrancó el cronómetro (el pitazo).
  // Alcanza con un solo punto porque cada evento es un solo video y los tags usan la hora real desde
  // el pitazo (las pausas del cronómetro no los corren). Los tags viejos sin hora real usan el cronómetro.
  const sincronizar = (segundoInicioEnVideo) => {
    const offset = normalizarSincronizacion(segundoInicioEnVideo)
    sesion.sincronizacion = offset
    situacionesDe(sesion.tags).forEach(t => {
      const segundo = t.origen === 'vivo' ? segundoEnVideo(t, offset) : null
      if (segundo !== null) t.segundo = segundo
    })
    sesion.tags.filter(esClipUnido).forEach(recalcularUnion)
  }

  const nuevaSesion = () => {
    soltarArchivosCamara()
    Object.assign(sesion, SESION_VACIA())
    asegurarIntervalo()
  }

  // ─── Eventos guardados ────────────────────────────────────
  // Hay cambios sin guardar si la sesión tiene tags y difiere de lo último que se guardó o abrió
  const hayCambiosSinGuardar = computed(() => sesion.tags.length > 0 && huellaDe(sesion) !== sesion.huellaGuardada)

  const cargarEventos = async () => {
    cargandoEventos.value = true
    try {
      const res = await repoEventos.listar()
      if (res?.ok) eventos.value = res.payload
      return res
    } finally {
      cargandoEventos.value = false
    }
  }

  // Guarda (o actualiza) la sesión actual como evento, con el cronómetro detenido en el tiempo que llevaba.
  // Devuelve { ok, payload: evento guardado, message }
  const guardarEvento = async () => {
    const evento = {
      id: sesion.idEvento || nuevoIdEvento(),
      partido: sesion.partido.trim(),
      fecha: sesion.fecha,
      modo: sesion.modo,
      tags: copiar(sesion.tags),
      // partes: de qué eventos salió un evento unificado
      reloj: { acumulado: segundosReloj.value, inicioReal: sesion.reloj.inicioReal, ...(sesion.reloj.partes ? { partes: copiar(sesion.reloj.partes) } : {}) },
      sincronizacion: sesion.sincronizacion,
      camaras: copiar(sesion.camaras),
      arbitros: copiar(sesion.arbitros)
    }
    // La huella es la de lo que se manda (si se marca un tag mientras guarda, queda como cambio sin guardar)
    const huella = huellaDe(evento)
    const res = await repoEventos.guardar(evento)
    if (!res?.ok) return res
    const guardado = res.payload?.id ? res.payload : evento
    sesion.idEvento = guardado.id
    sesion.huellaGuardada = huella
    eventos.value = [resumirEvento(guardado), ...eventos.value.filter(e => e.id !== guardado.id)]
    return { ok: true, payload: guardado }
  }

  // Trae el evento completo y lo deja como sesión actual. Devuelve { ok, payload: evento, message }
  const abrirEvento = async (id) => {
    const res = await repoEventos.obtener(id)
    if (!res?.ok || !res.payload) return { ok: false, message: res?.message || 'No se pudo abrir el evento.' }
    const ev = res.payload
    // Las cámaras vuelven con su nombre y su sincronización; los archivos se eligen de nuevo
    soltarArchivosCamara()
    Object.assign(sesion, SESION_VACIA(), {
      camaras: Array.isArray(ev.camaras) ? ev.camaras.map(c => ({ ...c })) : [],
      // Eventos sin árbitros del partido (anteriores, o el servidor todavía no los guarda): los de sus clips
      arbitros: Array.isArray(ev.arbitros) && ev.arbitros.length ? ev.arbitros.map(a => ({ id: a.id, nombre: a.nombre })) : arbitrosDeTags(ev.tags),
      partido: ev.partido || '',
      fecha: ev.fecha || '',
      // Siempre en vivo (los eventos viejos marcados sobre el video ya traen sus tags ubicados), salvo el
      // unificado, que lo sigue siendo al guardarlo de nuevo
      modo: ev.modo === MODO_UNIFICADO ? MODO_UNIFICADO : 'vivo',
      tags: Array.isArray(ev.tags) ? ev.tags : [],
      reloj: {
        corriendo: false, acumulado: Number(ev.reloj?.acumulado) || 0, desde: null, inicioReal: Number(ev.reloj?.inicioReal) || null,
        ...(Array.isArray(ev.reloj?.partes) ? { partes: ev.reloj.partes } : {})
      },
      sincronizacion: Number.isFinite(ev.sincronizacion) ? ev.sincronizacion : null,
      idEvento: ev.id
    })
    // Los que se unieron antes de que fueran "Secuencia"
    sesion.tags.filter(esClipUnido).forEach(recalcularUnion)
    sesion.huellaGuardada = huellaDe(sesion)
    asegurarIntervalo()
    return { ok: true, payload: ev }
  }

  const borrarEvento = async (id) => {
    const res = await repoEventos.borrar(id)
    if (!res?.ok) return res
    eventos.value = eventos.value.filter(e => e.id !== id)
    if (sesion.idEvento === id) Object.assign(sesion, { idEvento: null, huellaGuardada: null })
    return res
  }

  // Une los eventos de un mismo partido (1.er tiempo, 2.º tiempo, alargues) en un evento nuevo para las
  // estadísticas, con los minutos acumulados. Los originales no cambian.
  // datos: { partido, fecha, elegidos: [{ idEvento, parte }] }. Devuelve { ok, payload: evento guardado, message }
  const unificarEventos = async ({ partido, fecha, elegidos }) => {
    const error = errorUnificacion(elegidos, partido)
    if (error) return { ok: false, message: error }
    const respuestas = await Promise.all(elegidos.map(e => repoEventos.obtener(e.idEvento)))
    const fallida = respuestas.find(r => !r?.ok || !r.payload)
    if (fallida) return { ok: false, message: fallida?.message || 'No se pudo leer uno de los eventos.' }
    const partes = elegidos.map((e, i) => ({ parte: e.parte, evento: respuestas[i].payload }))
    // Los árbitros del partido: los de cada evento (o los de sus clips), sin repetir
    const arbitros = []
    for (const { evento } of partes) {
      const delEvento = Array.isArray(evento.arbitros) && evento.arbitros.length ? evento.arbitros : arbitrosDeTags(evento.tags || [])
      delEvento.forEach(a => { if (!arbitros.some(x => Number(x.id) === Number(a.id))) arbitros.push({ id: a.id, nombre: a.nombre }) })
    }
    const evento = {
      id: nuevoIdEvento(),
      partido: partido.trim(),
      fecha: fecha || partes[0].evento.fecha || '',
      modo: MODO_UNIFICADO,
      tags: unificarTags(partes),
      // De qué eventos salió (el Go guarda reloj tal cual)
      reloj: {
        acumulado: 0,
        inicioReal: null,
        // huella: cómo estaba cada tiempo al unificar (si después cambia, el partido completo avisa)
        partes: partes.map(p => ({ parte: p.parte, nombre: PARTES_PARTIDO[p.parte].nombre, idEvento: p.evento.id, partido: p.evento.partido || '', huella: huellaTiempo(p.evento) }))
      },
      sincronizacion: null,
      camaras: [],
      arbitros
    }
    const res = await repoEventos.guardar(evento)
    if (!res?.ok) return res
    const guardado = res.payload?.id ? res.payload : evento
    eventos.value = [resumirEvento(guardado), ...eventos.value.filter(e => e.id !== guardado.id)]
    return { ok: true, payload: guardado }
  }

  // Trae los tiempos del partido completo abierto como están ahora: [{ parte, nombre, idEvento, evento }]
  // (evento null si ya no existe)
  const leerTiemposUnificado = async () => {
    const partes = sesion.modo === MODO_UNIFICADO && Array.isArray(sesion.reloj.partes) ? sesion.reloj.partes : []
    const respuestas = await Promise.all(partes.map(p => repoEventos.obtener(p.idEvento)))
    return partes.map((p, i) => ({ ...p, evento: respuestas[i]?.ok && respuestas[i].payload ? respuestas[i].payload : null }))
  }

  // Tiempos que cambiaron desde que se armó el partido completo abierto ([{ parte, nombre }]). Los partidos
  // completos armados antes de guardar la huella de cada tiempo no avisan
  const tiemposDesactualizados = async () => {
    if (sesion.modo !== MODO_UNIFICADO || !(sesion.reloj.partes || []).some(p => p.huella)) return []
    const idEvento = sesion.idEvento
    const tiempos = await leerTiemposUnificado()
    if (sesion.idEvento !== idEvento) return []
    return tiempos.filter(t => t.huella && t.evento && huellaTiempo(t.evento) !== t.huella).map(t => ({ parte: t.parte, nombre: t.nombre }))
  }

  // Vuelve a armar el partido completo abierto con los tiempos como están ahora, sin perder lo valorado en él,
  // y lo guarda. Devuelve { ok, payload: { agregados, quitados }, message }
  const actualizarPartidoCompleto = async () => {
    if (sesion.modo !== MODO_UNIFICADO) return { ok: false, message: 'El evento abierto no es un partido completo.' }
    const tiempos = await leerTiemposUnificado()
    const faltante = tiempos.find(t => !t.evento)
    if (faltante) return { ok: false, message: `El evento del ${faltante.nombre} ya no está en Mis eventos: no se puede actualizar.` }
    const { tags, agregados, quitados } = actualizarTagsUnificado(sesion.tags, tiempos.map(t => ({ parte: t.parte, evento: t.evento })))
    sesion.tags = tags
    sesion.reloj.partes = tiempos.map(({ evento, ...t }) => ({ ...t, huella: huellaTiempo(evento) }))
    const res = await guardarEvento()
    if (!res?.ok) return res
    return { ok: true, payload: { agregados, quitados } }
  }

  // ─── Publicación ──────────────────────────────────────────
  // Con servidor: se sube a la VPS el video cargado en este evento (el partido completo o un tiempo)
  // o, con VITE_AAAB_TV_CLIPS_EN_NAVEGADOR, solo los clips cortados acá; la VPS registra y corta los clips.
  // Devuelve { ok, payload: cantidad de clips, message }
  // destinos: canales elegidos, [idGrupo | null] (null = canal público)
  // archivosPorParte (partido completo): { parte: File }. Los clips de cada parte se publican con el video de
  // su parte, una parte por vez (sin cámaras extra). Sin él, todos con el video cargado
  // Un tag del evento por su id: también una de las jugadas de una secuencia
  const buscarTag = (id) => sesion.tags.find(t => t.id === id) || situacionesDe(sesion.tags).find(t => t.id === id)

  // Los clips unidos van aparte: cada uno se arma acá y se sube ya cortado, como un clip más del partido
  const publicarClips = async ({ clips, ...datos }) => {
    if (!puedePublicar.value) return { ok: false, message: 'Solo coordinadores y observadores pueden publicar.' }
    // Si un intento anterior falló a mitad de camino, los que ya se publicaron no se vuelven a subir
    const pendientes = clips.filter(c => !buscarTag(c.id)?.publicado)
    const sueltos = pendientes.filter(c => !esClipUnido(c))
    let cantidad = 0
    if (sueltos.length) {
      const res = await publicarSueltos({ ...datos, clips: sueltos })
      if (!res?.ok) return res
      cantidad += res.payload
    }
    for (const clip of pendientes.filter(esClipUnido)) {
      const res = await publicarUnido(clip, datos)
      if (!res?.ok) {
        return cantidad ? { ...res, message: `${res?.message || 'No se pudo publicar.'} Ya se ${cantidad === 1 ? 'publicó 1 clip' : `publicaron ${cantidad} clips`}.` } : res
      }
      cantidad++
    }
    return { ok: true, payload: cantidad }
  }

  // Segundos reales de un video armado acá (cada parte puede empezar un poco antes de lo marcado). 0 si no se puede leer
  const duracionDe = (archivo) => new Promise((resolver) => {
    const lector = document.createElement('video')
    const url = URL.createObjectURL(archivo)
    const listo = (segundos) => { URL.revokeObjectURL(url); resolver(segundos) }
    lector.preload = 'metadata'
    lector.onloadedmetadata = () => listo(Number.isFinite(lector.duration) ? lector.duration : 0)
    lector.onerror = () => listo(0)
    lector.src = url
  })

  const publicarUnido = async (clip, { partido, fecha, destinos, archivosPorParte = null }) => {
    const archivo = archivosPorParte ? archivosPorParte[clip.parte] : archivoVideo
    const faltan = archivosPorParte ? [...new Set(clip.unidos.map(t => t.parte))].filter(p => !archivosPorParte[p]) : []
    if (!archivo || faltan.length) {
      const nombres = faltan.map(p => PARTES_PARTIDO[p]?.nombre || p).join(', ')
      return { ok: false, message: `Falta el video${nombres ? ` de: ${nombres}` : ''} para armar el clip unido.` }
    }
    const corte = corteDeTag(clip, archivosPorParte ? 0 : video.duracion, archivosPorParte)
    if (corte.duracion > MAX_SEGUNDOS_PUBLICAR) return { ok: false, message: errorLargo(clip, corte.duracion) }
    let armado
    try {
      const [recorte] = await useRecorteClips().recortar(archivo, [{ nombre: nombreArchivoClip(1, clip.titulo, corte.inicio), ...corte }])
      armado = new File([recorte.datos], recorte.nombre, { type: archivo.type || 'video/mp4', lastModified: archivo.lastModified })
    } catch (e) {
      console.error('Armar clip unido:', e)
      return { ok: false, message: 'No se pudo armar el clip unido en este dispositivo. Probá desde una computadora.' }
    }
    const duracion = await duracionDe(armado) || corte.duracion
    if (duracion > MAX_SEGUNDOS_PUBLICAR) return { ok: false, message: errorLargo(clip, duracion) }
    progresoSubida.value = 0
    controlSubida = { cancelado: false }
    try {
      const res = await repoClips.publicarClips({
        archivo: armado,
        partido,
        fecha,
        destinos,
        idEvento: sesion.idEvento,
        // Queda en el partido en el lugar de su primera parte, con el largo del video armado (así no se recorta nada)
        clips: [{
          ...clip, titulo: clip.titulo.trim(), descripcion: (clip.descripcion || '').trim(), archivoListo: armado,
          inicio: corte.inicio, fin: corte.inicio + duracion, duracion
        }],
        alProgresar: (fraccion) => { progresoSubida.value = fraccion },
        control: controlSubida
      })
      if (!res?.ok) return res
      const nuevos = Array.isArray(res.payload?.clips) ? res.payload.clips : []
      clipsVisibles.value = [...nuevos, ...clipsVisibles.value.filter(c => !nuevos.some(n => n.id === c.id))]
      marcarPublicado(clip)
      return res
    } finally {
      progresoSubida.value = null
      controlSubida = null
    }
  }

  // Lo que se completó al publicar queda también en el análisis (valoración y datos de la jugada). En un clip unido
  // no: la valoración del análisis es la de cada situación
  const marcarPublicado = (clip) => {
    const tag = buscarTag(clip.id)
    if (!tag) return
    Object.assign(tag, { publicado: true, seleccionado: false, titulo: clip.titulo, descripcion: clip.descripcion })
    if (!esClipUnido(tag)) Object.assign(tag, {
      decision: clip.decision ?? null, arbitros: [...(clip.arbitros || [])], jugada: clip.jugada ? { ...clip.jugada } : null
    })
    const secuencia = sesion.tags.find(t => esClipUnido(t) && t.unidos.includes(tag))
    if (secuencia) recalcularUnion(secuencia)
  }

  const publicarSueltos = async ({ partido, fecha, destinos, clips, archivosPorParte = null }) => {
    if (archivosPorParte) return publicarClipsPorParte({ partido, fecha, destinos, clips, archivosPorParte })
    if (!archivoVideo) return { ok: false, message: 'Cargá el video para poder publicar los clips.' }
    if (!destinos?.length) return { ok: false, message: 'Elegí al menos un canal.' }
    progresoSubida.value = 0
    controlSubida = { cancelado: false }
    try {
      // Solo las cámaras sincronizadas y con su archivo elegido: sin eso no se sabe qué cortar
      const camarasListas = sesion.camaras
        .filter(c => c.desfase !== null && archivosCamara[c.id])
        .map(c => ({ ...c, ...archivosCamara[c.id] }))
      const res = await repoClips.publicarClips({
        archivo: archivoVideo,
        camaras: camarasListas.map(c => ({ archivo: c.archivo, nombre: c.nombre, desfase: c.desfase })),
        partido,
        fecha,
        destinos,
        idEvento: sesion.idEvento,
        clips: clips.map(c => ({
          ...c,
          titulo: c.titulo.trim(),
          descripcion: (c.descripcion || '').trim(),
          // Inicio y fin ya ajustados por el usuario (antes / después del momento marcado)
          ...limitesDeTag(c, video.duracion)
        })),
        alProgresar: (fraccion) => { progresoSubida.value = fraccion },
        control: controlSubida
      })
      if (!res?.ok) return res
      const nuevos = Array.isArray(res.payload?.clips) ? res.payload.clips : []
      // En la maqueta el clip se ve con los videos locales de esta sesión (la principal y las cámaras)
      if (!AAAB_TV_CON_SERVIDOR) {
        nuevos.forEach(c => {
          videosDeSesion[c.id] = {
            url: video.url,
            angulos: camarasListas.map(cam => ({ nombre: cam.nombre, url: cam.url, desfase: cam.desfase }))
          }
        })
      }
      clipsVisibles.value = [...nuevos, ...clipsVisibles.value.filter(c => !nuevos.some(n => n.id === c.id))]
      clips.forEach(c => marcarPublicado(c))
      return { ok: true, payload: res.payload?.cantidad ?? nuevos.length }
    } finally {
      progresoSubida.value = null
      controlSubida = null
    }
  }

  const publicarClipsPorParte = async ({ partido, fecha, destinos, clips, archivosPorParte }) => {
    if (!destinos?.length) return { ok: false, message: 'Elegí al menos un canal.' }
    const partes = [...new Set(clips.map(c => c.parte))].sort((a, b) => ordenDeParte(a) - ordenDeParte(b))
    const faltan = partes.filter(p => !archivosPorParte[p])
    if (faltan.length) return { ok: false, message: `Falta el video de: ${faltan.map(p => PARTES_PARTIDO[p]?.nombre || p).join(', ')}. Elegí esa parte arriba del video y cargalo.` }
    progresoSubida.value = 0
    controlSubida = { cancelado: false }
    let cantidad = 0
    try {
      for (const [i, parte] of partes.entries()) {
        const deParte = clips.filter(c => c.parte === parte)
        const res = await repoClips.publicarClips({
          archivo: archivosPorParte[parte],
          camaras: [],
          partido,
          fecha,
          destinos,
          idEvento: sesion.idEvento,
          clips: deParte.map(c => ({
            ...c,
            titulo: c.titulo.trim(),
            descripcion: (c.descripcion || '').trim(),
            ...limitesDeTag(c, video.parte === parte ? video.duracion : 0)
          })),
          alProgresar: (fraccion) => { progresoSubida.value = (i + fraccion) / partes.length },
          control: controlSubida
        })
        if (!res?.ok) {
          // Las partes anteriores ya quedaron publicadas
          return cantidad ? { ...res, message: `${res?.message || 'No se pudo publicar.'} Ya se publicaron ${cantidad} clips de las partes anteriores.` } : res
        }
        const nuevos = Array.isArray(res.payload?.clips) ? res.payload.clips : []
        clipsVisibles.value = [...nuevos, ...clipsVisibles.value.filter(c => !nuevos.some(n => n.id === c.id))]
        deParte.forEach(c => marcarPublicado(c))
        cantidad += res.payload?.cantidad ?? nuevos.length
      }
      return { ok: true, payload: cantidad }
    } finally {
      progresoSubida.value = null
      controlSubida = null
    }
  }

  // Video externo (pestaña "Subir video"): una jugada que llegó por fuera del análisis, por ejemplo
  // por WhatsApp. Se sube entero y queda como un solo clip, pendiente en cada canal elegido.
  // archivo: File del video; duracion: segundos (la lee el navegador). Devuelve { ok, payload: clip, message }
  const publicarVideoExterno = async ({ archivo, titulo, descripcion, etiqueta, color, partido, fecha, duracion, destinos, decision, arbitros, jugada }) => {
    if (!puedePublicar.value) return { ok: false, message: 'Solo coordinadores y observadores pueden subir videos.' }
    if (!destinos?.length) return { ok: false, message: 'Elegí al menos un canal.' }
    progresoSubida.value = 0
    controlSubida = { cancelado: false }
    try {
      const res = await repoClips.publicarVideoExterno({
        archivo,
        titulo: titulo.trim(),
        descripcion: descripcion.trim(),
        etiqueta,
        color,
        partido: partido.trim(),
        fecha,
        duracion: Math.floor(duracion),
        destinos,
        decision,
        arbitros,
        jugada,
        alProgresar: (fraccion) => { progresoSubida.value = fraccion },
        control: controlSubida
      })
      if (!res?.ok) return res
      const clip = res.payload?.clips?.[0]
      if (!clip) return { ok: true, payload: null }
      // En la maqueta el clip se ve con el archivo local de esta sesión
      if (!AAAB_TV_CON_SERVIDOR) videosDeSesion[clip.id] = { url: URL.createObjectURL(archivo), angulos: [] }
      clipsVisibles.value = [clip, ...clipsVisibles.value.filter(c => c.id !== clip.id)]
      return { ok: true, payload: clip }
    } finally {
      progresoSubida.value = null
      controlSubida = null
    }
  }

  // Cancela la subida en curso (se detiene después de la parte que está subiendo)
  const cancelarSubida = () => {
    if (controlSubida) controlSubida.cancelado = true
  }

  // El autor borra su clip mientras está pendiente
  const borrarClipPublicado = async (id) => {
    const res = await repoClips.borrarClip(id)
    if (res?.ok) {
      clipsVisibles.value = clipsVisibles.value.filter(c => c.id !== id)
      clipsModeracion.value = clipsModeracion.value.filter(c => c.id !== id)
    }
    return res
  }

  // Tags que figuran como publicados pero cuyo clip ya se borró de AAAB TV: vuelven a quedar sin publicar.
  // Se consulta la lista al momento (los que siguen en AAAB TV no se tocan, para no duplicarlos).
  // Devuelve { ok, payload: { liberados, siguen }, message }
  const liberarPublicados = async (tags) => {
    const res = await cargarClips()
    if (!res?.ok) return { ok: false, message: res?.message || 'No se pudo consultar AAAB TV.' }
    // De una secuencia, también las jugadas que se publicaron sueltas
    const publicados = tags.flatMap(t => (esClipUnido(t) ? [t, ...t.unidos] : [t])).filter(t => t.publicado)
    const borrados = publicados.filter(t => !sigueEnAaabTv(t, res.payload))
    borrados.forEach(t => { t.publicado = false })
    return { ok: true, payload: { liberados: borrados.length, siguen: publicados.length - borrados.length } }
  }

  // ─── Permisos y reproducción ──────────────────────────────
  const puedePublicar = computed(() => esRolPublicador())
  // El coordinador general (o el admin) no pasa por la autorización: lo suyo sale autorizado
  const publicaAutorizado = computed(() => publicaYaAutorizado())

  // Qué reproducir de un clip, para ReproductorClip:
  // - con servidor: el clip ya cortado (de 0 a su duración), en HLS si hay y si no en MP4, con sus ángulos
  // - en la maqueta: el tramo [inicio, fin] del video local de esta sesión (y de las cámaras, con su desfase)
  // procesando: la VPS todavía lo está cortando; errorProceso: la VPS no pudo cortarlo
  const tramoDe = (clip) => {
    const duracion = Math.max(0, clip.fin - clip.inicio)
    if (clip.urlVideo || clip.urlHls) {
      return {
        url: clip.urlVideo || '',
        urlHls: clip.urlHls || '',
        inicio: 0,
        fin: duracion,
        procesando: false,
        angulos: (clip.angulos || []).map(a => ({ nombre: a.nombre, url: a.urlVideo || '', urlHls: a.urlHls || '', inicio: 0, fin: duracion }))
      }
    }
    const local = videosDeSesion[clip.id]
    return {
      url: local?.url || '',
      urlHls: '',
      inicio: clip.inicio,
      fin: clip.fin,
      procesando: AAAB_TV_CON_SERVIDOR && clip.procesado === false && !clip.errorProceso,
      errorProceso: AAAB_TV_CON_SERVIDOR && !!clip.errorProceso,
      angulos: (local?.angulos || []).map(a => ({ nombre: a.nombre, url: a.url, urlHls: '', inicio: clip.inicio + a.desfase, fin: clip.fin + a.desfase }))
    }
  }

  // ─── Moderación (coordinador general) ─────────────────────
  // Devuelven { ok, payload: clip actualizado, message }
  // motivo: por qué no se autoriza (solo con 'no_autorizado'; lo ve el autor)
  const cambiarEstadoDestino = async (id, idGrupo, estado, motivo = null) => {
    if (!ESTADOS_DESTINO[estado]) return { ok: false, message: 'Estado no válido.' }
    const res = await repoClips.cambiarEstadoDestino(id, idGrupo, estado, motivo)
    if (res?.ok && res.payload?.id) actualizarEnVistas(res.payload)
    return res
  }
  // destinos: [{ idGrupo, estado, motivo }]; decision: clave de DECISIONES o null; arbitros: [{ id, nombre }]
  const editarClip = async (id, { titulo, descripcion, decision, arbitros, jugada, destinos }) => {
    const res = await repoClips.editarClip({
      id, titulo: titulo.trim(), descripcion: descripcion.trim(), decision: decision || null, arbitros: arbitros || [],
      jugada: jugada || null, destinos
    })
    if (res?.ok && res.payload?.id) actualizarEnVistas(res.payload)
    return res
  }

  // Cambia la situación de un clip ya publicado (el autor o el coordinador general).
  // Si el tag del que salió está en el evento abierto, también cambia ahí (estadísticas del partido)
  const cambiarSituacionClip = async (clip, boton) => {
    // Una secuencia solo cambia su segunda etiqueta: sigue siendo "Secuencia"
    if (esSecuencia(clip) !== esNombreDeSecuencia(boton.nombre)) return { ok: false, message: 'Una secuencia no se puede pasar a una sola situación.' }
    if (!AAAB_TV_CAMBIAR_SITUACION) return { ok: false, message: 'Todavía no se puede cambiar la situación de un clip publicado.' }
    const res = await repoClips.cambiarSituacionClip({ id: clip.id, etiqueta: boton.nombre.trim(), color: boton.color })
    if (!res?.ok) return res
    actualizarEnVistas(res.payload?.id ? res.payload : { id: clip.id, etiqueta: boton.nombre.trim(), color: boton.color })
    const unido = sesion.tags.find(t => esClipUnido(t) && t.id === clip.idTag)
    if (unido) Object.assign(unido, { nombre: boton.nombre, color: boton.color })
    else if (clip.idTag) cambiarSituacionTag(clip.idTag, boton)
    return res
  }

  // ─── Dibujos sobre el video (anotaciones del clip) ────────
  // Los guarda el autor del clip o el coordinador general. Devuelve { ok, payload: clip, message }
  const guardarAnotaciones = async (idClip, anotaciones) => {
    const res = await repoClips.guardarAnotaciones(idClip, anotaciones)
    if (res?.ok && res.payload?.id) actualizarEnVistas(res.payload)
    return res
  }

  // ─── Colecciones oficiales (las arma el coordinador general) ───
  const guardarColeccion = async (datos) => {
    const res = await repoClips.guardarColeccion({ ...datos, nombre: datos.nombre.trim(), descripcion: (datos.descripcion || '').trim() })
    if (res?.ok && res.payload?.id) {
      coleccionesAdmin.value = [res.payload, ...coleccionesAdmin.value.filter(c => c.id !== res.payload.id)]
    }
    return res
  }
  const borrarColeccion = async (id) => {
    const res = await repoClips.borrarColeccion(id)
    if (res?.ok) coleccionesAdmin.value = coleccionesAdmin.value.filter(c => c.id !== id)
    return res
  }


  // ─── Comentarios de un clip ───────────────────────────────
  // El coordinador general comenta desde la moderación; los demás desde el portal
  const listarComentarios = (idClip) => repoClips.listarComentarios(idClip)
  // segundo: momento del clip al que se refiere el comentario (null = el clip en general)
  // idPadre: comentario al que responde (null = comentario nuevo)
  // final: { decision } — comentario final de la coordinación general: cierra la conversación y fija la decisión del clip
  const agregarComentario = async (idClip, texto, segundo = null, idPadre = null, final = null) => {
    const res = await repoClips.agregarComentario(idClip, texto.trim(), segundo, idPadre, final)
    if (res?.ok && final) actualizarEnVistas({ id: idClip, decision: final.decision, comentariosCerrados: true, puedeComentar: false })
    return res
  }
  const borrarComentario = (id) => repoClips.borrarComentario(id)

  // ─── Personas autorizadas a comentar (las elige la coordinación general) ───
  const listarAutorizadosComentar = () => repoClips.listarAutorizadosComentar()
  const cambiarAutorizadoComentar = (idArbitro, autorizado) => repoClips.cambiarAutorizadoComentar(idArbitro, autorizado)

  // ─── Vistas (quién vio cada clip) ─────────────────────────
  // Se registra una vez por clip en esta pestaña, cuando el reproductor avisa que se vio
  const registrarVista = async (idClip) => {
    if (vistasRegistradas.has(String(idClip))) return
    vistasRegistradas.add(String(idClip))
    const res = await repoClips.registrarVista(idClip)
    if (!res?.ok) {
      vistasRegistradas.delete(String(idClip))
      return
    }
    for (const vista of [clipsVisibles, clipsModeracion]) {
      vista.value = vista.value.map(c => (String(c.id) === String(idClip) ? { ...c, vistoPorMi: true } : c))
    }
  }
  const listarVistas = (idClip) => repoClips.listarVistas(idClip)

  // ─── Listas de reproducción (de cada usuario) ─────────────
  const crearListaReproduccion = async (nombre) => {
    const res = await repoClips.guardarLista({ nombre: nombre.trim() })
    if (res?.ok) listasReproduccion.value = [...listasReproduccion.value, res.payload]
    return res
  }
  const borrarListaReproduccion = async (id) => {
    const res = await repoClips.borrarLista(id)
    if (res?.ok) listasReproduccion.value = listasReproduccion.value.filter(l => l.id !== id)
    return res
  }
  // incluir: true agrega el clip a la lista, false lo saca
  const cambiarClipEnLista = async (idLista, idClip, incluir) => {
    const res = await repoClips.cambiarClipEnLista(idLista, idClip, incluir)
    if (res?.ok && res.payload?.id) {
      listasReproduccion.value = listasReproduccion.value.map(l => (l.id === idLista ? res.payload : l))
    }
    return res
  }

  return {
    botones, sesion, video,
    segundosReloj, tagsOrdenados, tagsSinSincronizar,
    cargarPanel, agregarBoton, editarBoton, borrarBoton, restablecerBotones, estadoPanel, guardarPanelAhora,
    cargarVideo, soltarVideo, archivoDelVideo, agregarCamara, cargarArchivoCamara, archivoCamara, quitarCamara, sincronizarCamara,
    fijarArbitrosPartido,
    marcarTag, borrarTag, unirTagsEvento, separarTag, moverTag, ajustarTag, fijarTag, cambiarSituacionTag, cambiarSituacionClip,
    iniciarReloj, pausarReloj, reiniciarReloj, sincronizar, nuevaSesion,
    eventos, cargandoEventos, cargarEventos, hayCambiosSinGuardar, guardarEvento, abrirEvento, borrarEvento, unificarEventos, liberarPublicados,
    tiemposDesactualizados, actualizarPartidoCompleto,
    gruposPublicacion, cargarGruposPublicacion, publicarClips, publicarVideoExterno, progresoSubida, cancelarSubida, borrarClipPublicado,
    puedePublicar, publicaAutorizado, clipsVisibles, cargandoClips, cargarClips, canales, cargarCanales, tramoDe,
    clipsModeracion, cargandoModeracion, cargarClipsModeracion, cambiarEstadoDestino, editarClip, guardarAnotaciones,
    listarComentarios, agregarComentario, borrarComentario, registrarVista, listarVistas,
    listarAutorizadosComentar, cambiarAutorizadoComentar,
    listasReproduccion, cargarListasReproduccion, crearListaReproduccion, borrarListaReproduccion, cambiarClipEnLista,
    colecciones, cargarColecciones, coleccionesAdmin, cargarColeccionesAdmin, guardarColeccion, borrarColeccion
  }
}
