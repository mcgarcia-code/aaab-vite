import { ref, computed, onMounted, onBeforeUnmount } from 'vue'
import { api } from '@/api/api'
import { aplicarContenido } from '@/utils/carrera/contenido'
import { ACCIONES, EVENTOS, LUGARES, PERSONAS, TRABAJOS, nombreDe } from '@/utils/carrera/datos'
import { alLado, buscarCamino, encima, sePuedePoner } from '@/utils/carrera/iso'
import {
  HORA, aplicar, avanzar, cerrarTemporada, citaDeAhora, completar, designar, diaDe, efectosDe, elegirSolo, emocionActual, escenaDe, estaAbierto,
  calleDe, callesDe, contar, empezarDia, entreno, faltarACita, frenaLaLesion, horaDe, irAReunion, justificar, lugarDe, objetosDe, partidaNueva, porQueNo, proximaCita, puertaDe, revisarSuenio, sentir, sinContestar,
  terminar, trabajaHoy, faltaFamilia, frenaElTribunal, perderPorTribunal, sincronizarPareja, semanaDe, textoDia
} from '@/utils/carrera/vida'

// Mi carrera de árbitro: el reloj del juego, lo que hace el personaje y el guardado.
const MINUTOS_POR_SEGUNDO = [0, 2, 6, 15] // según la velocidad elegida (0 = pausa)
const PASO = [0, 2.6, 4.6, 8] // baldosas que camina por segundo
const DURMIENDO = 5 // durmiendo y trabajando el reloj va más rápido
const LATIDO = 0.2 // segundos entre un cálculo y otro
const SEGUNDOS_GUARDADO = 20
const SEGUNDOS_GLOBO = 2.4
const MAXIMO_COLA = 5
const ANCHO_GLOBO = 20 // letras por renglón
const ESPERA_BARRIO = 120000 // milisegundos entre una consulta y otra de quiénes viven en el barrio
const SIN_PAREJAS = { actual: null, enviada: null, recibidas: [] }
const MINUTOS_PUERTA = 3 // lo que tarda en entrar o salir desde el barrio
// Lo que pasa por las calles: va y viene siempre por el mismo lugar. eje: por dónde avanza; fijo: el carril
const TRANSITO = [
  { id: 'colectivo', modelo: 'colectivo', eje: 'x', fijo: 8.1, sentido: 1, paso: 1.5, largo: 2.4 },
  { id: 'auto', modelo: 'autoRojo', eje: 'x', fijo: 7.1, sentido: -1, paso: 2, largo: 1.5 },
  { id: 'auto2', modelo: 'autoAzul', eje: 'y', fijo: 9.1, sentido: -1, paso: 1.8, largo: 1.5 },
  { id: 'vecina', persona: { piel: '#c98a5e', pelo: '#1d1512', peinado: 'Rodete', camisa: '#ff8a3d' }, eje: 'x', fijo: 6.6, sentido: 1, paso: 0.7, largo: 0.2 },
  { id: 'vecino', persona: { piel: '#f6d2b5', pelo: '#b9b6b2', peinado: 'Corto', camisa: '#7bbf4a', lentes: true }, eje: 'y', fijo: 7.5, sentido: -1, paso: 0.6, largo: 0.2 },
  { id: 'corredora', persona: { piel: '#95603c', pelo: '#5a3520', peinado: 'Rulos', camisa: '#c23b6b' }, eje: 'y', fijo: 10.5, sentido: 1, paso: 1.7, largo: 0.2 }
]

const centro = ([x, y]) => ({ x: x + 0.5, y: y + 0.5 })

