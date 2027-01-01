<template>
  <div class="full-screen-wrapper px-3 px-md-4">
    <div class="admin-panel animate__animated animate__fadeIn">
      <div class="card shadow border-0 w-100 mx-auto bg-white mb-4 radio-12 overflow-hidden">
        <div class="card-header bg-white py-3 d-flex flex-column flex-md-row justify-content-between align-items-md-center border-bottom gap-3">
          <p class="seccion-descripcion">{{ PESTANAS.find(p => p.clave === pestana).que }}</p>
          <BotonHerramienta tipo="actualizar" class="align-self-center" :cargando="cargando" @click="cargar" />
        </div>
        <div class="card-body p-3 bg-white">
          <PestanasSeccion v-model="pestana" :pestanas="PESTANAS" class="mb-3" aria-label="Mi carrera de árbitro" />
          <JugadasCarrera v-if="pestana === 'jugadas'" />
          <AccesoCarrera v-else-if="pestana === 'acceso'" @cambio="cargar" />
          <EstadoCargando v-else-if="cargando" texto="Cargando las partidas" />
          <EstadoError v-else-if="error" @reintentar="cargar" />

          <template v-else-if="pestana === 'jugadores'">
          <div class="d-flex flex-wrap gap-2 mb-3" role="group" aria-label="Quiénes se ven">
            <button v-for="g in grupos" :key="g.clave" type="button" class="btn rounded-pill" :class="grupo === g.clave ? 'btn-dark' : 'btn-outline-secondary'" :aria-pressed="grupo === g.clave" @click="grupo = g.clave">{{ g.nombre }} ({{ g.lista.length }})</button>
          </div>
          <input v-if="jugadores.length > 10" v-model.trim="busca" type="search" class="form-control mb-3" placeholder="Buscar por apellido, nombre o ID" aria-label="Buscar un jugador">
          <p v-if="!vistos.length" class="text-muted mb-0">{{ busca ? 'No hay nadie con ese nombre o ID en este grupo.' : grupos.find(g => g.clave === grupo).vacio }}</p>
          <ul class="list-unstyled mb-0 d-grid gap-2">
            <li v-for="j in vistos.slice(0, cuantos)" :key="j.id" class="border rounded-3 p-3 d-flex flex-column flex-md-row justify-content-between align-items-md-center gap-3">
              <div>
                <strong class="text-break">{{ j.arbitro }}</strong>
                <span v-if="estaJugando(j)" class="badge text-bg-success ms-2">Jugando ahora</span>
                <span v-if="j.habilitado === false" class="badge text-bg-secondary ms-2">Sin acceso</span>
                <span class="d-block small text-muted">ID {{ j.id }} · {{ j.grupo || 'Sin grupo' }}</span>
                <p v-if="!j.empezo" class="mb-0 mt-1">Todavía no empezó.</p>
                <template v-else>
                  <p class="mb-0 mt-1 text-break">{{ j.personaje }}: {{ CATEGORIAS[j.categoria] || CATEGORIAS[0] }}, semana {{ j.semana }}</p>
                  <p class="mb-0 small text-muted">{{ j.partidos }} {{ j.partidos === 1 ? 'partido' : 'partidos' }} · {{ aciertos(j) }} · mejor examen: {{ j.mejor_examen }} seguidas · {{ j.monedas }} monedas</p>
                  <p class="mb-0 small text-muted">Jugó por última vez {{ haceCuanto(j) }}</p>
                </template>
              </div>
              <button v-if="j.empezo" type="button" class="btn btn-outline-danger rounded-pill flex-shrink-0" :disabled="!!borrando" @click="confirmarReinicio(j)">Reiniciar partida</button>
            </li>
          </ul>
          <button v-if="vistos.length > cuantos" type="button" class="btn btn-outline-secondary rounded-pill mt-3" @click="cuantos += TANDA">Ver más ({{ vistos.length - cuantos }})</button>
          </template>

          <template v-else>
            <dl class="row g-2 mb-4">
              <div v-for="r in resumen" :key="r.titulo" class="col-6 col-lg-3">
                <div class="border rounded-3 p-2 p-md-3 h-100"><dt class="small text-muted fw-normal">{{ r.titulo }}</dt><dd class="fw-bold mb-0">{{ r.valor }}</dd></div>
              </div>
            </dl>
            <h2 class="subtitulo-tarjeta mb-1">Jugadas que más se fallan</h2>
            <p class="small text-muted">Cuenta los partidos y las prácticas. Fallar es silbar cuando no había falta, silbar antes o dejarla pasar.</p>
            <EstadoVacio v-if="!fallas.length" icono="bi-controller" titulo="Todavía nadie dirigió un partido" />
            <ul v-else class="list-unstyled mb-0">
              <li v-for="f in fallas" :key="f.nombre" class="d-flex justify-content-between gap-3 border-bottom py-2"><span>{{ f.nombre }}</span><span class="text-end text-nowrap"><strong class="d-block">{{ f.porcentaje }} % mal</strong><span class="small text-muted">{{ f.mal }} de {{ f.vistas }}</span></span></li>
            </ul>
          </template>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, watch, inject, onMounted } from 'vue'
