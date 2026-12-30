<template>
  <div class="full-screen-wrapper px-3 px-md-4">
    <div class="admin-panel animate__animated animate__fadeIn">
      <div class="card shadow border-0 w-100 mx-auto bg-white mb-4 radio-12">
        <div class="card-body p-2 p-md-3">
          <EstadoCargando v-if="cargando" texto="Cargando tu partida" />
          <EstadoError v-else-if="errorCarga" :mensaje="errorCarga" @reintentar="cargar" />
          <div v-else-if="cambioAfuera" class="text-center py-5">
            <p>La partida cambió en otro dispositivo o se reinició desde el panel.</p>
            <button type="button" class="btn btn-danger rounded-pill fw-bold px-4" @click="cargar">Cargar la última</button>
          </div>
          <div v-else-if="!partida" class="crear mx-auto p-2">
            <h1 class="h4 fw-bold mb-3">Creá tu personaje</h1>
            <CrearPersonaje @listo="empezar" />
          </div>

          <template v-else>
            <div class="d-flex flex-wrap align-items-center justify-content-between gap-2 mb-2">
              <div>
                <h1 class="h5 fw-bold mb-0 text-break">{{ partida.yo.nombre }}</h1>
                <p class="small text-muted mb-0">{{ CATEGORIAS[partida.cat] }} · {{ partida.monedas }} monedas</p>
              </div>
              <div class="reloj d-flex align-items-center justify-content-between gap-2">
                <p class="mb-0 text-sm-end lh-sm"><strong class="hora">{{ textoHora(partida.min) }}</strong><span class="d-block small text-muted">{{ textoDia(partida.min) }}, semana {{ semanaDe(partida.min) }}</span></p>
                <div class="btn-group" role="group" aria-label="Velocidad del reloj">
                  <button v-for="v in VELOCIDADES" :key="v.valor" type="button" class="btn velocidad" :class="velocidad === v.valor ? 'btn-danger' : 'btn-outline-secondary'" :aria-label="v.nombre" :aria-pressed="velocidad === v.valor" @click="velocidad = v.valor"><i class="bi" :class="v.icono" aria-hidden="true"></i></button>
                </div>
              </div>
            </div>
            <p v-if="errorGuardado" class="alert alert-warning small py-2" role="alert">{{ errorGuardado }} Se vuelve a intentar solo.</p>

            <div class="juego">
              <div>
                <MundoCarrera :partida="partida" :lugar="lugar" :objetos="objetos" :pos="pos" :mirando="mirando" :actual="actual" :emocion="emocion" :flotantes="flotantes" :corriendo="corriendo" @hacer="hacer" />
                <!-- Lo que está haciendo y lo que sigue -->
                <div class="fila-acciones" aria-live="polite">
                  <button v-if="actual" type="button" class="accion activa" :disabled="actual.accion === 'desmayo'" :aria-label="`Dejar de hacer: ${ACCIONES[actual.accion].nombre}`" @click="cancelar">
                    <span class="avance" :style="{ width: `${100 - actual.resta / actual.total * 100}%` }"></span><span class="position-relative">{{ ACCIONES[actual.accion].nombre }} <i class="bi bi-x" aria-hidden="true"></i></span>
                  </button>
                  <button v-for="(c, i) in cola" :key="i" type="button" class="accion" :aria-label="`Quitar: ${ACCIONES[c.accion].nombre}`" @click="quitarDeCola(i)">{{ ACCIONES[c.accion].nombre }} <i class="bi bi-x" aria-hidden="true"></i></button>
                  <span v-if="!actual && !cola.length" class="small text-muted">Tocá una cosa o una persona para ver qué se puede hacer.</span>
                </div>
                <nav class="lugares" aria-label="Lugares">
                  <button v-for="(l, clave) in LUGARES" :key="clave" type="button" class="btn" :class="lugar === clave ? 'btn-danger' : 'btn-outline-secondary'" :aria-pressed="lugar === clave" @click="viajar(clave)"><i class="bi d-block" :class="l.icono" aria-hidden="true"></i>{{ l.nombre }}</button>
                </nav>
              </div>
              <div class="d-grid gap-3 align-content-start">
                <PanelVida :partida="partida" :emocion="emocion" />
                <p v-if="cita" class="mb-0 border rounded-3 p-2 small"><strong>{{ cita.nombre }}</strong>, {{ cita.hora }} h.<template v-if="cita.tipo === 'examen'"> Para ascender: {{ preguntasParaAprobar(partida.cat) }} preguntas seguidas y dos de cada tres jugadas bien (esta semana lleva {{ partida.semana.bien }} de {{ partida.semana.jugadas }}).</template></p>
                <div class="d-flex flex-wrap gap-2">
                  <button type="button" class="btn btn-outline-secondary" @click="pantalla = { tipo: 'celular' }"><i class="bi bi-phone me-1" aria-hidden="true"></i>Celular</button>
                  <button type="button" class="btn btn-outline-secondary" @click="pantalla = { tipo: 'tienda' }"><i class="bi bi-bag me-1" aria-hidden="true"></i>Tienda</button>
                </div>
                <div class="form-check form-switch">
                  <input id="soloCarrera" v-model="partida.solo" class="form-check-input" type="checkbox" role="switch">
                  <label class="form-check-label small" for="soloCarrera">Se cuida por su cuenta cuando no le pedís nada</label>
                </div>
                <details class="small">
                  <summary>Para probar</summary>
                  <div class="d-flex flex-wrap gap-2 mt-2">
                    <button type="button" class="btn btn-sm btn-outline-secondary" :disabled="!queda('partido')" @click="adelantar('partido')">Adelantar al partido</button>
                    <button type="button" class="btn btn-sm btn-outline-secondary" :disabled="!queda('examen')" @click="adelantar('examen')">Adelantar al examen</button>
                    <button type="button" class="btn btn-sm btn-outline-secondary" @click="partida.monedas += 200">Sumar 200 monedas</button>
                    <button type="button" class="btn btn-sm btn-outline-danger" @click="confirmarReinicio">Empezar de cero</button>
                  </div>
                </details>
              </div>
            </div>
            <p class="small text-muted mt-3 mb-0">Es un juego: no tiene relación con el orden de mérito ni con las designaciones.</p>
          </template>
        </div>
      </div>
    </div>

    <ModalBase :show="!!pantalla" :titulo="titulo" :icono="ICONOS[pantalla?.tipo] || 'bi-controller'" :max-width="['partido', 'practicar'].includes(pantalla?.tipo) ? '620px' : '500px'" :hay-cambios="enJuego" mensaje-cambios="Si salís ahora, cuenta como que faltó." @close="alCerrar">
      <template v-if="pantalla">
        <div v-if="pantalla.tipo === 'bienvenida'">
          <p>{{ partida.yo.nombre }} empieza dirigiendo mini y quiere llegar a un Mundial.</p>
          <ul>
            <li>Tocá las cosas de la casa para comer, dormir, bañarse, estudiar o distraerse.</li>
            <li>Lo que vive le cambia el ánimo, y el ánimo cambia cómo dirige.</li>
            <li>El miércoles y el sábado hay partido con Luz, su pareja arbitral. El domingo rinde para ascender.</li>
          </ul>
          <button type="button" class="btn btn-danger rounded-pill fw-bold px-4" @click="alCerrar">Empezar el lunes</button>
        </div>
        <CrearPersonaje v-else-if="pantalla.tipo === 'look'" :inicial="partida.yo" @listo="cambiarLook" />
        <div v-else-if="pantalla.tipo === 'evento'">
          <p>{{ pantalla.evento.texto }}</p>
          <div class="d-grid gap-2">
            <button v-for="([texto, ef, emo], i) in pantalla.evento.opciones" :key="texto" type="button" class="btn btn-outline-secondary text-start" @click="decidirEvento(pantalla.evento, i)"><strong class="d-block">{{ texto }}</strong><small>{{ [textoEfectos(ef), emo && EMOCIONES[emo[0]].nombre].filter(Boolean).join(' · ') || 'No cambia nada' }}</small></button>
          </div>
        </div>
        <div v-else-if="pantalla.tipo === 'cita'">
          <p>{{ pantalla.cita.tipo === 'partido' ? 'Luz ya está esperando en la cancha.' : 'Se rinde en la sede de la AAAB.' }}</p>
          <div class="d-flex flex-wrap gap-2">
            <button type="button" class="btn btn-danger rounded-pill fw-bold px-4" @click="irACita">Ir</button>
            <button type="button" class="btn btn-outline-secondary rounded-pill px-4" @click="noIrACita">Hoy no va</button>
          </div>
        </div>
        <PartidoCarrera v-else-if="['partido', 'practicar'].includes(pantalla.tipo)" :previa="previa" :practica="pantalla.tipo === 'practicar'" @jugada="anotarJugada(partida, $event.tipo, $event.bien)" @fin="terminarPartido" />
        <PreguntasCarrera v-else-if="['pregunta', 'examen'].includes(pantalla.tipo)" :examen="pantalla.tipo === 'examen'" :para-aprobar="preguntasParaAprobar(partida.cat)" @fin="terminarPreguntas" />
        <div v-else-if="pantalla.tipo === 'resultado'">
          <p v-for="linea in pantalla.lineas" :key="linea">{{ linea }}</p>
          <button type="button" class="btn btn-danger rounded-pill fw-bold px-4" @click="alCerrar">Seguir</button>
        </div>
        <div v-else-if="pantalla.tipo === 'celular'" class="d-grid gap-2">
          <p v-if="partida.visita" class="mb-0">Ya tiene una visita en casa.</p>
          <p v-else-if="!horarioDeVisitas" class="mb-0">A esta hora no se puede invitar a nadie. Probá entre las 9 y las 21.</p>
          <button v-for="(p, clave) in PERSONAS" :key="clave" type="button" class="btn btn-outline-secondary text-start" :disabled="!!partida.visita || !horarioDeVisitas" @click="invitar(clave)"><strong class="d-block">Invitar a {{ p.nombre }}</strong><small>{{ p.que }}</small></button>
        </div>
        <div v-else-if="pantalla.tipo === 'tienda'" class="d-grid gap-2">
          <p class="mb-0">Tiene {{ partida.monedas }} monedas. Lo que compres aparece en la casa.</p>
          <button v-for="c in COSAS" :key="c.id" type="button" class="btn btn-outline-secondary text-start d-flex justify-content-between align-items-center gap-3" :disabled="partida.cosas.includes(c.id) || partida.monedas < c.precio" @click="comprar(c)">
            <span><strong class="d-block">{{ c.nombre }}</strong><small>{{ c.sirve }}</small></span><span class="text-nowrap">{{ partida.cosas.includes(c.id) ? 'Comprada' : `${c.precio} monedas` }}</span>
          </button>
        </div>
      </template>
    </ModalBase>
  </div>
