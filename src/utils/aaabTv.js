import { normalizarTexto } from '@/utils/texto'

// =====================================================================
// AAAB TV · cálculos puros (sin estado, sin pantalla, sin servidor)
// ---------------------------------------------------------------------
// Tiempos y límites de los clips, sincronización con el video, teclas de atajo, colores,
// panel por defecto y canales. Los usa composables/useAaabTv.js (que además los vuelve a
// exportar) y están cubiertos por tests/aaabTv.test.js.
// =====================================================================

// Cada tag genera un clip de 10 segundos antes y 10 después del momento marcado, salvo que su botón
// tenga otros tiempos (cada botón de "Mi panel" puede tener los suyos)
export const VENTANA_SEGUNDOS = 10
// Los tags marcados antes de que cada tag guardara sus tiempos usaban 8 y 8: se respetan
export const VENTANA_TAGS_VIEJOS = 8

// Atajos de teclado del en vivo (computadora): cada botón de "Mi panel" toma la tecla de su posición,
// arrancando de 0: 0 a 9 y la fila Q W E R T Y U I O P (20 botones con tecla)
export const TECLAS_ATAJO = ['0', '1', '2', '3', '4', '5', '6', '7', '8', '9', 'Q', 'W', 'E', 'R', 'T', 'Y', 'U', 'I', 'O', 'P']
// Tecla del botón en esa posición, o null si no tiene
export const teclaDeBoton = (indice) => TECLAS_ATAJO[indice] ?? null
// Posición del botón que marca una tecla, o -1
export const botonDeTecla = (tecla) => TECLAS_ATAJO.indexOf(String(tecla).toUpperCase())

// Colores de los botones (categóricos: sirven para distinguir tags entre sí)
export const COLORES_TAG = {
  rojo: { nombre: 'Rojo', solido: '#dc2626', fondo: '#fee2e2', texto: '#991b1b' },
  naranja: { nombre: 'Naranja', solido: '#ea580c', fondo: '#ffedd5', texto: '#9a3412' },
  amarillo: { nombre: 'Amarillo', solido: '#ca8a04', fondo: '#fef9c3', texto: '#854d0e' },
  verde: { nombre: 'Verde', solido: '#16a34a', fondo: '#dcfce7', texto: '#166534' },
  azul: { nombre: 'Azul', solido: '#1d4ed8', fondo: '#dbeafe', texto: '#1e3a8a' },
  celeste: { nombre: 'Celeste', solido: '#0891b2', fondo: '#cffafe', texto: '#155e75' },
  violeta: { nombre: 'Violeta', solido: '#7c3aed', fondo: '#ede9fe', texto: '#5b21b6' },
  gris: { nombre: 'Gris', solido: '#475569', fondo: '#e2e8f0', texto: '#1e293b' },
  negro: { nombre: 'Negro', solido: '#0f172a', fondo: '#cbd5e1', texto: '#0f172a' }
}
export const colorTag = (clave) => COLORES_TAG[clave] || COLORES_TAG.gris

// Panel predeterminado, el mismo para todos: una sola lista. El orden define la tecla (0 a 9, Q a Y)
export const BOTONES_DEFECTO = [
  { id: 'progresiva', nombre: 'Progresiva', color: 'amarillo' },
  { id: 'dos-minutos', nombre: '2 minutos', color: 'naranja' },
  { id: 'roja', nombre: 'Roja', color: 'rojo' },
  { id: 'azul', nombre: 'Azul', color: 'azul' },
  { id: 'extremos', nombre: 'Extremos', color: 'celeste' },
  { id: 'pivot-zone', nombre: 'Pivot zone', color: 'violeta' },
  { id: 'fa', nombre: 'FA', color: 'naranja' },
  { id: 'siete-metros', nombre: '7 metros', color: 'verde' },
  { id: 'juego-pasivo', nombre: 'Juego pasivo', color: 'negro' },
  { id: 'faltas-tecnicas', nombre: 'Faltas técnicas', color: 'gris' },
  { id: 'sop', nombre: 'SOP', color: 'celeste' },
  { id: 'ref-mov-bl', nombre: 'Ref Mov/BL', color: 'azul' },
  { id: 'especiales', nombre: 'Especiales', color: 'violeta' },
  { id: 'play-on', nombre: 'Play on', color: 'verde' },
  { id: 'ventaja', nombre: 'Ventaja', color: 'amarillo' },
  { id: 'ejecuciones', nombre: 'Ejecuciones', color: 'rojo' },
  { id: 'invasion', nombre: 'Invasión', color: 'celeste' }
]

// Predeterminados anteriores. Si el panel guardado de un usuario es exactamente uno de estos,
// sin cambios, se reemplaza por el actual; si lo había personalizado, se respeta
const IDS_DEFECTOS_ANTERIORES = [
  'tarjeta-amarilla,dos-minutos,descalificacion,tarjeta-azul,siete-metros,play-on,falta-ataque,juego-pasivo',
  'progresiva,dos-minutos,red-blue-card,faltas-tecnicas,juego-pasivo,play-on,siete-metros,body-language,pivot-zone',
  'progresiva,dos-minutos,roja,azul,extremos,pivot-zone,fa,siete-metros,juego-pasivo,faltas-tecnicas,sop,ref-mov-bl,especiales,play-on,ventaja',
  'progresiva,dos-minutos,roja,azul,extremos,pivot-zone,fa,siete-metros,juego-pasivo,faltas-tecnicas,sop,ref-mov-bl,especiales,play-on,ventaja,ejecuciones'
]
// Si le cambió los tiempos a algún botón, ya es un panel personalizado
export const esDefectoAnterior = (lista) =>
  Array.isArray(lista) && IDS_DEFECTOS_ANTERIORES.includes(lista.map(b => b.id).join(',')) &&
  lista.every(b => b.antes === undefined && b.despues === undefined)

// ─── Utilidades ──────────────────────────────────────────────────────
export const formatearTiempo = (segundos) => {
  const s = Math.max(0, Math.floor(Number(segundos) || 0))
  const h = Math.floor(s / 3600)
  const m = Math.floor((s % 3600) / 60)
  const dos = (n) => String(n).padStart(2, '0')
  return h > 0 ? `${h}:${dos(m)}:${dos(s % 60)}` : `${dos(m)}:${dos(s % 60)}`
}

