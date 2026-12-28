// Designaciones de mini: fechas cargadas desde el Excel de la federación, sedes, a quién se designa y publicación
import { ref, computed } from 'vue'
import { api, listaDe } from '@/api/api'
import { cargarExcelJS, cargarHtml2pdf } from '@/utils/librerias'
import logo from '@/assets/fotos/logo.png'
import { htmlMini } from '@/utils/pdfMini'
import { leerExcelMini, buscarPersona, escribirArbitros } from '@/utils/excelMini'
import { normalizarTexto } from '@/utils/texto'
import { fechaArg } from '@/utils/fechas'
import { sedesVacias } from '@/utils/propuestaMini'
import { useSelectorArbitro } from '@/composables/useSelectorArbitro'

const TAMANO_MAXIMO = 2 * 1024 * 1024

const aBase64 = (buffer) => {
  let binario = ''
  new Uint8Array(buffer).forEach(b => { binario += String.fromCharCode(b) })
  return btoa(binario)
}

export function useDesignacionesMini({ toast, notificar }) {
  const llamar = (metodo, action, payload = {}) => api[metodo]({ entity: 'designaciones_mini', action, payload })
  const avisarError = (res) => toast({ titulo: 'No se pudo completar', mensaje: res?.message || 'Intentá de nuevo.', tipo: 'danger' })

  const fechas = ref([])
  const idFecha = ref('')
  const mini = ref(null)
  const arbitros = ref([])
  const canchas = ref([])
  const parejas = ref({})
  const cargando = ref(false)
  const errorCarga = ref(false)
  const guardando = ref(false)

  const cargarMini = async () => {
    if (!idFecha.value) { mini.value = null; return }
    const id = idFecha.value
    cargando.value = true
    const res = await llamar('get', 'obtenerMini', { id })
    if (id !== idFecha.value) return
    cargando.value = false
    errorCarga.value = !res?.ok
    mini.value = res?.ok ? res.payload : null
  }

  // Sin fecha elegida se abre la más próxima; si ya pasaron todas, la última
  const cargarFechas = async (elegir = idFecha.value) => {
    cargando.value = true
    const res = await llamar('get', 'obtenerFechasMini')
    cargando.value = false
    errorCarga.value = !res?.ok
    if (!res?.ok) return
    fechas.value = listaDe(res)
    const hoy = new Date().toLocaleDateString('en-CA')
    const proxima = [...fechas.value].reverse().find(f => f.fecha >= hoy)
    idFecha.value = fechas.value.some(f => f.id === elegir) ? elegir : (proxima || fechas.value[0])?.id || ''
    await cargarMini()
  }

  const iniciar = async (elegir = '') => {
    const [, resArbitros, resCanchas, resParejas] = await Promise.all([
      cargarFechas(elegir),
      api.getCacheado({ entity: 'arbitros', action: 'getArbitrosBasico', payload: { soloActivos: false } }, { ttl: 60 * 1000 }),
      api.getCacheado({ entity: 'clubes', action: 'obtenerCamposDeJuego', payload: {} }),
      api.get({ entity: 'designaciones', action: 'obtenerParejasArbitrales', payload: {} })
    ])
    arbitros.value = listaDe(resArbitros)
    canchas.value = listaDe(resCanchas).map(c => ({ valor: c.cj_id, etiqueta: c.cj_nombre, detalle: c.club_nombre || '' }))
    parejas.value = Object.fromEntries(listaDe(resParejas).flatMap(x => [[x.id_arbitro1, Number(x.id_arbitro2)], [x.id_arbitro2, Number(x.id_arbitro1)]]))
  }

  // POST que devuelve la fecha actualizada
  const guardar = async (action, payload) => {
    if (guardando.value) return null
    guardando.value = true
    const res = await llamar('post', action, payload)
    guardando.value = false
    if (!res?.ok) { avisarError(res); return null }
    return res.payload
  }

  /* ---------- Cargar el Excel ---------- */
  const mostrarCarga = ref(false)
  const leyendo = ref(false)
  const errorArchivo = ref('')
  const leido = ref(null)

  const abrirCarga = () => {
    leido.value = null
    errorArchivo.value = ''
    mostrarCarga.value = true
  }

  const leerArchivo = async (archivo) => {
    leido.value = null
    errorArchivo.value = ''
    if (!archivo) return
    if (!/\.xlsx$/i.test(archivo.name)) { errorArchivo.value = 'Tiene que ser un Excel .xlsx. Si es .xls, abrilo y guardalo como .xlsx.'; return }
    if (archivo.size > TAMANO_MAXIMO) { errorArchivo.value = 'El archivo pesa más de 2 MB.'; return }
    leyendo.value = true
    try {
      const contenido = await archivo.arrayBuffer()
      const libro = new (await cargarExcelJS()).Workbook()
      try { await libro.xlsx.load(contenido) } catch { throw new Error('No se pudo abrir el archivo. Revisá que sea un Excel .xlsx.') }
      const datos = leerExcelMini(libro)
      if (!datos.fecha) throw new Error('No encontré la fecha arriba de la planilla (ej.: "Sábado 31 de octubre de 2026").')
      const activos = arbitros.value.filter(a => Number(a.es_activo ?? 1) === 1)
      const sinReconocer = []
      const sedes = datos.sedes.map(s => {
        const personas = s.nombresArbitros.map(nombre => {
          const persona = buscarPersona(nombre, activos)
          if (!persona) sinReconocer.push(`${nombre} (${s.sede})`)
          return persona
        }).filter(Boolean)
        return { ...s, personas }
      })
      const cargada = fechas.value.find(f => f.fecha === datos.fecha)
      let seVan = []
      if (cargada) {
        const res = await llamar('get', 'obtenerMini', { id: cargada.id })
        if (!res?.ok) throw new Error('Esa fecha ya está cargada y no se pudo comparar. Intentá de nuevo.')
        const nuevas = new Set(sedes.map(s => normalizarTexto(s.sede)))
        seVan = res.payload.sedes.filter(s => !nuevas.has(normalizarTexto(s.sede)))
      }
      leido.value = { ...datos, sedes, sinReconocer, yaCargada: !!cargada, seVan, nombreArchivo: archivo.name, archivo: aBase64(contenido) }
    } catch (e) {
      errorArchivo.value = e.message || 'No se pudo leer el Excel.'
    } finally {
      leyendo.value = false
    }
  }

  const confirmarCarga = async () => {
    const d = leido.value
    if (!d) return
    const datos = await guardar('guardarMini', {
      fecha: d.fecha,
      nombreArchivo: d.nombreArchivo,
      archivo: d.archivo,
      columnaArbitros: d.columnaArbitros,
      sedes: d.sedes.map(({ sede, desde, hasta, equipos, filaDesde, filaHasta, personas }) => ({ sede, desde, hasta, equipos, filaDesde, filaHasta, arbitros: personas.map(p => p.id) }))
    })
    if (!datos) return
    mostrarCarga.value = false
    toast({ titulo: d.yaCargada ? 'Fecha actualizada' : 'Fecha cargada', mensaje: `${datos.sedes.length} sedes del ${fechaArg(datos.fecha)}.`, tipo: 'success' })
    await cargarFechas(datos.id)
  }

  /* ---------- Designar ---------- */
  // { sede, reemplaza, numero, partido }: numero 1 = con orden de mérito
  const seleccion = ref(null)
  const busqueda = ref('')
  const sinPartidos = ref([])
  const arbitrosFiltrados = computed(() => {
    const yaEstan = new Set((seleccion.value?.sede.arbitros || []).map(a => a.id))
    const buscado = normalizarTexto(busqueda.value)
    return arbitros.value.filter(a => !yaEstan.has(Number(a.id)) && Number(a.es_activo ?? 1) === 1 && (!buscado || normalizarTexto(`${a.apellido} ${a.nombre}`).includes(buscado)))
  })
  const selector = useSelectorArbitro({ designaciones: sinPartidos, arbitros, arbitrosFiltrados, seleccionArbitro: seleccion, busquedaArbitro: busqueda, parejas })

  const abrirSelector = (sede, reemplaza = null) => {
    busqueda.value = ''
    seleccion.value = {
      sede,
      reemplaza,
      numero: 1,
      partido: { id: `mini-${sede.id}`, idSede: sede.id, reemplaza: reemplaza?.id || null, fecha: mini.value.fecha, horario: sede.desde, cancha: sede.cancha || sede.sede }
    }
  }
  const cerrarSelector = () => { seleccion.value = null }

  const enviarAsignacion = async (sede, idArbitro, reemplaza) => {
    const datos = await guardar('asignarMini', { idSede: sede.id, idArbitro, reemplaza })
    if (!datos) return
    mini.value = datos
    cerrarSelector()
  }

  const asignar = (persona) => {
    const { sede, reemplaza } = seleccion.value
    if (!persona) {
      if (reemplaza) enviarAsignacion(sede, null, reemplaza.id)
      else cerrarSelector()
      return
    }
    const { impedimentos, notas } = selector.disponibles.value
    const motivos = [...(impedimentos[persona.id] || []), ...(notas[persona.id] || [])]
    const enviar = () => enviarAsignacion(sede, persona.id, reemplaza?.id || null)
    if (!motivos.length) { enviar(); return }
    notificar({ titulo: '¿Designar igual?', mensaje: `${persona.apellido}, ${persona.nombre}:\n${motivos.join('\n')}`, tipo: 'warning', alConfirmar: enviar })
  }

  const sacar = (sede, a) => notificar({
    titulo: '¿Sacar de esta sede?',
    mensaje: `${a.nombre} deja de estar en ${sede.sede}.`,
    tipo: 'warning',
    alConfirmar: () => enviarAsignacion(sede, null, a.id)
  })

  /* ---------- Propuesta automática para las sedes sin nadie ---------- */
  const mostrarPropuesta = ref(false)
  const cargandoPropuesta = ref(false)
  const datosPropuesta = ref(null)
  const vacias = computed(() => {
    const m = mini.value
    return m && m.fecha >= new Date().toLocaleDateString('en-CA') ? sedesVacias(m.sedes) : []
  })

  const abrirPropuesta = async () => {
    datosPropuesta.value = null
    mostrarPropuesta.value = true
    cargandoPropuesta.value = true
    const res = await llamar('get', 'obtenerDatosPropuestaMini', { id: mini.value.id })
    cargandoPropuesta.value = false
    if (!res?.ok) { mostrarPropuesta.value = false; avisarError(res); return }
    datosPropuesta.value = res.payload
  }

  const confirmarPropuesta = async (asignaciones) => {
    const datos = await guardar('asignarPropuestaMini', { id: mini.value.id, asignaciones })
    if (!datos) return
    mini.value = datos
    mostrarPropuesta.value = false
    toast({ titulo: 'Sedes designadas', mensaje: `${asignaciones.length} ${asignaciones.length === 1 ? 'sede designada' : 'sedes designadas'}. Falta publicar para que les aparezca.`, tipo: 'success' })
  }

  /* ---------- Sede: horario, cancha y suspensión ---------- */
  const sedeEditada = ref(null)
  const guardarSede = async (datos) => {
    const actualizada = await guardar('editarSedeMini', { idSede: sedeEditada.value.id, ...datos })
    if (!actualizada) return
    mini.value = actualizada
    sedeEditada.value = null
  }

  /* ---------- Publicar, eliminar y descargar ---------- */
  const textoAvisados = (avisados) => {
    if (!avisados.length) return 'No había a quién avisar.'
    const soloPanel = avisados.filter(a => !a.conPush && !a.conEmail).map(a => a.nombre)
    return `Se avisó a ${avisados.length} ${avisados.length === 1 ? 'persona' : 'personas'}.` + (soloPanel.length ? ` Sin celular activado ni email, solo en el panel: ${soloPanel.join(', ')}.` : '')
  }

  const publicar = () => notificar({
    titulo: '¿Publicar mini?',
    mensaje: 'Les aparece en «Mis designaciones» y se avisa solo a quienes tuvieron cambios: en el panel y al celular, o por email a quien no activó los avisos. Si la fecha ya pasó, no se avisa a nadie.',
    tipo: 'warning',
    alConfirmar: async () => {
      const datos = await guardar('publicarMini', { id: mini.value.id })
      if (!datos) return
      mini.value = datos.mini
      toast({ titulo: 'Mini publicado', mensaje: textoAvisados(datos.avisados), tipo: 'success' })
    }
  })

  const eliminar = () => notificar({
    titulo: '¿Eliminar esta fecha de mini?',
    mensaje: `Se elimina la del ${fechaArg(mini.value.fecha)} con todas sus designaciones. A quienes ya la tenían publicada se les avisa.`,
    tipo: 'danger',
    alConfirmar: async () => {
      const datos = await guardar('eliminarMini', { id: mini.value.id })
      if (!datos) return
      toast({ titulo: 'Fecha eliminada', mensaje: textoAvisados(datos.avisados), tipo: 'success' })
      idFecha.value = ''
      await cargarFechas()
    }
  })

  const descargando = ref(false)
  const descargar = async () => {
    descargando.value = true
    try {
      const res = await llamar('get', 'obtenerArchivoMini', { id: mini.value.id })
      if (!res?.ok) throw new Error(res?.message || 'No está el Excel de esa fecha.')
      const libro = new (await cargarExcelJS()).Workbook()
      await libro.xlsx.load(Uint8Array.from(atob(res.payload), c => c.charCodeAt(0)).buffer)
      escribirArbitros(libro, mini.value)
      const url = URL.createObjectURL(new Blob([await libro.xlsx.writeBuffer()], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' }))
      const enlace = document.createElement('a')
      enlace.href = url
      enlace.download = mini.value.nombreArchivo || `Minihandball ${mini.value.fecha}.xlsx`
      enlace.click()
      setTimeout(() => URL.revokeObjectURL(url), 1000)
    } catch (e) {
      toast({ titulo: 'No se pudo descargar', mensaje: e.message, tipo: 'danger' })
    } finally {
      descargando.value = false
    }
  }

  const descargarPdf = async () => {
    descargando.value = true
    try {
      const contenedor = document.createElement('div')
      contenedor.style.cssText = 'color:#111;font-family:Arial,Helvetica,sans-serif;'
      contenedor.innerHTML = htmlMini(mini.value, logo)
      await (await cargarHtml2pdf())().set({
        margin: 10,
        filename: `Mini ${mini.value.fecha}.pdf`,
        image: { type: 'jpeg', quality: 0.98 },
        html2canvas: { scale: 2, useCORS: true },
        jsPDF: { unit: 'mm', format: 'a4', orientation: 'portrait' },
        pagebreak: { mode: ['css', 'legacy'], avoid: 'tr' }
      }).from(contenedor).save()
    } catch (e) {
      console.error('Error al generar el PDF de mini:', e)
      toast({ titulo: 'No se pudo descargar', mensaje: 'No se pudo generar el PDF. Intentá de nuevo.', tipo: 'danger' })
    } finally {
      descargando.value = false
    }
  }

  return {
    fechas, idFecha, mini, arbitros, canchas, cargando, errorCarga, guardando, iniciar, cargarFechas, cargarMini,
    mostrarCarga, leyendo, errorArchivo, leido, abrirCarga, leerArchivo, confirmarCarga,
    seleccion, busqueda, arbitrosFiltrados, selector, abrirSelector, cerrarSelector, asignar, sacar,
    mostrarPropuesta, cargandoPropuesta, datosPropuesta, vacias, abrirPropuesta, confirmarPropuesta,
    sedeEditada, guardarSede, publicar, eliminar, descargar, descargarPdf, descargando
  }
}