</template>

<script setup>
import { ref, computed, inject, watch } from 'vue'
import { useHead } from '@unhead/vue'
import ModalBase from '@/components/ModalBase.vue'
import EstadoCargando from '@/components/comunes/EstadoCargando.vue'
import EstadoError from '@/components/comunes/EstadoError.vue'
import CrearPersonaje from './CrearPersonaje.vue'
import MundoCarrera from './MundoCarrera.vue'
import PanelVida from './PanelVida.vue'
import PartidoCarrera from './PartidoCarrera.vue'
import PreguntasCarrera from './PreguntasCarrera.vue'
import { useCarrera } from '@/composables/useCarrera'
import { ACCIONES, CATEGORIAS, CITAS, EMOCIONES, LUGARES, OBJETOS, PERSONAS } from '@/utils/carrera/datos'
import {
  JUGADAS_POR_PARTIDO, anotarJugada, aplicar, cerrarExamen, cerrarPartido, diaDe, faltarACita, horaDe, preguntasParaAprobar, preparacion,
  semanaDe, sentir, textoDia, textoEfectos, textoHora
} from '@/utils/carrera/vida'

useHead({ title: 'Mi carrera de árbitro | AAAB' })
const notificar = inject('notificar')

const {
  partida, cargando, errorCarga, errorGuardado, cambioAfuera, cargar, empezar, guardar,
  lugar, pos, mirando, actual, cola, velocidad, pantalla, flotantes, emocion, objetos, cita, corriendo,
  hacer, quitarDeCola, cancelar, viajar, invitar, decidirEvento, irACita, noIrACita, adelantar, flotarEfectos
} = useCarrera()

