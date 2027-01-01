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
            <div class="tablero">
              <button type="button" class="ficha" aria-label="Ver su carrera y sus notas" @click="pantalla = { tipo: 'carrera' }">
                <svg viewBox="-24 -104 48 50" aria-hidden="true"><PersonaCarrera :persona="partida.yo" :cara="emocion.cara" /></svg>
                <span class="text-start lh-sm"><strong class="d-block text-break">{{ partida.yo.nombre }}</strong><small>{{ CATEGORIAS[partida.cat] }} · ver notas</small></span>
              </button>
              <span class="monedas"><i class="bi bi-coin me-1" aria-hidden="true"></i>{{ Math.floor(partida.monedas) }}<span class="visually-hidden"> monedas</span></span>
              <p class="mb-0 lh-sm"><strong class="hora">{{ textoHora(partida.min) }}</strong><small class="d-block">{{ textoDia(partida.min) }}, semana {{ semanaDe(partida.min) }}</small><small class="d-block"><i class="bi me-1" :class="llueve(partida.min) ? 'bi-cloud-rain' : luzDelDia(partida.min) === 'noche' ? 'bi-moon-stars' : 'bi-sun'" aria-hidden="true"></i>{{ llueve(partida.min) ? 'Llueve' : 'Despejado' }}, {{ estacionDe(partida.min).nombre }}</small></p>
              <div class="d-flex gap-1" role="group" aria-label="Velocidad del reloj">
                <button v-for="v in VELOCIDADES" :key="v.valor" type="button" class="velocidad" :aria-label="v.nombre" :aria-pressed="velocidad === v.valor" @click="velocidad = v.valor"><i class="bi" :class="v.icono" aria-hidden="true"></i></button>
              </div>
            </div>
            <p v-if="errorGuardado" class="alert alert-warning small py-2" role="alert">{{ errorGuardado }} Se vuelve a intentar solo.</p>

            <div class="juego">
              <div>
                <MundoCarrera :partida="partida" :lugar="lugar" :anfitrion="anfitrion" :objetos="objetos" :pos="pos" :mirando="mirando" :actual="actual" :emocion="emocion" :flotantes="flotantes" :globo="globo" :corriendo="corriendo" :moviendo="moviendo" :transito="transito" :barrio="barrio" @hacer="hacer" @caminar="caminar" @mover="empezarAMover" @poner="ponerMueble" />
                <div v-if="moviendo" class="alert alert-warning d-flex justify-content-between align-items-center gap-2 py-2 mt-2 mb-0">Tocá el piso donde va: {{ OBJETOS[moviendo].nombre.toLowerCase() }}.<button type="button" class="btn btn-sm btn-outline-secondary" @click="moviendo = ''">Dejarlo</button></div>
                <p class="aviso" role="status">{{ aviso }}</p>
                <!-- Lo que está haciendo y lo que sigue -->
                <div class="fila-acciones" aria-live="polite">
                  <button v-if="actual" type="button" class="accion activa" :disabled="actual.accion === 'desmayo'" :aria-label="`Dejar de hacer: ${ACCIONES[actual.accion].nombre}`" @click="cancelar">
                    <span class="avance" :style="{ width: `${100 - actual.resta / actual.total * 100}%` }"></span><span class="position-relative">{{ ACCIONES[actual.accion].nombre }} <i class="bi bi-x" aria-hidden="true"></i></span>
                  </button>
                  <button v-for="(c, i) in cola" :key="i" type="button" class="accion" :aria-label="`Quitar: ${ACCIONES[c.accion].nombre}`" @click="quitarDeCola(i)">{{ ACCIONES[c.accion].nombre }} <i class="bi bi-x" aria-hidden="true"></i></button>
                  <span v-if="!actual && !cola.length" class="small text-muted">Tocá una cosa o una persona para ver qué se puede hacer, o el piso para caminar.</span>
                </div>
                <nav v-if="lugar === 'barrio' && calles > 1" class="d-flex flex-wrap gap-2 mb-2" aria-label="Calles del barrio">
                  <button v-for="n in calles" :key="n" type="button" class="btn rounded-pill" :class="barrio.calle === n - 1 ? 'btn-danger' : 'btn-outline-secondary'" :aria-pressed="barrio.calle === n - 1" @click="irACalle(n - 1)">Calle {{ n }}</button>
                </nav>
                <nav class="lugares" aria-label="Lugares">
                  <button v-for="(l, clave) in SALIR" :key="clave" type="button" class="btn" :class="lugar === clave ? 'btn-danger' : 'btn-outline-secondary'" :aria-pressed="lugar === clave" :disabled="trabajando" @click="clave === 'visita' ? abrirCelular('contactos') : viajar(clave)"><i class="bi d-block" :class="l.icono" aria-hidden="true"></i>{{ l.nombre }}</button>
                </nav>
              </div>
              <div class="d-grid gap-3 align-content-start">
                <PanelVida :partida="partida" :emocion="emocion" />
                <div v-if="sinConfirmar" class="alert alert-warning py-2 mb-0">Tiene partidos sin confirmar. <button type="button" class="btn btn-sm btn-danger" @click="abrirCelular('designacion')">Ver la designación</button></div>
                <p v-if="cita" class="mb-0 border rounded-3 p-2 small">Lo próximo: <strong>{{ cita.nombre }}</strong>, {{ textoDia(cita.min).toLowerCase() }} {{ textoHora(cita.min) }}.</p>
                <div class="d-flex flex-wrap gap-2">
                  <button type="button" class="btn btn-outline-secondary" @click="abrirCelular(barrio.parejas.recibidas.length ? 'contactos' : mensajesNuevos ? 'mensajes' : 'designacion')"><i class="bi bi-phone me-1" aria-hidden="true"></i>Celular<span v-if="mensajesNuevos" class="badge text-bg-danger ms-1">{{ mensajesNuevos }}<span class="visually-hidden"> sin contestar</span></span></button>
                  <button type="button" class="btn btn-outline-secondary" @click="pantalla = { tipo: 'tienda' }"><i class="bi bi-bag me-1" aria-hidden="true"></i>Tienda</button>
                  <button type="button" class="btn btn-outline-secondary" @click="pantalla = { tipo: 'carrera' }"><i class="bi bi-trophy me-1" aria-hidden="true"></i>Carrera</button>
                  <button type="button" class="btn btn-outline-secondary" @click="pantalla = { tipo: 'estudio' }"><i class="bi bi-coin me-1" aria-hidden="true"></i>Responder y ganar {{ MONEDAS_ESTUDIO }}</button>
                  <button v-if="partida.falladas.length" type="button" class="btn btn-outline-secondary" @click="pantalla = { tipo: 'repaso', ids: [...partida.falladas] }"><i class="bi bi-arrow-repeat me-1" aria-hidden="true"></i>Repasar lo que falló ({{ partida.falladas.length }})</button>
                </div>
                <div class="form-check form-switch">
                  <input id="soloCarrera" v-model="partida.solo" class="form-check-input" type="checkbox" role="switch">
                  <label class="form-check-label small" for="soloCarrera">Se cuida por su cuenta cuando no le pedís nada</label>
                </div>
                <details class="small">
                  <summary>Para probar</summary>
                  <div class="d-flex flex-wrap gap-2 mt-2">
                    <button type="button" class="btn btn-sm btn-outline-secondary" :disabled="!cita" @click="adelantar">Adelantar a lo próximo</button>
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

    <ModalBase :show="!!pantalla" :titulo="titulo" :icono="ICONOS[pantalla?.tipo] || 'bi-controller'" :max-width="['partido', 'practicar', 'torneo'].includes(pantalla?.tipo) ? '620px' : '500px'" :hay-cambios="enJuego" mensaje-cambios="Si salís ahora, cuenta como que faltó." @close="alCerrar">
      <template v-if="pantalla">
        <div v-if="pantalla.tipo === 'bienvenida'">
          <p>{{ partida.yo.nombre }} empieza dirigiendo mini. La meta: los Juegos Olímpicos.</p>
          <ul>
            <li>Salí a caminar por el barrio: tocá una casa, la sede o la cancha para entrar.</li>
            <li>Cada día tiene tres deseos, y tus compañeros te escriben al celular.</li>
            <li>Tocá las cosas y las personas para vivir el día. De lunes a viernes, además, trabaja; este lunes es feriado.</li>
            <li>El jueves llega la designación: se confirma en el celular. Son dos partidos por fin de semana.</li>
            <li>Cada dos semanas se promedian las notas: partidos, observaciones, teórico, físico y reuniones. Así se asciende.</li>
            <li>Todo lo que hace suma monedas, para la casa, las salidas y los regalos.</li>
          </ul>
          <button type="button" class="btn btn-danger rounded-pill fw-bold px-4" @click="alCerrar">Empezar el lunes</button>
        </div>
        <form v-else-if="pantalla.tipo === 'personalidad'" @submit.prevent="guardarPersonalidad">
          <p>Hay novedades en la vida de {{ partida.yo.nombre }}. Lo que ya ganó sigue igual.</p>
          <ElegirPersonalidad v-if="!partida.suenio" v-model:rasgos="rasgos" v-model:suenio="suenio" class="mb-3" />
          <ElegirFamilia v-if="faltaFamilia(partida)" v-model="familia" v-model:pareja="pareja" :solo-pareja="!!partida.familia.con" class="mb-3" />
          <button type="submit" class="btn btn-danger rounded-pill fw-bold px-4" :disabled="(!partida.suenio && (rasgos.length < MAXIMO_RASGOS || !suenio)) || (tienePareja(familiaElegida) && !pareja)">Seguir</button>
        </form>
        <CrearPersonaje v-else-if="pantalla.tipo === 'look'" :inicial="partida.yo" :hogar="partida.familia" :accesorios="partida.accesorios" @listo="cambiarLook" />
        <div v-else-if="pantalla.tipo === 'evento'">
          <p>{{ pantalla.evento.texto }}</p>
          <div class="d-grid gap-2">
            <button v-for="([texto, ef, emo], i) in pantalla.evento.opciones" :key="texto" type="button" class="btn btn-outline-secondary text-start" @click="decidirEvento(pantalla.evento, i)"><strong class="d-block">{{ texto }}</strong><small>{{ [textoEfectos(ef), emo && EMOCIONES[emo[0]].nombre].filter(Boolean).join(' · ') || 'No cambia nada' }}</small></button>
          </div>
        </div>
        <div v-else-if="pantalla.tipo === 'cita'">
          <p>{{ textoCita(pantalla.cita) }}</p>
          <div class="d-flex flex-wrap gap-2">
            <button type="button" class="btn btn-danger rounded-pill fw-bold px-4" @click="irACita">Ir</button>
            <button type="button" class="btn btn-outline-secondary rounded-pill px-4" @click="noIrACita">Hoy no va</button>
          </div>
        </div>
        <ViajeCarrera v-else-if="pantalla.tipo === 'torneo'" v-model:partida="partida" @jugada="alJugar" @fin="terminarTorneo" />
        <PartidoCarrera v-else-if="previa && ['partido', 'practicar'].includes(pantalla.tipo)" :previa="previa" :practica="pantalla.tipo === 'practicar'" :cantidad="JUGADAS_POR_PARTIDO" :titulo="pantalla.cita?.partido?.equipos" :historia="pantalla.cita?.partido?.historia" :tecnico="pantalla.cita?.partido?.tecnico" :observado="!!pantalla.cita?.partido?.observador" @jugada="alJugar" @fin="terminarPartido" />
        <PruebaFisica v-else-if="pantalla.tipo === 'fisico'" :persona="partida.yo" :fisico="partida.hab.fisico" :energia="partida.nec.energia" @fin="terminarFisico" />
        <SeniasCarrera v-else-if="pantalla.tipo === 'senias'" @senia="bien => alJugar({ tipo: 'senia', bien })" @fin="terminarSenias" />
        <PreguntasCarrera v-else-if="['pregunta', 'teorico', 'estudio', 'repaso'].includes(pantalla.tipo)" :examen="pantalla.tipo === 'teorico'" :repaso="pantalla.ids" @respuesta="({ id, bien }) => anotarPregunta(partida, id, bien)" @fin="terminarPreguntas" />
        <NotasTemporada v-else-if="pantalla.tipo === 'carrera'" :partida="partida" />
        <div v-else-if="pantalla.tipo === 'balance'">
          <p>{{ pantalla.balance.asciende ? '¡Las notas alcanzaron!' : 'Así cerró la temporada.' }} Promedio: <strong>{{ textoNota(pantalla.balance.nota) }}</strong>.</p>
          <NotasTemporada :partida="partida" :balance="pantalla.balance" />
          <p v-if="pantalla.balance.torneo" class="alert alert-warning">Llegó una convocatoria: <strong>{{ TORNEOS[pantalla.balance.torneo].nombre }}</strong>. Sale el viernes a las 10.</p>
          <button type="button" class="btn btn-danger rounded-pill fw-bold px-4" @click="alCerrar">Empezar otra temporada</button>
        </div>
        <div v-else-if="pantalla.tipo === 'resultado'">
          <p v-for="linea in pantalla.lineas" :key="linea">{{ linea }}</p>
          <button type="button" class="btn btn-danger rounded-pill fw-bold px-4" @click="alCerrar">Seguir</button>
        </div>
        <CelularCarrera v-else-if="['celular', 'designacion'].includes(pantalla.tipo)" v-model:partida="partida" :vecinos="barrio.vecinos" :parejas="barrio.parejas" :inicio="pantalla.pestana" :trabajando="trabajando" @tribunal="irAlTribunal" @parejas="cargarBarrio" @cambio="guardar" @invitar="invitar" @visitar="visitar" @visitar-vecino="visitarVecino" />
        <form v-else-if="pantalla.tipo === 'saludo'" @submit.prevent="saludar">
          <div class="d-grid gap-2 mb-3" role="group" aria-label="Saludo">
            <button v-for="(s, i) in SALUDOS" :key="s" type="button" class="btn text-start" :class="saludo === i ? 'btn-danger' : 'btn-outline-secondary'" :aria-pressed="saludo === i" @click="saludo = i">{{ s }}</button>
          </div>
          <div class="form-check form-switch mb-3">
            <input id="regaloVecino" v-model="conRegalo" class="form-check-input" type="checkbox" role="switch" :disabled="partida.monedas < REGALO_VECINO">
            <label class="form-check-label" for="regaloVecino">Con un regalo de {{ REGALO_VECINO }} monedas</label>
          </div>
          <button type="submit" class="btn btn-danger rounded-pill fw-bold px-4" :disabled="enviando">{{ enviando ? 'Enviando…' : 'Dejar el saludo' }}</button>
        </form>
        <div v-else-if="pantalla.tipo === 'saludos'">
          <ul class="list-unstyled d-grid gap-2">
            <li v-for="s in pantalla.saludos" :key="s.id" class="border rounded-3 p-2"><strong class="d-block">{{ s.arbitro }}</strong>{{ SALUDOS[s.mensaje] }}<span v-if="s.regalo" class="d-block small">Te dejó {{ REGALO_VECINO }} monedas de regalo.</span></li>
          </ul>
          <button type="button" class="btn btn-danger rounded-pill fw-bold px-4" @click="alCerrar">¡Gracias!</button>
        </div>
        <TiendaCarrera v-else-if="pantalla.tipo === 'tienda'" v-model:partida="partida" :trabajando="trabajando" @cambio="guardar" @salir="salirDePaseo" />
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
import CelularCarrera from './CelularCarrera.vue'
import CrearPersonaje from './CrearPersonaje.vue'
import ElegirFamilia from './ElegirFamilia.vue'
import ElegirPersonalidad from './ElegirPersonalidad.vue'
import MundoCarrera from './MundoCarrera.vue'
import NotasTemporada from './NotasTemporada.vue'
import PanelVida from './PanelVida.vue'
import PartidoCarrera from './PartidoCarrera.vue'
import PersonaCarrera from './PersonaCarrera.vue'
import PreguntasCarrera from './PreguntasCarrera.vue'
import PruebaFisica from './PruebaFisica.vue'
import SeniasCarrera from './SeniasCarrera.vue'
import TiendaCarrera from './TiendaCarrera.vue'
import ViajeCarrera from './ViajeCarrera.vue'
import { api } from '@/api/api'
import { useCarrera } from '@/composables/useCarrera'
import { contenido } from '@/utils/carrera/contenido'
import { ACCIONES, CATEGORIAS, EMOCIONES, HISTORIAS, LUGARES, MAXIMO_RASGOS, OBJETOS, REGALO_VECINO, SALIDAS, SALUDOS, TORNEOS } from '@/utils/carrera/datos'
import {
  personaDe, estacionDe, llueve, luzDelDia, JUGADAS_POR_PARTIDO, anotarJugada, aplicar, callesDe, cerrarFisico, cerrarPartido, cerrarTeorico, cerrarTorneo, contar, diaDe, faltarACita, nombresFamilia, parejaDeHoy, preparacion,
  salir, seConfirma, semanaDe, sentir, sinContestar, textoDia, textoEfectos, textoHora, textoNota, vaLaFamilia, faltaFamilia, tienePareja, anotarPregunta
} from '@/utils/carrera/vida'

