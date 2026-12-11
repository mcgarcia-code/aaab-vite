import { ref, computed } from 'vue'

// Zoom sobre un video para ver una jugada de cerca (Revisar evento y reproductor de AAAB TV).
// El marco (overflow: hidden) no se mueve; adentro, la capa con el video (y los dibujos) se agranda y se corre.
// - Computadora: Ctrl + rueda (o pellizcar en el touchpad) acerca hacia el cursor; con zoom, se arrastra para moverse.
// - Celular: pellizcar con dos dedos; con zoom, un dedo mueve la imagen.
// - Doble clic (o el botón 1x) vuelve al tamaño normal.
// El zoom es solo para mirar: no cambia el video ni los clips que se descargan o publican.
export const ZOOM_MAXIMO = 6
const PASO_BOTON = 1.5
// Menos de esto entre que se aprieta y se suelta es un toque, no un arrastre
const UMBRAL_ARRASTRE = 4

// marco: ref al elemento que recorta (el que recibe los eventos)
export function useZoomVideo(marco) {
  const escala = ref(1)
  const x = ref(0)
  const y = ref(0)
  const conZoom = computed(() => escala.value > 1.001)

  // La capa: arranca arriba a la izquierda y se agranda desde ahí
  const estiloCapa = computed(() => ({
    transform: `translate(${x.value}px, ${y.value}px) scale(${escala.value})`,
    transformOrigin: '0 0'
  }))

  // La imagen siempre cubre el marco: no se puede correr más allá de sus bordes
  const acotar = () => {
    const caja = marco.value?.getBoundingClientRect()
    if (!caja) return
    x.value = Math.min(0, Math.max(caja.width - caja.width * escala.value, x.value))
    y.value = Math.min(0, Math.max(caja.height - caja.height * escala.value, y.value))
  }

  // Cambia el zoom dejando quieto el punto (clientX, clientY) de la pantalla
  const zoomEn = (factor, clientX, clientY) => {
    const caja = marco.value?.getBoundingClientRect()
    if (!caja) return
    const nueva = Math.min(ZOOM_MAXIMO, Math.max(1, escala.value * factor))
    const px = clientX - caja.left
    const py = clientY - caja.top
    x.value = px - (px - x.value) * (nueva / escala.value)
    y.value = py - (py - y.value) * (nueva / escala.value)
    escala.value = nueva
    if (nueva === 1) { x.value = 0; y.value = 0 }
    acotar()
  }

  const enElCentro = (factor) => {
    const caja = marco.value?.getBoundingClientRect()
    if (caja) zoomEn(factor, caja.left + caja.width / 2, caja.top + caja.height / 2)
  }
  const acercar = () => enElCentro(PASO_BOTON)
  const alejar = () => enElCentro(1 / PASO_BOTON)
  const restablecer = () => {
    escala.value = 1
    x.value = 0
    y.value = 0
  }

  // Ctrl + rueda (y el pellizco del touchpad, que llega igual). Devuelve true si la usó
  const alGirarRueda = (e) => {
    if (!e.ctrlKey && !e.metaKey) return false
    e.preventDefault()
    zoomEn(Math.exp(-e.deltaY * 0.0015), e.clientX, e.clientY)
    return true
  }

  // ─── Arrastre (mover la imagen con zoom) y pellizco (dos dedos) ───
  const punteros = new Map()
  let arrastre = null
  let pellizco = null
  let huboArrastre = false

  const distancia = (a, b) => Math.hypot(a.x - b.x, a.y - b.y)
  const centro = (a, b) => ({ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 })

  // permitirArrastre: false mientras se dibuja (el dedo o el mouse dibujan, no mueven)
  const alApretar = (e, permitirArrastre = true) => {
    punteros.set(e.pointerId, { x: e.clientX, y: e.clientY })
    huboArrastre = false
    if (punteros.size === 2) {
      const [a, b] = [...punteros.values()]
      pellizco = { distancia: distancia(a, b) }
      arrastre = null
      return
    }
    if (conZoom.value && permitirArrastre && e.button === 0) {
      arrastre = { x: e.clientX, y: e.clientY, origenX: x.value, origenY: y.value }
      marco.value?.setPointerCapture?.(e.pointerId)
    }
  }

  const alMover = (e) => {
    if (!punteros.has(e.pointerId)) return
    punteros.set(e.pointerId, { x: e.clientX, y: e.clientY })
    if (pellizco && punteros.size === 2) {
      const [a, b] = [...punteros.values()]
      const d = distancia(a, b)
      const c = centro(a, b)
      if (pellizco.distancia > 0) zoomEn(d / pellizco.distancia, c.x, c.y)
      pellizco.distancia = d
      huboArrastre = true
      return
    }
    if (!arrastre) return
    const dx = e.clientX - arrastre.x
    const dy = e.clientY - arrastre.y
    if (Math.abs(dx) + Math.abs(dy) >= UMBRAL_ARRASTRE) huboArrastre = true
    x.value = arrastre.origenX + dx
    y.value = arrastre.origenY + dy
    acotar()
  }

  const alSoltar = (e) => {
    punteros.delete(e.pointerId)
    if (punteros.size < 2) pellizco = null
    if (!punteros.size) arrastre = null
  }

  // Para no tomar como clic (play / pausa) el final de un arrastre o de un pellizco
  const fueArrastre = () => huboArrastre

  return {
    escala, conZoom, estiloCapa,
    acercar, alejar, restablecer, alGirarRueda,
    alApretar, alMover, alSoltar, fueArrastre
  }
}