const VELOCIDADES = [
  { valor: 0, nombre: 'Pausa', icono: 'bi-pause-fill' },
  { valor: 1, nombre: 'Normal', icono: 'bi-play-fill' },
  { valor: 2, nombre: 'Rápido', icono: 'bi-fast-forward-fill' },
  { valor: 3, nombre: 'Muy rápido', icono: 'bi-skip-forward-fill' }
]
const ICONOS = { look: 'bi-person', evento: 'bi-lightning-charge', pregunta: 'bi-question-circle', examen: 'bi-journal-check', celular: 'bi-phone', tienda: 'bi-bag', cita: 'bi-calendar-event' }
const TITULOS = { look: 'Cambiar el look', pregunta: 'Pregunta del día', examen: 'Examen de ascenso', partido: 'Partido', practicar: 'Práctica de silbato', celular: 'Celular', tienda: 'Tienda' }
const titulo = computed(() => {
  const p = pantalla.value
  if (!p) return ''
  if (p.tipo === 'bienvenida') return `Empieza la carrera de ${partida.value.yo.nombre}`
  return p.titulo || p.evento?.titulo || (p.tipo === 'cita' ? p.cita.nombre : TITULOS[p.tipo])
})

const queda = (tipo) => CITAS.some(c => c.tipo === tipo && !partida.value.semana.hechas.includes(c.clave))
const horarioDeVisitas = computed(() => horaDe(partida.value.min) >= 9 && horaDe(partida.value.min) < 21)

// ── Partido, preguntas y examen ──
const previa = ref(null) // con qué ánimo llega: queda fijo durante el partido
watch(pantalla, (p) => {
  if (['partido', 'practicar'].includes(p?.tipo)) previa.value = preparacion(partida.value)
})
const enJuego = computed(() => ['partido', 'examen'].includes(pantalla.value?.tipo))

