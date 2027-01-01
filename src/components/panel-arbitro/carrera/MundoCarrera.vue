<template>
  <div class="mundo" :class="[luz, { cerca, nublado: lluvia }]">
    <div ref="ventana" class="ventana">
    <svg ref="lienzo" :viewBox="camara" class="escena" :class="{ moviendo, ancha: enBarrio && cerca }" :style="enBarrio && cerca ? { width: `${cuadro.w * anchoPunto}px` } : undefined" @click="tocarPiso">
      <EscenarioIso :escena="escena" :colores="coloresDe(vecino || partida)" :anfitrion="vecino ? null : anfitrion" :luz="luz" :lluvia="lluvia" :estacion="estacion" :categoria="CATEGORIAS[partida.cat]" />
      <polygon v-if="destino" :points="puntos([[destino[0], destino[1]], [destino[0] + 1, destino[1]], [destino[0] + 1, destino[1] + 1], [destino[0], destino[1] + 1]])" fill="#ffffff66" />

      <!-- De atrás para adelante -->
      <template v-for="c in capas" :key="c.id">
        <polygon v-if="c.tabique" :points="c.tabique" :fill="c.color" />
        <PersonajeIso v-else-if="c.yo" :partida="partida" :pos="lugarPropio" :mirando="mirando" :escala="escala" :pose="pose" :camina="camina" :cara="emocion.cara" :gesto="emocion.gesto" :ropa="ropaPropia" :paraguas="mojado && !pose" :bufanda="abrigo" />
        <g v-else-if="c.pasa" :opacity="c.visible" pointer-events="none">
          <MuebleIso v-if="c.modelo" :tipo="c.modelo" :x="c.x" :y="c.y" />
          <g v-else :transform="`translate(${proyectar(c.x, c.y)}) scale(${(c.eje === 'x' ? c.sentido : -c.sentido) * escala} ${escala})`"><ellipse rx="19" ry="8" fill="#00000026" /><PersonaCarrera :persona="c.persona" :ropa="c.id === 'corredora' ? 'deporte' : 'calle'" :paraguas="lluvia && c.id !== 'corredora'" :bufanda="abrigo" :pose="c.id === 'corredora' ? 'corre' : 'camina'" /></g>
        </g>
        <g v-else class="objeto" :class="{ tenue: moviendo && moviendo !== c.id }" role="button" tabindex="0" :aria-label="c.nombre" @click.stop="tocar(c.id)" @keydown.enter.prevent="tocar(c.id)" @keydown.space.prevent="tocar(c.id)">
          <template v-if="c.quien || c.persona">
            <circle :cx="en(c)[0]" :cy="en(c)[1] - 46 * escala" :r="50 * escala" fill="transparent" />
            <g :transform="`translate(${en(c)[0]} ${en(c)[1]}) scale(${(en(c)[0] < propio[0] ? escala : -escala) * (c.chica ? 0.72 : 1)} ${escala * (c.chica ? 0.72 : 1)})`">
              <ellipse rx="19" ry="8" fill="#00000026" />
              <PersonaCarrera :persona="c.persona || PERSONAS[c.quien].persona" :ropa="lugar === 'cancha' ? 'arbitro' : 'calle'" :paraguas="mojado" :bufanda="abrigo" :cara="hablandoCon === c.id || !c.quien ? 'feliz' : animoDe(c.quien).cara" :pose="hablandoCon === c.id && corriendo ? 'hace' : 'respira'" />
            </g>
          </template>
          <template v-else>
            <polygon :points="puntos([[c.x, c.y, c.alto], [c.x + c.w, c.y, c.alto], [c.x + c.w, c.y, 0], [c.x + c.w, c.y + c.d, 0], [c.x, c.y + c.d, 0], [c.x, c.y + c.d, c.alto]])" fill="transparent" />
            <MuebleIso :tipo="c.modelo" :x="c.x" :y="c.y" :noche="luz === 'noche'" />
          </template>
        </g>
      </template>

      <polygon v-if="pose === 'cama'" :points="manta" fill="#3f74d1" />
      <polygon v-if="pose === 'ducha'" :points="espuma" fill="#eaf8fcd9" />
      <!-- De noche, todo más oscuro salvo donde hay luz -->
      <g v-if="luz === 'noche'" pointer-events="none">
        <rect :x="cuadro.x - 100" :y="cuadro.y - 100" :width="cuadro.w + 200" :height="cuadro.h + 200" fill="#15124a" :opacity="escena.techo ? 0.2 : 0.42" />
        <template v-if="enBarrio"><MuebleIso v-for="o in casas" :key="o.id" :tipo="o.modelo" :x="o.x" :y="o.y" noche solo-luces /></template>
        <circle v-for="l in luces" :key="l.id" :cx="l.c[0]" :cy="l.c[1]" r="70" fill="url(#luzLampara)" />
        <defs><radialGradient id="luzLampara"><stop offset="0" stop-color="#ffe9a6" stop-opacity=".75" /><stop offset="1" stop-color="#ffe9a6" stop-opacity="0" /></radialGradient></defs>
      </g>

      <text v-for="r in rotulos" :key="r.id" class="rotulo" :class="{ mio: r.mio }" :x="r.x" :y="r.y" pointer-events="none">{{ r.texto }}</text>

      <!-- El silbato sobre la cabeza lleva el color de lo que siente -->
      <g :transform="`translate(${cabeza[0]} ${cabeza[1]})`" pointer-events="none">
        <g v-if="!globo || globo.de" class="silbato">
          <path v-for="n in 2" :key="n" d="M-12-8H4V-1H-12ZM4-8A7.500 7.500 0 1 1-3.500 0L-3.500-3Z" :fill="emocion.color" :stroke="n === 1 ? '#fff' : 'none'" stroke-width="4" stroke-linejoin="round" /><circle cx="4" cy="0" r="2.800" fill="#fff" />
        </g>
        <text v-for="(f, i) in flotantes" :key="f.id" class="flotante" :fill="f.bien ? '#1f7a2c' : '#b3202c'" :y="-14 - i * 15">{{ f.texto }}</text>
      </g>
      <g v-if="globo" :transform="`translate(${lugarGlobo[0]} ${lugarGlobo[1]})`" pointer-events="none" class="globo">
        <path :d="`M${-anchoGlobo / 2 + 8} ${-altoGlobo}H${anchoGlobo / 2 - 8}q8 0 8 8V-14q0 8-8 8H6L0 3L-4-6H${-anchoGlobo / 2 + 8}q-8 0-8-8V${8 - altoGlobo}q0-8 8-8z`" fill="#fff" stroke="#3b2a55" stroke-width="1.500" />
        <text v-for="(r, i) in globo.renglones" :key="i" :y="-altoGlobo + 14 + i * 13" text-anchor="middle" font-size="11.500" font-weight="700" fill="#3b2a55">{{ r }}</text>
      </g>
    </svg>
    </div>
    <div v-if="mojado" class="lluvia" aria-hidden="true"></div>

    <button type="button" class="lupa" :aria-label="cerca ? 'Ver todo el lugar' : 'Acercar'" :aria-pressed="cerca" @click="cerca = !cerca"><i class="bi" :class="cerca ? 'bi-zoom-out' : 'bi-zoom-in'" aria-hidden="true"></i></button>

    <div v-if="objetoMenu && !moviendo" ref="cajaMenu" class="menu" role="menu" :aria-label="objetoMenu.nombre" :style="{ left: `${menuX}px` }" @keydown.esc="menu = null">
      <div class="d-flex flex-shrink-0 justify-content-between align-items-center ps-2 pb-1">
        <span class="lh-sm"><strong>{{ objetoMenu.nombre }}</strong><small v-if="objetoMenu.quien" class="d-block">{{ PERSONAS[objetoMenu.quien].que }} {{ animoDe(objetoMenu.quien).texto }}.</small><small v-else-if="objetoMenu.que" class="d-block">{{ objetoMenu.que }}</small></span>
        <button type="button" class="btn-close p-2 m-1" aria-label="Cerrar" @click="menu = null"></button>
      </div>
      <div class="opciones">
        <button v-for="a in opcionesMenu" :key="a.id" type="button" role="menuitem" :disabled="!!a.motivo" @click="elegir(a.id)"><span>{{ a.nombre }}</span><small>{{ a.motivo || a.efectos }}</small></button>
        <button v-if="lugar === 'casa' && !objetoMenu.quien && !objetoMenu.fijo" type="button" role="menuitem" class="mudar" @click="mudar"><span><i class="bi bi-arrows-move me-1" aria-hidden="true"></i>Mover de lugar</span></button>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, watch, nextTick, onMounted, provide } from 'vue'