// Inicio y fin del clip de un tag (recortado a la duración del video si se conoce).
// antes / despues: segundos antes y después del momento marcado (cada tag puede ajustarlos)
export const limitesClip = (segundo, duracion = 0, antes = VENTANA_SEGUNDOS, despues = VENTANA_SEGUNDOS) => {
  const inicio = Math.max(0, segundo - antes)
  const fin = duracion > 0 ? Math.min(duracion, segundo + despues) : segundo + despues
  return { inicio, fin, duracion: Math.max(0, fin - inicio) }
}
// Segundos antes o después ('antes' | 'despues') de un tag (los tags viejos no los tienen: 8 y 8)
export const ventanaDeTag = (tag, campo) => tag?.[campo] ?? VENTANA_TAGS_VIEJOS
// Los límites de un tag con su propio ajuste
export const limitesDeTag = (tag, duracion = 0) =>
  limitesClip(tag.segundo, duracion, ventanaDeTag(tag, 'antes'), ventanaDeTag(tag, 'despues'))
// Rango permitido al ajustar cuánto dura un clip antes y después del momento marcado
export const AJUSTE_MINIMO = 1
export const AJUSTE_MAXIMO = 60
// Lleva un valor de segundos al rango permitido (entero)
export const acotarVentana = (valor) => Math.min(AJUSTE_MAXIMO, Math.max(AJUSTE_MINIMO, Math.round(Number(valor) || 0)))
// Segundos antes o después con los que marca un botón (sin tiempos propios: los predeterminados)
export const ventanaDeBoton = (boton, campo) => boton?.[campo] ?? VENTANA_SEGUNDOS

// Cambia la situación de un tag ya marcado (se tocó un botón por otro): toma el nombre y el color del
// botón elegido. El título acompaña si todavía era el nombre de la situación (no se pisa uno escrito a mano)
export const cambiarSituacionDeTag = (tag, boton) => {
  const tituloAutomatico = !tag.titulo?.trim() || tag.titulo === tag.nombre
  tag.idBoton = boton.id ?? null
  tag.nombre = boton.nombre
  tag.color = boton.color
  if (tituloAutomatico) tag.titulo = boton.nombre
  return tag
}

// Valoración de la decisión arbitral que muestra el clip (para estadísticas y "Mis clips")
export const DECISIONES = {
  correcta: { etiqueta: 'Correcta', icono: 'bi-check-circle-fill', clase: 'estado-verde' },
  incorrecta: { etiqueta: 'Incorrecta', icono: 'bi-x-octagon-fill', clase: 'estado-rojo' },
  a_revisar: { etiqueta: 'A revisar', icono: 'bi-question-circle-fill', clase: 'estado-pendiente' }
}

// Datos de la jugada de un clip (todos opcionales): dónde pasó, qué árbitro tomó la decisión (uno de los
// árbitros involucrados, por id), qué sanción se aplicó y cuál correspondía. Sirven para filtrar y para las estadísticas
export const ZONAS_CANCHA = {
  area: 'Área de 6 m',
  entre_6_9: 'Entre 6 y 9 m',
  mas_9: 'Más de 9 m',
  mitad: 'Mitad de cancha / contraataque',
  cambios: 'Zona de cambios / banco'
}
// Solo para mostrar clips viejos, que guardaban el equipo en lugar del árbitro
export const EQUIPOS = {
  local: 'Local',
  visitante: 'Visitante'
}
export const SANCIONES = {
  ninguna: 'Sin sanción',
  ventaja: 'Ventaja',
  tiro_libre: 'Tiro libre',
  siete_metros: '7 metros',
  pasivo: 'Juego pasivo',
  perdida_posesion: 'Pérdida de posesión',
  amonestacion: 'Amonestación (amarilla)',
  exclusion: '2 minutos',
  descalificacion: 'Descalificación (roja)',
  descalificacion_informe: 'Descalificación con informe (azul)',
  otra: 'Otra (escribila)'
}
// "Otra": la sanción que no está en la lista se escribe a mano (sancionOtra / sancionCorrectaOtra), con pocos caracteres
export const SANCION_OTRA = 'otra'
export const MAX_SANCION_ESCRITA = 40
// Campo del texto escrito de cada sanción
export const CAMPO_SANCION_ESCRITA = { sancion: 'sancionOtra', sancionCorrecta: 'sancionCorrectaOtra' }
export const JUGADA_VACIA = () => ({ zona: null, arbitro: null, sancion: null, sancionCorrecta: null, sancionOtra: null, sancionCorrectaOtra: null })
// Nombre de la sanción aplicada ('sancion') o de la que correspondía ('sancionCorrecta'): la escrita si es "otra"
export const nombreSancion = (jugada, campo = 'sancion') => {
  const clave = jugada?.[campo]
  if (!clave) return ''
  if (clave === SANCION_OTRA) return String(jugada[CAMPO_SANCION_ESCRITA[campo]] || '').trim() || 'Otra'
  return SANCIONES[clave] || ''
}
// Se eligió "Otra" en alguna sanción y no se escribió cuál (validar antes de guardar)
export const faltaSancionEscrita = (jugada) =>
  Object.entries(CAMPO_SANCION_ESCRITA).some(([campo, escrita]) => jugada?.[campo] === SANCION_OTRA && !String(jugada[escrita] || '').trim())
// La sanción aplicada coincide con la que correspondía (si las dos son "otra", se comparan los textos)
export const mismaSancion = (jugada) =>
  !!jugada?.sancion && jugada.sancion === jugada.sancionCorrecta &&
  (jugada.sancion !== SANCION_OTRA || normalizarTexto(nombreSancion(jugada)) === normalizarTexto(nombreSancion(jugada, 'sancionCorrecta')))
