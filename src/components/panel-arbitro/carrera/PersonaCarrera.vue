<template>
  <!-- Persona de frente, parada en (0, 0) y de 98 de alto -->
  <g :class="[pose, gesto && `gesto-${gesto}`]">
    <circle v-if="persona.peinado === 'Afro'" cx="0" cy="-87" r="21" :fill="persona.pelo" />
    <path v-if="persona.peinado === 'Colita'" d="M8-94Q28-94 25-70Q22-60 17-70Q19-82 8-86Z" :fill="persona.pelo" />
    <path v-if="persona.peinado === 'Flequillo'" d="M-16-82C-19-99 19-99 16-82L18-67Q0-60-18-67Z" :fill="persona.pelo" />
    <path v-if="persona.peinado === 'Largo'" d="M-16-82C-19-99 19-99 16-82L18-58Q9-54 8-62L-8-62Q-9-54-18-58Z" :fill="persona.pelo" />
    <circle v-for="([x, y, r], i) in ATRAS[persona.peinado] || []" :key="`a${i}`" :cx="x" :cy="y" :r="r" :fill="persona.pelo" />
    <g v-if="!soloCabeza">
    <g v-for="lado in [-1, 1]" :key="lado" :transform="`scale(${lado} 1)`">
      <g :class="lado < 0 ? 'pierna-izq' : 'pierna-der'" :transform="sentado ? 'translate(0 -10) scale(1 .7)' : undefined">
        <path d="M6-36V-5" :stroke="persona.piel" stroke-width="8" />
        <path v-if="ropa !== 'calle'" d="M6-16V-6" stroke="#fff" stroke-width="8" />
        <path v-else-if="prenda !== 'Vestido'" d="M6-36V-6" stroke="#3f5788" stroke-width="9.500" />
        <path d="M11 0q0-7-6-7H1v7z" :fill="ropa === 'arbitro' ? '#22202b' : '#f4f1ea'" :stroke="ropa === 'arbitro' ? 'none' : '#22202b'" stroke-width=".8" />
      </g>
      <g v-if="!ENCIMA[gesto]" :class="lado < 0 ? 'brazo-izq' : 'brazo-der'" fill="none" stroke-linecap="round" stroke-linejoin="round">
        <path :d="gesto === 'jarra' ? 'M13-60L25-50L14-42' : 'M13-60L18-38'" :stroke="persona.piel" stroke-width="6.5" />
        <path :d="gesto === 'jarra' ? (mangaLarga ? 'M13-60L25-50L18-45' : 'M13-60L20-54') : mangaLarga ? 'M13-60L17.500-42' : 'M13-60L16-49'" :stroke="tela" stroke-width="9" />
      </g>
    </g>
    <path v-if="ropa !== 'calle'" d="M-12-43H12L13-27H1.500L0-34L-1.500-27H-13Z" :fill="ropa === 'deporte' ? '#2f4a8a' : '#22202b'" />
    <path v-else-if="prenda === 'Vestido'" d="M-12-44H12L17-20Q0-15-17-20Z" :fill="tela" />
    <path v-else d="M-11-43H11V-34H-11Z" fill="#3f5788" />
    <path d="M-9-66H9Q15-65 14-58L12-40H-12L-14-58Q-15-65-9-66Z" :fill="tela" />
    <path d="M4-66H9Q15-65 14-58L12-40H7Z" fill="#00000022" />
    <path d="M-5-66L0-59L5-66Z" :fill="persona.piel" />
    <template v-if="ropa === 'arbitro'">
      <path d="M-6-65Q-3-52 1-51" stroke="#fff" fill="none" stroke-width="1.5" />
      <rect x="-1" y="-53" width="7" height="4.5" rx="2" :fill="persona.accesorio === 'silbatoOro' ? '#ffc21f' : '#d92d3a'" />
    </template>
    <path v-else-if="ropa === 'deporte'" d="M-13-54H13V-50H-12.500Z" fill="#ffffffb0" />
    <g v-else-if="prenda === 'Camisa'" stroke="#ffffffc0" stroke-width="1.400" fill="none"><path d="M0-59V-41" /><path d="M-7-66L-3-58L0-60L3-58L7-66" stroke-linejoin="round" /></g>
    <g v-else-if="prenda === 'Buzo'" stroke="#00000033" stroke-width="1.500" fill="none"><path d="M-8-41L-6-49H6L8-41" /><path d="M-3-60V-54M3-60V-54" stroke="#fff" /></g>
    <g v-else-if="prenda === 'Campera'"><path d="M-4-65H4L3-40H-3Z" fill="#f4f1ea" /><path d="M-4-65L-3-40M4-65L3-40" stroke="#00000040" stroke-width="1.300" /></g>
    <path v-if="bufanda" d="M-10-68Q0-59 10-68V-62Q0-54-10-62ZM4-61L9-61L10-46L4-46Z" fill="#d6303d" />
    </g>
    <g class="cabeza">
    <circle cx="0" cy="-80" r="15" :fill="persona.piel" />
    <path v-if="persona.barba" d="M-14.500-79Q-13-64 0-64.500T14.500-79Q11-73 6-75Q0-77-6-75Q-11-73-14.500-79Z" :fill="persona.pelo" />
    <g v-if="gesto === 'tapa' || cara === 'feliz'" fill="#ff5a6a" :opacity="gesto === 'tapa' ? 0.55 : 0.25"><circle cx="-9.500" cy="-74" r="3" /><circle cx="9.500" cy="-74" r="3" /></g>
    <path d="M6-94A15 15 0 0 1 4-65.500A22 22 0 0 0 6-94Z" fill="#00000014" />
    <g v-if="ojosCerrados" stroke="#221a1a" stroke-width="1.8" stroke-linecap="round"><path d="M-8-79h5M3-79h5" /></g>
    <g v-else class="ojos" fill="#221a1a"><circle cx="-5.5" cy="-79" r="2" /><circle cx="5.5" cy="-79" r="2" /></g>
    <path v-if="gesto === 'encorvado' && !ojosCerrados" d="M-8.500-82a3 3 0 0 1 6 0zM2.500-82a3 3 0 0 1 6 0z" :fill="persona.piel" stroke="#221a1a" stroke-width=".8" />
    <path v-if="CEJAS[cara]" :d="CEJAS[cara]" stroke="#221a1a" stroke-width="1.8" fill="none" stroke-linecap="round" />
    <path :d="BOCAS[cara] || BOCAS.bien" stroke="#7a2b2b" stroke-width="1.8" :fill="cara === 'feliz' ? '#fff' : 'none'" stroke-linecap="round" stroke-linejoin="round" />
    <g v-if="persona.lentes" fill="#ffffff55" stroke="#22202b" stroke-width="1.5"><circle cx="-5.5" cy="-79" r="4.5" /><circle cx="5.5" cy="-79" r="4.5" /><path d="M-1-79H1" /></g>
    <path v-if="persona.peinado !== 'Pelado'" :opacity="persona.peinado === 'Rapado' ? 0.5 : 1" d="M-15.500-80C-17-99 17-99 15.500-80C12-88 4-90-4-89C-9-88-13-86-15.500-80Z" :fill="persona.pelo" />
    <circle v-for="([x, y, r], i) in ADELANTE[persona.peinado] || []" :key="`d${i}`" :cx="x" :cy="y" :r="r" :fill="persona.pelo" />
    <path v-if="persona.peinado === 'Flequillo'" d="M-15.500-80C-16-96 16-96 15.500-80L13-85.500H-13Z" :fill="persona.pelo" />
    <path v-if="persona.accesorio === 'vincha'" d="M-15.500-86Q0-93 15.500-86V-81Q0-88-15.500-81Z" fill="#d92d3a" />
    <g v-else-if="persona.accesorio === 'gorra'"><path d="M-16-84Q-15-99 0-99T16-84Z" fill="#2f7fd0" /><path d="M4-87Q20-88 25-82Q14-83 4-82Z" fill="#1f5c9c" /></g>
    <g v-else-if="persona.accesorio === 'anteojos'" fill="#22202b"><rect x="-11" y="-83" width="10" height="7" rx="3" /><rect x="1" y="-83" width="10" height="7" rx="3" /><path d="M-2-81H2V-79.500H-2Z" /></g>
    <g v-else-if="persona.accesorio === 'auriculares'"><path d="M-16-80Q-17-100 0-100T16-80" fill="none" stroke="#3b2a55" stroke-width="3" /><rect x="-20" y="-85" width="7" height="12" rx="3" fill="#d92d3a" /><rect x="13" y="-85" width="7" height="12" rx="3" fill="#d92d3a" /></g>
    <path v-if="gesto === 'cabizbajo'" class="gota" d="M-8-74q-3 4 0 5.500q3-1.500 0-5.500z" fill="#4aa3df" />
    <path v-if="gesto === 'inquieto'" class="gota" d="M15-92q-3 5 0 6.500q3-1.500 0-6.500z" fill="#6cc0ee" />
    </g>
    <!-- Los brazos que pasan por delante del cuerpo o de la cara -->
    <g v-if="ENCIMA[gesto] && !soloCabeza" class="encima" fill="none" stroke-linecap="round" stroke-linejoin="round">
      <template v-for="(b, i) in ENCIMA[gesto]" :key="i"><path :d="b[0]" :stroke="mangaLarga ? tela : persona.piel" stroke-width="6.500" /><path :d="b[1]" :stroke="tela" stroke-width="9" /><circle :cx="b[2]" :cy="b[3]" r="3.600" :fill="persona.piel" /></template>
    </g>
    <g v-if="paraguas"><path d="M17-42V-112" stroke="#3a3f55" stroke-width="2.500" /><path d="M-22-108Q-16-136 17-136T56-108Q46-114 37-108Q27-114 17-108Q7-114-3-108Q-13-114-22-108Z" fill="#d6303d" /><path d="M-3-108Q0-130 17-136Q33-130 37-108Q27-114 17-108Q7-114-3-108Z" fill="#ee5b62" /></g>
  </g>