useHead({ title: 'Mi carrera de árbitro | AAAB' })
const notificar = inject('notificar')
const toast = inject('toast')

const {
  partida, cargando, errorCarga, errorGuardado, cambioAfuera, cargar, cargarBarrio, empezar, guardar,
  lugar, anfitrion, pos, mirando, actual, cola, velocidad, pantalla, flotantes, globo, aviso, moviendo, transito, barrio, emocion, objetos, cita, corriendo,
  hacer, caminar, quitarDeCola, cancelar, viajar, irACalle, invitar, empezarAMover, ponerMueble, decidirEvento, irACita, noIrACita, volverACasa, adelantar, avisar, flotarEfectos
} = useCarrera()

const VELOCIDADES = [
  { valor: 0, nombre: 'Pausa', icono: 'bi-pause-fill' },
  { valor: 1, nombre: 'Normal', icono: 'bi-play-fill' },
  { valor: 2, nombre: 'Rápido', icono: 'bi-fast-forward-fill' },
  { valor: 3, nombre: 'Muy rápido', icono: 'bi-skip-forward-fill' }
]
const ICONOS = { senias: 'bi-hand-index', repaso: 'bi-arrow-repeat', estudio: 'bi-coin', look: 'bi-person', evento: 'bi-lightning-charge', pregunta: 'bi-question-circle', teorico: 'bi-journal-check', fisico: 'bi-stopwatch', torneo: 'bi-airplane', celular: 'bi-phone', designacion: 'bi-phone', tienda: 'bi-bag', cita: 'bi-calendar-event', carrera: 'bi-trophy', balance: 'bi-trophy' }
const TITULOS = { senias: 'Practicar gestoformas', repaso: 'Repasar lo que falló', estudio: 'Una pregunta del catálogo', look: 'Cambiar el look', pregunta: 'Pregunta del día', teorico: 'Examen teórico', fisico: 'Prueba física', partido: 'Partido', practicar: 'Práctica de silbato', celular: 'Celular', personalidad: '¿Cómo es tu personaje?', saludo: 'Dejar un saludo', saludos: 'Pasaron por tu casa', designacion: 'Llegó la designación', tienda: 'Tienda', carrera: 'Su carrera' }
const titulo = computed(() => {
  const p = pantalla.value
  if (!p) return ''
  if (p.tipo === 'bienvenida') return `Empieza la carrera de ${partida.value.yo.nombre}`
  if (p.tipo === 'balance') return p.balance.asciende ? `¡Ascendió a ${p.balance.categoria}!` : 'Notas de la temporada'
  return p.titulo || p.evento?.titulo || (p.tipo === 'cita' ? p.cita.nombre : p.cita?.tipo === 'torneo' ? p.cita.nombre : TITULOS[p.tipo])
})

