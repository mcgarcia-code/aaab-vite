<template>
  <div class="mundo" :class="luz">
    <svg viewBox="0 0 480 400" class="escena" @click="menu = null">
      <CieloCarrera :luz="luz" />
      <component :is="ESCENAS[lugar]" :en-uso="haciendo ? actual.objeto : ''" :categoria="categoria" />
      <ObjetoMundo v-for="o in personas" :id="o.id" :key="o.id">
        <g :transform="`translate(${o.x} ${o.y})`"><PersonaCarrera :persona="PERSONAS[o.quien].persona" :cara="actual?.accion === 'discutir' && haciendo ? 'bronca' : 'feliz'" :pose="haciendo && actual.objeto === o.id ? 'hace' : ''" /></g>
      </ObjetoMundo>

      <!-- El personaje -->
      <g :transform="lugarPersonaje">
        <PersonaCarrera :class="{ 'va-y-viene': pose === 'pista' }" :persona="yo" :cara="emocion.cara" :ojos-cerrados="['cama', 'piso'].includes(pose)" :pose="poseDibujo" />
      </g>
      <path v-if="pose === 'cama'" d="M176 156H232Q240 156 240 166V186H176Z" fill="#4f7fd1" />
      <path v-if="pose === 'ducha'" d="M27 150h50v44H27z" fill="#eaf8fcd9" />
      <!-- El silbato sobre la cabeza lleva el color de lo que siente -->
      <g :transform="`translate(${pos.x} ${pos.y - altoCabeza})`" aria-hidden="true">
        <g class="silbato">
          <path d="M-15-9H5V-1H-15ZM5-9A9 9 0 1 1-4 0L-4-3Z" :fill="emocion.color" stroke="#fff" stroke-width="5" stroke-linejoin="round" />
          <path d="M-15-9H5V-1H-15ZM5-9A9 9 0 1 1-4 0L-4-3Z" :fill="emocion.color" />
          <circle cx="5" cy="0" r="3.500" fill="#fff" />
        </g>
        <text v-for="(f, i) in flotantes" :key="f.id" class="flotante" :fill="f.bien ? '#1f7a2c' : '#b3202c'" :x="corrido" :y="-18 - i * 18">{{ f.texto }}</text>
      </g>
    </svg>

    <div v-if="menu && objetoMenu" ref="cajaMenu" class="menu" role="menu" :aria-label="objetoMenu.nombre" :style="lugarMenu" @keydown.esc="menu = null">
      <div class="d-flex justify-content-between align-items-center ps-2">
        <strong>{{ objetoMenu.nombre }}</strong>
        <button type="button" class="btn-close p-2 m-1" aria-label="Cerrar" @click="menu = null"></button>
      </div>
      <button v-for="a in opcionesMenu" :key="a.id" type="button" role="menuitem" :disabled="!!a.motivo" @click="elegir(a.id)">
        <span>{{ a.nombre }}</span><small>{{ a.motivo || a.efectos }}</small>
      </button>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, provide, watch, nextTick } from 'vue'
import CieloCarrera from './CieloCarrera.vue'
import LugarCancha from './LugarCancha.vue'
import LugarCasa from './LugarCasa.vue'
import LugarParque from './LugarParque.vue'
import LugarSede from './LugarSede.vue'
import ObjetoMundo from './ObjetoMundo.vue'
import PersonaCarrera from './PersonaCarrera.vue'
import { ACCIONES, CATEGORIAS, PERSONAS } from '@/utils/carrera/datos'
import { efectosDe, luzDelDia, porQueNo, textoEfectos } from '@/utils/carrera/vida'

// La escena: el lugar, las cosas que se tocan, el personaje y el menú de cada cosa
const props = defineProps({
  partida: { type: Object, required: true },
  lugar: { type: String, required: true },
  objetos: { type: Array, required: true }, // los que hay ahora en este lugar
  pos: { type: Object, required: true },
  mirando: { type: Number, default: 1 },
  actual: { type: Object, default: null },
  emocion: { type: Object, required: true },
  flotantes: { type: Array, default: () => [] },
  corriendo: { type: Boolean, default: true }
})
const emit = defineEmits(['hacer'])

const ESCENAS = { casa: LugarCasa, parque: LugarParque, sede: LugarSede, cancha: LugarCancha }
const yo = computed(() => props.partida.yo)
const luz = computed(() => luzDelDia(props.partida.min))
const categoria = computed(() => CATEGORIAS[props.partida.cat])
const personas = computed(() => props.objetos.filter(o => o.quien))