// Sanciones que el servidor de AAAB TV todavía no guarda (ver AAAB_TV_SANCION_OTRA en api/aaabTvEventos.js)
export const SANCIONES_SIN_SERVIDOR = ['perdida_posesion', SANCION_OTRA]
// Nombres de las sanciones de la jugada que se perderían al publicar (para avisar antes)
export const sancionesQueNoViajan = (jugada) => [...new Set(Object.keys(CAMPO_SANCION_ESCRITA)
  .filter(campo => SANCIONES_SIN_SERVIDOR.includes(jugada?.[campo]))
  .map(campo => nombreSancion(jugada, campo)))]
// Nombre del árbitro que tomó la decisión, buscado entre los involucrados ([{ id, nombre }])
export const arbitroDeJugada = (jugada, arbitros = []) =>
  (jugada?.arbitro ? (arbitros || []).find(a => Number(a.id) === Number(jugada.arbitro))?.nombre || '' : '')
// Texto corto de la jugada para mostrar ("Área de 6 m · Decidió Pérez · 2 minutos (correspondía: Descalificación)")
export const resumenJugada = (jugada, arbitros = []) => {
  if (!jugada) return ''
  const quien = arbitroDeJugada(jugada, arbitros)
  const partes = [ZONAS_CANCHA[jugada.zona], quien ? `Decidió ${quien}` : EQUIPOS[jugada.equipo], nombreSancion(jugada)].filter(Boolean)
  const distinta = jugada.sancionCorrecta && !mismaSancion(jugada)
  return `${partes.join(' · ')}${distinta ? ` (correspondía: ${nombreSancion(jugada, 'sancionCorrecta')})` : ''}`
}

// Panel de un usuario: el guardado, salvo que no haya o sea un predeterminado viejo sin cambios
export const panelDe = (lista) => (lista && !esDefectoAnterior(lista) ? lista : BOTONES_DEFECTO.map(b => ({ ...b })))

// ─── Reloj del en vivo y sincronización con el video ──────────────────
// Segundos del cronómetro: lo acumulado más lo que corre desde "desde" (ms), a la hora "ahora" (ms)
export const segundosCronometro = (reloj, ahora) => {
  const corriendo = reloj.corriendo && reloj.desde ? (ahora - reloj.desde) / 1000 : 0
  return Math.floor((reloj.acumulado || 0) + corriendo)
}

// Segundos reales desde el pitazo (inicioReal, ms). Sin hora real (eventos viejos), los del cronómetro
export const segundosDesdePitazo = (reloj, ahora, cronometro = segundosCronometro(reloj, ahora)) =>
  (reloj.inicioReal ? Math.max(0, Math.floor((ahora - reloj.inicioReal) / 1000)) : cronometro)

// Segundo del video de un tag marcado en vivo: su momento desde el pitazo más el segundo del video
// en que sonó el pitazo (sincronizacion). null si todavía no se sincronizó o el tag no tiene momento
export const segundoEnVideo = (tag, sincronizacion) => {
  if (sincronizacion === null || sincronizacion === undefined) return null
  const base = tag.segundoReal ?? tag.segundoReloj
  return base === null || base === undefined ? null : base + sincronizacion
}

// Segundo del video en que sonó el pitazo (entero, nunca negativo)
export const normalizarSincronizacion = (segundo) => Math.max(0, Math.floor(Number(segundo) || 0))

// Desfase de una cámara extra: lo que muestra esa cámara cuando la principal está en 0 (a la décima)
export const desfaseCamara = (segundoCamara, segundoPrincipal) => Math.round((segundoCamara - segundoPrincipal) * 10) / 10

// ─── Nombres de archivo ───────────────────────────────────────────────
// Sin tildes ni símbolos (ej. "River vs. Ferro" → "river-vs-ferro")
export const slug = (texto) => normalizarTexto(texto).replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '')

// Nombre del archivo de un clip descargado: "03-progresiva-12m05s" (número, título e inicio)
export const nombreArchivoClip = (numero, titulo, inicio) => {
  const mm = String(Math.floor(inicio / 60)).padStart(2, '0')
  const ss = String(Math.floor(inicio % 60)).padStart(2, '0')
  return `${String(numero).padStart(2, '0')}-${slug(titulo) || 'clip'}-${mm}m${ss}s`
}

// ¿El tag tiene un clip en AAAB TV? Se busca por el id con el que se publicó: el suyo o, si se publicó antes de
// unificar el partido, el que tenía en el evento de su tiempo (el partido completo le agrega la parte adelante)
export const sigueEnAaabTv = (tag, clips = []) => {
  const ids = [String(tag.id)]
  if (tag.parte && ids[0].startsWith(`${tag.parte}-`)) ids.push(ids[0].slice(tag.parte.length + 1))
  return clips.some(c => c.idTag !== null && c.idTag !== undefined && ids.includes(String(c.idTag)))
}

// ─── Unir clips en una secuencia ─────────────────────────────────────
// Al recortar sin recodificar cada parte puede empezar hasta unos 2 s antes de lo marcado: los clips que se pisan
// o están más cerca que eso se cortan de corrido, para que la secuencia no repita imágenes
export const SEPARACION_MINIMA_SECUENCIA = 2
// Tope de la secuencia (se arma en la memoria del dispositivo)
export const MAX_SEGUNDOS_SECUENCIA = 5 * 60
// Orden en el partido: por parte (cada una tiene su video) y por el lugar en el video
const compararEnVideo = (a, b) => ordenDeParte(a.parte) - ordenDeParte(b.parte) || a.segundo - b.segundo
// tags → [{ inicio, fin, duracion, parte }] en el orden del partido (parte: solo en el partido completo)
export const tramosParaUnir = (tags, duracionVideo = 0) => {
  const tramos = []
  tags.map(t => ({ ...limitesDeTag(t, duracionVideo), parte: t.parte })).filter(l => l.duracion > 0)
    .sort((a, b) => ordenDeParte(a.parte) - ordenDeParte(b.parte) || a.inicio - b.inicio).forEach(({ inicio, fin, parte }) => {
    const ultimo = tramos[tramos.length - 1]
    if (ultimo && ultimo.parte === parte && inicio - ultimo.fin <= SEPARACION_MINIMA_SECUENCIA) ultimo.fin = Math.max(ultimo.fin, fin)
    else tramos.push({ inicio, fin, parte })
  })
  return tramos.map(t => ({ ...t, duracion: t.fin - t.inicio }))
}

