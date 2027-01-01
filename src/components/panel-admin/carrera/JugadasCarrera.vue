<template>
  <EstadoCargando v-if="cargando" texto="Cargando las jugadas" />
  <EstadoError v-else-if="error" @reintentar="cargar" />
  <div v-else>
    <nav class="d-flex flex-wrap gap-2 mb-3" aria-label="Qué revisar">
      <button v-for="(s, k) in SECCIONES" :key="k" type="button" class="btn btn-sm rounded-pill" :class="seccion === k ? 'btn-dark' : 'btn-outline-secondary'" :aria-pressed="seccion === k" @click="seccion = k">{{ s.nombre }}</button>
    </nav>
    <p class="small text-muted">{{ SECCIONES[seccion].que }}</p>

    <div v-if="seccion === 'jug'" class="row g-3">
      <div class="col-lg-5">
        <ul class="list-unstyled mb-0 d-grid gap-2">
          <li v-for="v in VERSIONES" :key="claveJugada(v)">
            <button type="button" class="btn w-100 text-start d-flex justify-content-between align-items-center gap-2" :class="elegida === v ? 'btn-danger' : 'btn-outline-secondary'" :aria-pressed="elegida === v" @click="ver(v)"><span>{{ v.nombre }}</span><small>{{ v.mal ? 'Se cobra' : 'Sigue' }}</small></button>
          </li>
        </ul>
      </div>
      <div class="col-lg-7 visor">
        <canvas ref="lienzo" role="img" aria-label="Jugada animada, vista desde arriba"></canvas>
        <p class="fw-bold mt-2 mb-0">{{ cartelDe(jugada).tit }}<span v-if="cambiada(`jug:${claveJugada(elegida)}`)" class="badge text-bg-warning ms-2">Modificada</span></p>
        <p class="mb-2">{{ cartelDe(jugada).txt }}</p>
        <div class="d-flex flex-wrap align-items-center gap-3">
          <button type="button" class="btn btn-outline-secondary rounded-pill" @click="ver(elegida)">Ver otra igual</button>
          <button type="button" class="btn btn-outline-secondary rounded-pill" @click="editar(`jug:${claveJugada(elegida)}`, cartelDe(jugada))">Editar el texto</button>
          <div class="form-check form-switch mb-0">
            <input id="jugadaLenta" v-model="lenta" class="form-check-input" type="checkbox" role="switch">
            <label class="form-check-label" for="jugadaLenta">Cámara lenta</label>
          </div>
        </div>
      </div>
    </div>

    <div v-else-if="seccion === 'senia'" class="senias">
      <figure v-for="(s, k) in SENIAS" :key="k" class="mb-0 text-center"><SeniaArbitro :clave="k" /><figcaption class="small mt-1">{{ s.nombre }}</figcaption></figure>
    </div>

    <template v-else>
      <button v-if="seccion !== 'dev'" type="button" class="btn btn-danger rounded-pill mb-2" @click="agregar">{{ seccion === 'sit' ? 'Agregar situación' : 'Agregar caso' }}</button>
      <ul class="list-unstyled mb-0">
        <li v-for="(d, id) in contenido[seccion]" :key="id" class="border-bottom py-3 d-flex justify-content-between gap-3">
          <div>
            <p class="fw-bold mb-1">
              <template v-if="seccion === 'dev'">{{ TEMAS[id] }}</template>
              <template v-else>{{ d.texto }}</template>
              <span v-if="d.de || seccion === 'san'" class="small text-muted fw-normal"> ({{ d.de || (d.tipo === 'ventaja' ? 'Golpe franco' : NOMBRES_JUGADAS[d.tipo]) }})</span>
              <span v-if="d.usar === false" class="badge text-bg-secondary ms-2">No aparece</span>
              <span v-if="cambiada(`${seccion}:${id}`)" class="badge text-bg-warning ms-2">{{ id.startsWith('nueva-') ? 'Agregada' : 'Modificada' }}</span>
            </p>
            <template v-if="seccion === 'dev'">«{{ d.texto }}»<span class="d-block small text-muted">{{ d.tarea }}</span></template>
            <template v-else-if="seccion === 'san'"><strong>{{ SANCIONES[d.correcta] }}.</strong> {{ d.porque }}</template>
            <ul v-else class="list-unstyled mb-0 small">
              <li v-for="o in d.opciones" :key="o.texto"><strong :class="RESULTADOS[o.actitud + 1].color">{{ RESULTADOS[o.actitud + 1].texto }}:</strong> {{ o.texto }}. <span class="text-muted">{{ o.paso }}</span></li>
            </ul>
          </div>
          <button type="button" class="btn btn-outline-secondary rounded-pill align-self-start flex-shrink-0" :aria-label="`Editar: ${seccion === 'dev' ? TEMAS[id] : d.texto}`" @click="editar(`${seccion}:${id}`, d)">Editar</button>
        </li>
      </ul>
    </template>

    <ModalBase :show="!!edicion" :titulo="edicion?.nueva ? SECCIONES[seccion].alta : `Editar: ${SECCIONES[seccion].uno}`" icono="bi-pencil" max-width="560px" :hay-cambios="edicion?.tocada" @close="edicion = null">
      <EditarContenidoCarrera v-if="edicion" :key="edicion.clave" :clave="edicion.clave" :inicial="edicion.datos" :nueva="edicion.nueva" :cambiada="cambiada(edicion.clave)" :guardando="guardando" @cambios="edicion.tocada = true" @guardar="guardar" @restaurar="guardar(null)" />
    </ModalBase>
  </div>