import EscenarioIso from './EscenarioIso.vue'
import MuebleIso from './MuebleIso.vue'
import PersonaCarrera from './PersonaCarrera.vue'
import PersonajeIso from './PersonajeIso.vue'
import { ACCIONES, ANIMOS, CATEGORIAS, PERSONAS } from '@/utils/carrera/datos'
import { ALTO_PARED, MEDIO_ALTO, MEDIO_ANCHO, desproyectar, proyectar, puntos } from '@/utils/carrera/iso'
import { MODELOS } from '@/utils/carrera/modelos'
import { coloresDe, efectosDe, estaLesionado, estacionDe, llueve, lugarDe, luzDelDia, porQueNo, textoEfectos } from '@/utils/carrera/vida'

// La escena: el lugar, las cosas que se tocan, el personaje, los globos y el menú de cada cosa
const props = defineProps({
  partida: { type: Object, required: true },
  lugar: { type: String, required: true },
  anfitrion: { type: [String, Number], default: null }, // un compañero o el ID de otro árbitro
  barrio: { type: Object, required: true }, // { vecinos, partidos }
  objetos: { type: Array, required: true }, // los que hay ahora en este lugar
  pos: { type: Object, required: true }, // en baldosas
  mirando: { type: Number, default: 1 },
  actual: { type: Object, default: null },
  emocion: { type: Object, required: true },
  flotantes: { type: Array, default: () => [] },
  globo: { type: Object, default: null },
  corriendo: { type: Boolean, default: true },
  transito: { type: Array, default: () => [] }, // autos y vecinos que pasan por el barrio
  moviendo: { type: String, default: '' } // mueble que está acomodando
})
const emit = defineEmits(['hacer', 'caminar', 'mover', 'poner'])