// ── Cómo se dibuja según lo que hace ──
const haciendo = computed(() => props.actual?.fase === 'hace')
const pose = computed(() => haciendo.value ? ACCIONES[props.actual.accion].pose || 'hace' : '')
const poseDibujo = computed(() => {
  if (!props.corriendo) return ''
  if (props.actual?.fase === 'camina') return 'camina'
  return { hace: 'hace', corre: 'corre', pista: 'corre' }[pose.value] || ''
})
const lugarPersonaje = computed(() => {
  const { x, y } = props.pos
  if (pose.value === 'cama') return 'translate(256 173) rotate(-90)'
  if (pose.value === 'piso') return `translate(${x + 45} ${y - 14}) rotate(-90)`
  if (pose.value === 'sienta') return `translate(${x} ${y - 10})`
  return `translate(${x} ${y}) scale(${props.mirando} 1)`
})
const altoCabeza = computed(() => ({ cama: 70, piso: 50 }[pose.value] || 114))
const corrido = computed(() => Math.max(0, 85 - props.pos.x) - Math.max(0, props.pos.x - 395)) // que no se corten en los bordes

// ── Menú de cada cosa ──
const menu = ref(null) // id del objeto
const cajaMenu = ref(null)
const objetoMenu = computed(() => props.objetos.find(o => o.id === menu.value))
watch(() => props.lugar, () => { menu.value = null })
provide('mundoCarrera', {
  objetos: computed(() => props.objetos),
  tocar: async (id) => {
    menu.value = menu.value === id ? null : id
    await nextTick()
    cajaMenu.value?.querySelector('[role=menuitem]')?.focus({ preventScroll: true })
  }
})
const opcionesMenu = computed(() => objetoMenu.value.acciones.map(id => ({
  id,
  nombre: ACCIONES[id].nombre,
  motivo: porQueNo(props.partida, id),
  efectos: textoEfectos(efectosDe(props.partida, id, objetoMenu.value.quien))
})))
const lugarMenu = computed(() => {
  const { x, y, alto } = objetoMenu.value
  return { left: `clamp(4px, calc(${x / 4.8}% - 120px), calc(100% - 244px))`, top: `${Math.min(52, (y - alto) / 4)}%` }
})
const elegir = (accion) => {
  emit('hacer', menu.value, accion)
  menu.value = null
}
</script>

<style scoped>
.mundo { position: relative; --cielo: #63bfe6; background: var(--cielo); border-radius: 16px; transition: background 1s; }
.mundo.tarde { --cielo: #f59a5b; }
.mundo.noche { --cielo: #3a3377; }
.escena { display: block; width: 100%; height: auto; border-radius: 16px; user-select: none; }
.silbato { animation: flota 1.4s infinite alternate ease-in-out; }
.va-y-viene { animation: corrida 2.4s infinite alternate ease-in-out; }
.flotante { font-size: 15px; font-weight: 800; text-anchor: middle; paint-order: stroke; stroke: #fff; stroke-width: 4px; opacity: 0; animation: sube 2s ease-out; }
@keyframes flota { to { transform: translateY(-4px); } }
@keyframes corrida { from { transform: translateX(-70px); } to { transform: translateX(80px); } }
@keyframes sube { 0% { opacity: 0; } 15%, 70% { opacity: 1; } 100% { opacity: 0; transform: translateY(-34px); } }

.menu { position: absolute; z-index: 5; width: 240px; padding: 6px; display: grid; gap: 4px; border-radius: 14px; background: #fffaf0; color: #2a1d3d; box-shadow: 0 8px 24px #1c123666; }
.menu button[role=menuitem] { display: grid; min-height: 44px; align-content: center; padding: 5px 12px; border: 0; border-radius: 10px; background: #efe3f7; color: inherit; font-weight: 700; line-height: 1.15; text-align: left; }
.menu button[role=menuitem] small { font-weight: 500; font-size: 0.8rem; }
.menu button[role=menuitem]:disabled { opacity: 0.55; }
.menu button[role=menuitem]:hover:enabled, .menu button[role=menuitem]:focus-visible { background: #ffe08a; }
@media (prefers-reduced-motion: reduce) { .silbato, .va-y-viene { animation: none; } }
</style>
