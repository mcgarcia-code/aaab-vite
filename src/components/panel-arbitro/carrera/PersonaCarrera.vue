<template>
  <!-- Persona de frente, parada en (0, 0) y de 98 de alto -->
  <g :class="pose">
    <path v-if="persona.peinado === 'Largo'" d="M-16-82C-19-99 19-99 16-82L18-58Q9-54 8-62L-8-62Q-9-54-18-58Z" :fill="persona.pelo" />
    <circle v-for="([x, y, r], i) in ATRAS[persona.peinado] || []" :key="`a${i}`" :cx="x" :cy="y" :r="r" :fill="persona.pelo" />
    <g v-if="!soloCabeza">
    <g v-for="lado in [-1, 1]" :key="lado" :transform="`scale(${lado} 1)`">
      <g :class="lado < 0 ? 'pierna-izq' : 'pierna-der'" :transform="sentado ? 'translate(0 -10) scale(1 .7)' : undefined">
        <path d="M6-36V-5" :stroke="persona.piel" stroke-width="8" />
        <path d="M6-16V-6" stroke="#fff" stroke-width="8" />
        <path d="M11 0q0-7-6-7H1v7z" fill="#22202b" />
      </g>
      <g :class="lado < 0 ? 'brazo-izq' : 'brazo-der'">
        <path d="M13-60L18-38" :stroke="persona.piel" stroke-width="6.5" stroke-linecap="round" />
        <path d="M13-60L16-49" :stroke="persona.camisa" stroke-width="9" stroke-linecap="round" />
      </g>
    </g>
    <path d="M-12-43H12L13-27H1.500L0-34L-1.500-27H-13Z" fill="#22202b" />
    <path d="M-9-66H9Q15-65 14-58L12-40H-12L-14-58Q-15-65-9-66Z" :fill="persona.camisa" />
    <path d="M4-66H9Q15-65 14-58L12-40H7Z" fill="#00000022" />
    <path d="M-5-66L0-59L5-66Z" :fill="persona.piel" />
    <path d="M-6-65Q-3-52 1-51" stroke="#fff" fill="none" stroke-width="1.5" />
    <rect x="-1" y="-53" width="7" height="4.5" rx="2" :fill="persona.accesorio === 'silbatoOro' ? '#ffc21f' : '#d92d3a'" />
    </g>
    <circle cx="0" cy="-80" r="15" :fill="persona.piel" />
    <path d="M6-94A15 15 0 0 1 4-65.500A22 22 0 0 0 6-94Z" fill="#00000014" />
    <g v-if="ojosCerrados" stroke="#221a1a" stroke-width="1.8" stroke-linecap="round"><path d="M-8-79h5M3-79h5" /></g>
    <g v-else fill="#221a1a"><circle cx="-5.5" cy="-79" r="2" /><circle cx="5.5" cy="-79" r="2" /></g>
    <path v-if="CEJAS[cara]" :d="CEJAS[cara]" stroke="#221a1a" stroke-width="1.8" fill="none" stroke-linecap="round" />
    <path :d="BOCAS[cara] || BOCAS.bien" stroke="#7a2b2b" stroke-width="1.8" :fill="cara === 'feliz' ? '#fff' : 'none'" stroke-linecap="round" stroke-linejoin="round" />
    <g v-if="persona.lentes" fill="#ffffff55" stroke="#22202b" stroke-width="1.5"><circle cx="-5.5" cy="-79" r="4.5" /><circle cx="5.5" cy="-79" r="4.5" /><path d="M-1-79H1" /></g>
    <path v-if="persona.peinado !== 'Pelado'" d="M-15.500-80C-17-99 17-99 15.500-80C12-88 4-90-4-89C-9-88-13-86-15.500-80Z" :fill="persona.pelo" />
    <circle v-for="([x, y, r], i) in ADELANTE[persona.peinado] || []" :key="`d${i}`" :cx="x" :cy="y" :r="r" :fill="persona.pelo" />
    <path v-if="persona.accesorio === 'vincha'" d="M-15.500-86Q0-93 15.500-86V-81Q0-88-15.500-81Z" fill="#d92d3a" />
    <g v-else-if="persona.accesorio === 'gorra'"><path d="M-16-84Q-15-99 0-99T16-84Z" fill="#2f7fd0" /><path d="M4-87Q20-88 25-82Q14-83 4-82Z" fill="#1f5c9c" /></g>
    <g v-else-if="persona.accesorio === 'anteojos'" fill="#22202b"><rect x="-11" y="-83" width="10" height="7" rx="3" /><rect x="1" y="-83" width="10" height="7" rx="3" /><path d="M-2-81H2V-79.500H-2Z" /></g>
    <g v-else-if="persona.accesorio === 'auriculares'"><path d="M-16-80Q-17-100 0-100T16-80" fill="none" stroke="#3b2a55" stroke-width="3" /><rect x="-20" y="-85" width="7" height="12" rx="3" fill="#d92d3a" /><rect x="13" y="-85" width="7" height="12" rx="3" fill="#d92d3a" /></g>
  </g>
</template>

<script setup>
defineProps({
  persona: { type: Object, required: true }, // { piel, pelo, peinado, camisa, lentes, accesorio }
  cara: { type: String, default: 'bien' }, // bien | feliz | mal | nervios | bronca
  pose: { type: String, default: '' }, // camina | corre | hace | respira
  ojosCerrados: { type: Boolean, default: false },
  soloCabeza: { type: Boolean, default: false },
  sentado: { type: Boolean, default: false }
})

const ATRAS = { Rodete: [[0, -99, 7]], Rulos: [[-14, -80, 6], [14, -80, 6], [-12, -90, 7], [12, -90, 7]] }
const ADELANTE = { Rulos: [[-8, -94, 6.5], [0, -96, 7], [8, -94, 6.5]] }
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
.hace .brazo-der { animation: gesto 0.7s infinite alternate ease-in-out; }
.respira { animation: respira 1.8s infinite alternate ease-in-out; }
@keyframes respira { to { transform: scaleY(1.015); } }
@keyframes vaiven { from { transform: rotate(-24deg); } to { transform: rotate(24deg); } }
@keyframes gesto { from { transform: rotate(-20deg); } to { transform: rotate(-95deg); } }
@media (prefers-reduced-motion: reduce) { .respira, .camina *, .corre *, .hace * { animation: none !important; } }
</style>
