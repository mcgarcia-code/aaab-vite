<template>
  <!-- Antes de salir a la cancha -->
  <div v-if="fase === 'previa'">
    <p>{{ practica ? 'Tres jugadas para practicar, sin puntos.' : `${JUGADAS_POR_PARTIDO} jugadas con Luz.` }} Silbá apenas haya falta; si la jugada es limpia, dejala seguir.</p>
    <ul class="list-unstyled d-grid gap-2">
      <li v-for="[bien, texto] in previa.motivos" :key="texto" class="d-flex gap-2"><i class="bi" :class="bien ? 'bi-check-circle-fill text-success' : 'bi-exclamation-circle-fill text-warning'" aria-hidden="true"></i>{{ texto }}</li>
    </ul>
    <button type="button" class="btn btn-danger rounded-pill fw-bold px-4" @click="empezar">Salir a la cancha</button>
  </div>

  <div v-else-if="fase === 'final'">
    <p class="fs-5 fw-bold mb-1">{{ bien }} de {{ jugadas.length }} jugadas bien</p>
    <p>{{ practica ? 'La práctica no suma ni resta.' : `Sumó ${puntos} puntos en el partido.` }}</p>
    <button type="button" class="btn btn-danger rounded-pill fw-bold px-4" @click="emit('fin', { bien, puntos })">Seguir</button>
  </div>

  <div v-else>
    <div class="d-flex justify-content-between fw-bold mb-2"><span>Jugada {{ indice + 1 }} de {{ jugadas.length }}</span><span>{{ puntos }} puntos</span></div>
    <div class="cancha">
      <canvas ref="lienzo" role="img" aria-label="Jugada animada, vista desde arriba"></canvas>
      <div v-if="veredicto" class="cartel" role="status"><strong>{{ veredicto.puntaje }}</strong><p class="fs-4 fw-bold lh-sm mb-1">{{ veredicto.titulo }}</p><p class="mb-0">{{ veredicto.texto }}</p></div>
    </div>
    <div class="mando">
      <button v-if="!veredicto" type="button" class="silbar" @pointerdown.prevent="silbar" @keydown.enter.prevent="silbar" @keydown.space.prevent="silbar">Silbar</button>
      <button v-else ref="botonSeguir" type="button" class="btn btn-danger rounded-pill fw-bold px-4" @click="seguir">{{ indice + 1 < jugadas.length ? 'Siguiente jugada' : 'Terminar' }}</button>
      <p v-if="previa.ayuda && !veredicto" class="mb-0">{{ jugadas[indice].tipo === 'pique' ? 'Mirá la pelota' : 'Mirá los pies' }}</p>
    </div>
  </div>
</template>

<script setup>
import { ref, nextTick, onBeforeUnmount } from 'vue'
import { JUGADAS, crearJugada, limitar, piques, uno } from '@/utils/carrera/jugadas'
import { crearPintor } from '@/utils/carrera/pintorCancha'
import { pitar, prepararSonido, sonarPique } from '@/utils/carrera/sonidos'
import { JUGADAS_POR_PARTIDO } from '@/utils/carrera/vida'

const props = defineProps({
  previa: { type: Object, required: true }, // de preparacion(): { velocidad, ayuda, salva, motivos }
  practica: { type: Boolean, default: false }
})
const emit = defineEmits(['jugada', 'fin'])

const mezclar = (lista) => lista.map(x => [Math.random(), x]).sort((a, b) => a[0] - b[0]).map(x => x[1])
const armar = () => {
  const [a, b, c, d] = mezclar(Object.keys(JUGADAS))
  const lista = props.practica
    ? [[a, true], [b, true], [c, false]]
    : [[a, true], [b, true], [c, true], [d, Math.random() < 0.5], [a, false], [uno([b, c, d]), false]]
  return mezclar(lista).map(([tipo, mal]) => crearJugada(tipo, mal))
}

const fase = ref('previa') // previa | juega | final
const jugadas = ref([])
const indice = ref(0)
const puntos = ref(0)
const bien = ref(0)
const veredicto = ref(null) // { puntaje, titulo, texto }
const lienzo = ref(null)
const botonSeguir = ref(null)

let pintor = null
let observador = null
let jugada = null
let t = 0
let antes = 0
let marca = false
let salvada = false
let cuadro = 0