// Un clip unido es un tag más del evento (se ve, se descarga y se publica como uno solo), en lugar de los que lo
// forman, que quedan en "unidos". Cada uno de esos sigue siendo una situación del partido: se valora y cuenta en las
// estadísticas por separado. El clip entero no lleva decisión (una puede estar bien y otra mal): es para analizar
export const NOMBRE_SECUENCIA = 'Secuencia'
// Un clip publicado que es una secuencia: no cuenta como situación en las estadísticas ni lleva decisión
// Puede llevar una segunda etiqueta, de qué es: "Secuencia · 7 metros"
const PREFIJO_SECUENCIA = `${NOMBRE_SECUENCIA} · `
export const esNombreDeSecuencia = (nombre) => nombre === NOMBRE_SECUENCIA || String(nombre || '').startsWith(PREFIJO_SECUENCIA)
export const esSecuencia = (clip) => esNombreDeSecuencia(clip?.etiqueta)
export const temaDeSecuencia = (nombre) => (esNombreDeSecuencia(nombre) ? nombre.slice(PREFIJO_SECUENCIA.length) : '')
// Nombre y color de la secuencia según su segunda etiqueta (un botón o una situación; sin nada, solo "Secuencia")
export const etiquetaDeSecuencia = (boton) => (boton?.nombre
  ? { nombre: PREFIJO_SECUENCIA + boton.nombre.trim(), color: boton.color }
  : { nombre: NOMBRE_SECUENCIA, color: 'gris' })
// Por qué situaciones se encuentra un clip en los filtros: una secuencia, por "Secuencia" y por su segunda etiqueta
export const situacionesDeFiltro = (clip) => (esSecuencia(clip)
  ? [NOMBRE_SECUENCIA, temaDeSecuencia(clip.etiqueta)].filter(Boolean)
  : [clip.etiqueta])
export const esClipUnido = (tag) => Array.isArray(tag?.unidos) && tag.unidos.length > 1
// Los tags originales de un tag: los que lo forman, o él mismo
const originalesDe = (tag) => (esClipUnido(tag) ? tag.unidos : [tag])
// Todas las situaciones de un evento: los clips unidos, separados en los que los forman
export const situacionesDe = (tags = []) => (tags || []).flatMap(originalesDe)
// Partes del video que muestra un tag: una, o varias si es un clip unido
export const tramosDeTag = (tag, duracionVideo = 0) =>
  (esClipUnido(tag) ? tramosParaUnir(tag.unidos, duracionVideo) : [{ ...limitesDeTag(tag, duracionVideo), parte: tag.parte }])
// "00:06 – 00:14 + 01:10 – 01:30" (en el partido completo, con la parte adelante: "1T 00:06 – 00:14")
export const textoTramos = (tag, duracionVideo = 0) =>
  tramosDeTag(tag, duracionVideo).map(t => `${PARTES_PARTIDO[t.parte] ? `${PARTES_PARTIDO[t.parte].corto} ` : ''}${formatearTiempo(t.inicio)} – ${formatearTiempo(t.fin)}`).join(' + ')
// Lo que necesita el recorte (useRecorteClips) para sacar el video de un tag.
// archivos (partido completo): { parte: File }, el video de cada parte
export const corteDeTag = (tag, duracionVideo = 0, archivos = null) => {
  const tramos = tramosDeTag(tag, duracionVideo).map(t => (archivos ? { ...t, archivo: archivos[t.parte] } : t))
  return { inicio: tramos[0]?.inicio ?? 0, duracion: tramos.reduce((suma, t) => suma + t.duracion, 0), tramos }
}

// Por qué no se pueden unir esos tags ('' si se puede)
export const errorUnion = (tags = [], duracionVideo = 0) => {
  if (tags.length < 2) return 'Elegí al menos dos clips.'
  if (tags.some(t => t.segundo === null || t.segundo === undefined)) return 'Primero sincronizá los clips con el video.'
  const total = tramosParaUnir(situacionesDe(tags), duracionVideo).reduce((suma, t) => suma + t.duracion, 0)
  return total > MAX_SEGUNDOS_SECUENCIA ? `El clip unido puede durar hasta ${MAX_SEGUNDOS_SECUENCIA / 60} minutos. Elegí menos clips.` : ''
}

const juntarTextos = (tags, campo, separador, maximo) =>
  [...new Set(tags.map(t => String(t[campo] || '').trim()).filter(Boolean))].join(separador).slice(0, maximo)
export const tituloDeUnion = (tags) => juntarTextos(tags, 'titulo', ' + ', 100)

// Lo que el clip unido toma de los que lo forman: el lugar del primero, y todos los
// árbitros y comentarios (cada uno con su situación adelante). La decisión y los datos de la jugada no: son de cada situación
const DATOS_DEL_PRIMERO = ['origen', 'parte', 'segundo', 'segundoReloj', 'segundoReal', 'antes', 'despues']
// "1T Progresiva"; si hay otra igual en la secuencia, también con el minuto: "1T Progresiva (12:30)"
export const nombreDeSituacion = (tag, todas = []) => {
  const nombre = (t) => `${PARTES_PARTIDO[t.parte] ? `${PARTES_PARTIDO[t.parte].corto} ` : ''}${t.nombre}`
  const repetida = todas.filter(t => nombre(t) === nombre(tag)).length > 1
  return nombre(tag) + (repetida ? ` (${formatearTiempo(tag.segundoReloj ?? tag.segundo)})` : '')
}
export const recalcularUnion = (tag) => {
  const orden = [...tag.unidos].sort(compararEnVideo)
  const arbitros = new Map(orden.flatMap(t => t.arbitros || []).map(a => [Number(a.id), { ...a }]))
  return Object.assign(tag, Object.fromEntries(DATOS_DEL_PRIMERO.map(k => [k, orden[0][k]])), {
    idBoton: null,
    // La segunda etiqueta que ya tiene se respeta
    ...(esNombreDeSecuencia(tag.nombre) ? { nombre: tag.nombre, color: tag.color } : etiquetaDeSecuencia()),
    decision: null,
    jugada: null,
    arbitros: [...arbitros.values()],
    comentario: orden.filter(t => t.comentario?.trim())
      .map(t => `${nombreDeSituacion(t, orden)}: ${t.comentario.trim()}`).join('\n').slice(0, MAX_COMENTARIO_CLIP)
  })
}

