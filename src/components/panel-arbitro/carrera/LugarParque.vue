<template>
  <g>
    <path d="M0 210Q70 150 150 200T320 190T480 200V270H0Z" fill="#3f8f4b" /><path d="M0 236Q120 200 250 232T480 226V310H0Z" fill="#54a84f" />
    <g fill="#7a4d2e"><rect x="44" y="196" width="11" height="66" /><rect x="420" y="186" width="12" height="76" /></g>
    <g fill="#2f7a3a"><circle cx="50" cy="180" r="32" /><circle cx="27" cy="198" r="21" /><circle cx="74" cy="200" r="21" /><circle cx="426" cy="166" r="37" /><circle cx="400" cy="190" r="24" /><circle cx="454" cy="192" r="22" /></g>
    <rect y="260" width="480" height="140" fill="#74bf5c" />
    <ObjetoMundo id="pasto"><ellipse cx="292" cy="296" rx="56" ry="15" fill="#8fd173" /><path d="M250 292V262H292V292" fill="none" stroke="#fff" stroke-width="3" /><circle cx="306" cy="300" r="6" fill="#ff7a1a" /></ObjetoMundo>
    <ObjetoMundo id="pista"><path d="M-10 332Q150 304 260 326Q340 344 490 336V372Q330 384 240 364Q140 344-10 376Z" fill="#c8553d" /><path d="M-10 354Q144 324 250 345Q336 364 490 354" stroke="#fff" stroke-width="2.500" fill="none" /></ObjetoMundo>
    <g><rect x="386" y="322" width="80" height="8" rx="3" fill="#8a5a3a" /><rect x="386" y="304" width="80" height="7" rx="3" fill="#a8693f" /><path d="M394 330V354M458 330V354" stroke="#4a3142" stroke-width="5" /></g>
    <ObjetoMundo id="conos"><g fill="#ff7a1a"><path v-for="x in [140, 176, 212]" :key="x" :d="`M${x} 396l8-24 8 24z`" /></g></ObjetoMundo>
  </g>
</template>

<script setup>
import ObjetoMundo from './ObjetoMundo.vue'
</script>
