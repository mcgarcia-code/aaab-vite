<template>
  <div>
    <h2 class="subtitulo-tarjeta mb-1">Jugadas animadas</h2>
    <p class="small text-muted">Son las que aparecen en los partidos. Cada vez que se abre una cambian el lugar, el lado y el ritmo.</p>
    <div class="row g-3 mb-4">
      <div class="col-lg-5">
        <ul class="list-unstyled mb-0 d-grid gap-2">
          <li v-for="v in VERSIONES" :key="v.tipo + v.variante">
            <button type="button" class="btn w-100 text-start d-flex justify-content-between align-items-center gap-2" :class="elegida === v ? 'btn-danger' : 'btn-outline-secondary'" :aria-pressed="elegida === v" @click="ver(v)"><span>{{ v.nombre }}</span><small>{{ v.mal ? 'Se cobra' : 'Sigue' }}</small></button>
          </li>
        </ul>
      </div>
      <div class="col-lg-7">
        <canvas ref="lienzo" role="img" aria-label="Jugada animada, vista desde arriba"></canvas>
        <p class="fw-bold mt-2 mb-0">{{ jugada.tit }}</p>
        <p class="mb-2">{{ jugada.txt }}</p>
        <div class="d-flex flex-wrap align-items-center gap-3">
          <button type="button" class="btn btn-outline-secondary rounded-pill" @click="ver(elegida)">Ver otra igual</button>
          <div class="form-check form-switch mb-0">
            <input id="jugadaLenta" v-model="lenta" class="form-check-input" type="checkbox" role="switch">
            <label class="form-check-label" for="jugadaLenta">Cámara lenta</label>
          </div>
        </div>
      </div>
    </div>

    <h2 class="subtitulo-tarjeta mb-1">Devoluciones del observador</h2>
    <p class="small text-muted">Le llega una después de cada partido observado, según lo que más falló.</p>
    <dl class="mb-4">
      <div v-for="(d, tema) in DEVOLUCIONES" :key="tema" class="border-bottom py-2">
        <dt>{{ TEMAS[tema] }}</dt>
        <dd class="mb-0">«{{ d.texto }}»<span class="d-block small text-muted">Para mejorar: {{ d.tarea.charAt(0).toLowerCase() }}{{ d.tarea.slice(1) }}.</span></dd>
      </div>
    </dl>

    <h2 class="subtitulo-tarjeta mb-1">Situaciones entre jugada y jugada</h2>
    <p class="small text-muted">Cada respuesta cambia el ritmo del partido y la nota del observador.</p>
    <ul class="list-unstyled mb-0">
      <li v-for="s in SITUACIONES" :key="s.texto" class="border-bottom py-2">
        <p class="fw-bold mb-1">{{ s.texto }}<span v-if="s.de" class="small text-muted fw-normal"> ({{ s.de }})</span></p>
        <ul class="list-unstyled mb-0 small">
          <li v-for="[texto, , actitud, paso] in s.opciones" :key="texto"><strong :class="RESULTADOS[actitud + 1].color">{{ RESULTADOS[actitud + 1].texto }}:</strong> {{ texto }}. <span class="text-muted">{{ paso }}</span></li>
        </ul>
      </li>
    </ul>
  </div>
</template>

<script setup>
import { ref, shallowRef, onMounted, onBeforeUnmount } from 'vue'
import { DEVOLUCIONES, HISTORIAS, MOMENTOS, TECNICOS } from '@/utils/carrera/datos'
import { NOMBRES_JUGADAS, VERSIONES, crearJugada } from '@/utils/carrera/jugadas'
import { crearPintor } from '@/utils/carrera/pintorCancha'

const TEMAS = { ...NOMBRES_JUGADAS, manejo: 'Se enganchó con las protestas', seguir: 'Sin errores' }
const RESULTADOS = [{ texto: 'Le resta', color: 'text-danger' }, { texto: 'Ni suma ni resta', color: 'text-muted' }, { texto: 'Le suma', color: 'text-success' }]
const SITUACIONES = [
  ...MOMENTOS,
  ...Object.values(HISTORIAS).filter(h => h.momento).map(h => ({ ...h.momento, de: h.nombre })),
  ...Object.values(TECNICOS).map(t => ({ ...t.momento, de: `técnico ${t.nombre}` }))
]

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
// Se repite sola. Cuando llega el momento de cobrar, se marca y se queda un instante quieta
const PAUSA = 1.4
const paso = (ahora) => {
  t += Math.min((ahora - antes) / 1000, 0.1) * (lenta.value ? 0.4 : 1)
  antes = ahora
  const j = jugada.value
  const corte = j.mal ? (j.ver || j.tf) : j.fin
  if (t > corte + PAUSA) t = 0
  pintor.dibujar(j, Math.min(t, corte), t >= corte, false)
  cuadro = requestAnimationFrame(paso)
}
onMounted(() => {
  pintor = crearPintor(lienzo.value)
  observador = new ResizeObserver(() => pintor.medir())
  observador.observe(lienzo.value)
  pintor.medir()
  antes = performance.now()
  cuadro = requestAnimationFrame(paso)
})
onBeforeUnmount(() => {
  cancelAnimationFrame(cuadro)
  observador?.disconnect()
})
</script>

<style scoped>
canvas { display: block; width: 100%; height: min(88vw, 48vh); min-height: 260px; border-radius: 14px; background: #123f7a; }
</style>
