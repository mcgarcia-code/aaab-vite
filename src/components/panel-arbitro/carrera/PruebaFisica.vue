<template>
  <div v-if="fase === 'previa'">
    <p>Ida y vuelta entre dos líneas, cada vez más rápido. Tocá <strong>Girar</strong> cuando pise la zona amarilla. Con tres errores termina.</p>
    <p>{{ zona > 0.22 ? 'Está en buena forma: la zona es ancha.' : 'Le falta entrenar o descansar: la zona es angosta.' }}</p>
    <button type="button" class="btn btn-danger rounded-pill fw-bold px-4" @click="empezar">Largar</button>
  </div>
  <div v-else-if="fase === 'final'">
    <p class="fs-5 fw-bold mb-1">{{ vueltas }} {{ vueltas === 1 ? 'vuelta' : 'vueltas' }}: nota {{ textoNota(notaFisico(vueltas)) }}</p>
    <button type="button" class="btn btn-danger rounded-pill fw-bold px-4 mt-2" @click="emit('fin', vueltas)">Seguir</button>
  </div>
  <div v-else>
    <div class="d-flex justify-content-between fw-bold mb-2"><span>Vuelta {{ vueltas + 1 }} de {{ MAXIMO }}</span><span>{{ errores }} de {{ ERRORES }} errores</span></div>
    <svg viewBox="0 0 320 150" class="pista" role="img" aria-label="Persona corriendo entre dos líneas">
      <rect width="320" height="70" fill="#8fd3f0" /><rect y="60" width="320" height="90" fill="#7cc860" /><rect y="84" width="320" height="50" fill="#d2694a" />
      <rect :x="sentido > 0 ? 290 - zona * LARGO : 30" y="84" :width="zona * LARGO" height="50" fill="#ffc93c" />
      <rect x="28" y="80" width="4" height="58" fill="#fff" /><rect x="288" y="80" width="4" height="58" fill="#fff" />
      <g :transform="`translate(${x} 122) scale(${sentido * 0.72} .72)`"><ellipse rx="19" ry="6" fill="#00000030" /><PersonaCarrera :persona="persona" ropa="deporte" cara="bien" pose="corre" /></g>
    </svg>
    <p class="text-center fw-bold my-2" role="status">{{ mensaje }}</p>
    <div class="text-center"><button type="button" class="girar" @pointerdown.prevent="girar" @keydown.enter.prevent="!$event.repeat && girar()" @keydown.space.prevent="!$event.repeat && girar()">Girar</button></div>
  </div>
</template>

<script setup>
import { ref, computed, onBeforeUnmount } from 'vue'
import PersonaCarrera from './PersonaCarrera.vue'
import { pitar, prepararSonido, sonarPique } from '@/utils/carrera/sonidos'
import { notaFisico, textoNota } from '@/utils/carrera/vida'

// La prueba física: girar justo sobre la línea. El estado físico y la energía ensanchan la zona
const props = defineProps({
  persona: { type: Object, required: true },
  fisico: { type: Number, required: true },
  energia: { type: Number, required: true }
})
const emit = defineEmits(['fin']) // fin: cuántas vueltas hizo

const MAXIMO = 18
const ERRORES = 3
const LARGO = 260
const zona = 0.15 + props.fisico / 100 * 0.12 + Math.min(props.energia, 60) / 60 * 0.05

const fase = ref('previa')
const vueltas = ref(0)
const errores = ref(0)
const sentido = ref(1)
const avance = ref(0) // de 0 a 1 en esta vuelta
const mensaje = ref('')
const x = computed(() => sentido.value > 0 ? 30 + avance.value * LARGO : 290 - avance.value * LARGO)

let cuadro = 0
let antes = 0
const dura = () => Math.max(0.85, 2 - vueltas.value * 0.065) // segundos de cada tramo
const empezar = () => {
  prepararSonido()
  pitar()
  fase.value = 'corre'
  antes = performance.now()
  cuadro = requestAnimationFrame(paso)
}
const otroTramo = () => {
  sentido.value *= -1
  avance.value = 0
  if (errores.value < ERRORES && vueltas.value < MAXIMO) return
  cancelAnimationFrame(cuadro)
  pitar()
  fase.value = 'final'
}
const fallar = (texto) => {
  errores.value++
  mensaje.value = texto
  otroTramo()
}
const paso = (ahora) => {
  avance.value += Math.max(0, Math.min((ahora - antes) / 1000, 0.1)) / dura()
  antes = ahora
  cuadro = requestAnimationFrame(paso)
  if (avance.value >= 1.04) fallar('Se pasó de la línea')
}
const girar = () => {
  if (fase.value !== 'corre') return
  if (avance.value < 0.3) return // un doble toque no cuenta como error
  if (avance.value < 1 - zona) return fallar('Giró antes de la línea')
  vueltas.value++
  mensaje.value = '¡Bien!'
  sonarPique()
  otroTramo()
}
onBeforeUnmount(() => cancelAnimationFrame(cuadro))
</script>

<style scoped>
.pista { display: block; width: 100%; border-radius: 14px; }
.girar { width: 112px; height: 112px; border: 5px solid #fff; border-radius: 50%; background: #d92d3a; color: #fff; font-size: 1.2rem; font-weight: 800; box-shadow: 0 0 0 1px #0002, 0 7px 0 #8d0f18; touch-action: manipulation; }
.girar:active { transform: translateY(4px); box-shadow: 0 0 0 1px #0002, 0 3px 0 #8d0f18; }
</style>