// El tag que reemplaza a los que se unen
export const unirTags = (tags, id) => {
  const orden = [...tags].sort(compararEnVideo)
  // Si todas son de la misma situación, esa es la segunda etiqueta; si no, se elige después
  const situaciones = situacionesDe(orden)
  const iguales = situaciones.every(t => t.nombre === situaciones[0].nombre)
  return recalcularUnion({
    id,
    ...etiquetaDeSecuencia(iguales ? situaciones[0] : null),
    titulo: tituloDeUnion(orden) || orden[0].nombre,
    descripcion: juntarTextos(orden, 'descripcion', '\n', 600),
    publicado: false,
    seleccionado: true,
    unidos: situacionesDe(orden).sort(compararEnVideo).map(t => ({ ...JSON.parse(JSON.stringify(t)), seleccionado: false }))
  })
}

// Orden de los tags en el Análisis: en el partido completo, por parte y minuto acumulado; si no, por el video
export const compararTags = (a, b) => (a.parte && b.parte
  ? ordenDeParte(a.parte) - ordenDeParte(b.parte) || (a.segundoReloj ?? 0) - (b.segundoReloj ?? 0)
  : (a.segundo ?? a.segundoReloj ?? 0) - (b.segundo ?? b.segundoReloj ?? 0))

// N° de cada clip, { idTag: número }: los tags ubicados en el video, en el orden del Análisis. Es la numeración
// de la lista de clips, los archivos descargados, el PDF y la observación (los que no están en el video no tienen)
export const numerosDeClips = (tags) => Object.fromEntries(
  (tags || []).filter(t => t.segundo !== null && t.segundo !== undefined).sort(compararTags)
    // Las situaciones de un clip unido llevan el número del clip
    .flatMap((t, i) => [t, ...(esClipUnido(t) ? t.unidos : [])].map(x => [x.id, i + 1])))

// Mes de un evento, 'AAAA-MM': el de la fecha del partido o, si no la tiene, el del día en que se guardó
export const mesDeEvento = (ev) => {
  if (/^\d{4}-\d{2}/.test(ev?.fecha || '')) return ev.fecha.slice(0, 7)
  const d = new Date(ev?.guardadoEl || NaN)
  return Number.isNaN(d.getTime()) ? '' : `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`
}
// Eventos de un año ('2026') y, si se elige, de un mes ('01' a '12'; vacío: todo el año)
export const eventosDelPeriodo = (eventos = [], { anio, mes = '' }) =>
  eventos.filter(ev => mesDeEvento(ev).startsWith(mes ? `${anio}-${mes}` : `${anio}-`))

// Huella de un evento: si cambia respecto de la guardada, hay cambios sin guardar
// La selección de clips (para descargar o publicar) no cuenta: es del momento, no un dato del análisis
export const huellaDe = (s) => JSON.stringify({
  partido: s.partido.trim(), fecha: s.fecha, tags: (s.tags || []).map(t => ({ ...t, seleccionado: undefined })), sincronizacion: s.sincronizacion,
  camaras: (s.camaras || []).map(c => ({ nombre: c.nombre, desfase: c.desfase })),
  arbitros: (s.arbitros || []).map(a => a.id)
})

// ─── Árbitros del partido (los del evento) ───────────────────────────
// Se eligen una vez por evento y cada clip arranca con ellos al valorarlo
const idsArbitros = (lista) => (lista || []).map(a => Number(a.id)).sort((a, b) => a - b).join(',')
export const mismosArbitros = (a, b) => idsArbitros(a) === idsArbitros(b)
// Al cambiar los árbitros del partido, los toman los tags que no tenían árbitros o tenían los anteriores del
// partido (no se pisan los que se eligieron a mano en un clip). Si el árbitro que decidió ya no está, se borra.
// Devuelve cuántos tags cambiaron
export const aplicarArbitrosEvento = (tags, nuevos, anteriores = []) => {
  let cambiados = 0
  tags.forEach(t => {
    const propios = t.arbitros || []
    if (propios.length && !mismosArbitros(propios, anteriores)) return
    if (mismosArbitros(propios, nuevos)) return
    t.arbitros = nuevos.map(a => ({ ...a }))
    if (t.jugada?.arbitro && !nuevos.some(a => Number(a.id) === Number(t.jugada.arbitro))) t.jugada = { ...t.jugada, arbitro: null }
    cambiados++
  })
  return cambiados
}
// Árbitros del partido de un evento guardado sin ellos (de antes de este cambio, o el servidor todavía no los
// guarda): los que más se repiten entre sus tags
export const arbitrosDeTags = (tags = []) => {
  const cuentas = new Map()
  tags.forEach(t => {
    if (!t.arbitros?.length) return
    const clave = idsArbitros(t.arbitros)
    const previo = cuentas.get(clave)
    cuentas.set(clave, { arbitros: previo?.arbitros || t.arbitros, cantidad: (previo?.cantidad || 0) + 1 })
  })
  const masUsado = [...cuentas.values()].sort((a, b) => b.cantidad - a.cantidad)[0]
  return masUsado ? masUsado.arbitros.map(a => ({ id: a.id, nombre: a.nombre })) : []
}

// ─── Clips de AAAB TV ─────────────────────────────────────────────
// Un clip se publica en uno o más canales: el público y/o los de los grupos de la asociación.
// Cada canal ("destino") se autoriza por separado: al publicar queda "pendiente" y el coordinador
// general lo pasa a "autorizado" (se ve en ese canal) o "no_autorizado" (no se ve en ese canal).
// clase: tono de la píldora de estado (assets/css/estados.css), se usa junto con .estado-pill
export const ESTADOS_DESTINO = {
  pendiente: { etiqueta: 'Pendiente', icono: 'bi-hourglass-split', clase: 'estado-pendiente' },
  autorizado: { etiqueta: 'Autorizado', icono: 'bi-check-circle-fill', clase: 'estado-verde' },
  no_autorizado: { etiqueta: 'No autorizado', icono: 'bi-x-circle-fill', clase: 'estado-gris' }
}