</template>

<script setup>
import { computed } from 'vue'

const props = defineProps({
  persona: { type: Object, required: true }, // { piel, pelo, peinado, camisa, lentes, barba, accesorio, prenda, calle }
  ropa: { type: String, default: 'calle' }, // calle | deporte | arbitro
  gesto: { type: String, default: '' }, // de EMOCIONES: lo que hace con el cuerpo cuando no está haciendo nada
  paraguas: { type: Boolean, default: false },
  bufanda: { type: Boolean, default: false },
  cara: { type: String, default: 'bien' }, // bien | feliz | mal | nervios | bronca
  pose: { type: String, default: '' }, // camina | corre | hace | respira
  ojosCerrados: { type: Boolean, default: false },
  soloCabeza: { type: Boolean, default: false },
  sentado: { type: Boolean, default: false }
})

const prenda = computed(() => props.persona.prenda || 'Remera')
const tela = computed(() => props.ropa === 'arbitro' ? props.persona.camisa : props.persona.calle || props.persona.camisa)
const mangaLarga = computed(() => props.ropa === 'calle' && ['Buzo', 'Camisa', 'Campera'].includes(prenda.value))

// Cada brazo: [entero, manga, x de la mano, y]
const ENCIMA = {
  cruzados: [['M-13-60L-18-50L7-50', 'M-13-60L-17-52', 8, -50], ['M13-60L18-50L-7-53', 'M13-60L17-52', -8, -53]],
  tapa: [['M-13-60L-15-42', 'M-13-60L-15-50', -15, -40], ['M13-60L21-58L7-71', 'M13-60L19-58', 6, -72]],
  saluda: [['M-13-60L-18-38', 'M-13-60L-16-49', -18, -37], ['M13-60L24-72L22-92', 'M13-60L20-67', 22, -93]],
  piensa: [['M-13-60L-16-49L4-48', 'M-13-60L-15-51', 5, -48], ['M13-60L17-48L5-64', 'M13-60L16-51', 4, -65]]
}
const ATRAS = { Rodete: [[0, -99, 7]], Rulos: [[-14, -80, 6], [14, -80, 6], [-12, -90, 7], [12, -90, 7]] }
const ADELANTE = { Trenzas: [-1, 1].flatMap(s => [[15, -74, 4.5], [16, -67, 4.2], [16, -60, 4], [16, -53, 3.4]].map(([x, y, r]) => [x * s, y, r])), Rulos: [[-8, -94, 6.5], [0, -96, 7], [8, -94, 6.5]] }
const BOCAS = { bien: 'M-4-73Q0-69 4-73', feliz: 'M-6-74Q0-64 6-74Z', mal: 'M-5-69Q0-74 5-69', nervios: 'M-5-71l2.500-2 2.500 2 2.500-2 2.500 2', bronca: 'M-5-70H5' }
const CEJAS = { mal: 'M-9-83l5-2M9-83l-5-2', nervios: 'M-9-84l5-2M9-84l-5-2', bronca: 'M-9-86l6 3M9-86l-6 3' }
</script>