const SALIR = Object.fromEntries(Object.entries(LUGARES).filter(([clave]) => !['trabajo', 'vecino'].includes(clave))) // al trabajo va por su cuenta, y a lo de otro árbitro, desde el barrio
const calles = computed(() => callesDe(barrio.value))
const trabajando = computed(() => lugar.value === 'trabajo')
const sinConfirmar = computed(() => (partida.value.designacion?.partidos || []).some(p => p.estado === 'pendiente' && seConfirma(partida.value, p)))
const mensajesNuevos = computed(() => sinContestar(partida.value) + barrio.value.parejas.recibidas.length)
const abrirCelular = (pestana) => { pantalla.value = { tipo: 'celular', pestana } }
const visitar = (quien) => {
  pantalla.value = null
  viajar('visita', quien)
}
const visitarVecino = (id) => {
  pantalla.value = null
  viajar('vecino', id)
}
// ── Saludos entre vecinos ──
const saludo = ref(0)
const conRegalo = ref(false)
const enviando = ref(false)
const saludar = async () => {
  enviando.value = true
  const regalo = conRegalo.value
  const res = await api.post({ entity: 'carrera', action: 'saludarVecinoCarrera', payload: { id_arbitro: anfitrion.value, mensaje: saludo.value, regalo } })
  enviando.value = false
  if (!res.ok) return toast({ tipo: 'danger', titulo: 'No se pudo dejar el saludo', mensaje: res.message || 'Intentá de nuevo.' })
  aplicar(partida.value, { social: 15, monedas: regalo ? -REGALO_VECINO : 0 })
  sentir(partida.value, ['alegria', 'Dejó un saludo en el barrio', 4, 2])
  conRegalo.value = false
  pantalla.value = null
  avisar('Le dejaste un saludo. Lo ve cuando entre a jugar.')
  guardar()
}
// Primero quedan como vistos: así un regalo no se cobra dos veces
const recibirSaludos = async (saludos) => {
  const res = await api.post({ entity: 'carrera', action: 'verSaludosCarrera', payload: { ids: saludos.map(s => s.id) } })
  if (!res.ok || !res.payload) return
  const ef = { social: 20, monedas: saludos.filter(s => s.regalo).length * REGALO_VECINO }
  aplicar(partida.value, ef)
  sentir(partida.value, ['alegria', 'Le dejaron saludos', 8, 3])
  flotarEfectos(ef)
  guardar()
}