</template>

<script setup>
import { ref, shallowRef, watch, inject, nextTick, onMounted, onBeforeUnmount } from 'vue'
import { api } from '@/api/api'
import ModalBase from '@/components/ModalBase.vue'
import EstadoCargando from '@/components/comunes/EstadoCargando.vue'
import EstadoError from '@/components/comunes/EstadoError.vue'
import SeniaArbitro from '@/components/panel-arbitro/carrera/SeniaArbitro.vue'
import EditarContenidoCarrera from './EditarContenidoCarrera.vue'
import { aplicarContenido, cartelDe, claveJugada, contenido } from '@/utils/carrera/contenido'
import { NOMBRES_JUGADAS, NOMBRES_PREGUNTAS, VERSIONES, crearJugada } from '@/utils/carrera/jugadas'
import { crearPintor } from '@/utils/carrera/pintorCancha'
import { SANCIONES, SENIAS } from '@/utils/carrera/preguntasPartido'

const toast = inject('toast')
const SECCIONES = {
  jug: { nombre: 'Jugadas', uno: 'jugada', que: 'Son las que aparecen en los partidos. Cada vez que se abre una cambian el lugar, el lado y el ritmo.' },
  dev: { nombre: 'Observador', uno: 'devolución', que: 'Lo que dice después de cada partido observado, según lo que más falló.' },
  sit: { nombre: 'Situaciones', uno: 'situación', alta: 'Situación nueva', que: 'Aparecen cada dos jugadas. Cada respuesta cambia el ritmo del partido y la nota del observador.' },
  san: { nombre: 'Sanciones', uno: 'caso', alta: 'Caso nuevo', que: 'Después de cobrar un siete metros, un golpe franco o un cambio, sale uno de estos casos al azar.' },
  senia: { nombre: 'Gestoformas', uno: 'gestoforma', que: 'Las que se preguntan en los partidos y frente al espejo, según el reglamento de julio de 2025.' }
}
const TEMAS = { ...NOMBRES_JUGADAS, ...NOMBRES_PREGUNTAS, manejo: 'Se enganchó con las protestas', seguir: 'Sin errores' }
const RESULTADOS = [{ texto: 'Le resta', color: 'text-danger' }, { texto: 'Ni suma ni resta', color: 'text-muted' }, { texto: 'Le suma', color: 'text-success' }]

