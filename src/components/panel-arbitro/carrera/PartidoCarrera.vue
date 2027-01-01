<template>
  <!-- Antes de salir a la cancha -->
  <div v-if="fase === 'previa'">
    <p v-if="titulo" class="fw-bold mb-1">{{ titulo }}</p>
    <p v-if="historia !== 'comun'" class="mb-2"><span class="badge text-bg-warning me-1">{{ HISTORIAS[historia].nombre }}</span>{{ HISTORIAS[historia].texto }}</p>
    <p v-if="tecnico" class="mb-2">En el banco, {{ TECNICOS[tecnico].nombre }}: {{ TECNICOS[tecnico].que.charAt(0).toLowerCase() }}{{ TECNICOS[tecnico].que.slice(1) }}</p>
    <p v-if="observado"><i class="bi bi-eye-fill me-1" aria-hidden="true"></i>Hoy hay un observador en la tribuna: pone nota.</p>
    <p>{{ practica ? 'Tres jugadas para practicar, sin puntos.' : `${cantidad} jugadas con ${previa.pareja}.` }} Silbá apenas haya algo para cobrar; si la jugada es limpia, dejala seguir.</p>
    <ul class="list-unstyled d-grid gap-2">
      <li v-for="[bien, texto] in previa.motivos" :key="texto" class="d-flex gap-2"><i class="bi" :class="bien ? 'bi-check-circle-fill text-success' : 'bi-exclamation-circle-fill text-warning'" aria-hidden="true"></i>{{ texto }}</li>
    </ul>
    <button type="button" class="btn btn-danger rounded-pill fw-bold px-4" @click="empezar">Salir a la cancha</button>
  </div>

  <div v-else-if="fase === 'final'">
    <p class="fs-5 fw-bold mb-1">{{ bien }} de {{ jugadas.length }} jugadas bien</p>
    <p v-if="!practica" class="mb-1">Terminó {{ equipos[0] }} {{ goles[0] }}, {{ equipos[1] }} {{ goles[1] }}.</p>
    <p>{{ practica ? 'La práctica no suma ni resta.' : `Sumó ${puntos} puntos en el partido.` }}</p>
    <button type="button" class="btn btn-danger rounded-pill fw-bold px-4" @click="emit('fin', { bien, puntos, actitud, trato })">Seguir</button>
  </div>

  <div v-else>
    <div class="d-flex justify-content-between fw-bold mb-2"><span>Jugada {{ indice + 1 }} de {{ jugadas.length }}</span><span>{{ puntos }} puntos</span></div>
    <div v-if="!practica" class="marcador" aria-label="Tanteador">
      <span>{{ equipos[0] }}</span><strong>{{ goles[0] }}</strong><span class="reloj">{{ minuto }}'</span><strong>{{ goles[1] }}</strong><span>{{ equipos[1] }}</span>
      <small v-if="amarillas || dos" class="w-100">{{ [amarillas && `${amarillas} ${amarillas === 1 ? 'amarilla' : 'amarillas'}`, dos && `${dos} de dos minutos`].filter(Boolean).join(' · ') }}</small>
    </div>
    <PreguntaArbitral v-if="pregunta" :pregunta="pregunta" @lista="responder" />
    <template v-else>
    <div class="cancha">
      <canvas ref="lienzo" role="img" aria-label="Jugada animada, vista desde arriba"></canvas>
      <div v-if="veredicto" class="cartel" role="status"><strong>{{ veredicto.puntaje }}</strong><p class="fs-4 fw-bold lh-sm mb-1">{{ veredicto.titulo }}</p><p class="mb-0">{{ veredicto.texto }}</p></div>
    </div>
    <div v-if="momento" class="momento">
      <p class="fw-bold mb-2">{{ momento.texto }}</p>
      <div v-if="!momento.paso" class="d-grid gap-2">
        <button v-for="o in momento.opciones" :key="o.texto" type="button" class="btn btn-outline-secondary text-start" @click="decidir(o)">{{ o.texto }}</button>
      </div>
      <template v-else>
        <p role="status">{{ momento.paso }}</p>
        <button type="button" class="btn btn-danger rounded-pill fw-bold px-4" @click="proxima">Siguiente jugada</button>
      </template>
    </div>
    <div v-else class="mando">
      <button v-if="!veredicto" type="button" class="silbar" @pointerdown.prevent="silbar" @keydown.enter.prevent="silbar" @keydown.space.prevent="silbar">Silbar</button>
      <button v-else ref="botonSeguir" type="button" class="btn btn-danger rounded-pill fw-bold px-4" @click="seguir">{{ pendiente ? (pendiente.clase === 'senia' ? 'Hacer la gestoforma' : 'Decidir la sanción') : indice + 1 < jugadas.length ? 'Siguiente jugada' : 'Terminar' }}</button>
      <p v-if="previa.ayuda && !veredicto" class="mb-0">{{ PISTAS[jugadas[indice].tipo] || 'Mirá los pies' }}</p>
    </div>
    </template>
  </div>