const textoCita = (c) => ({
  partido: `${personaDe(partida.value, parejaDeHoy(partida.value)).nombre} ya está esperando en la cancha.`,
  reunion: 'Es en la sede de la AAAB. Ir suma para la nota de reuniones.',
  teorico: 'Se rinde en la sede de la AAAB.',
  fisico: 'Es en la pista del parque.',
  torneo: 'La delegación sale en un rato, vuelven el domingo.'
})[c.tipo]

// Para las partidas que empezaron antes de que existieran los rasgos y los sueños
const rasgos = ref([])
const suenio = ref('')
const familia = ref('pareja')
const pareja = ref('')
const familiaElegida = computed(() => partida.value.familia.con || familia.value)
const guardarPersonalidad = () => {
  if (!partida.value.suenio) Object.assign(partida.value, { rasgos: rasgos.value, suenio: suenio.value })
  if (faltaFamilia(partida.value)) Object.assign(partida.value.familia, { con: familiaElegida.value, pareja: pareja.value })
  alCerrar()
}

// ── Partido, preguntas y examen ──
const MONEDAS_ESTUDIO = 200 // por una pregunta del catálogo con todas las correctas
let fallas = {} // las del partido que está dirigiendo, por tipo de jugada
const alJugar = ({ tipo, bien }) => {
  anotarJugada(partida.value, tipo, bien)
  if (!bien) fallas[tipo] = (fallas[tipo] || 0) + 1
}
// Lo que se hace en una pantalla aparte también cuenta para los deseos
const contarYAvisar = (accion) => {
  const cumplidos = contar(partida.value, accion)
  if (cumplidos.length) avisar(`${cumplidos.join('. ')}.`)
}
const previa = ref(null) // con qué ánimo llega: queda fijo durante el partido
watch(pantalla, (p) => {
  if (!['partido', 'practicar'].includes(p?.tipo)) return
  previa.value = preparacion(partida.value, p.cita?.partido)
  fallas = {}
})
const enJuego = computed(() => !!pantalla.value?.cita)