const mostrarResultado = (titulo, lineas) => {
  pantalla.value = { tipo: 'resultado', titulo, lineas: lineas.filter(Boolean) }
  guardar()
}
const terminarPartido = ({ bien, puntos }) => {
  if (pantalla.value.tipo === 'practicar') {
    aplicar(partida.value, { reglamento: bien, diversion: 8, energia: -4 })
    pantalla.value = null
    guardar()
    return
  }
  const ef = cerrarPartido(partida.value, pantalla.value.cita, bien, puntos)
  mostrarResultado(bien >= 5 ? '¡Partidazo!' : bien >= 4 ? 'Buen partido' : 'Un partido difícil', [`Acertó ${bien} de ${JUGADAS_POR_PARTIDO} jugadas y le pagaron ${ef.monedas} monedas.`, `Esta semana lleva ${partida.value.semana.bien} de ${partida.value.semana.jugadas} jugadas bien.`])
}
const terminarPreguntas = (seguidas) => {
  const e = partida.value
  if (pantalla.value.tipo === 'pregunta') {
    e.diaPregunta = diaDe(e.min)
    const ef = seguidas ? { reglamento: 6, confianza: 3, monedas: 15 } : { reglamento: 3 }
    aplicar(e, ef)
    if (seguidas) sentir(e, ['foco', 'Acertó la pregunta del día', 5, 3])
    pantalla.value = null
    flotarEfectos(ef)
    guardar()
    return
  }
  const { aprobo, jugadas, asciende } = cerrarExamen(e, pantalla.value.cita, seguidas)
  mostrarResultado(asciende ? `¡Ascendió a ${CATEGORIAS[e.cat]}!` : aprobo ? 'Aprobó el examen' : 'Esta vez no aprobó', [
    `Respondió ${seguidas} ${seguidas === 1 ? 'pregunta seguida' : 'preguntas seguidas'} bien.`,
    asciende ? 'Desde ahora los partidos son más rápidos y se pagan mejor.' : '',
    aprobo && !jugadas ? 'Para ascender le faltó acertar dos de cada tres jugadas en los partidos de la semana.' : ''
  ])
}

const alCerrar = () => {
  const p = pantalla.value
  // Cerrar el aviso de la cita, el partido o el examen es faltar
  if (p?.cita) faltarACita(partida.value, p.cita)
  // Cerrar un hecho del día sin elegir es la última opción
  if (p?.evento) return decidirEvento(p.evento, p.evento.opciones.length - 1)
  pantalla.value = null
  guardar()
}

const cambiarLook = (yo) => {
  partida.value.yo = yo
  pantalla.value = null
  guardar()
}

// ── Tienda ──
const COSAS = Object.entries(OBJETOS).filter(([, o]) => o.cosa).map(([id, o]) => ({ id, nombre: o.nombre, precio: o.precio, sirve: o.acciones.map(a => ACCIONES[a].nombre).join(', ') }))
const comprar = (c) => {
  partida.value.monedas -= c.precio
  partida.value.cosas.push(c.id)
  sentir(partida.value, ['alegria', `Estrenó: ${c.nombre.toLowerCase()}`, 8, 2])
  guardar()
}

const confirmarReinicio = () => notificar({
  titulo: '¿Empezar de cero?',
  mensaje: 'Se borra este personaje y todo lo que ganó.',
  tipo: 'danger',
  textoConfirmar: 'Empezar de cero',
  alConfirmar: () => { partida.value = null }
})
</script>

<style scoped>
.crear { max-width: 460px; }
.juego { display: grid; gap: 1rem; }
.juego > * { min-width: 0; }
@media (min-width: 992px) { .juego { grid-template-columns: minmax(0, 1fr) 340px; align-items: start; } }
@media (max-width: 575.98px) { .reloj { width: 100%; } }
.hora { font-size: 1.35rem; font-variant-numeric: tabular-nums; }
.velocidad { min-width: 42px; min-height: 42px; padding: 0; }
.fila-acciones { display: flex; flex-wrap: wrap; align-items: center; gap: 6px; min-height: 52px; padding: 6px 0; }
.accion { position: relative; overflow: hidden; min-height: 40px; padding: 0 12px; border: 1px solid var(--o-borde, #cbd5e1); border-radius: 20px; background: var(--o-chip, #f1f5f9); color: inherit; font-size: 0.9rem; font-weight: 600; }
.accion .avance { position: absolute; inset: 0 auto 0 0; background: #ffc93c; opacity: 0.55; }
.lugares { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 6px; }
.lugares .btn { padding: 6px 2px; font-size: 0.85rem; font-weight: 600; line-height: 1.2; }
</style>