</template>

<script setup>
import { ref, computed, nextTick, onBeforeUnmount } from 'vue'
import PreguntaArbitral from './PreguntaArbitral.vue'
import { cartelDe, preguntaDeSancion, situacionesDe } from '@/utils/carrera/contenido'
import { preguntaDeSenia, seniaDe } from '@/utils/carrera/preguntasPartido'
import { JUGADAS, crearJugada, limitar, piques, uno } from '@/utils/carrera/jugadas'
import { crearPintor } from '@/utils/carrera/pintorCancha'
import { pitar, prepararSonido, sonarPique } from '@/utils/carrera/sonidos'
import { HISTORIAS, TECNICOS } from '@/utils/carrera/datos'

const props = defineProps({
  previa: { type: Object, required: true }, // de preparacion(): { velocidad, ayuda, salva, pareja, motivos }
  practica: { type: Boolean, default: false },
  cantidad: { type: Number, default: 6 }, // jugadas del partido: 6, u 8 en un torneo
  titulo: { type: String, default: '' }, // quiénes juegan
  historia: { type: String, default: 'comun' }, // de HISTORIAS
  tecnico: { type: String, default: '' }, // de TECNICOS
  observado: { type: Boolean, default: false }
})
const emit = defineEmits(['jugada', 'fin'])

// ── El tanteador ── Cada jugada son unos minutos de partido; los clásicos y las finales llegan parejos
const equipos = computed(() => props.titulo.includes(' vs. ') ? props.titulo.split(' vs. ').map(e => e.replace('Equipo ', '')) : ['Local', 'Visita'])
const goles = ref([0, 0])
const minuto = ref(0)
const amarillas = ref(0)
const dos = ref(0)
const trato = ref(0) // cómo manejó al técnico
const pasarMinutos = () => {
  minuto.value = Math.round((indice.value + 1) * 60 / jugadas.value.length)
  const suma = () => 2 + Math.floor(Math.random() * 3)
  const [a, b] = [goles.value[0] + suma(), goles.value[1] + suma()]
  goles.value = ['clasico', 'final'].includes(props.historia) && Math.abs(a - b) > 1 ? (a > b ? [b + 1, b] : [a, a + 1]) : [a, b]
}

const mezclar = (lista) => lista.map(x => [Math.random(), x]).sort((a, b) => a[0] - b[0]).map(x => x[1])
const armar = () => {
  const [a, b, c, d] = mezclar(Object.keys(JUGADAS))
  const lista = props.practica
    ? [[a, true], [b, true], [c, false]]
    : [[a, true], [b, true], [c, true], [d, Math.random() < 0.5], [a, false], [uno([b, c, d]), false], ...(props.cantidad > 6 ? [[d, true], [uno([a, b, c]), false]] : [])]
  return mezclar(lista).map(([tipo, mal]) => crearJugada(tipo, mal))
}

const PISTAS = { pique: 'Mirá la pelota', lateral: 'Mirá los pies y la pelota', pasivo: 'Contá los pases desde el aviso', ataque: 'Mirá quién llegó primero', siete: 'Mirá a quien defiende', ventaja: 'Esperá: ¿puede seguir?', cambio: 'Mirá quién sale y quién entra' }