const mostrarResultado = (titulo, lineas) => {
  pantalla.value = { tipo: 'resultado', titulo, lineas: lineas.filter(Boolean) }
  guardar()
}
const irAlTribunal = (semanas) => {
  const { hasta } = partida.value.suspension
  mostrarResultado('Tribunal de Ética', [
    `Lo citaron por rechazar la designación${semanas > 1 ? '. Como no es la primera vez en la temporada, la sanción es mayor' : ''}.`,
    `Resolución: ${semanas > 1 ? 'dos semanas' : 'una semana'} de suspensión. No puede dirigir hasta el ${textoDia(hasta).toLowerCase()} de la semana ${semanaDe(hasta)}.`,
    'Mientras tanto puede entrenar, estudiar e ir a las reuniones.'
  ])
}
const terminarTorneo = ({ bien, jugadas, ciudad, recuerdo }) => {
  const { torneo, monedas } = cerrarTorneo(partida.value, pantalla.value.cita, bien, jugadas, { ciudad, recuerdo })
  volverACasa()
  mostrarResultado(torneo === 'olimpico' ? '¡Dirigió en los Juegos Olímpicos!' : `Volvió de ${ciudad}`, [
    torneo === 'olimpico' ? 'Lo máximo para un árbitro. Todo valió la pena.' : 'Trajo amigos nuevos y sueño atrasado.',
    `Acertó ${bien} de ${jugadas} jugadas y ganó ${monedas} monedas.`,
    recuerdo && `Guardó un recuerdo: ${recuerdo.toLowerCase()}. Está en su carrera.`
  ])
}
const terminarPartido = ({ bien, puntos, actitud, trato }) => {
  const e = partida.value
  const { tipo, cita: c } = pantalla.value
  if (tipo === 'practicar') {
    const ef = { reglamento: bien, diversion: 8, energia: -4, monedas: 2 + bien }
    aplicar(e, ef)
    pantalla.value = null
    flotarEfectos(ef)
    contarYAvisar('practicar')
    guardar()
    return
  }
  const historia = HISTORIAS[c.partido?.historia]
  const familiaEnTribuna = vaLaFamilia(e, c.partido)
  const { monedas, observacion } = cerrarPartido(e, c, bien, puntos, actitud, fallas, trato)
  mostrarResultado(bien >= 5 ? '¡Partidazo!' : bien >= 4 ? 'Buen partido' : 'Un partido difícil', [
    `Acertó ${bien} de ${JUGADAS_POR_PARTIDO} jugadas y le pagaron ${monedas} monedas.`,
    historia?.[bien >= 4 ? 'bien' : 'mal'],
    familiaEnTribuna && `${nombresFamilia(e)}: afuera, con un abrazo.`,
    observacion && `El observador le puso un ${observacion}. «${contenido.dev[e.devolucion.tema].texto}»`,
    observacion && `Para sumar un punto en la próxima observación: ${contenido.dev[e.devolucion.tema].tarea.toLowerCase()}, dos veces.`
  ])
}
const terminarFisico = (vueltas) => {
  cerrarFisico(partida.value, pantalla.value.cita, vueltas)
  mostrarResultado('Prueba física', [`Nota: ${textoNota(partida.value.temporada.fisico)}. Entrenar durante la semana la hace más fácil.`])
}
const terminarSenias = (bien) => {
  const ef = { reglamento: bien, confianza: 2, monedas: bien * 4 }
  aplicar(partida.value, ef)
  sentir(partida.value, ACCIONES.seniasEspejo.emo)
  pantalla.value = null
  flotarEfectos(ef)
  contarYAvisar('seniasEspejo')
  guardar()
}
const MONEDAS_REPASO = 50 // por cada una que recupera
const terminarPreguntas = (seguidas) => {
  const e = partida.value
  if (pantalla.value.tipo === 'repaso') {
    const ef = { reglamento: seguidas * 2 + 1, monedas: seguidas * MONEDAS_REPASO }
    aplicar(e, ef)
    pantalla.value = null
    flotarEfectos(ef)
    guardar()
    return
  }
  if (pantalla.value.tipo === 'estudio') {
    const ef = seguidas ? { monedas: MONEDAS_ESTUDIO, reglamento: 2 } : { reglamento: 1 }
    aplicar(e, ef)
    pantalla.value = null
    flotarEfectos(ef)
    guardar()
    return
  }
  if (pantalla.value.tipo === 'pregunta') {
    e.diaPregunta = diaDe(e.min)
    const ef = seguidas ? { reglamento: 6, confianza: 3, monedas: 15 } : { reglamento: 3 }
    aplicar(e, ef)
    if (seguidas) sentir(e, ['foco', 'Acertó la pregunta del día', 5, 3])
    pantalla.value = null
    flotarEfectos(ef)
    contarYAvisar('pregunta')
    guardar()
    return
  }
  cerrarTeorico(e, pantalla.value.cita, seguidas)
  mostrarResultado('Examen teórico', [`Respondió bien ${seguidas} ${seguidas === 1 ? 'pregunta' : 'preguntas'}. Nota: ${textoNota(e.temporada.teorico)}.`])
}