import { useHead } from '@unhead/vue'
import { api } from '@/api/api'
import BotonHerramienta from '@/components/comunes/BotonHerramienta.vue'
import EstadoCargando from '@/components/comunes/EstadoCargando.vue'
import EstadoError from '@/components/comunes/EstadoError.vue'
import EstadoVacio from '@/components/comunes/EstadoVacio.vue'
import PestanasSeccion from '@/components/comunes/PestanasSeccion.vue'
import AccesoCarrera from './AccesoCarrera.vue'
import JugadasCarrera from './JugadasCarrera.vue'
import { CATEGORIAS } from '@/utils/carrera/datos'
import { NOMBRES_JUGADAS, NOMBRES_PREGUNTAS } from '@/utils/carrera/jugadas'

useHead({ title: 'Mi carrera de árbitro | AAAB' })
const notificar = inject('notificar')
const toast = inject('toast')

const PESTANAS = [
  { clave: 'jugadores', etiqueta: 'Jugadores', icono: 'bi-people', que: 'Quiénes juegan, quiénes no empezaron y hasta dónde llegaron' },
  { clave: 'actividad', etiqueta: 'Actividad', icono: 'bi-activity', que: 'Cuánto se juega y qué jugadas se fallan más' },
  { clave: 'jugadas', etiqueta: 'Jugadas', icono: 'bi-play-btn', que: 'Lo que pasa en los partidos: se puede ver y modificar' },
  { clave: 'acceso', etiqueta: 'Acceso', icono: 'bi-person-check', que: 'Quiénes pueden jugar' }
]

const pestana = ref('jugadores')
const jugadores = ref([])
const cargando = ref(true)
const error = ref(false)
const cargar = async () => {
  cargando.value = true
  const res = await api.get({ entity: 'carrera_admin', action: 'obtenerJugadoresCarrera', payload: {} })
  error.value = !res.ok
  if (res.ok) jugadores.value = res.payload
  cargando.value = false
}
onMounted(cargar)