const fase = ref('previa') // previa | juega | final
const jugadas = ref([])
const indice = ref(0)
const puntos = ref(0)
const bien = ref(0)
const veredicto = ref(null) // { puntaje, titulo, texto }
const actitud = ref(0) // cómo se manejó entre jugada y jugada
const momento = ref(null) // lo que pasa entre dos jugadas: { texto, opciones, paso }
const lienzo = ref(null)
const botonSeguir = ref(null)

let pintor = null
let observador = null
let jugada = null
let t = 0
let antes = 0
let marca = false
let salvada = false
let ritmo = 1 // lo cambian los momentos
let momentos = []
const velocidad = () => props.previa.velocidad * ritmo
let cuadro = 0

const empezar = async () => {
  prepararSonido()
  jugadas.value = armar()
  // Primero lo del técnico, después lo propio de este partido y al final lo de siempre (se sacan de atrás para adelante)
  const { generales, propias } = situacionesDe(props.historia, props.tecnico)
  momentos = props.practica ? [] : [...mezclar(generales), ...propias]
  fase.value = 'juega'
  await montarCancha()
  mostrar()
}
// La cancha se vuelve a armar si la tapó una pregunta
const montarCancha = async () => {
  await nextTick()
  if (pintor?.lienzo === lienzo.value) return
  observador?.disconnect()
  pintor = crearPintor(lienzo.value)
  observador = new ResizeObserver(() => pintor.medir())
  observador.observe(lienzo.value)
  pintor.medir()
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
    t += segundos * velocidad()
    if (piques(jugada).some(p => p > previo && p <= t)) sonarPique()
    if (t >= jugada.fin) {
      t = jugada.fin
      cerrar(false)
    }
  }
  if (veredicto.value && jugada.mal && !QUIETO) repetir(segundos)
  else pintor.dibujar(jugada, t, marca, !!veredicto.value, { festejo: !!veredicto.value && !jugada.mal })
  cuadro = requestAnimationFrame(paso)
}
// ── La repetición ── Lo que se cobraba, en cámara lenta: el último segundo y un instante quieto sobre la falta
const QUIETO = matchMedia('(prefers-reduced-motion: reduce)').matches
const ESPERA = 0.7 // segundos desde que se cobró hasta que arranca
let pasado = 0 // segundos desde que se cobró
const repetir = (segundos) => {
  pasado += segundos
  if (pasado < ESPERA) {
    pintor.dibujar(jugada, t, marca, true)
    return
  }
  const corte = jugada.ver || jugada.tf
  const desde = Math.max(0, corte - (jugada.aviso ? 2 : 1.1))
  const dura = (corte - desde) / LENTO
  const k = (pasado - ESPERA) % (dura + 1.6)
  const cuando = Math.min(corte, desde + k * LENTO)
  pintor.dibujar(jugada, cuando, cuando >= corte, true, { repeticion: Math.min(1, (pasado - ESPERA) / 0.4) })
}
const LENTO = 0.35