<style scoped>
.pierna-izq, .pierna-der { transform-origin: 6px -36px; }
.brazo-izq, .brazo-der { transform-origin: 13px -62px; }
/* Las piernas y los brazos de un lado están espejados: con el mismo giro se mueven al revés */
.camina :is(.pierna-izq, .pierna-der) { animation: vaiven 0.36s infinite alternate ease-in-out; }
.camina :is(.brazo-izq, .brazo-der) { animation: vaiven 0.36s infinite alternate-reverse ease-in-out; }
.corre :is(.pierna-izq, .pierna-der) { animation: vaiven 0.2s infinite alternate ease-in-out; }
.corre :is(.brazo-izq, .brazo-der) { animation: vaiven 0.2s infinite alternate-reverse ease-in-out; }
.cabeza { transform-origin: 0 -66px; }
.ojos { transform-origin: 0 -79px; animation: parpadeo 4.2s infinite; }
.gesto-saluda .encima { transform-origin: 13px -60px; animation: saludo 0.5s infinite alternate ease-in-out; }
.gesto-cabizbajo .cabeza { transform: translateY(3px) rotate(7deg); }
.gesto-encorvado .cabeza { animation: cabecea 2.6s infinite ease-in-out; }
.gesto-inquieto { animation: tiembla 0.18s infinite alternate; }
.gesto-bufa .cabeza { animation: bufa 0.5s infinite alternate ease-in-out; }
.gota { animation: gota 1.8s infinite ease-in; }
.hace .brazo-der { animation: gesto 0.7s infinite alternate ease-in-out; }
.respira { animation: respira 1.8s infinite alternate ease-in-out; }
@keyframes parpadeo { 0%, 94%, 100% { transform: none; } 97% { transform: scaleY(0.1); } }
@keyframes saludo { from { transform: rotate(-7deg); } to { transform: rotate(9deg); } }
@keyframes cabecea { 0%, 100% { transform: none; } 60% { transform: translateY(4px) rotate(9deg); } }
@keyframes tiembla { to { transform: translateX(1.2px); } }
@keyframes bufa { to { transform: rotate(-4deg); } }
@keyframes gota { from { opacity: 1; } to { opacity: 0; transform: translateY(12px); } }
@keyframes respira { to { transform: scaleY(1.015); } }
@keyframes vaiven { from { transform: rotate(-24deg); } to { transform: rotate(24deg); } }
@keyframes gesto { from { transform: rotate(-20deg); } to { transform: rotate(-95deg); } }
@media (prefers-reduced-motion: reduce) { .respira, .ojos, .gota, .encima, .cabeza, .gesto-inquieto, .camina *, .corre *, .hace * { animation: none !important; } }
</style>
