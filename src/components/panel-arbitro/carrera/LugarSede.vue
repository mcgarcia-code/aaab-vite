<template>
  <g>
    <rect x="12" y="66" width="456" height="314" fill="#5b3a8c" /><rect x="22" y="100" width="436" height="272" fill="#e4d9ee" /><rect x="22" y="272" width="436" height="100" fill="#cdbbe0" />
    <rect x="22" y="366" width="436" height="10" fill="#8a5a3a" />
    <text x="240" y="90" text-anchor="middle" fill="#fff" font-size="19" font-weight="800">Sede de la AAAB</text>
    <ObjetoMundo id="pizarron"><rect x="50" y="140" width="138" height="112" rx="4" fill="#6d4329" /><rect x="57" y="147" width="124" height="98" fill="#24523f" /><path d="M73 158V234M165 158V234" stroke="#ffffff50" /><path d="M119 152a40 40 0 0 1-46 46M119 152a40 40 0 0 0 46 46" stroke="#fff" stroke-width="2.500" fill="none" /><path d="M92 226l14-16M96 208l10 2-1 10" stroke="#ffd95a" stroke-width="2.500" fill="none" /><circle cx="142" cy="216" r="6" fill="none" stroke="#ff9f6b" stroke-width="2.500" /></ObjetoMundo>
    <rect x="216" y="136" width="62" height="76" fill="#d9b27c" /><g><rect x="222" y="142" width="22" height="16" fill="#fff" /><rect x="250" y="146" width="22" height="26" fill="#f4c430" /><rect x="224" y="166" width="20" height="28" fill="#8fd3f0" /><rect x="250" y="180" width="20" height="18" fill="#fff" /></g>
    <ObjetoMundo id="cafeSede"><rect x="204" y="324" width="80" height="8" rx="3" fill="#fff" /><path d="M214 332V368M274 332V368" stroke="#8a5a3a" stroke-width="5" /><path d="M218 324q4-12 12 0zM232 324q4-12 12 0z" fill="#d98a3a" /><rect x="256" y="306" width="13" height="18" rx="2" fill="#2f7fd0" /></ObjetoMundo>
    <g><rect x="404" y="150" width="44" height="66" fill="#fff" /><rect x="408" y="154" width="36" height="58" class="vidrio" /></g>
  </g>
</template>

<script setup>
import ObjetoMundo from './ObjetoMundo.vue'
</script>

<style scoped>
.vidrio { fill: var(--cielo); }
</style>
