// Acciones sobre un partido de la carga de designaciones: árbitros 1/2 (con avisos y pareja arbitral),
// sin árbitro y externos, marcas de color, mesa de control, observador / delegado técnico,
// editar partido (cancha, fecha, horario, categoría y equipos), suspender y borrar.
// Recibe lo que devuelve useCargaPartidos (partidos, padrón, guardado).
import { ref, computed } from 'vue'
import { normalizarTexto } from '@/utils/texto'
import { api } from '@/api/api'
import { usePermisos } from '@/composables/usePermisos'
import { SIN_ARBITRO, capitalizarNombre, estadoDesignacion, esTelevisado } from '@/components/panel-admin/designaciones/carga-partidos/ayudasPartido'

// Marcas de color del árbitro / delegado (se persisten con editarEtiquetaArbitro / editarEtiquetaDelegado)
export const OPCIONES_COLOR = [
  { valor: 'observaciones', etiqueta: 'Observaciones', color: 'violeta' },
  { valor: 'reemplazar', etiqueta: 'Reemplazar', color: 'rojo' },
  { valor: 'cambiar', etiqueta: 'Cambiar', color: 'naranja' },
  { valor: 'confirmado', etiqueta: 'Cambio confirmado', color: 'amarillo' },
  { valor: 'posible', etiqueta: 'Posible cambio', color: 'verde' }
]