const seccion = ref('jug')
const cargando = ref(true)
const error = ref(false)
const cargar = async () => {
  cargando.value = true
  const res = await api.get({ entity: 'carrera_admin', action: 'obtenerContenidoCarrera', payload: {} })
  error.value = !res.ok
  if (res.ok) aplicarContenido(res.payload)
  cargando.value = false
}
const cambiada = (clave) => contenido.cambiadas.includes(clave)

// ── Editar ──
const edicion = ref(null) // { clave, datos, nueva, tocada }
const guardando = ref(false)
const editar = (clave, datos) => { edicion.value = { clave, datos } }
const agregar = () => {
  const datos = seccion.value === 'sit'
    ? { texto: '', usar: true, opciones: [{ texto: '', paso: '', actitud: 1 }, { texto: '', paso: '', actitud: -1 }] }
    : { tipo: 'siete', texto: '', correcta: 'dos', porque: '', usar: true }
  edicion.value = { clave: `${seccion.value}:nueva-${Date.now().toString(36)}`, datos, nueva: true }
}
// datos null: vuelve a lo original o, si la había agregado el admin, se elimina
const guardar = async (datos) => {
  guardando.value = true
  const res = await api.post({ entity: 'carrera_admin', action: 'guardarContenidoCarrera', payload: { clave: edicion.value.clave, datos } })
  guardando.value = false
  if (!res.ok) {
    toast({ tipo: 'danger', titulo: 'No se guardó', mensaje: res.message || 'Probá de nuevo.' })
    return
  }
  edicion.value = null
  toast({ tipo: 'success', titulo: 'Guardado', mensaje: 'Se ve en el juego la próxima vez que alguien entre.' })
  const nuevo = await api.get({ entity: 'carrera_admin', action: 'obtenerContenidoCarrera', payload: {} })
  if (nuevo.ok) aplicarContenido(nuevo.payload)
}

// ── La animación ── Se repite sola. Cuando llega el momento de cobrar, se marca y se queda un instante quieta
const PAUSA = 1.4
const elegida = shallowRef(VERSIONES[0])
const jugada = shallowRef(crearJugada(VERSIONES[0].tipo, VERSIONES[0].mal, VERSIONES[0].variante))
const lenta = ref(false)
const lienzo = ref(null)
let pintor = null
let observador = null
let cuadro = 0
let antes = 0
let t = 0
const ver = (v) => {
  elegida.value = v
  jugada.value = crearJugada(v.tipo, v.mal, v.variante)
  t = 0
}
const paso = (ahora) => {
  t += Math.min((ahora - antes) / 1000, 0.1) * (lenta.value ? 0.4 : 1)
  antes = ahora
  const j = jugada.value
  const corte = j.mal ? (j.ver || j.tf) : j.fin
  if (t > corte + PAUSA) t = 0
  pintor.dibujar(j, Math.min(t, corte), t >= corte, false, { festejo: t >= corte && !j.mal })
  cuadro = requestAnimationFrame(paso)
}
const apagar = () => {
  cancelAnimationFrame(cuadro)
  observador?.disconnect()
}
watch(lienzo, async (cv) => {
  apagar()
  if (!cv) return
  await nextTick()
  pintor = crearPintor(cv)
  observador = new ResizeObserver(() => pintor.medir())
  observador.observe(cv)
  pintor.medir()
  antes = performance.now()
  cuadro = requestAnimationFrame(paso)
})
onMounted(cargar)
onBeforeUnmount(apagar)
</script>

<style scoped>
canvas { display: block; width: 100%; height: min(88vw, 48vh); min-height: 260px; border-radius: 14px; background: #123f7a; }
.senias { display: grid; grid-template-columns: repeat(auto-fill, minmax(140px, 1fr)); gap: 16px; }
@media (min-width: 992px) { .visor { position: sticky; top: 120px; align-self: flex-start; } }
@media (max-width: 991px) { .visor { order: -1; } }
</style>