// ─── Comentarios para llegar a una decisión (VITE_AAAB_TV_COMENTARIOS_DECISION) ───
// Participan de los comentarios de un clip: quien lo publicó, la coordinación general (coordinador general o
// admin), los árbitros autorizados y el coordinador (rol 4) de cada grupo donde se publicó el clip (sus canales de
// grupo; el canal público no tiene coordinador). Vale igual para clips de análisis y videos externos.
// usuario: el de la sesión ({ id, esAutoridad, rol }); autorizados: [idArbitro];
// gruposCoordinados: [idGrupo] que coordina el usuario (con servidor lo resuelve el Go)
const ROLES_COORDINACION_GENERAL = ['coordinador general', 'admin']
const ROL_COORDINADOR = 4
export const idGrupoDe = (usuario) =>
  (usuario?.id_grupo === null || usuario?.id_grupo === undefined || usuario?.id_grupo === '' ? null : Number(usuario.id_grupo))
export const participaEnComentariosDe = (clip, autorizados = [], usuario = {}, gruposCoordinados = []) => {
  if (!clip || !usuario) return false
  if (usuario.esAutoridad && ROLES_COORDINACION_GENERAL.includes(String(usuario.rol || '').toLowerCase())) return true
  const tipo = usuario.esAutoridad ? 'admin' : 'arbitro'
  if (clip.idAutor !== null && clip.idAutor !== undefined && String(clip.idAutor) === String(usuario.id) && (clip.tipoAutor || 'arbitro') === tipo) return true
  if (usuario.esAutoridad) return false
  if (autorizados.map(Number).includes(Number(usuario.id))) return true
  // El coordinador de alguno de los grupos donde se publicó (cualquier estado del canal: se discute mientras está pendiente)
  const grupos = gruposCoordinados.map(Number)
  return Number(usuario.rol) === ROL_COORDINADOR &&
    (clip.destinos || []).some(d => d.idGrupo !== null && d.idGrupo !== undefined && grupos.includes(Number(d.idGrupo)))
}

// Clave del canal para selectores y comparaciones: 'publico' o 'g-<idGrupo>'
export const claveCanal = (idGrupo) => (idGrupo === null || idGrupo === undefined ? 'publico' : `g-${idGrupo}`)
// Al revés: 'publico' → null, 'g-7' → 7
export const idGrupoDeClave = (clave) => (clave === 'publico' ? null : Number(String(clave).slice(2)))

// Estado de conjunto de un clip (para la moderación): pendiente si algún canal espera revisión;
// si no, autorizado si se ve en al menos un canal; si no, no autorizado
export const estadoGeneral = (clip) => {
  const estados = (clip.destinos || []).map(d => d.estado)
  if (estados.includes('pendiente')) return 'pendiente'
  return estados.includes('autorizado') ? 'autorizado' : 'no_autorizado'
}

// ─── Resúmenes de un conjunto de clips (Mis estadísticas y Resumen del partido) ───
// Cuántos clips hay de cada decisión, de cada situación (con su color, de más a menos) y, entre los que
// tienen cargada la sanción aplicada y la que correspondía, en cuántos coinciden
export const resumenClips = (clips = []) => {
  const porDecision = Object.fromEntries(Object.keys(DECISIONES).map(d => [d, 0]))
  const etiquetas = new Map()
  let conSancion = 0
  let sancionAcertada = 0
  clips.forEach(c => {
    if (c.decision in porDecision) porDecision[c.decision]++
    const previo = etiquetas.get(c.etiqueta)
    etiquetas.set(c.etiqueta, { etiqueta: c.etiqueta, color: previo?.color || c.color, cantidad: (previo?.cantidad || 0) + 1 })
    // Con sanción aplicada: acertada si "Correspondía" quedó vacía ("— (la misma)") o es la misma sanción
    const j = c.jugada
    if (j?.sancion) {
      conSancion++
      if (!j.sancionCorrecta || mismaSancion(j)) sancionAcertada++
    }
  })
  const valoradas = Object.values(porDecision).reduce((a, b) => a + b, 0)
  return {
    total: clips.length,
    porDecision,
    valoradas,
    // % de correctas sobre las que tienen decisión (null si ninguna la tiene)
    porcentajeCorrectas: valoradas ? Math.round((porDecision.correcta / valoradas) * 100) : null,
    porEtiqueta: [...etiquetas.values()].sort((a, b) => b.cantidad - a.cantidad || String(a.etiqueta).localeCompare(String(b.etiqueta))),
    conSancion,
    sancionAcertada
  }
}

// Clips por tramo del partido (cada `tramo` segundos, según el medio del clip), de 0 al último clip:
// [{ desde, hasta, cantidad }]. Sirve para ver en qué momentos se concentran las situaciones
export const clipsPorTramo = (clips = [], tramo = 600) => {
  if (!clips.length) return []
  const medio = (c) => (c.inicio + c.fin) / 2
  const cantidadTramos = Math.floor(Math.max(...clips.map(medio)) / tramo) + 1
  const tramos = Array.from({ length: cantidadTramos }, (_, i) => ({ desde: i * tramo, hasta: (i + 1) * tramo, cantidad: 0 }))
  clips.forEach(c => { tramos[Math.floor(medio(c) / tramo)].cantidad++ })
  return tramos
}

// Nombre del archivo al descargar un clip publicado: "river-vs-ferro-progresiva.mp4"
export const nombreDescargaClip = (clip, extra = '') => {
  const ext = (String(clip.urlVideo || '').split('?')[0].match(/\.([a-z0-9]{2,4})$/i)?.[1] || 'mp4').toLowerCase()
  const partes = [slug(clip.partido || ''), slug(clip.titulo || '') || 'clip', slug(extra)].filter(Boolean)
  return `${partes.join('-')}.${ext}`
}