export function useDesignacionPartido({ carga, toast, notificar }) {
  const { designaciones, arbitros, marcar, ejecutarGuardado, cargarAvisos } = carga
  const { tienePermiso } = usePermisos()

  /* ====================================================
     SELECTOR DE ARBITRO (modal compartido con buscador)
     Un solo listado en el DOM en vez de un <select> con
     todo el padrón por cada celda: mucho más liviano.
     ==================================================== */
  const mostrarSelectorArbitro = ref(false)
  const seleccionArbitro = ref(null)
  const busquedaArbitro = ref('')

  // Pregunta antes de designar (avisos de la persona o "¿también a su pareja?"): se espera la respuesta
  const preguntaDesignacion = ref(null) // { titulo, pregunta, texto, textoSi, textoNo, resolver }
  const preguntar = (datos) => new Promise(resolver => { preguntaDesignacion.value = { ...datos, resolver } })
  const responderPregunta = (respuesta) => {
    const actual = preguntaDesignacion.value
    preguntaDesignacion.value = null
    actual?.resolver(respuesta)
  }

  // Parejas arbitrales (se arman en Orden de mérito): { idArbitro: idPareja }
  const parejas = ref({})
  const cargarParejas = async () => {
    const res = await api.get({ entity: 'designaciones', action: 'obtenerParejasArbitrales', payload: {} })
    if (!res?.ok || !Array.isArray(res.payload)) return
    parejas.value = Object.fromEntries(res.payload.flatMap(x => [[x.id_arbitro1, Number(x.id_arbitro2)], [x.id_arbitro2, Number(x.id_arbitro1)]]))
  }

  // Repetición de equipos: por árbitro, cuántas veces dirigió a cada equipo de este partido en esta categoría
  // en el torneo (Apertura / Clausura; publicados y designados). Se pide al abrir el selector de árbitro 1/2
  const repeticiones = ref({ partidoId: null, umbral: 3, torneo: '', porArbitro: {} })
  const cargarRepeticiones = async (partido) => {
    repeticiones.value = { partidoId: partido.id, umbral: 3, torneo: '', porArbitro: {} }
    if (!partido.id) return
    const res = await api.get({ entity: 'designaciones', action: 'obtenerRepeticionesPartido', payload: { idPartido: partido.id } })
    // Si mientras tanto se abrió otro partido, no se pisa
    if (res?.ok && res.payload && repeticiones.value.partidoId === partido.id) {
      repeticiones.value = { partidoId: partido.id, umbral: res.payload.umbral, torneo: res.payload.torneo || '', porArbitro: res.payload.porArbitro || {} }
    }
  }
  const repeticionesSelector = computed(() => {
    const numero = seleccionArbitro.value?.numero
    return numero === 1 || numero === 2 ? repeticiones.value : null
  })

  const abrirSelectorArbitro = (partido, numero) => {
    seleccionArbitro.value = { partido, numero }
    busquedaArbitro.value = ''
    mostrarSelectorArbitro.value = true
    if (numero === 1 || numero === 2) cargarRepeticiones(partido)
  }

  const cerrarSelectorArbitro = () => {
    mostrarSelectorArbitro.value = false
    seleccionArbitro.value = null
  }

  const tituloSelector = computed(() => {
    if (!seleccionArbitro.value) return 'Asignar Árbitro'
    const p = seleccionArbitro.value.partido
    const num = seleccionArbitro.value.numero
    const versus = `${p.local || '?'} vs ${p.visitante || '?'}`
    if (num === 'observador') return `Observador — ${versus}`
    if (num === 'delegado') return `Delegado técnico — ${versus}`
    if (num === 'delegado_2') return `Segundo delegado técnico — ${versus}`
    if (num === 'planillero') return `Planillero — ${versus}`
    if (num === 'cronometrista') return `Cronometrista — ${versus}`
    return `Árbitro ${num} — ${versus}`
  })

  const arbitrosFiltrados = computed(() => {
    const busqueda = normalizarTexto(busquedaArbitro.value)
    if (!busqueda) return arbitros.value
    return arbitros.value.filter(a => normalizarTexto(`${a.apellido} ${a.nombre}`).includes(busqueda))
  })

  // Segundo delegado técnico (excepcional): se ofrece desde el mismo selector
  // del delegado, nunca como una celda aparte en la grilla.
  //  - modo 'delegado': se está eligiendo el delegado principal y ya hay uno asignado
  //  - modo 'delegado_2': se está eligiendo el segundo delegado
  const opcionSegundoDelegado = computed(() => {
    const sel = seleccionArbitro.value
    if (!sel) return null
    const p = sel.partido
    if (sel.numero === 'delegado' && (p.delegado || p.delegado_2)) {
      return { modo: 'delegado', nombre: p.delegado_2 || '' }
    }
    if (sel.numero === 'delegado_2') {
      return { modo: 'delegado_2', nombre: p.delegado || '' }
    }
    return null
  })

  const cambiarPuestoDelegado = (numero) => {
    if (!seleccionArbitro.value) return
    seleccionArbitro.value = { partido: seleccionArbitro.value.partido, numero }
    busquedaArbitro.value = ''
  }

  // Delegado televisado (cobra un crédito) o interno (paga aporte como los árbitros). Se elige en el mismo selector.
  // null si no se está eligiendo un delegado
  const tipoDelegado = computed(() => {
    const sel = seleccionArbitro.value
    if (sel?.numero !== 'delegado' && sel?.numero !== 'delegado_2') return null
    return { televisado: esTelevisado(sel.partido, sel.numero), nombre: sel.partido[sel.numero] || '' }
  })

  // Sin nadie asignado se guarda junto con la persona; si ya hay un delegado, se guarda en el momento
  const cambiarTipoDelegado = async (televisado) => {
    const { partido: p, numero } = seleccionArbitro.value
    const campo = CAMPOS_OBSERVADOR_DELEGADO[numero].televisado
    const anterior = p[campo]
    p[campo] = televisado ? 1 : 0
    if (!p[numero]) return
    try {
      const resultado = await api.post({
        entity: 'designaciones',
        action: 'editarTipoDelegado',
        payload: { idPartido: p.id, numero: numero === 'delegado_2' ? 2 : 1, televisado }
      })
      if (!resultado.ok) throw new Error(resultado.message || 'Error del servidor')
      toast({ titulo: 'Guardado', mensaje: `${p[numero]}: delegado ${televisado ? 'televisado' : 'interno'}.`, tipo: 'success' })
    } catch (err) {
      console.error('Error al cambiar el tipo de delegado:', err)
      p[campo] = anterior
      toast({ titulo: 'Error', mensaje: 'No se pudo guardar si el delegado es televisado o interno.', tipo: 'danger' })
    }
  }

  const elegirSegundoDelegado = () => cambiarPuestoDelegado('delegado_2')
  const volverADelegadoPrincipal = () => cambiarPuestoDelegado('delegado')

  const quitarSegundoDelegado = () => {
    const sel = seleccionArbitro.value
    if (!sel) return
    asignarObservadorDelegado(null, 'delegado_2', sel.partido)
  }

  // "Sin Árbitro" solo para los puestos de árbitro 1 y 2
  const permiteSinArbitro = computed(() =>
    !!seleccionArbitro.value && (seleccionArbitro.value.numero === 1 || seleccionArbitro.value.numero === 2)
  )

  // Árbitro externo (nombre a mano, fuera del padrón): solo árbitro 1 y 2.
  // Observador, delegados y mesa se guardan por id, no admiten texto libre.
  const permiteExterno = permiteSinArbitro

  // Avisos de una persona en un partido (licencia, sanción, otra cancha ese día, etc.). Las reglas de equipos y
  // categoría son solo para árbitros. Si no se pueden calcular se avisa, y la designación sigue
  const obtenerAvisos = async (p, arbitro, funcion) => {
    const res = await api.get({ entity: 'designaciones', action: 'obtenerAvisosArbitro', payload: { idPartido: p.id, idArbitro: arbitro.id, funcion } })
    if (res?.ok && res.payload?.success) return res.payload.avisos || []
    toast({ titulo: 'Atención', mensaje: `No se pudo revisar si ${nombreDe(arbitro)} tiene avisos para este partido.`, tipo: 'warning' })
    return []
  }
  const nombreDe = (arbitro) => capitalizarNombre(`${arbitro.apellido}, ${arbitro.nombre}`)
  const enLista = (avisos) => avisos.map(a => `• ${a}`).join('\n')

  // Se pregunta antes de tocar el partido: si la respuesta es No, queda como estaba
  const confirmarAvisos = async (p, arbitro, funcion) => {
    const avisos = await obtenerAvisos(p, arbitro, funcion)
    if (!avisos.length) return true
    return preguntar({
      titulo: `⚠ Avisos de ${nombreDe(arbitro)}`,
      pregunta: '¿Deseás continuar con esta designación de todos modos?',
      texto: enLista(avisos),
      textoSi: 'Sí, designar',
      textoNo: 'No, dejar como estaba'
    })
  }

  /* ====================================================
     MESA DE CONTROL (planillero / cronometrista)
     Opcional por partido. Se abre un modal con los dos roles.
     Cada asignación reutiliza el selector de árbitros y se
     persiste con la acción editarCronometristaPlanillero.
     Payload: { idPartido, tipo, idArbitro }.
     tipo: 'planillero' | 'cronometrista'.
     ==================================================== */
  const mostrarModalMesa = ref(false)
  const partidoMesa = ref(null)

  const zIndexSelector = computed(() => {
    return mostrarModalMesa.value ? 1060 : 1040
  })

  const abrirModalMesa = (partido) => {
    partidoMesa.value = partido
    mostrarModalMesa.value = true
  }

  const cerrarModalMesa = () => {
    mostrarModalMesa.value = false
    partidoMesa.value = null
  }

  // Abre el selector de árbitros reutilizado, marcando el rol de mesa.
  // No cerramos el modal de mesa: el selector se abre encima.
  const abrirSelectorMesa = (tipo) => {
    if (!partidoMesa.value) return
    seleccionArbitro.value = { partido: partidoMesa.value, numero: tipo } // 'planillero' | 'cronometrista'
    busquedaArbitro.value = ''
    mostrarSelectorArbitro.value = true
  }

  /* ====================================================
     AVISOS ENVIADOS
     El back devuelve a quiénes les avisó un cambio en un partido publicado:
     [{ nombre, motivo: 'nueva' | 'cambio' | 'quitada', conEmail }]
     ==================================================== */
  const MOTIVOS_AVISO = { nueva: 'designado', cambio: 'cambio', quitada: 'quitado' }

  // "Se notificó a 2 personas por email y en el panel: Pérez Juan (designado) y Gómez Ana (quitado, sin email: solo panel)."
  const textoPersonasAvisadas = (personas) => {
    if (!Array.isArray(personas) || !personas.length) return ''
    const partes = personas.map(a => {
      const detalle = [MOTIVOS_AVISO[a.motivo] || a.motivo, a.conEmail ? '' : 'sin email: solo panel'].filter(Boolean).join(', ')
      return `${capitalizarNombre(a.nombre || '')} (${detalle})`
    })
    const cantidad = personas.length === 1 ? '1 persona' : `${personas.length} personas`
    const ultima = partes.pop()
    return `Se notificó a ${cantidad} por email, en el panel y en sus dispositivos con avisos activados: ${partes.length ? partes.join(', ') + ' y ' : ''}${ultima}.`
  }

  const avisarPersonasNotificadas = (personas) => {
    const texto = textoPersonasAvisadas(personas)
    if (texto) toast({ titulo: 'Notificación enviada', mensaje: texto, tipo: 'success' })
  }

  const asignarMesa = async (arbitro, tipo, p) => {
    const campoNombre = tipo === 'planillero' ? 'planillero' : 'cronometrista'
    const campoId = tipo === 'planillero' ? 'id_planillero' : 'id_cronometrista'

    setTimeout(() => cerrarSelectorArbitro(), 0)
    if (arbitro && !await confirmarAvisos(p, arbitro, tipo)) return

    const nombreAnterior = p[campoNombre]
    const idAnterior = p[campoId]

    // Actualización optimista
    if (!arbitro) {
      p[campoNombre] = ''
      p[campoId] = null
    } else {
      p[campoNombre] = capitalizarNombre(`${arbitro.apellido} ${arbitro.nombre}`)
      p[campoId] = arbitro.id
    }

    try {
      const resultado = await api.post({
        entity: 'designaciones',
        action: 'editarCronometristaPlanillero',
        payload: {
          idPartido: p.id,
          tipo,                            // 'planillero' | 'cronometrista'
          idArbitro: arbitro ? arbitro.id : null
        }
      })

      if (!resultado.ok) {
        throw new Error((resultado.payload && resultado.payload.mensaje) ? resultado.payload.mensaje : 'Error del servidor')
      }
      avisarPersonasNotificadas(resultado.payload?.avisados)
    } catch (err) {
      console.error('Error al editar planillero/cronometrista:', err)
      p[campoNombre] = nombreAnterior
      p[campoId] = idAnterior
      toast({ titulo: 'Error', mensaje: 'No se pudo guardar la mesa de control.', tipo: 'danger' })
    }
  }

  /* ====================================================
     OBSERVADOR / DELEGADO TÉCNICO
     Se persiste con la acción editarObservadorDelegado.
     Payload: { id, tipo, id_arbitro }.
     tipo: 'observador' | 'delegado' | 'delegado_2'. id_arbitro null = sin asignar.
     El segundo delegado técnico es opcional (partidos que lo necesiten).
     Actualización optimista con reversión si falla.
     ==================================================== */
  const CAMPOS_OBSERVADOR_DELEGADO = {
    observador: { nombre: 'observador', id: 'id_observador', estado: null },
    delegado: { nombre: 'delegado', id: 'id_delegado', estado: '_estadoDel', televisado: 'delegado_televisado' },
    delegado_2: { nombre: 'delegado_2', id: 'id_delegado_2', estado: '_estadoDel2', televisado: 'delegado_2_televisado' }
  }

  const asignarObservadorDelegado = async (arbitro, tipo, p) => {
    const { nombre: campoNombre, id: campoId, estado: campoEstado, televisado: campoTelevisado } = CAMPOS_OBSERVADOR_DELEGADO[tipo]

    cerrarSelectorArbitro()
    if (arbitro && !await confirmarAvisos(p, arbitro, tipo)) return

    // Guardo valores anteriores por si hay que revertir
    const nombreAnterior = p[campoNombre]
    const idAnterior = p[campoId]
    const estadoDelAnterior = campoEstado ? p[campoEstado] : ''
    const televisadoAnterior = campoTelevisado ? p[campoTelevisado] : 0
    const televisado = !!arbitro && !!Number(televisadoAnterior)

    // Actualización optimista
    if (!arbitro) {
      p[campoNombre] = ''
      p[campoId] = null
    } else {
      p[campoNombre] = capitalizarNombre(`${arbitro.apellido} ${arbitro.nombre}`)
      p[campoId] = arbitro.id
    }

    // Al cambiar el delegado técnico, su etiqueta ('reemplazar' por rechazo del
    // delegado anterior) deja de corresponder: se limpia acá y en el backend.
    if (campoEstado) p[campoEstado] = ''
    if (campoTelevisado) p[campoTelevisado] = televisado ? 1 : 0

    try {
      const resultado = await api.post({
        entity: 'designaciones',
        action: 'editarObservadorDelegado',
        payload: {
          idPartido: p.id,
          tipo,                        // 'observador' | 'delegado' | 'delegado_2'
          idArbitro: arbitro ? arbitro.id : null,
          ...(campoTelevisado ? { televisado } : {})
        }
      })

      if (!resultado.ok) {
        throw new Error((resultado.payload && resultado.payload.mensaje) ? resultado.payload.mensaje : 'Error del servidor')
      }
      avisarPersonasNotificadas(resultado.payload?.avisados)
    } catch (err) {
      console.error('Error al editar observador/delegado:', err)
      // Revertir
      p[campoNombre] = nombreAnterior
      p[campoId] = idAnterior
      if (campoEstado) p[campoEstado] = estadoDelAnterior
      if (campoTelevisado) p[campoTelevisado] = televisadoAnterior
      toast({ titulo: 'Error', mensaje: 'No se pudo guardar el observador/delegado técnico.', tipo: 'danger' })
    }
  }

  /* ====================================================
     ASIGNAR (árbitro 1/2, mesa, observador o delegado)
     ==================================================== */
  const asignarArbitro = async (arbitro) => {
    const sel = seleccionArbitro.value
    if (!sel) return
    const p = sel.partido

    // ---- Mesa de control (planillero / cronometrista) ----
    if (sel.numero === 'planillero' || sel.numero === 'cronometrista') {
      await asignarMesa(arbitro, sel.numero, p)
      return
    }

    // ---- Observador / Delegado técnico (acción propia) ----
    if (sel.numero === 'observador' || sel.numero === 'delegado' || sel.numero === 'delegado_2') {
      await asignarObservadorDelegado(arbitro, sel.numero, p)
      return
    }

    // ---- Árbitro 1 / 2 ----
    const { numero } = sel
    cerrarSelectorArbitro()
    if ((p[`id_arb${numero}`] || null) === (arbitro?.id || null) && (arbitro || !p[`arbitro_${numero}`])) return

    if (!arbitro) {
      ponerArbitro(p, numero)
      return
    }
    if (!await confirmarAvisos(p, arbitro, 'arbitro')) return
    const guardado = await ponerArbitro(p, numero, { nombre: nombreDe(arbitro), id: arbitro.id })
    if (guardado) await ofrecerPareja(p, numero, arbitro)
  }

  // Cambia el árbitro 1 o 2 y guarda. La etiqueta de color se limpia: era del anterior (por ejemplo, 'reemplazar').
  // El estado se recalcula acá para verlo al instante; el backend lo confirma al guardar (guardarPartidos)
  const ponerArbitro = (p, numero, { nombre = '', id = null, externo = false } = {}) => {
    if (estadoDesignacion(p) === 'publicado') p.fue_publicado = true
    Object.assign(p, { [`arbitro_${numero}`]: nombre, [`id_arb${numero}`]: id, [`_ext${numero}`]: externo, [`_estado${numero}`]: '' })
    p.estado = (p.arbitro_1 || p.arbitro_2) ? 'designado' : 'a_designar'
    return marcar(p)
  }

  // Si tiene pareja definida y el otro puesto está vacío, se ofrece designarla también (con sus avisos a la vista)
  const ofrecerPareja = async (p, numero, arbitro) => {
    const otro = numero === 1 ? 2 : 1
    const pareja = arbitros.value.find(a => Number(a.id) === parejas.value[arbitro.id])
    if (!pareja || p[`arbitro_${otro}`]) return
    const avisos = await obtenerAvisos(p, pareja, 'arbitro')
    const acepta = await preguntar({
      titulo: 'Pareja arbitral',
      pregunta: `${nombreDe(arbitro)} tiene pareja definida. ¿Designar también a ${nombreDe(pareja)} en este partido?${avisos.length ? ' Tiene estos avisos:' : ''}`,
      texto: enLista(avisos),
      textoSi: 'Sí, designar a los dos',
      textoNo: `No, solo a ${nombreDe(arbitro)}`
    })
    if (acepta) await ponerArbitro(p, otro, { nombre: nombreDe(pareja), id: pareja.id })
  }

  const asignarSinArbitro = () => {
    const sel = seleccionArbitro.value
    if (!sel || (sel.numero !== 1 && sel.numero !== 2)) return
    cerrarSelectorArbitro()
    ponerArbitro(sel.partido, sel.numero, { nombre: SIN_ARBITRO })
  }

  // Asigna un árbitro que no está en el padrón (ej: viene del interior).
  // Queda como texto libre, sin id_arb, y por eso no le aparece en su panel.
  // Al no tener id no hay contra qué calcular avisos: se guarda directo.
  const asignarArbitroLibre = async (texto) => {
    const sel = seleccionArbitro.value
    if (!sel || (sel.numero !== 1 && sel.numero !== 2)) return
    const nombre = capitalizarNombre(texto)
    if (!nombre) return
    cerrarSelectorArbitro()
    ponerArbitro(sel.partido, sel.numero, { nombre, externo: true })
  }

  /* ====================================================
     MARCA DE ESTADO POR COLOR (etiqueta del árbitro)
     Se persiste con la acción editarEtiquetaArbitro.
     Payload: { id, numero, etiqueta }.
     El backend devuelve etiqueta_arb1 / etiqueta_arb2 al
     cargar las designaciones; acá se mapean a _estado1/_estado2.
     ==================================================== */
  const mostrarSelectorColor = ref(false)
  const seleccionColor = ref(null)

  // numero: 1 | 2 para árbitros, o 'delegado' / 'delegado_2' para los delegados técnicos.
  const abrirSelectorColor = (partido, numero) => {
    seleccionColor.value = { partido, numero }
    mostrarSelectorColor.value = true
  }

  const cerrarSelectorColor = () => {
    mostrarSelectorColor.value = false
    seleccionColor.value = null
  }

  const tituloSelectorColor = computed(() =>
    seleccionColor.value?.numero === 'delegado' || seleccionColor.value?.numero === 'delegado_2'
      ? 'Estado del delegado técnico'
      : 'Estado del árbitro'
  )

  const asignarColor = async (valor) => {
    const sel = seleccionColor.value
    if (!sel) return
    const p = sel.partido
    const numero = sel.numero

    // ---- Delegado técnico (1 o 2) ----
    if (numero === 'delegado' || numero === 'delegado_2') {
      const campoEstado = numero === 'delegado_2' ? '_estadoDel2' : '_estadoDel'
      const valorAnterior = p[campoEstado]

      // Actualización optimista
      p[campoEstado] = valor
      cerrarSelectorColor()

      try {
        const resultado = await api.post({
          entity: 'designaciones',
          action: 'editarEtiquetaDelegado',
          payload: {
            idPartido: p.id,
            numero: numero === 'delegado_2' ? 2 : 1,
            etiqueta: valor
          }
        })

        if (!resultado.ok) {
          throw new Error((resultado.payload && resultado.payload.mensaje) ? resultado.payload.mensaje : 'Error del servidor')
        }
      } catch (err) {
        console.error('Error al editar etiqueta del delegado:', err)
        // Revertir
        p[campoEstado] = valorAnterior
        toast({ titulo: 'Error', mensaje: 'No se pudo guardar la etiqueta del delegado técnico.', tipo: 'danger' })
      }
      return
    }

    // ---- Árbitro 1 / 2 ----
    const valorAnterior = numero === 1 ? p._estado1 : p._estado2

    // Actualización optimista
    if (numero === 1) p._estado1 = valor
    else p._estado2 = valor
    cerrarSelectorColor()

    try {
      const resultado = await api.post({
        entity: 'designaciones',
        action: 'editarEtiquetaArbitro',
        payload: {
          idPartido: p.id,
          numero,
          etiqueta: valor
        }
      })

      if (!resultado.ok) {
        throw new Error((resultado.payload && resultado.payload.mensaje) ? resultado.payload.mensaje : 'Error del servidor')
      }
    } catch (err) {
      console.error('Error al editar etiqueta de árbitro:', err)
      // Revertir
      if (numero === 1) p._estado1 = valorAnterior
      else p._estado2 = valorAnterior
      toast({ titulo: 'Error', mensaje: 'No se pudo guardar la etiqueta del árbitro.', tipo: 'danger' })
    }
  }

  /* ====================================================
     EDITAR PARTIDO (lápiz de cada fila)
     Cancha, fecha, horario, categoría y equipos.
     Disponible para admin, secretaría y designaciones.
     Se persiste con la acción editarPartido.
     ==================================================== */
  const mostrarModalEditar = ref(false)
  const partidoEditar = ref(null)
  const guardandoEdicion = ref(false)
  const categoriasPartido = ref([])
  const cargandoCategorias = ref(false)

  // Categorías con sus equipos: se piden una sola vez, al abrir el primer partido
  const cargarCategoriasPartido = async () => {
    if (categoriasPartido.value.length > 0 || cargandoCategorias.value) return
    cargandoCategorias.value = true
    try {
      const resultado = await api.get({ entity: 'designaciones', action: 'obtenerCategoriasEquiposPartido', payload: {} })
      if (resultado.ok && Array.isArray(resultado.payload)) categoriasPartido.value = resultado.payload
      else toast({ titulo: 'Error', mensaje: 'No se pudieron cargar las categorías.', tipo: 'danger' })
    } catch (err) {
      console.error('Error al cargar categorías:', err)
      toast({ titulo: 'Error', mensaje: 'No se pudieron cargar las categorías.', tipo: 'danger' })
    } finally {
      cargandoCategorias.value = false
    }
  }

  const puedeEditarPartido = computed(() => tienePermiso('partidos'))

  const abrirModalEditar = (p) => {
    if (!puedeEditarPartido.value) return
    partidoEditar.value = p
    mostrarModalEditar.value = true
    cargarCategoriasPartido()
  }

  const cerrarModalEditar = () => {
    mostrarModalEditar.value = false
    partidoEditar.value = null
  }

  const confirmarEdicion = async (datos) => {
    const p = partidoEditar.value
    if (!p) return

    guardandoEdicion.value = true
    try {
      // Si el partido todavía no está en la base (recién cargado del Excel) o tiene
      // árbitros sin guardar, primero se persiste: así se publica con lo último cargado
      if (!p.id || p._dirty) {
        const ok = await ejecutarGuardado()
        if (!ok || !p.id) throw new Error('No se pudo guardar el partido antes de editarlo')
      }

      const resultado = await api.post({
        entity: 'designaciones',
        action: 'editarPartido',
        payload: {
          idPartido: p.id,
          idCampoJuego: datos.idCampoJuego,
          fecha: datos.fecha,
          horario: datos.horario,
          idCategoria: datos.idCategoria,
          local: datos.local,
          visitante: datos.visitante,
          estado: datos.estado
        }
      })

      if (!resultado.ok) {
        toast({ titulo: 'Error', mensaje: resultado.message || 'No se pudo guardar el partido.', tipo: 'danger' })
        return
      }

      const r = resultado.payload
      Object.assign(p, {
        cancha: r.cancha,
        id_campo_juego: r.id_campo_juego,
        cj_domicilio: r.cj_domicilio,
        cj_localidad: r.cj_localidad,
        fecha: String(r.fecha).slice(0, 10),
        horario: String(r.horario).slice(0, 5),
        id_categoria: r.id_categoria,
        categoria_division: r.categoria_division,
        local: r.local,
        visitante: r.visitante,
        estado: r.estado
      })
      // personasAvisadas: a quiénes se les avisó el cambio (mail + panel)
      const textoAvisados = textoPersonasAvisadas(r.personasAvisadas)
      if (datos.estado === 'publicado' && r.estado === 'publicado') {
        toast({ titulo: 'Partido publicado', mensaje: `${r.local} vs ${r.visitante}.${textoAvisados ? ' ' + textoAvisados : ''}`, tipo: 'success' })
      } else if (textoAvisados) {
        toast({ titulo: 'Partido actualizado', mensaje: `${r.local} vs ${r.visitante}. ${textoAvisados}`, tipo: 'success' })
      }
      cerrarModalEditar()
      cargarAvisos()
    } catch (err) {
      console.error('Error al editar partido:', err)
      toast({ titulo: 'Error', mensaje: 'No se pudo guardar el partido.', tipo: 'danger' })
    } finally {
      guardandoEdicion.value = false
    }
  }

  /* ====================================================
     SUSPENDER PARTIDO (antes del inicio)
     ==================================================== */
  const toggleSuspendido = async (p, event) => {
    const nuevoValor = event.target.checked
    const valorAnterior = p.suspendido

    // Actualización optimista
    p.suspendido = nuevoValor

    try {
      const resultado = await api.post({
        entity: 'designaciones',
        action: 'marcarPartidoSuspendido',
        payload: {
          idPartido: p.id,
          suspendido: nuevoValor
        }
      })

      if (!resultado.ok) {
        throw new Error((resultado.payload && resultado.payload.mensaje) ? resultado.payload.mensaje : 'Error del servidor')
      }
    } catch (err) {
      console.error('Error al marcar partido suspendido:', err)
      // Revertir estado y checkbox
      p.suspendido = valorAnterior
      event.target.checked = valorAnterior
      toast({ titulo: 'Error', mensaje: 'No se pudo cambiar el estado del partido.', tipo: 'danger' })
    }
  }

  /* ====================================================
     BORRAR PARTIDO (solo sin árbitros, estado a_designar)
     ==================================================== */
  const confirmarBorrarPartido = async (p) => {
    try {
      const resultado = await api.post({
        entity: 'designaciones',
        action: 'borrarPartido',
        payload: {
          idPartido: p.id
        }
      })

      if (!resultado.ok || resultado.payload !== true) {
        throw new Error((resultado.payload && resultado.payload.mensaje) ? resultado.payload.mensaje : 'Error del servidor')
      }

      designaciones.value = designaciones.value.filter(d => d !== p)
      toast({ titulo: 'Éxito', mensaje: 'Partido borrado correctamente.', tipo: 'success' })
    } catch (err) {
      console.error('Error al borrar partido:', err)
      toast({ titulo: 'Error', mensaje: 'No se pudo borrar el partido.', tipo: 'danger' })
    }
  }

  const borrarPartido = (p) => {
    notificar({
      titulo: '¿Borrar partido?',
      mensaje: `${p.local || '?'} vs ${p.visitante || '?'}\nEsta acción no se puede deshacer.`,
      tipo: 'danger',
      alConfirmar: () => confirmarBorrarPartido(p)
    })
  }

  return {
    // selector de árbitro
    seleccionArbitro, parejas, mostrarSelectorArbitro, busquedaArbitro, tituloSelector, arbitrosFiltrados, permiteSinArbitro, permiteExterno, zIndexSelector, repeticionesSelector,
    abrirSelectorArbitro, cerrarSelectorArbitro, asignarArbitro, asignarSinArbitro, asignarArbitroLibre,
    // segundo delegado técnico (desde el selector del delegado)
    opcionSegundoDelegado, elegirSegundoDelegado, volverADelegadoPrincipal, quitarSegundoDelegado, tipoDelegado, cambiarTipoDelegado,
    // pregunta antes de designar (avisos y pareja arbitral)
    preguntaDesignacion, responderPregunta, cargarParejas,
    // a quiénes se avisó un cambio
    textoPersonasAvisadas,
    // mesa de control
    mostrarModalMesa, partidoMesa, abrirModalMesa, cerrarModalMesa, abrirSelectorMesa,
    // marca de color
    mostrarSelectorColor, tituloSelectorColor, abrirSelectorColor, cerrarSelectorColor, asignarColor,
    // editar partido (cancha, fecha, horario, categoría y equipos)
    puedeEditarPartido, mostrarModalEditar, partidoEditar, guardandoEdicion, categoriasPartido, cargandoCategorias,
    abrirModalEditar, cerrarModalEditar, confirmarEdicion,
    // suspender y borrar
    toggleSuspendido, borrarPartido
  }
}