const empezar = async () => {
  prepararSonido()
  jugadas.value = armar()
  fase.value = 'juega'
  await nextTick()
  pintor = crearPintor(lienzo.value)
  observador = new ResizeObserver(() => pintor.medir())
  observador.observe(lienzo.value)
  pintor.medir()
  mostrar()
}
const mostrar = () => {
  jugada = jugadas.value[indice.value]
  t = 0
  marca = false
  veredicto.value = null
  antes = performance.now()
  cancelAnimationFrame(cuadro)
  cuadro = requestAnimationFrame(paso)
}
const paso = (ahora) => {
  const segundos = Math.max(0, Math.min((ahora - antes) / 1000, 0.1))
  antes = ahora
  if (!veredicto.value) {
    const previo = t
    t += segundos * props.previa.velocidad
    if (piques(jugada).some(p => p > previo && p <= t)) sonarPique()
    if (t >= jugada.fin) {
      t = jugada.fin
      cerrar(false)
    }
  }
  pintor.dibujar(jugada, t, marca, !!veredicto.value)
  cuadro = requestAnimationFrame(paso)
}

const silbar = () => {
  if (veredicto.value) return
  t += Math.min((performance.now() - antes) / 1000, 0.1) * props.previa.velocidad
  pitar()
  cerrar(true)
}
// Cómo salió la jugada: silbar tarde vale menos, y dejar seguir una limpia vale siempre 100
const cerrar = async (silbo) => {
  const ms = jugada.mal ? Math.round((t - jugada.tf) / props.previa.velocidad * 1000) : 0
  const antesDeTiempo = silbo && jugada.mal && ms < 0
  let acerto = jugada.mal ? silbo && !antesDeTiempo : !silbo
  let suma = !acerto ? 0 : jugada.mal ? 100 + Math.round(100 * limitar(1 - (ms - 200) / 1000, 0, 1)) : 100
  let titulo = jugada.tit
  if (!acerto) titulo = antesDeTiempo ? 'Silbaste antes de la falta' : silbo ? 'No había falta' : `Se te pasó: ${jugada.tit.toLowerCase()}`
  emit('jugada', { tipo: jugada.tipo, bien: acerto })
  let puntaje = acerto ? `+${suma}${jugada.mal ? ` · ${ms} milésimas` : ''}` : '0 puntos'
  if (!acerto && props.previa.salva && !salvada && !props.practica) {
    salvada = true
    acerto = true
    suma = 60
    puntaje = '+60 · Luz la vio y te salvó'
  }
  puntos.value += suma
  if (acerto) bien.value++
  marca = !antesDeTiempo
  veredicto.value = { puntaje, titulo, texto: antesDeTiempo ? 'En ese momento todavía era limpia.' : jugada.txt }
  // El botón aparece donde estaba el silbato: se espera un poco para que un doble toque no lo pase de largo
  listo = false
  setTimeout(() => { listo = true }, 450)
  await nextTick()
  botonSeguir.value?.focus({ preventScroll: true })
}
let listo = false
const seguir = () => {
  if (!listo) return
  if (indice.value + 1 < jugadas.value.length) {
    indice.value++
    mostrar()
  } else {
    cancelAnimationFrame(cuadro)
    observador.disconnect()
    fase.value = 'final'
  }
}
onBeforeUnmount(() => {
  cancelAnimationFrame(cuadro)
  observador?.disconnect()
})
</script>

<style scoped>
.cancha { position: relative; height: min(88vw, 48vh); min-height: 240px; border-radius: 14px; overflow: hidden; background: #123f7a; }
canvas { display: block; width: 100%; height: 100%; }
.cartel { position: absolute; inset: auto 0 0; padding: 12px 14px; background: #0c2c57f2; color: #fff; }
.cartel strong { color: #ffc93c; }
.mando { display: grid; justify-items: center; align-content: center; gap: 6px; min-height: 150px; }
.silbar { width: 112px; height: 112px; border: 5px solid #fff; border-radius: 50%; background: #d92d3a; color: #fff; font-size: 1.2rem; font-weight: 800; box-shadow: 0 0 0 1px #0002, 0 7px 0 #8d0f18; touch-action: manipulation; }
.silbar:active { transform: translateY(4px); box-shadow: 0 0 0 1px #0002, 0 3px 0 #8d0f18; }
</style>