// Momento del partido de un tag, en segundos: el del cronómetro del en vivo o, si se marcó sobre el video,
// el del video menos la sincronización (el pitazo). null si no tiene ninguno
export const momentoDeTag = (tag, sincronizacion = null) => {
  if (Number.isFinite(tag?.segundoReloj)) return tag.segundoReloj
  if (!Number.isFinite(tag?.segundo)) return null
  return Math.max(0, tag.segundo - (Number.isFinite(sincronizacion) ? sincronizacion : 0))
}

// Estadísticas de un partido a partir de los tags de su análisis: las mismas cuentas que el resumen del
// Portal, más cada situación en orden y la cantidad por situación y decisión.
// Devuelve { total, porDecision, valoradas, porcentajeCorrectas, porEtiqueta, conSancion, sancionAcertada,
//            tramos, situaciones: [{ momento, etiqueta, color, decision, jugada, arbitros, comentario, parte }], arbitros: [nombre],
//            partes: [clave de PARTES_PARTIDO] (vacío si no es un partido unificado) }
// (porEtiqueta suma decisiones: { etiqueta, color, cantidad, correcta, incorrecta, a_revisar })
export const estadisticasDeTags = (tags = [], sincronizacion = null) => {
  const situaciones = situacionesDe(tags)
    .map(t => {
      const momento = momentoDeTag(t, sincronizacion)
      return {
        id: t.id,
        momento,
        etiqueta: t.nombre || t.titulo || 'Sin nombre',
        color: t.color,
        decision: t.decision || null,
        jugada: t.jugada || null,
        arbitros: t.arbitros || [],
        comentario: String(t.comentario || '').trim(),
        parte: t.parte || null,
        inicio: momento ?? 0,
        fin: momento ?? 0
      }
    })
    // En un evento unificado, primero por parte del partido (un tiempo puede pasar del minuto 30 en tiempo real)
    .sort((a, b) => ordenDeParte(a.parte) - ordenDeParte(b.parte) || (a.momento ?? Infinity) - (b.momento ?? Infinity))
  const resumen = resumenClips(situaciones)
  const porEtiqueta = resumen.porEtiqueta.map(e => {
    const delTipo = situaciones.filter(s => s.etiqueta === e.etiqueta)
    const decisiones = Object.fromEntries(Object.keys(DECISIONES).map(d => [d, delTipo.filter(s => s.decision === d).length]))
    return { ...e, ...decisiones }
  })
  const arbitros = [...new Set(situaciones.flatMap(s => s.arbitros.map(a => a.nombre).filter(Boolean)))]
  // Por árbitro: las decisiones que tomó cada uno (según "quién tomó la decisión" de la jugada)
  const porArbitro = []
  for (const s of situaciones) {
    const nombre = arbitroDeJugada(s.jugada, s.arbitros)
    if (!nombre) continue
    let fila = porArbitro.find(f => f.nombre === nombre)
    if (!fila) porArbitro.push(fila = { nombre, total: 0, ...Object.fromEntries(Object.keys(DECISIONES).map(d => [d, 0])) })
    fila.total++
    if (s.decision && fila[s.decision] !== undefined) fila[s.decision]++
  }
  porArbitro.sort((a, b) => b.total - a.total || a.nombre.localeCompare(b.nombre))
  return {
    ...resumen,
    porEtiqueta,
    tramos: clipsPorTramo(situaciones.filter(s => s.momento !== null)),
    situaciones,
    // Partes del partido (solo en un partido unificado): [clave], en orden
    partes: [...new Set(situaciones.map(s => s.parte).filter(p => PARTES_PARTIDO[p]))],
    arbitros,
    porArbitro
  }
}

// ─── Comentario de un clip del análisis ───────────────────────
// Lo escribe quien analiza al valorar el clip; sale en el PDF y en la solapa Estadísticas de la observación
export const MAX_COMENTARIO_CLIP = 500

// ─── Unificar eventos de un mismo partido ─────────────────────
// Cada tiempo se suele marcar en un evento aparte. Al unificar se crea un evento nuevo (modo 'unificado')
// con las situaciones de todas las partes y los minutos acumulados: el 2.º tiempo arranca en el 30', etc.
// Los eventos originales no cambian (si se corrige uno, hay que volver a unificar)
export const MODO_UNIFICADO = 'unificado'
export const PARTES_PARTIDO = {
  primer_tiempo: { nombre: '1.er tiempo', corto: '1T', desde: 0 },
  segundo_tiempo: { nombre: '2.º tiempo', corto: '2T', desde: 30 * 60 },
  primer_alargue: { nombre: '1.er alargue', corto: '1A', desde: 60 * 60 },
  segundo_alargue: { nombre: '2.º alargue', corto: '2A', desde: 65 * 60 },
  lanzamientos: { nombre: 'Lanzamientos de 7 m', corto: '7 m', desde: 70 * 60 }
}
const ORDEN_PARTES = Object.keys(PARTES_PARTIDO)
export const ordenDeParte = (clave) => (ORDEN_PARTES.includes(clave) ? ORDEN_PARTES.indexOf(clave) : -1)

// Qué falta para unificar: elegidos = [{ idEvento, parte }]. Devuelve el mensaje o '' si está bien
export const errorUnificacion = (elegidos = [], partido = '') => {
  if (elegidos.length < 2) return 'Elegí al menos dos eventos.'
  if (elegidos.some(e => !PARTES_PARTIDO[e.parte])) return 'Indicá qué parte del partido es cada evento.'
  if (new Set(elegidos.map(e => e.parte)).size !== elegidos.length) return 'Cada parte del partido puede estar una sola vez.'
  if (!String(partido).trim()) return 'Escribí el nombre del partido.'
  return ''
}