const vecino = computed(() => props.lugar === 'vecino' ? props.barrio.vecinos.find(v => v.id === props.anfitrion) : null)
const escena = computed(() => lugarDe(props.lugar, props.barrio, vecino.value || props.partida))
const enBarrio = computed(() => props.lugar === 'barrio')
const escala = computed(() => escena.value.escala || 0.6) // de las personas
const altoPersona = computed(() => 110 * escala.value)
const animoDe = (quien) => {
  const animo = ANIMOS[props.partida.gente[quien].animo] || ANIMOS.bien
  return estaLesionado(props.partida, quien) ? { cara: 'mal', texto: 'Se está recuperando de una lesión' } : animo
}
const luz = computed(() => luzDelDia(props.partida.min))
const estacion = computed(() => estacionDe(props.partida.min))
provide('estacion', estacion)
const lluvia = computed(() => llueve(props.partida.min))
const mojado = computed(() => lluvia.value && !escena.value.techo)
const abrigo = computed(() => !!estacion.value.frio && !escena.value.techo)
const casas = computed(() => props.objetos.filter(o => MODELOS[o.modelo]?.pintado))
const luces = computed(() => props.objetos.filter(o => MODELOS[o.modelo]?.luz).map(o => ({ id: o.id, c: proyectar(o.x + 0.5, o.y + 0.5, MODELOS[o.modelo].luz) })))