export function useCarrera() {
  const partida = ref(null)
  const cargando = ref(true)
  const errorCarga = ref('')
  const errorGuardado = ref('') // '' | mensaje
  const cambioAfuera = ref(false) // la abrió en otro dispositivo o la reiniciaron desde el panel

  const lugar = ref('casa')
  const anfitrion = ref(null) // de quién es la casa, si está de visita
  const pos = ref(centro(LUGARES.casa.entrada))
  const mirando = ref(1) // 1 = derecha, -1 = izquierda
  const actual = ref(null) // { objeto, accion, fase: 'camina' | 'hace', resta, total, ef }
  const cola = ref([]) // [{ objeto, accion }] o [{ accion: 'ir', destino }]
  const velocidad = ref(1)
  const pantalla = ref(null) // { tipo, ... } lo que está abierto: con algo abierto, el reloj para
  const flotantes = ref([]) // textos que suben desde la cabeza
  const globo = ref(null) // { renglones, deOtro } lo que dicen en este momento
  const aviso = ref('') // mensaje corto debajo de la escena
  const moviendo = ref('') // id del mueble que está acomodando

  const transito = ref(TRANSITO.map((t, i) => ({ ...t, x: t.fijo, y: t.fijo, [t.eje]: 2 + i * 2.7 })))

  const emocion = computed(() => partida.value ? emocionActual(partida.value) : null)
  const barrio = ref({ vecinos: [], partidos: 0, calle: 0, parejas: SIN_PAREJAS }) // los demás árbitros que juegan y lo que dirigieron entre todos
  const objetos = computed(() => partida.value ? objetosDe(partida.value, lugar.value, anfitrion.value, barrio.value) : [])
  const cita = computed(() => partida.value ? proximaCita(partida.value) : null)
  const durmiendo = computed(() => actual.value?.fase === 'hace' && ['dormir', 'siesta', 'desmayo'].includes(actual.value.accion))

  // ── Guardado ──
  let revision = 0
  let guardado = '' // lo último que se guardó
  let guardando = false
  let pendiente = false
  const guardar = async () => {
    if (!partida.value?.yo || cambioAfuera.value) return
    if (guardando) {
      pendiente = true
      return
    }
    const datos = JSON.stringify(partida.value)
    if (datos === guardado) return
    guardando = true
    const res = await api.post({ entity: 'carrera', action: 'guardarCarrera', payload: { datos, revision } })
    guardando = false
    if (res.ok) {
      revision = res.payload.revision
      guardado = datos
      errorGuardado.value = ''
    } else if (res.errCode === 409) {
      cambioAfuera.value = true
      return
    } else errorGuardado.value = res.message || 'No se pudo guardar la partida.'
    if (pendiente) {
      pendiente = false
      guardar()
    }
  }

  const volverACasa = () => {
    lugar.value = 'casa'
    anfitrion.value = null
    pos.value = centro(LUGARES.casa.entrada)
    actual.value = null
    cola.value = []
    camino = []
    globo.value = null
    moviendo.value = ''
  }

  const aLaPuerta = (destino, de) => {
    volverACasa()
    lugar.value = 'barrio'
    pos.value = centro(puertaDe(destino, de))
  }

  const irACalle = (calle) => {
    volverACasa()
    lugar.value = 'barrio'
    barrio.value = { ...barrio.value, calle }
    pos.value = centro([17, 6]) // la esquina donde empieza
  }

  // Si no llega, se juega igual con el barrio sin vecinos
  let barrioPedido = 0
  let novedadPareja = ''
  let saludosNuevos = [] // se muestran cuando no hay otra cosa abierta
  const cargarBarrio = async () => {
    barrioPedido = Date.now()
    const res = await api.get({ entity: 'carrera', action: 'obtenerBarrioCarrera', payload: {} })
    if (!res.ok) return
    const { vecinos, partidos, saludos, parejas = SIN_PAREJAS } = res.payload
    barrio.value = { vecinos, partidos, parejas, calle: Math.min(barrio.value.calle, callesDe({ vecinos }) - 1) }
    saludosNuevos = saludos
    if (!partida.value) return
    novedadPareja = sincronizarPareja(partida.value, parejas.actual, vecinos) || novedadPareja
    if (parejas.recibidas.length) avisar('Alguien del barrio te pidió ser su pareja arbitral. Está en el celular.')
  }

  const cargar = async () => {
    cargando.value = true
    errorCarga.value = ''
    const [res, textos] = await Promise.all([
      api.get({ entity: 'carrera', action: 'obtenerCarrera', payload: {} }),
      api.get({ entity: 'carrera', action: 'obtenerContenidoCarrera', payload: {} })
    ])
    if (textos.ok) aplicarContenido(textos.payload) // si falla, se juega con lo original
    cargando.value = false
    if (!res.ok) {
      errorCarga.value = res.message || 'No se pudo cargar la partida.'
      return
    }
    cambioAfuera.value = false
    errorGuardado.value = ''
    revision = res.payload?.revision || 0
    guardado = res.payload?.datos || ''
    const leida = guardado ? JSON.parse(guardado) : null
    partida.value = leida ? completar(leida) : null
    aLaPuerta('casa')
    if (leida && leida.version !== partida.value.version) partida.value.diaTrabajo = 0 // vuelve a empezar: también tiene libre el primer lunes
    pantalla.value = !leida ? null : leida.version !== partida.value.version ? { tipo: 'bienvenida' } : partida.value.suenio && !faltaFamilia(partida.value) ? null : { tipo: 'personalidad' }
    cargarBarrio()
  }

  const empezar = ({ yo, trabajo, rasgos, suenio, familia }) => {
    partida.value = { ...partidaNueva(yo), trabajo, rasgos, suenio, familia: { ...familia, vinculo: 50 }, diaTrabajo: 0 } // el primer lunes lo tiene libre, para conocer el barrio
    aLaPuerta('casa')
    pantalla.value = { tipo: 'bienvenida' }
    guardar()
  }

  // ── Lo que se ve sobre la cabeza ──
  let idFlotante = 0
  const flotar = (textos) => {
    flotantes.value = textos.slice(0, 4).map(t => ({ id: ++idFlotante, ...t }))
  }
  const flotarEfectos = (ef) => flotar(Object.entries(ef)
    .filter(([clave, n]) => Math.abs(n) >= 1 && !['todos', 'pareja'].includes(clave))
    .sort(([a], [b]) => (b === 'monedas') - (a === 'monedas'))
    .map(([clave, n]) => ({ texto: `${n > 0 ? '+' : '−'}${Math.round(Math.abs(n))} ${nombreDe(clave)}`, bien: n > 0 })))
  const avisar = (texto) => {
    aviso.value = texto
    relojAviso = 6
  }
  let relojAviso = 0

  const enRenglones = (texto) => texto.split(' ').reduce((lista, palabra) => {
    const ultimo = lista[lista.length - 1]
    if (ultimo && `${ultimo} ${palabra}`.length <= ANCHO_GLOBO) lista[lista.length - 1] = `${ultimo} ${palabra}`
    else lista.push(palabra)
    return lista
  }, [])
  // Las frases van alternando entre el personaje y con quien habla
  let relojGlobo = 0
  let turno = 0
  const hablar = (segundos) => {
    const a = actual.value
    const frases = a?.accion === 'trabajar' ? TRABAJOS[partida.value.trabajo].frases : ACCIONES[a?.accion]?.dice
    if (a?.fase !== 'hace' || !frases) {
      globo.value = null
      turno = 0
      relojGlobo = 0
      return
    }
    relojGlobo -= segundos
    if (relojGlobo > 0) return
    relojGlobo = SEGUNDOS_GLOBO
    const otro = objetos.value.find(o => o.id === a.objeto)
    const quien = otro?.quien || otro?.persona
    globo.value = { renglones: enRenglones(frases[turno % frases.length]), de: quien && turno % 2 ? a.objeto : '' }
    turno++
  }

  // ── Acciones ──
  let camino = []
  const escena = () => escenaDe(partida.value, lugar.value, anfitrion.value, barrio.value)
  const trazar = (llega) => buscarCamino(escena(), [pos.value.x, pos.value.y], llega)?.map(centro) || null

  const hacer = (objeto, accion) => {
    if (cola.value.length < MAXIMO_COLA) cola.value.push({ objeto, accion })
  }
  const caminar = (destino) => {
    cola.value = cola.value.filter(c => c.accion !== 'ir')
    if (actual.value?.accion === 'ir') actual.value = null
    cola.value.push({ accion: 'ir', destino })
  }
  const quitarDeCola = (i) => cola.value.splice(i, 1)
  const cancelar = () => {
    const estabaTrabajando = actual.value?.accion === 'trabajar'
    actual.value = null
    camino = []
    globo.value = null
    if (estabaTrabajando) {
      avisar('Se fue antes del trabajo: cobra solo lo que hizo.')
      volverACasa()
    }
  }

  const siguiente = () => {
    const item = cola.value.shift()
    if (!item) return
    if (item.accion === 'ir') {
      const pasos = trazar(b => b[0] === item.destino[0] && b[1] === item.destino[1])
      if (!pasos?.length) return
      camino = pasos
      actual.value = { ...item, objeto: null, fase: 'camina', resta: 1, total: 1 }
      return
    }
    const objeto = objetos.value.find(o => o.id === item.objeto)
    if (!objeto) return // ya no está (se fue la visita)
    const motivo = porQueNo(partida.value, item.accion, objeto.quien)
    if (motivo) return avisar(`${ACCIONES[item.accion].nombre}: ${motivo.charAt(0).toLowerCase()}${motivo.slice(1)}.`)
    const pasos = objeto.puerta
      ? trazar(b => b[0] === objeto.x + objeto.puerta[0] && b[1] === objeto.y + objeto.puerta[1])
      : trazar(objeto.plano ? encima(objeto) : alLado(objeto, escena().tabiques))
    if (!pasos) return avisar(`No puede llegar: ${objeto.nombre.toLowerCase()}.`)
    camino = pasos
    const minutos = ACCIONES[item.accion].min
    actual.value = { ...item, fase: 'camina', resta: minutos, total: minutos }
  }

  const llegar = () => {
    const a = actual.value
    if (!a) return
    if (a.accion === 'ir') {
      actual.value = null
      return
    }
    const objeto = objetos.value.find(o => o.id === a.objeto)
    if (!objeto) {
      actual.value = null
      return
    }
    // Mira hacia lo que va a usar
    const dx = (objeto.x + objeto.w / 2 - objeto.y - objeto.d / 2) - (pos.value.x - pos.value.y)
    if (Math.abs(dx) > 0.1) mirando.value = dx > 0 ? 1 : -1
    const { abre } = ACCIONES[a.accion]
    if (abre === 'entrar') {
      actual.value = null
      viajar(objeto.va, objeto.de)
    } else if (abre === 'despedir') {
      partida.value.visita = null
      actual.value = null
    } else if (abre) {
      actual.value = null
      pantalla.value = { tipo: abre }
    } else {
      a.fase = 'hace'
      a.ef = efectosDe(partida.value, a.accion, objeto.quien)
    }
  }

  const completarAccion = () => {
    const { accion, objeto, ef } = actual.value
    actual.value = null
    globo.value = null
    const quien = objetos.value.find(o => o.id === objeto)?.quien
    const bien = terminar(partida.value, accion, quien)
    const cumplidos = contar(partida.value, accion, quien)
    const seLesiono = entreno(partida.value, accion)
    if (bien) flotarEfectos(ef)
    else avisar(`${ACCIONES[accion].mal.emo[1]}.`)
    if (quien && PERSONAS[quien].gusta === accion) avisar(`¡A ${PERSONAS[quien].nombre} le encanta ese tema!`)
    if (quien && PERSONAS[quien].cansa === accion) avisar(`A ${PERSONAS[quien].nombre} ese tema le cansa.`)
    if (cumplidos.length) avisar(`${cumplidos.join('. ')}.`)
    if (seLesiono) {
      cola.value = []
      avisar(`${partida.value.lesion.texto}: entrenó mucho sin descansar. Son tres días sin correr ni dirigir.`)
      guardar()
    }
    if (accion === 'trabajar') {
      avisar(`Terminó el turno y cobró ${TRABAJOS[partida.value.trabajo].paga} monedas.`)
      volverACasa()
      flotarEfectos(ef)
      guardar()
    }
  }

  const dormirseDePie = () => {
    cola.value = []
    camino = []
    actual.value = { objeto: null, accion: 'desmayo', fase: 'hace', resta: ACCIONES.desmayo.min, total: ACCIONES.desmayo.min, ef: ACCIONES.desmayo.ef }
  }

  const irAlTrabajo = () => {
    const e = partida.value
    e.diaTrabajo = diaDe(e.min)
    const trabajo = TRABAJOS[e.trabajo]
    if (e.nec.energia < 12) {
      sentir(e, ['verguenza', 'Faltó al trabajo por cansancio', 10, 2])
      avisar('No le dio el cuerpo para ir a trabajar.')
      return
    }
    volverACasa()
    lugar.value = 'trabajo'
    pos.value = { x: 3.5, y: 2.5 }
    mirando.value = -1
    const minutos = (trabajo.sale - horaDe(e.min)) * HORA
    const parte = minutos / ((trabajo.sale - trabajo.entra) * HORA)
    const ef = Object.fromEntries(Object.entries(efectosDe(e, 'trabajar')).map(([k, n]) => [k, n * parte]))
    actual.value = { objeto: 'puesto', accion: 'trabajar', fase: 'hace', resta: minutos, total: minutos, ef }
    avisar(`Se fue a trabajar: ${trabajo.nombre.toLowerCase()} hasta las ${trabajo.sale}.`)
  }

  const viajar = (destino, quien = null) => {
    const de = lugar.value
    const deQuien = anfitrion.value
    if (destino === de && quien === deQuien) return
    if (!estaAbierto(partida.value, destino)) {
      const [desde, hasta] = LUGARES[destino].horas
      avisar(`${quien ? `${PERSONAS[quien].nombre} no recibe a esta hora` : `${LUGARES[destino].nombre} está cerrada`}: es de ${desde} a ${hasta} h.`)
      return
    }
    volverACasa()
    avanzar(partida.value, [de, destino].includes('barrio') ? MINUTOS_PUERTA : 20)
    flotantes.value = []
    aviso.value = ''
    lugar.value = destino
    anfitrion.value = quien
    if (destino === 'vecino') barrio.value = { ...barrio.value, calle: calleDe(barrio.value, quien) } // al salir, aparece en su calle
    if (destino === 'barrio' && Date.now() - barrioPedido > ESPERA_BARRIO) cargarBarrio()
    pos.value = centro(destino === 'barrio' ? puertaDe(de, deQuien, barrio.value) : LUGARES[destino].entrada)
    guardar()
  }

  const invitar = (quien) => {
    const e = partida.value
    pantalla.value = null
    if (lugar.value === 'trabajo') return avisar('Ahora está trabajando.')
    if (e.rel[quien] < 15) return avisar(`${PERSONAS[quien].nombre} dijo que hoy no puede. Primero hace falta conocerse más.`)
    if (lugar.value !== 'casa') viajar('casa')
    e.visita = { quien, hasta: e.min + 4 * HORA }
    avisar(`Llegó ${PERSONAS[quien].nombre}.`)
  }

  // ── Acomodar la casa ──
  const ponerMueble = (destino) => {
    const mueble = objetos.value.find(o => o.id === moviendo.value)
    if (!mueble) return
    if (!sePuedePoner(escena(), { ...mueble, x: destino[0], y: destino[1] }, LUGARES.casa.entrada)) return avisar('Ahí no entra o tapa el paso.')
    if (encima({ ...mueble, x: destino[0], y: destino[1] })([Math.floor(pos.value.x), Math.floor(pos.value.y)]) && !mueble.plano) pos.value = centro(LUGARES.casa.entrada)
    partida.value.puestos[moviendo.value] = destino
    moviendo.value = ''
    guardar()
  }
  const empezarAMover = (id) => {
    cancelar()
    cola.value = []
    moviendo.value = id
  }

  const decidirEvento = (evento, i) => {
    const [, ef, emo] = evento.opciones[i]
    aplicar(partida.value, ef)
    sentir(partida.value, emo)
    pantalla.value = null
    flotarEfectos(ef)
    guardar()
  }

  // ── Citas ──
  const irACita = () => {
    const { cita: c } = pantalla.value
    volverACasa()
    if (c.tipo === 'reunion') {
      irAReunion(partida.value, c)
      lugar.value = 'sede'
      pos.value = centro(LUGARES.sede.entrada)
      pantalla.value = { tipo: 'resultado', titulo: 'Reunión de árbitros', lineas: ['Se vieron jugadas, hubo discusión por un pasivo y al final aparecieron las facturas.', 'Suma para la nota de reuniones y mejora todos los vínculos.'] }
      guardar()
      return
    }
    lugar.value = { partido: 'cancha', fisico: 'parque', teorico: 'sede' }[c.tipo] || 'casa'
    pos.value = centro(LUGARES[lugar.value].entrada)
    pantalla.value = { tipo: c.tipo, cita: c }
  }
  const noIrACita = () => {
    faltarACita(partida.value, pantalla.value.cita)
    pantalla.value = null
    guardar()
  }
  const atenderCita = (c) => {
    if (c.tipo === 'designacion') {
      designar(partida.value, c)
      pantalla.value = { tipo: 'designacion' }
    } else if (c.tipo === 'balance') {
      pantalla.value = { tipo: 'balance', balance: cerrarTemporada(partida.value) }
    } else if (frenaElTribunal(partida.value, c)) {
      perderPorTribunal(partida.value, c)
      pantalla.value = { tipo: 'resultado', titulo: c.nombre, lineas: ['Tiene una suspensión del Tribunal de Ética: esta vez no puede dirigir.', `Vuelve el ${textoDia(partida.value.suspension.hasta).toLowerCase()}, semana ${semanaDe(partida.value.suspension.hasta)}.`] }
    } else if (frenaLaLesion(partida.value, c)) {
      justificar(partida.value, c)
      pantalla.value = { tipo: 'resultado', titulo: c.nombre, lineas: [`${partida.value.lesion.texto} y todavía se está recuperando: avisó que no puede.`, 'Con lesión no cuenta como falta.'] }
    } else {
      cola.value = []
      cancelar()
      pantalla.value = { tipo: 'cita', cita: c }
    }
    guardar()
  }

  // Solo para la prueba: adelanta el reloj hasta lo próximo de la agenda
  const adelantar = () => {
    const e = partida.value
    if (!cita.value) return
    volverACasa()
    e.min = Math.max(e.min, cita.value.min)
    e.diaEvento = e.diaTrabajo = diaDe(e.min)
    for (const clave of Object.keys(e.nec)) e.nec[clave] = Math.max(60, e.nec[clave])
  }

  // ── Reloj ──
  const corriendo = computed(() => !!partida.value && !pantalla.value && !cambioAfuera.value && !moviendo.value && velocidad.value > 0)
  let quieto = 0 // segundos sin nada que hacer
  const latido = (segundos) => {
    const e = partida.value
    const a = actual.value
    const rapido = durmiendo.value || a?.accion === 'trabajar'
    let minutos = segundos * MINUTOS_POR_SEGUNDO[velocidad.value] * (rapido ? DURMIENDO : 1)
    if (a?.fase === 'hace') minutos = Math.min(minutos, a.resta)
    avanzar(e, minutos, durmiendo.value)
    if (a?.fase === 'hace') {
      aplicar(e, a.ef, minutos / a.total)
      a.resta -= minutos
      if (a.resta <= 0.01 || (a.accion === 'dormir' && e.nec.energia >= 100)) completarAccion()
    }
    if (e.diaVida !== diaDe(e.min)) {
      empezarDia(e)
      const ultimo = e.mensajes[e.mensajes.length - 1]
      if (sinContestar(e)) avisar(`${PERSONAS[ultimo.quien].nombre} te escribió al celular.`)
    }
    if (novedadPareja) {
      pantalla.value = { tipo: 'resultado', titulo: 'Pareja arbitral', lineas: [novedadPareja] }
      novedadPareja = ''
      guardar()
      return
    }
    if (saludosNuevos.length) {
      pantalla.value = { tipo: 'saludos', saludos: saludosNuevos }
      saludosNuevos = []
      return
    }
    const hito = revisarSuenio(e)
    if (hito) {
      pantalla.value = { tipo: 'resultado', titulo: 'Un paso más hacia su sueño', lineas: [`${hito.texto}: cumplido.`, `Ganó ${hito.premio} monedas.`] }
      guardar()
      return
    }
    const c = citaDeAhora(e)
    if (c) return atenderCita(c)
    if (e.nec.energia <= 0 && !durmiendo.value) return dormirseDePie()
    const h = horaDe(e.min)
    const trabajo = TRABAJOS[e.trabajo]
    if (trabajaHoy(e) && e.diaTrabajo !== diaDe(e.min) && h >= trabajo.entra && h < trabajo.sale) return irAlTrabajo()
    if (e.diaEvento !== diaDe(e.min) && h >= 16 && h < 22 && !durmiendo.value) {
      e.diaEvento = diaDe(e.min)
      if (Math.random() < 0.6) {
        const posibles = EVENTOS.map((_, i) => i).filter(i => !(EVENTOS[i].arbitra && e.suspension)).filter(i => !EVENTOS[i].para || EVENTOS[i].para.includes(e.familia.con))
        if (posibles.every(i => e.eventos.includes(i))) e.eventos = []
        const libres = posibles.filter(i => !e.eventos.includes(i))
        const i = libres[Math.floor(Math.random() * libres.length)]
        e.eventos.push(i)
        pantalla.value = { tipo: 'evento', evento: EVENTOS[i] }
        return
      }
    }
    if (e.sorpresa && lugar.value === 'casa' && !durmiendo.value && !e.visita && h >= e.sorpresa.hora && h < e.sorpresa.hora + 3) {
      const { quien } = e.sorpresa
      e.sorpresa = null
      e.visita = { quien, hasta: e.min + 3 * HORA }
      sentir(e, ['alegria', `${PERSONAS[quien].nombre} cayó de sorpresa`, 5, 3])
      avisar(`¡Sorpresa! ${PERSONAS[quien].nombre} pasó a visitarte.`)
    }
    if (!estaAbierto(e, lugar.value)) {
      avisar('Se hizo tarde y volvió a su casa.')
      return volverACasa()
    }
    if (actual.value) quieto = 0
    else if (cola.value.length) siguiente()
    else {
      quieto += segundos
      if (e.solo && quieto > 4) {
        quieto = 0
        const idea = elegirSolo(e, objetos.value)
        if (idea) hacer(idea.objeto, idea.accion)
        else if (lugar.value !== 'casa' && elegirSolo(e, objetosDe(e, 'casa'))) {
          if (lugar.value === 'barrio') hacer('miCasa', 'entrar')
          else viajar('casa')
        }
      }
    }
  }

  // Autos y vecinos. Cada auto frena si adelante tiene al personaje o a otro que ya venía
  const circular = (segundos) => {
    const medidas = lugarDe('barrio', barrio.value)
    const obstaculos = [{ x: pos.value.x, y: pos.value.y }]
    transito.value = transito.value.map(t => {
      const otro = t.eje === 'x' ? 'y' : 'x'
      const fin = medidas[t.eje === 'x' ? 'ancho' : 'largo'] - t.largo
      const adelante = t.sentido > 0 ? t[t.eje] + t.largo : t[t.eje]
      const frena = t.modelo && obstaculos.some(o => {
        const falta = (o[t.eje] - adelante) * t.sentido
        return falta > -0.3 && falta < 1.1 && Math.abs(o[otro] - t.fijo - 0.4) < 0.75
      })
      let avance = t[t.eje] + (frena ? 0 : segundos * t.paso * t.sentido * Math.min(2, velocidad.value))
      if (avance > fin) avance = 0
      if (avance < 0) avance = fin
      const nuevo = { ...t, [t.eje]: avance, [otro]: t.fijo, frena, visible: Math.min(1, (fin - avance) * 2, avance * 2) }
      if (t.modelo) for (let i = 0; i <= t.largo; i += 0.5) obstaculos.push({ [t.eje]: avance + i, [otro]: t.fijo + 0.4 })
      return nuevo
    })
  }

  const mover = (segundos) => {
    const a = actual.value
    // Mientras corre en la pista da vueltas
    if (a?.fase === 'hace' && ACCIONES[a.accion].pose === 'ruta' && !camino.length) camino = LUGARES.parque.ruta.map(centro)
    if (a?.fase !== 'camina' && !(a?.fase === 'hace' && camino.length)) return
    let resto = segundos * PASO[velocidad.value] * (a.fase === 'hace' || lugar.value === 'barrio' ? 1.5 : 1)
    while (resto > 0 && camino.length) {
      const [meta] = camino
      const dx = meta.x - pos.value.x
      const dy = meta.y - pos.value.y
      const falta = Math.hypot(dx, dy)
      if (Math.abs(dx - dy) > 0.05) mirando.value = dx - dy > 0 ? 1 : -1
      if (falta <= resto) {
        pos.value = { ...meta }
        camino.shift()
        resto -= falta
      } else {
        pos.value = { x: pos.value.x + dx / falta * resto, y: pos.value.y + dy / falta * resto }
        resto = 0
      }
    }
    if (!camino.length && a.fase === 'camina') llegar()
  }

  const quieta = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  let cuadro = 0
  let antes = 0
  let acumulado = 0
  let sinGuardar = 0
  const paso = (ahora) => {
    const segundos = Math.max(0, Math.min((ahora - antes) / 1000, 0.25)) // si la pestaña estuvo tapada, no se adelanta
    antes = ahora
    if (relojAviso > 0) {
      relojAviso -= segundos
      if (relojAviso <= 0) aviso.value = ''
    }
    if (corriendo.value) {
      mover(segundos)
      if (lugar.value === 'barrio' && !quieta) circular(segundos)
      hablar(segundos)
      acumulado += segundos
      if (acumulado >= LATIDO && corriendo.value) {
        latido(acumulado)
        acumulado = 0
      }
      sinGuardar += segundos
      if (sinGuardar >= SEGUNDOS_GUARDADO) {
        sinGuardar = 0
        guardar()
      }
    }
    cuadro = requestAnimationFrame(paso)
  }

  const alTaparse = () => { if (document.visibilityState === 'hidden') guardar() }
  onMounted(() => {
    cargar()
    antes = performance.now()
    cuadro = requestAnimationFrame(paso)
    document.addEventListener('visibilitychange', alTaparse)
  })
  onBeforeUnmount(() => {
    cancelAnimationFrame(cuadro)
    document.removeEventListener('visibilitychange', alTaparse)
    guardar()
  })

  return {
    partida, cargando, errorCarga, errorGuardado, cambioAfuera, cargar, cargarBarrio, empezar, guardar,
    lugar, anfitrion, pos, mirando, actual, cola, velocidad, pantalla, flotantes, globo, aviso, moviendo, transito, barrio, emocion, objetos, cita, corriendo,
    hacer, caminar, quitarDeCola, cancelar, viajar, irACalle, invitar, empezarAMover, ponerMueble, decidirEvento, irACita, noIrACita, volverACasa, adelantar, avisar, flotarEfectos
  }
}
