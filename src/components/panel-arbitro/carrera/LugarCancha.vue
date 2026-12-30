<template>
  <g>
    <path d="M8 126Q240 26 472 126V382H8Z" fill="#7b4fb0" /><path d="M8 126Q240 26 472 126V144Q240 44 8 144Z" fill="#5b3a8c" />
    <rect x="22" y="140" width="436" height="146" fill="#efe3f7" />
    <ObjetoMundo id="tribuna">
      <template v-for="f in 3" :key="f">
        <rect x="22" :y="142 + f * 34" width="330" height="34" :fill="['#c9b2de', '#b799d3', '#a582c7'][f - 1]" />
        <g v-for="i in publico(f)" :key="i" :transform="`translate(${14 + i * 28} ${160 + f * 34})`"><path d="M-8 14V4Q0-4 8 4V14Z" :fill="CAMISAS[(i + f) % 5]" /><circle cy="-6" r="7" :fill="PIELES[(i * 3 + f) % 5]" /></g>
      </template>
    </ObjetoMundo>
    <rect x="150" y="146" width="126" height="26" rx="4" fill="#2a1d3d" /><text x="213" y="165" text-anchor="middle" fill="#ffd95a" font-size="13" font-weight="700">{{ categoria }}</text>
    <rect x="22" y="278" width="436" height="98" fill="#1c5aa6" /><path d="M22 376V320Q150 320 150 376Z" fill="#f2bd45" /><path d="M22 320Q150 320 150 376" fill="none" stroke="#fff" stroke-width="3" />
    <ObjetoMundo id="silbato"><circle cx="240" cy="334" r="24" fill="none" stroke="#fff" stroke-width="3" /><path d="M224 326h22q14 0 14 11t-13 11q-11 0-11-10h-12z" fill="#d92d3a" /><circle cx="247" cy="337" r="4" fill="#8d0f18" /></ObjetoMundo>
    <ObjetoMundo id="bufet"><rect x="362" y="228" width="88" height="140" fill="#ffe09a" /><path d="M356 226H456L448 250H364Z" fill="#d92d3a" /><path d="M376 226l-4 24h14l2-24zM402 226l-1 24h13l-1-24zM426 226l3 24h13l-5-24z" fill="#fff" /><rect x="358" y="306" width="96" height="9" fill="#8a5a3a" /><path d="M384 300q18-8 34 0" stroke="#d98a3a" stroke-width="9" stroke-linecap="round" fill="none" /><path d="M382 297q20-8 38 0" stroke="#b23a3f" stroke-width="4" stroke-linecap="round" fill="none" /></ObjetoMundo>
  </g>
</template>

<script setup>
import ObjetoMundo from './ObjetoMundo.vue'
import { CAMISAS, PIELES } from '@/utils/carrera/datos'

defineProps({ categoria: { type: String, default: '' } })
const publico = (fila) => Array.from({ length: 11 }, (_, i) => i + 1).filter(i => (i * 7 + fila * 5) % 9 < 6)
</script>