// ── Cámara ── Entero, o de cerca siguiendo al personaje
// El barrio de cerca es más ancho que la pantalla y se recorre arrastrando; en el celular arranca así
const cerca = ref(false)
const ventana = ref(null)
const anchoPunto = window.matchMedia('(max-width: 575.98px)').matches ? 0.8 : 1.15
watch(enBarrio, (si) => { cerca.value = si && window.matchMedia('(max-width: 575.98px)').matches }, { immediate: true })
const cuadro = computed(() => {
  const { ancho, largo, techo } = escena.value
  const arriba = techo ? ALTO_PARED + 14 : 74
  return { x: -largo * MEDIO_ANCHO - 10, y: -arriba, w: (ancho + largo) * MEDIO_ANCHO + 20, h: (ancho + largo) * MEDIO_ALTO + arriba + 14 }
})
const camara = computed(() => {
  const { x, y, w, h } = cuadro.value
  if (!cerca.value || enBarrio.value) return `${x} ${y} ${w} ${h}`
  const [cx, cy] = propio.value
  const k = 0.56
  return `${Math.max(x, Math.min(x + w - w * k, cx - w * k / 2))} ${Math.max(y, Math.min(y + h - h * k, cy - 30 - h * k / 2))} ${w * k} ${h * k}`
})

// ── El personaje ──
const haciendo = computed(() => props.actual?.fase === 'hace')
const usado = computed(() => haciendo.value ? props.objetos.find(o => o.id === props.actual.objeto) : null)
const pose = computed(() => haciendo.value ? ACCIONES[props.actual.accion].pose || 'hace' : '')
const ropaPropia = computed(() => props.lugar === 'cancha' ? 'arbitro' : props.lugar === 'parque' || pose.value === 'bici' ? 'deporte' : 'calle')
const camina = computed(() => props.corriendo && (props.actual?.fase === 'camina' || pose.value === 'ruta'))
// Dentro del mueble (cama, sillón, ducha, bici) o parado donde llegó
const lugarPropio = computed(() => {
  const u = usado.value
  if (u?.apoyo && ['cama', 'sienta', 'ducha', 'bici'].includes(pose.value)) return { x: u.x + u.apoyo[0], y: u.y + u.apoyo[1], z: u.apoyo[2], dentro: true }
  return { ...props.pos, z: 0 }
})
const propio = computed(() => proyectar(lugarPropio.value.x, lugarPropio.value.y, lugarPropio.value.z))
const cabeza = computed(() => [propio.value[0], propio.value[1] - ({ cama: 26, piso: 34, sienta: 58 }[pose.value] || altoPersona.value + 8)])
// La ventana sigue al personaje cuando camina
const centrar = () => {
  const v = ventana.value
  if (!v || !enBarrio.value || !cerca.value) return
  const { x, y, w, h } = cuadro.value
  v.scrollLeft = (propio.value[0] - x) / w * v.scrollWidth - v.clientWidth / 2
  v.scrollTop = (propio.value[1] - y) / h * v.scrollHeight - v.clientHeight / 2
}
watch(propio, centrar)
watch([enBarrio, cerca], () => nextTick(centrar))
onMounted(centrar)
const manta = computed(() => {
  const u = usado.value
  return u ? puntos([[u.x + 0.12, u.y + 0.62, 21], [u.x + 1.88, u.y + 0.62, 21], [u.x + 1.88, u.y + 1.93, 19], [u.x + 0.12, u.y + 1.93, 19]]) : ''
})
const espuma = computed(() => {
  const u = usado.value
  return u ? puntos([[u.x, u.y + 1, 5], [u.x + 1, u.y + 1, 5], [u.x + 1, u.y, 5], [u.x + 1, u.y, 34], [u.x + 1, u.y + 1, 34], [u.x, u.y + 1, 34]]) : ''
})

// ── Orden de dibujo ── Lo que está más cerca de quien mira va último
const en = (o) => proyectar(o.x + 0.5, o.y + 0.5)
const capas = computed(() => {
  const lista = props.objetos.map(o => ({ ...o, orden: o.plano ? -2 : o.fondo ? -1 : o.x + o.w / 2 + o.y + o.d / 2 }))
  const yo = lugarPropio.value
  if (enBarrio.value) for (const t of props.transito) lista.push({ ...t, pasa: true, orden: t.modelo ? t.x + t.y + t.largo / 2 + 0.4 : t.x + t.y })
  lista.push({ id: 'yo', yo: true, orden: yo.dentro ? usado.value.x + usado.value.w / 2 + usado.value.y + usado.value.d / 2 + 0.01 : yo.x + yo.y })
  // Las paredes bajas van por tramos de una baldosa, para que el personaje pase por delante o por detrás
  for (const [eje, l, desde, hasta] of escena.value.tabiques || []) {
    for (let i = desde; i < hasta; i++) {
      const [a, b] = eje === 'x' ? [[l, i], [l, i + 1]] : [[i, l], [i + 1, l]]
      lista.push({ id: `t${eje}${l}${i}`, orden: l + i + 0.5, tabique: puntos([[...a, 0], [...b, 0], [...b, 15], [...a, 15]]), color: eje === 'x' ? '#e9d8c4' : '#fff3e2' })
    }
  }
  return lista.sort((a, b) => a.orden - b.orden)
})