const silbar = () => {
  if (veredicto.value) return
  t += Math.min((performance.now() - antes) / 1000, 0.1) * velocidad()
  pitar()
  cerrar(true)
}
// Cómo salió la jugada: silbar tarde vale menos, y dejar seguir una limpia vale siempre 100
const cerrar = async (silbo) => {
  const ms = jugada.mal ? Math.round((t - jugada.tf) / velocidad() * 1000) : 0
  const antesDeTiempo = silbo && jugada.mal && ms < 0
  let acerto = jugada.mal ? silbo && !antesDeTiempo : !silbo
  let suma = !acerto ? 0 : jugada.mal ? 100 + Math.round(100 * limitar(1 - (ms - 200) / 1000, 0, 1)) : 100
  const { tit, txt } = cartelDe(jugada)
  let titulo = tit
  if (!acerto) titulo = antesDeTiempo ? 'Silbaste antes de tiempo' : silbo ? 'No había nada que cobrar' : `Se te pasó: ${tit.charAt(0).toLowerCase()}${tit.slice(1)}`
  emit('jugada', { tipo: jugada.tipo, bien: acerto })
  if (acerto && jugada.mal) pendiente.value = preguntaPara(jugada)
  let puntaje = acerto ? `+${suma}${jugada.mal ? ` · ${ms} milésimas` : ''}` : '0 puntos'
  if (!acerto && props.previa.salva && !salvada && !props.practica) {
    salvada = true
    acerto = true
    suma = 60
    puntaje = `+60 · ${props.previa.pareja} la vio y te salvó`
  }
  puntos.value += suma
  if (acerto) bien.value++
  if (!props.practica) pasarMinutos()
  marca = !antesDeTiempo
  pasado = 0
  veredicto.value = { puntaje, titulo, texto: antesDeTiempo ? jugada.antes || 'En ese momento todavía era limpia.' : txt }
  // El botón aparece donde estaba el silbato: se espera un poco para que un doble toque no lo pase de largo
  listo = false
  setTimeout(() => { listo = true }, 450)
  await nextTick()
  botonSeguir.value?.focus({ preventScroll: true })
}
let listo = false
// ── Después de silbar bien ── La gestoforma (hasta dos por partido) o la sanción
const pendiente = ref(null)
const pregunta = ref(null)
let senias = 0
const preguntaPara = (j) => {
  const senia = seniaDe(j)
  if (!senia) return preguntaDeSancion(j.tipo)
  return senias++ < 2 ? preguntaDeSenia(senia) : null
}
const PUNTOS_PREGUNTA = 50
const responder = (acerto) => {
  emit('jugada', { tipo: pregunta.value.clase, bien: acerto })
  if (acerto) puntos.value += PUNTOS_PREGUNTA
  pregunta.value = null
  avanzar()
}
const seguir = () => {
  if (!listo) return
  if (pendiente.value) {
    pregunta.value = pendiente.value
    pendiente.value = null
    cancelAnimationFrame(cuadro)
    observador.disconnect()
    return
  }
  avanzar()
}
const avanzar = async () => {
  if (indice.value + 1 < jugadas.value.length) {
    // Cada dos jugadas pasa algo alrededor de la cancha
    if (indice.value % 2 && momentos.length) momento.value = { ...momentos.pop(), paso: '' }
    else proxima()
  } else {
    cancelAnimationFrame(cuadro)
    observador.disconnect()
    fase.value = 'final'
  }
}
const decidir = ({ ritmo: cambio, actitud: suma, paso, extra }) => {
  amarillas.value += extra.amarilla || 0
  dos.value += extra.dos || 0
  trato.value += extra.trato || 0
  ritmo *= cambio
  actitud.value += suma
  momento.value.paso = paso
}
const proxima = async () => {
  momento.value = null
  indice.value++
  await montarCancha()
  mostrar()
}
onBeforeUnmount(() => {
  cancelAnimationFrame(cuadro)
  observador?.disconnect()
})
</script>

<style scoped>
.cancha { position: relative; height: min(88vw, 48vh); min-height: 240px; border-radius: 14px; overflow: hidden; background: #123f7a; }
canvas { display: block; width: 100%; height: 100%; }
.marcador { display: flex; flex-wrap: wrap; justify-content: center; align-items: center; gap: 0 10px; margin-bottom: 8px; padding: 5px 10px; border-radius: 12px; background: #262338; color: #fff; text-align: center; font-size: 0.92rem; }
.marcador strong { color: #ffd95a; font-size: 1.3rem; font-variant-numeric: tabular-nums; }
.reloj { font-variant-numeric: tabular-nums; opacity: 0.85; }
.cartel { position: absolute; inset: auto 0 0; padding: 12px 14px; background: #0c2c57f2; color: #fff; }
.cartel strong { color: #ffc93c; }
.momento { min-height: 150px; padding-top: 12px; }
.mando { display: grid; justify-items: center; align-content: center; gap: 6px; min-height: 150px; }
.silbar { width: 112px; height: 112px; border: 5px solid #fff; border-radius: 50%; background: #d92d3a; color: #fff; font-size: 1.2rem; font-weight: 800; box-shadow: 0 0 0 1px #0002, 0 7px 0 #8d0f18; touch-action: manipulation; }
.silbar:active { transform: translateY(4px); box-shadow: 0 0 0 1px #0002, 0 3px 0 #8d0f18; }
</style>