// Tags del evento unificado. partes = [{ parte, evento }] (evento completo, con sus tags y su sincronización).
// Cada tag queda con su parte, el minuto acumulado en segundoReloj (para las estadísticas) y en segundo su lugar
// en el video de esa parte, como estaba en el evento original: así se ve sin volver a sincronizar
export const unificarTags = (partes = []) =>
  [...partes]
    .sort((a, b) => ordenDeParte(a.parte) - ordenDeParte(b.parte))
    .flatMap(({ parte, evento }) => {
      const desde = PARTES_PARTIDO[parte]?.desde ?? 0
      return (Array.isArray(evento?.tags) ? evento.tags : []).map(t => {
        const pasar = (tag) => {
          const momento = momentoDeTag(tag, Number.isFinite(evento.sincronizacion) ? evento.sincronizacion : null)
          const acumulado = momento === null ? null : momento + desde
          return {
            ...JSON.parse(JSON.stringify(tag)),
            id: `${parte}-${tag.id}`,
            parte,
            segundoReloj: acumulado,
            segundoReal: acumulado,
            segundo: Number.isFinite(tag.segundo) ? tag.segundo : null,
            seleccionado: false
          }
        }
        return esClipUnido(t) ? { ...pasar(t), unidos: t.unidos.map(pasar) } : pasar(t)
      })
    })

// ─── Partido completo: sugerencias al unificar y cambios en los tiempos ───────────────
// Qué parte del partido es un evento según su título ("… - 2 tiempo", "Alargue 1", "PT"…). '' si no se sabe
export const parteDesdeTitulo = (titulo = '') => {
  const t = ` ${String(titulo).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '')} `
  if (/7\s*m\b|penal|lanzamiento/.test(t)) return 'lanzamientos'
  const segundo = /(\b2\b|\b2\s*(o|do|°|º)|segundo|\b2t\b|\bst\b)/
  if (/alargue|suplementario|prorroga/.test(t)) return segundo.test(t) ? 'segundo_alargue' : 'primer_alargue'
  if (/tiempo|\b[12]t\b|\b(pt|st)\b/.test(t)) return segundo.test(t) ? 'segundo_tiempo' : 'primer_tiempo'
  return ''
}

// El nombre del partido sin la parte ("Ferro vs SAG - 2 tiempo" → "ferro vs sag"), para agrupar los eventos
export const basePartido = (titulo = '') => {
  const partes = String(titulo).split(/\s+[-–·|]\s+/)
  if (partes.length > 1 && parteDesdeTitulo(partes[partes.length - 1])) partes.pop()
  return partes.join(' - ').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/\s+/g, ' ').trim()
}

// Eventos que van con uno elegido: misma fecha y mismo partido (sin la parte), con la parte sugerida por el
// título. eventos: los resúmenes de Mis eventos. Devuelve [{ id, parte }] sin el elegido
export const eventosDelMismoPartido = (elegido, eventos = []) => {
  const base = basePartido(elegido?.partido)
  if (!base) return []
  return eventos
    .filter(e => e.id !== elegido.id && e.fecha === elegido.fecha && basePartido(e.partido) === base)
    .map(e => ({ id: e.id, parte: parteDesdeTitulo(e.partido) }))
}

// Huella corta de los tags de un evento (y su sincronización): el partido completo guarda la de cada tiempo
// al unificar, y si después cambia, avisa que quedó desactualizado
export const huellaTiempo = (evento) => {
  const texto = JSON.stringify({ tags: (evento?.tags || []).map(t => ({ ...t, seleccionado: undefined })), sincronizacion: evento?.sincronizacion ?? null })
  let h = 5381
  for (let i = 0; i < texto.length; i++) h = ((h * 33) ^ texto.charCodeAt(i)) >>> 0
  return `${texto.length.toString(36)}-${h.toString(36)}`
}

// Lo que sale del tiempo original al actualizar el partido completo: dónde está el clip y cuánto dura
const DATOS_DEL_TIEMPO = ['id', 'parte', 'segundo', 'segundoReloj', 'segundoReal', 'antes', 'despues']

// Los clips unidos en el partido completo no existen en los tiempos (ahí siguen sueltos): si todos los que los
// forman siguen estando, se vuelven a unir con sus datos nuevos; si falta alguno, los que quedan van sueltos
const conservarUnidos = (actuales, nuevos) => {
  let lista = nuevos
  actuales.filter(t => esClipUnido(t) && !nuevos.some(n => n.id === t.id)).forEach(unido => {
    const ids = unido.unidos.map(t => t.id)
    const partes = lista.filter(n => originalesDe(n).every(o => ids.includes(o.id)))
    const originales = partes.flatMap(originalesDe)
    if (originales.length !== ids.length) return
    lista = [...lista.filter(n => !partes.includes(n)), unirTags(partes.length > 1 ? partes : originales, unido.id)]
  })
  return lista
}

// Actualiza los tags del partido completo con los tiempos como están ahora. partes = [{ parte, evento }].
// - Situaciones nuevas en un tiempo: se suman. Las que se borraron: se quitan.
// - Las que siguen: toman del tiempo el momento y el recorte, y conservan la valoración hecha en el partido
//   completo (si ahí todavía no estaba valorada y en el tiempo sí, toman la del tiempo)
// Devuelve { tags, agregados, quitados }
export const actualizarTagsUnificado = (actuales = [], partes = []) => {
  const nuevos = unificarTags(partes)
  // Las situaciones se comparan una por una, también las de los clips unidos
  const porId = new Map(situacionesDe(actuales).map(t => [t.id, t]))
  const unidos = new Map(actuales.filter(esClipUnido).map(t => [t.id, t]))
  const mezclar = (n) => {
    const actual = porId.get(n.id)
    if (!actual) return n
    if (!actual.decision && n.decision) return n
    return { ...actual, ...Object.fromEntries(DATOS_DEL_TIEMPO.map(k => [k, n[k]])), seleccionado: false }
  }
  const tags = conservarUnidos(actuales, nuevos).map(n => {
    if (!esClipUnido(n)) return mezclar(n)
    const { nombre, color, titulo, descripcion, publicado } = unidos.get(n.id) || n
    return recalcularUnion({ ...n, nombre, color, titulo, descripcion, publicado, seleccionado: false, unidos: n.unidos.map(mezclar) })
  })
  const situaciones = situacionesDe(nuevos)
  const ids = new Set(situaciones.map(n => n.id))
  return { tags, agregados: situaciones.filter(n => !porId.has(n.id)).length, quitados: [...porId.keys()].filter(id => !ids.has(id)).length }
}

// Situaciones sin valorar (sin decisión) de un análisis
export const sinValorar = (tags = []) => situacionesDe(tags).filter(t => !t.decision).length