const alCerrar = () => {
  const p = pantalla.value
  // Cerrar el aviso de la cita, el partido o el examen es faltar
  if (p?.cita) faltarACita(partida.value, p.cita)
  // Cerrar un hecho del día sin elegir es la última opción
  if (p?.evento) return decidirEvento(p.evento, p.evento.opciones.length - 1)
  if (p?.saludos) recibirSaludos(p.saludos)
  pantalla.value = p?.tipo === 'bienvenida' && (!partida.value.suenio || faltaFamilia(partida.value)) ? { tipo: 'personalidad' } : null
  guardar()
}

const cambiarLook = ({ yo, familia: hogar }) => {
  partida.value.yo = yo
  partida.value.familia.pareja = hogar.pareja
  pantalla.value = null
  guardar()
}

const salirDePaseo = (clave) => {
  salir(partida.value, clave)
  volverACasa()
  pantalla.value = null
  avisar(`${SALIDAS[clave].emo[1]}.`)
  flotarEfectos(SALIDAS[clave].ef)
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
.tablero { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 8px 16px; margin-bottom: 10px; padding: 8px 12px; border-radius: 16px; background: #3b2a55; color: #fff; }
.tablero small { font-size: 0.82rem; }
.ficha { display: flex; align-items: center; gap: 10px; min-height: 48px; padding: 0; border: 0; background: none; color: inherit; }
.ficha svg { width: 48px; height: 48px; border-radius: 50%; background: #bfe6f5; }
.monedas { padding: 5px 12px; border-radius: 16px; background: #ffc93c; color: #3b2a55; font-weight: 800; font-variant-numeric: tabular-nums; }
.hora { font-size: 1.35rem; font-variant-numeric: tabular-nums; }
.velocidad { width: 44px; height: 44px; border: 0; border-radius: 12px; background: #57407a; color: #fff; font-size: 1.1rem; }
.velocidad[aria-pressed=true] { background: #ffc93c; color: #3b2a55; }
.aviso { min-height: 1.5rem; margin: 6px 0 0; font-size: 0.92rem; font-weight: 600; }
.fila-acciones { display: flex; flex-wrap: wrap; align-items: center; gap: 6px; min-height: 52px; padding: 6px 0; }
.accion { position: relative; overflow: hidden; min-height: 40px; padding: 0 12px; border: 1px solid var(--o-borde, #cbd5e1); border-radius: 20px; background: var(--o-chip, #f1f5f9); color: inherit; font-size: 0.9rem; font-weight: 600; }
.accion .avance { position: absolute; inset: 0 auto 0 0; background: #ffc93c; opacity: 0.55; }
.lugares { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 6px; }
@media (min-width: 576px) { .lugares { grid-template-columns: repeat(7, minmax(0, 1fr)); } }
.lugares .btn { padding: 6px 2px; font-size: 0.85rem; font-weight: 600; line-height: 1.2; }
</style>