const rotulos = computed(() => props.objetos.filter(o => o.rotulo).map(o => {
  const [x, y] = proyectar(o.x + o.w / 2, o.y + o.d / 2, o.alto + 4)
  return { id: o.id, x, y, texto: o.rotulo, mio: o.id === 'miCasa' }
}))

// ── Globos ──
const hablandoCon = computed(() => haciendo.value ? props.actual.objeto : '')
const anchoGlobo = computed(() => Math.max(46, ...(props.globo?.renglones || []).map(r => r.length * 6.4 + 20)))
const altoGlobo = computed(() => (props.globo?.renglones.length || 1) * 13 + 14)
const lugarGlobo = computed(() => {
  const otro = props.objetos.find(o => o.id === props.globo?.de)
  const [x, y] = otro ? [en(otro)[0], en(otro)[1] - altoPersona.value] : [cabeza.value[0], cabeza.value[1] + 6]
  const { x: izq, w } = cuadro.value
  const medio = anchoGlobo.value / 2 + 4
  return [Math.max(izq + medio, Math.min(izq + w - medio, x)), Math.max(cuadro.value.y + altoGlobo.value + 4, y)]
})

// ── Tocar ──
const lienzo = ref(null)
const menu = ref(null) // id de la cosa
const ANCHO_MENU = 248
const menuX = ref(4)
const cajaMenu = ref(null)
const objetoMenu = computed(() => props.objetos.find(o => o.id === menu.value))
watch(() => [props.lugar, props.anfitrion], () => { menu.value = null })
const tocar = async (id) => {
  if (props.moviendo) return
  menu.value = menu.value === id ? null : id
  const o = props.objetos.find(x => x.id === id)
  const marco = ventana.value.getBoundingClientRect()
  const punto = new DOMPoint(...proyectar(o.x + o.w / 2, o.y + o.d / 2)).matrixTransform(lienzo.value.getScreenCTM())
  menuX.value = Math.max(4, Math.min(marco.width - ANCHO_MENU - 4, punto.x - marco.left - ANCHO_MENU / 2))
  await nextTick()
  cajaMenu.value?.querySelector('[role=menuitem]')?.focus({ preventScroll: true })
}
const destino = ref(null) // la baldosa que tocó, para que se vea
let borrarDestino = 0
const tocarPiso = (ev) => {
  if (menu.value) {
    menu.value = null
    return
  }
  const p = new DOMPoint(ev.clientX, ev.clientY).matrixTransform(lienzo.value.getScreenCTM().inverse())
  const [x, y] = desproyectar(p.x, p.y).map(Math.floor)
  if (x < 0 || y < 0 || x >= escena.value.ancho || y >= escena.value.largo) return
  if (props.moviendo) return emit('poner', [x, y])
  destino.value = [x, y]
  clearTimeout(borrarDestino)
  borrarDestino = setTimeout(() => { destino.value = null }, 500)
  if (props.lugar !== 'trabajo') emit('caminar', [x, y])
}
const opcionesMenu = computed(() => objetoMenu.value.acciones.map(id => ({
  id,
  nombre: ACCIONES[id].nombre,
  motivo: porQueNo(props.partida, id, objetoMenu.value.quien),
  efectos: textoEfectos(efectosDe(props.partida, id, objetoMenu.value.quien))
})))
const elegir = (accion) => {
  emit('hacer', menu.value, accion)
  menu.value = null
}
const mudar = () => {
  emit('mover', menu.value)
  menu.value = null
}
</script>

