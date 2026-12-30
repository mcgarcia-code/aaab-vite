import { ref, computed, onMounted, onBeforeUnmount } from 'vue'
import { api } from '@/api/api'
import { ACCIONES, CITAS, EVENTOS, LUGARES, OBJETOS, nombreDe } from '@/utils/carrera/datos'
import {
  HORA, aplicar, avanzar, citaDeAhora, completar, diaDe, efectosDe, elegirSolo, emocionActual, faltarACita, horaDe,
  objetosDe, partidaNueva, porQueNo, proximaCita, sentir, terminar
} from '@/utils/carrera/vida'

// Mi carrera de árbitro: el reloj del juego, lo que hace el personaje y el guardado.
const MINUTOS_POR_SEGUNDO = [0, 2, 6, 15] // según la velocidad elegida (0 = pausa)
const PASO = [0, 95, 170, 300] // lo que camina por segundo
const DURMIENDO = 5 // de noche el reloj va más rápido
const LATIDO = 0.2 // segundos entre un cálculo y otro
const ESCALERA = { abajo: { x: 205, y: 372 }, arriba: { x: 285, y: 206 } }
const SEGUNDOS_GUARDADO = 20
const MAXIMO_COLA = 5

export function useCarrera() {
  const partida = ref(null)
  const cargando = ref(true)
  const errorCarga = ref('')
  const errorGuardado = ref('') // '' | mensaje
  const cambioAfuera = ref(false) // la abrió en otro dispositivo o la reiniciaron desde el panel

  const lugar = ref('casa')
  const pos = ref({ ...LUGARES.casa.entrada })
  const mirando = ref(1) // 1 = derecha, -1 = izquierda
  const actual = ref(null) // { objeto, accion, fase: 'camina' | 'hace', resta, total }
  const cola = ref([]) // [{ objeto, accion }]
  const velocidad = ref(1)
  const pantalla = ref(null) // { tipo, ... } lo que está abierto: con algo abierto, el reloj para
  const flotantes = ref([]) // textos que suben desde la cabeza

  const emocion = computed(() => partida.value ? emocionActual(partida.value) : null)
  const objetos = computed(() => partida.value ? objetosDe(partida.value, lugar.value) : [])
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

  const cargar = async () => {
    cargando.value = true
    errorCarga.value = ''
    const res = await api.get({ entity: 'carrera', action: 'obtenerCarrera', payload: {} })
    cargando.value = false
    if (!res.ok) {
      errorCarga.value = res.message || 'No se pudo cargar la partida.'
      return
    }
    cambioAfuera.value = false
    errorGuardado.value = ''
    revision = res.payload?.revision || 0
    guardado = res.payload?.datos || ''
    partida.value = guardado ? completar(JSON.parse(guardado)) : null
    lugar.value = 'casa'
    pos.value = { ...LUGARES.casa.entrada }
    actual.value = null
    cola.value = []
    pantalla.value = null
  }

  const empezar = (yo) => {
    partida.value = partidaNueva(yo)
    lugar.value = 'casa'
    pos.value = { ...LUGARES.casa.entrada }
    actual.value = null
    cola.value = []
    pantalla.value = { tipo: 'bienvenida' }
    guardar()
  }

  // ── Lo que se ve sobre la cabeza ──
  let idFlotante = 0
  const flotar = (textos) => {
    flotantes.value = textos.slice(0, 4).map(t => ({ id: ++idFlotante, ...t }))
  }
  const flotarEfectos = (ef) => flotar(Object.entries(ef)
    .filter(([, n]) => Math.abs(n) >= 1)
    .map(([clave, n]) => ({ texto: `${n > 0 ? '+' : '−'}${Math.round(Math.abs(n))} ${nombreDe(clave)}`, bien: n > 0 })))

  // ── Acciones ──
  let camino = []
  const caminarA = (destino) => {
    camino = []
    const { y } = pos.value
    if (lugar.value === 'casa' && Math.abs(destino.y - y) > 50) camino.push(...(y > 300 ? [ESCALERA.abajo, ESCALERA.arriba] : [ESCALERA.arriba, ESCALERA.abajo]))
    camino.push(destino)
  }

  const hacer = (objeto, accion) => {
    if (cola.value.length >= MAXIMO_COLA) return
    cola.value.push({ objeto, accion })
  }
  const quitarDeCola = (i) => cola.value.splice(i, 1)
  const cancelar = () => {
    actual.value = null
    camino = []
  }

  const siguiente = () => {
    const item = cola.value.shift()
    if (!item) return
    const objeto = objetos.value.find(o => o.id === item.objeto)
    if (!objeto) return // ya no está (se fue la visita)
    const motivo = porQueNo(partida.value, item.accion)
    if (motivo) {
      flotar([{ texto: motivo, bien: false }])
      return
    }
    const minutos = ACCIONES[item.accion].min
    actual.value = { ...item, fase: 'camina', resta: minutos, total: minutos }
    caminarA({ x: objeto.quien ? objeto.x - 44 : objeto.x, y: objeto.y })
  }

  const llegar = () => {
    const a = actual.value
    if (!a) return
    const objeto = OBJETOS[a.objeto]
    if (objeto?.quien) mirando.value = 1
    const { abre } = ACCIONES[a.accion]
    if (abre === 'despedir') {
      partida.value.visita = null
      actual.value = null
    } else if (abre) {
      actual.value = null
      pantalla.value = { tipo: abre }
    } else {
      a.fase = 'hace'
      a.ef = efectosDe(partida.value, a.accion, objeto?.quien)
    }
  }

  const completarAccion = () => {
    const { accion, objeto, ef } = actual.value
    actual.value = null
    const bien = terminar(partida.value, accion, OBJETOS[objeto]?.quien)
    if (bien) flotarEfectos(ef)
    else flotar([{ texto: ACCIONES[accion].mal.emo[1], bien: false }])
  }

  const dormirseDePie = () => {
    cola.value = []
    camino = []
    actual.value = { objeto: null, accion: 'desmayo', fase: 'hace', resta: ACCIONES.desmayo.min, total: ACCIONES.desmayo.min, ef: ACCIONES.desmayo.ef }
  }

  const viajar = (destino) => {
    if (destino === lugar.value || pantalla.value) return
    cola.value = []
    cancelar()
    avanzar(partida.value, 20)
    flotantes.value = []
    lugar.value = destino
    pos.value = { ...LUGARES[destino].entrada }
    guardar()
  }

  const invitar = (quien) => {
    const e = partida.value
    pantalla.value = null
    if (e.rel[quien] < 10) {
      flotar([{ texto: `${nombreDe(quien)} dijo que no puede`, bien: false }])
      return
    }
    e.visita = { objeto: `${quien}Casa`, hasta: e.min + 3 * HORA }
    if (lugar.value !== 'casa') viajar('casa')
  }

  const decidirEvento = (evento, i) => {
    const [, ef, emo] = evento.opciones[i]
    aplicar(partida.value, ef)
    sentir(partida.value, emo)
    pantalla.value = null
    flotarEfectos(ef)
    guardar()
  }

  const irACita = () => {
    const { cita: c } = pantalla.value
    cancelar()
    lugar.value = c.tipo === 'partido' ? 'cancha' : 'sede'
    pos.value = { ...LUGARES[lugar.value].entrada }
    pantalla.value = { tipo: c.tipo, cita: c }
  }
  const noIrACita = () => {
    faltarACita(partida.value, pantalla.value.cita)
    pantalla.value = null
    guardar()
  }

  // Solo para la prueba: adelanta el reloj hasta el próximo partido o examen
  const adelantar = (tipo) => {
    const e = partida.value
    const lista = CITAS.filter(c => !e.semana.hechas.includes(c.clave))
    const destino = lista.find(c => c.tipo === tipo)
    if (!destino) return
    e.semana.hechas.push(...lista.slice(0, lista.indexOf(destino)).map(c => c.clave))
    e.min = proximaCita(e).min
    e.diaEvento = diaDe(e.min)
    for (const clave of Object.keys(e.nec)) e.nec[clave] = Math.max(60, e.nec[clave])
  }

  // ── Reloj ──
  const corriendo = computed(() => !!partida.value && !pantalla.value && !cambioAfuera.value && velocidad.value > 0)
  let quieto = 0 // segundos sin nada que hacer
  const latido = (segundos) => {
    const e = partida.value
    const a = actual.value
    let minutos = segundos * MINUTOS_POR_SEGUNDO[velocidad.value] * (durmiendo.value ? DURMIENDO : 1)
    if (a?.fase === 'hace') minutos = Math.min(minutos, a.resta)
    avanzar(e, minutos, durmiendo.value)
    if (a?.fase === 'hace') {
      aplicar(e, a.ef, minutos / a.total)
      a.resta -= minutos
      if (a.resta <= 0.01 || (a.accion === 'dormir' && e.nec.energia >= 100)) completarAccion()
    }
    const c = citaDeAhora(e)
    if (c) {
      cola.value = []
      cancelar()
      pantalla.value = { tipo: 'cita', cita: c }
      return
    }
    if (e.nec.energia <= 0 && !durmiendo.value) return dormirseDePie()
    if (e.diaEvento !== diaDe(e.min) && horaDe(e.min) >= 10 && horaDe(e.min) < 21 && !durmiendo.value) {
      e.diaEvento = diaDe(e.min)
      if (Math.random() < 0.75) {
        if (e.eventos.length >= EVENTOS.length) e.eventos = []
        const libres = EVENTOS.map((_, i) => i).filter(i => !e.eventos.includes(i))
        const i = libres[Math.floor(Math.random() * libres.length)]
        e.eventos.push(i)
        pantalla.value = { tipo: 'evento', evento: EVENTOS[i] }
        return
      }
    }
    if (actual.value) quieto = 0
    else if (cola.value.length) siguiente()
    else {
      quieto += segundos
      if (e.solo && quieto > 4) {
        quieto = 0
        const idea = elegirSolo(e, lugar.value)
        if (idea) hacer(idea.objeto, idea.accion)
        else if (lugar.value !== 'casa' && elegirSolo(e, 'casa')) viajar('casa')
      }
    }
  }

  const mover = (segundos) => {
    if (actual.value?.fase !== 'camina') return
    let resto = segundos * PASO[velocidad.value]
    while (resto > 0 && camino.length) {
      const [meta] = camino
      const dx = meta.x - pos.value.x
      const dy = meta.y - pos.value.y
      const falta = Math.hypot(dx, dy)
      if (Math.abs(dx) > 1) mirando.value = dx > 0 ? 1 : -1
      if (falta <= resto) {
        pos.value = { ...meta }
        camino.shift()
        resto -= falta
      } else {
        pos.value = { x: pos.value.x + dx / falta * resto, y: pos.value.y + dy / falta * resto }
        resto = 0
      }
    }
    if (!camino.length) llegar()
  }

  let cuadro = 0
  let antes = 0
  let acumulado = 0
  let sinGuardar = 0
  const paso = (ahora) => {
    const segundos = Math.max(0, Math.min((ahora - antes) / 1000, 0.25)) // si la pestaña estuvo tapada, no se adelanta
    antes = ahora
    if (corriendo.value) {
      mover(segundos)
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
    partida, cargando, errorCarga, errorGuardado, cambioAfuera, cargar, empezar, guardar,
    lugar, pos, mirando, actual, cola, velocidad, pantalla, flotantes, emocion, objetos, cita, durmiendo, corriendo,
    hacer, quitarDeCola, cancelar, viajar, invitar, decidirEvento, irACita, noIrACita, adelantar, flotarEfectos
  }
}