// ── Quiénes juegan y quiénes no ── La partida se guarda sola mientras se juega
const MINUTOS_AHORA = 5
const DIAS_SEGUIDO = 7
const estaJugando = (j) => j.empezo && j.minutos <= MINUTOS_AHORA
const haceCuanto = (j) => {
  const { minutos } = j
  if (!(minutos >= 0) || minutos >= 1440 * 7) return `el ${textoFecha(j.actualizado_en)}`
  if (minutos < 1) return 'recién'
  const [n, uno, varios] = minutos < 60 ? [minutos, 'minuto', 'minutos'] : minutos < 1440 ? [Math.floor(minutos / 60), 'hora', 'horas'] : [Math.floor(minutos / 1440), 'día', 'días']
  return `hace ${n} ${n === 1 ? uno : varios}`
}
const grupo = ref('juegan')
const grupos = computed(() => {
  const juega = (j) => j.empezo && j.minutos < DIAS_SEGUIDO * 1440
  return [
    { clave: 'juegan', nombre: 'Juegan', lista: jugadores.value.filter(juega), vacio: 'Nadie jugó en la última semana.' },
    { clave: 'dejaron', nombre: 'Hace más de una semana', lista: jugadores.value.filter(j => j.empezo && !juega(j)), vacio: 'Todos los que empezaron jugaron en la última semana.' },
    { clave: 'sinEmpezar', nombre: 'No empezaron', lista: jugadores.value.filter(j => !j.empezo), vacio: 'Ya empezaron todos los habilitados.' }
  ]
})
const TANDA = 30
const cuantos = ref(TANDA)
const busca = ref('')
watch([grupo, busca], () => { cuantos.value = TANDA })
const sinTildes = (t) => t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()
const vistos = computed(() => {
  const texto = sinTildes(busca.value)
  const { lista } = grupos.value.find(g => g.clave === grupo.value)
  return lista.filter(j => /^\d+$/.test(texto) ? j.id === Number(texto) : sinTildes(j.arbitro).includes(texto))
})

const sumar = (lista, dato) => lista.reduce((n, x) => n + dato(x), 0)
const porTipo = (lista, nombres = NOMBRES_JUGADAS) => Object.keys(nombres).map(t => ({ nombre: nombres[t], vistas: sumar(lista, j => j.jugadas[t].vistas), mal: sumar(lista, j => j.jugadas[t].mal) }))
const fallas = computed(() => porTipo(jugadores.value, { ...NOMBRES_JUGADAS, ...NOMBRES_PREGUNTAS }).filter(f => f.vistas)
  .map(f => ({ ...f, porcentaje: Math.round(f.mal * 100 / f.vistas) }))
  .sort((a, b) => b.porcentaje - a.porcentaje))
const aciertos = (j) => {
  const tipos = porTipo([j])
  const vistas = sumar(tipos, t => t.vistas)
  return vistas ? `${vistas - sumar(tipos, t => t.mal)} de ${vistas} jugadas bien` : 'sin jugadas'
}
const resumen = computed(() => [
  { titulo: 'Pueden jugar', valor: jugadores.value.filter(j => j.habilitado !== false).length },
  { titulo: 'Empezaron', valor: jugadores.value.filter(j => j.empezo).length },
  { titulo: 'Partidos dirigidos', valor: sumar(jugadores.value, j => j.partidos) },
  { titulo: 'Categoría más alta', valor: jugadores.value.some(j => j.empezo) ? CATEGORIAS[Math.max(...jugadores.value.map(j => j.categoria))] || '-' : '-' }
])

// 'aaaa-mm-dd hh:mm:ss' de Argentina
const textoFecha = (f) => `${f.slice(8, 10)}/${f.slice(5, 7)}/${f.slice(0, 4)} a las ${f.slice(11, 16)}`

const borrando = ref(0)
const confirmarReinicio = (j) => notificar({
  titulo: 'Reiniciar la partida',
  mensaje: `Se borra el personaje ${j.personaje} de ${j.arbitro}, con todo lo que ganó. No se puede deshacer.`,
  tipo: 'danger',
  textoConfirmar: 'Reiniciar',
  alConfirmar: async () => {
    borrando.value = j.id
    const res = await api.post({ entity: 'carrera_admin', action: 'reiniciarCarrera', payload: { id_arbitro: j.id } })
    borrando.value = 0
    toast(res.ok ? { titulo: 'Partida reiniciada', mensaje: 'La próxima vez que entre crea un personaje nuevo.', tipo: 'success' } : { titulo: 'No se reinició', mensaje: res.message || 'Probá de nuevo.', tipo: 'danger' })
    cargar()
  }
})
</script>