<style scoped>
.mundo { position: relative; background: linear-gradient(#7fd0f2, #c9eefb); transition: background 1s; }
.mundo.tarde { background: linear-gradient(#f0855f, #ffcf8f); }
.mundo.noche { background: linear-gradient(#1f1b52, #4a3f8f); }
.mundo.dia.nublado { background: linear-gradient(#8ea3b5, #c6d2da); }
.mundo.tarde.nublado { background: linear-gradient(#8b7480, #c9a58f); }
/* La lluvia baja un dibujo entero y vuelve a empezar */
.lluvia { position: absolute; inset: 0; overflow: hidden; pointer-events: none; background: #2c3e6026; }
.lluvia::before { content: ''; position: absolute; inset: -160px 0 0; background: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='120' height='160'%3E%3Cpath d='M12 8l-4 20M48 60l-4 20M90 20l-4 20M70 110l-4 20M26 120l-4 20M108 84l-4 20M60 4l-3 14M100 132l-3 14M34 40l-3 14' stroke='%23eaf6ff' stroke-opacity='.75' stroke-width='1.6' stroke-linecap='round'/%3E%3C/svg%3E"); animation: llueve 0.55s linear infinite; }
@keyframes llueve { to { transform: translateY(160px); } }
.escena { display: block; width: 100%; height: auto; max-height: 68vh; user-select: none; -webkit-tap-highlight-color: transparent; }
.ventana { overflow: auto; max-height: 68vh; scrollbar-width: none; }
.escena.ancha { max-width: none; max-height: none; }
.rotulo { font-size: 15px; font-weight: 800; text-anchor: middle; fill: #3b2a55; paint-order: stroke; stroke: #fff; stroke-width: 4px; stroke-linejoin: round; }
.rotulo.mio { fill: #b3202c; }
.escena.moviendo { cursor: crosshair; }
.escena.moviendo .objeto { pointer-events: none; }
.tenue { opacity: 0.45; }
.objeto { cursor: pointer; outline: none; }
.objeto:focus-visible { filter: drop-shadow(0 0 1.5px #fff) drop-shadow(0 0 3px #ffc93c); }
@media (hover: hover) { .objeto:hover { filter: drop-shadow(0 0 1.5px #fff) drop-shadow(0 0 3px #ffc93c); } }
.silbato { animation: flota 1.4s infinite alternate ease-in-out; }
.globo { animation: aparece 0.18s ease-out; }
.flotante { font-size: 13px; font-weight: 800; text-anchor: middle; paint-order: stroke; stroke: #fff; stroke-width: 3.5px; opacity: 0; animation: sube 2.4s ease-out; }
@keyframes flota { to { transform: translateY(-4px); } }
@keyframes aparece { from { opacity: 0; } }
@keyframes sube { 0% { opacity: 0; } 12%, 75% { opacity: 1; } 100% { opacity: 0; transform: translateY(-26px); } }
.lupa { position: absolute; top: 8px; right: 8px; width: 44px; height: 44px; border: 0; border-radius: 50%; background: #fff8ec; color: #3b2a55; font-size: 1.1rem; }

.menu { position: absolute; z-index: 5; bottom: 8px; width: 248px; max-height: calc(100% - 16px); display: flex; flex-direction: column; padding: 6px; border-radius: 16px; background: #fff8ec; color: #3b2a55; box-shadow: 0 8px 24px #1c123666; }
@media (max-width: 575.98px) { .menu { top: 8px; bottom: auto; max-height: 340px; } }
.opciones { display: grid; grid-auto-rows: max-content; gap: 4px; min-height: 0; overflow-y: auto; }
.menu button[role=menuitem] { display: grid; min-height: 44px; align-content: center; padding: 5px 12px; border: 0; border-radius: 11px; background: #efe0f7; color: inherit; font-weight: 700; line-height: 1.15; text-align: left; }
.menu small { font-weight: 500; font-size: 0.8rem; }
.menu button.mudar { background: #ffe6b8; }
.menu button[role=menuitem]:disabled { opacity: 0.55; }
.menu button[role=menuitem]:hover:enabled, .menu button[role=menuitem]:focus-visible { background: #ffd978; }
@media (prefers-reduced-motion: reduce) { .silbato, .globo, .lluvia::before { animation: none; } }
</style>
