<template>
  <g>
    <path d="M240 6L474 66H6Z" fill="#b23a3f" /><path d="M240 6L474 66H240Z" fill="#8f2a33" />
    <rect x="370" y="6" width="26" height="40" fill="#7c4a3a" />
    <rect x="12" y="64" width="456" height="316" fill="#4a3142" />
    <rect x="20" y="70" width="110" height="136" fill="#bfe3ea" /><rect x="136" y="70" width="152" height="136" fill="#f3b9a7" /><rect x="296" y="70" width="164" height="136" fill="#a9d6c4" />
    <rect x="20" y="218" width="172" height="154" fill="#ffe09a" /><rect x="192" y="218" width="268" height="154" fill="#f7c27a" />
    <path d="M20 170H130M20 188H130" stroke="#fff" stroke-width="2" opacity=".6" />
    <g fill="#c98d5b"><rect x="20" y="200" width="440" height="8" /><rect x="20" y="366" width="440" height="10" /></g>
    <!-- Ventanas -->
    <g v-for="[x, y] in [[206, 88], [330, 88], [226, 238], [88, 236]]" :key="x"><rect :x="x" :y="y" width="42" height="38" rx="3" fill="#fff" /><rect :x="x + 4" :y="y + 4" width="34" height="30" class="vidrio" /><path :d="`M${x + 21} ${y + 4}v30`" stroke="#fff" stroke-width="3" /></g>
    <!-- Escalera -->
    <path d="M192 372L272 206H300L220 372Z" fill="#8a5a3a" /><path v-for="i in 9" :key="i" :d="`M${187 + i * 8.6} ${382 - i * 18.4}h27`" stroke="#e0b07c" stroke-width="5" />

    <ObjetoMundo id="ducha"><rect x="26" y="116" width="52" height="84" rx="4" fill="#ffffff70" stroke="#7fb0bd" stroke-width="2.500" /><path d="M34 126h14v6" stroke="#6d8b95" stroke-width="4" fill="none" /><rect x="24" y="192" width="56" height="10" rx="3" fill="#fff" /><g v-if="usando('ducha')" stroke="#5db7d6" stroke-width="2" class="gotas"><path d="M42 138v8M48 144v8M54 138v8M46 156v8M52 162v8" /></g></ObjetoMundo>
    <ObjetoMundo id="espejo"><ellipse cx="106" cy="132" rx="14" ry="18" fill="#fff" /><ellipse cx="106" cy="132" rx="10.500" ry="14.500" fill="#d8f1f6" /><path d="M90 166h32q-2 14-10 14h-12q-8 0-10-14z" fill="#fff" /><rect x="102" y="180" width="8" height="21" fill="#e3eef0" /></ObjetoMundo>
    <ObjetoMundo id="cama"><rect x="144" y="164" width="96" height="30" rx="5" fill="#8a5a3a" /><rect x="142" y="142" width="8" height="59" rx="3" fill="#6d4329" /><rect x="152" y="158" width="86" height="20" rx="8" fill="#fff" /><path v-if="!usando('cama')" d="M178 156H232Q240 156 240 166V184H178Z" fill="#4f7fd1" /><rect x="154" y="152" width="24" height="13" rx="6" fill="#fff" /></ObjetoMundo>
    <ObjetoMundo id="ropero"><rect x="245" y="114" width="40" height="88" rx="3" fill="#a8693f" /><path d="M265 116V200" stroke="#6d4329" stroke-width="2" /><circle cx="261" cy="162" r="2" fill="#ffe09a" /><circle cx="269" cy="162" r="2" fill="#ffe09a" /></ObjetoMundo>
    <ObjetoMundo id="escritorio"><rect x="376" y="162" width="78" height="7" rx="2" fill="#8a5a3a" /><path d="M381 168V202M449 168V202" stroke="#6d4329" stroke-width="5" /><rect x="410" y="140" width="34" height="22" rx="3" fill="#2a1d3d" /><rect x="413" y="143" width="28" height="16" fill="#8fd3f0" /><rect x="384" y="154" width="20" height="4" fill="#d92d3a" /><rect x="386" y="158" width="20" height="4" fill="#2f7fd0" /><rect x="392" y="112" width="54" height="5" fill="#6d4329" /><rect x="396" y="94" width="6" height="18" fill="#d92d3a" /><rect x="403" y="97" width="6" height="15" fill="#2f7fd0" /><rect x="410" y="92" width="7" height="20" fill="#f4c430" /><circle cx="432" cy="105" r="7" fill="#ff7a1a" /></ObjetoMundo>
    <ObjetoMundo id="planta"><path d="M140 202l3-18h16l3 18z" fill="#c65f3f" /><path d="M151 186q-16-8-12-26q12 6 12 26q0-22 12-28q6 18-12 28z" fill="#3f9a37" /></ObjetoMundo>
    <ObjetoMundo id="bici"><g fill="none" stroke="#3a3f55" stroke-width="4"><circle cx="318" cy="184" r="14" /><path d="M318 184L334 162L350 200M306 201H354M334 162V152M330 151h12M318 184L322 158M316 157h10" /></g><path d="M326 150h16" stroke="#d92d3a" stroke-width="5" stroke-linecap="round" /></ObjetoMundo>

    <ObjetoMundo id="heladera"><rect x="28" y="274" width="44" height="94" rx="5" fill="#e8f1f5" /><path d="M28 306H72M36 284V298M36 314V336" stroke="#9fb4bf" stroke-width="3" /><rect x="50" y="284" width="12" height="9" fill="#f4c430" /></ObjetoMundo>
    <ObjetoMundo id="cocina"><rect x="78" y="326" width="104" height="42" fill="#c65f3f" /><path d="M130 328V366" stroke="#a34a2f" stroke-width="2" /><rect x="76" y="320" width="108" height="7" fill="#fff" /><rect x="92" y="306" width="26" height="14" rx="2" fill="#5b5b66" /><path d="M118 311h12" stroke="#5b5b66" stroke-width="4" /><path v-if="usando('cocina')" d="M99 300q-4-6 0-10t0-10M109 300q-4-6 0-10t0-10" stroke="#fff" stroke-width="2.500" fill="none" class="humo" /></ObjetoMundo>
    <ObjetoMundo id="cafetera"><rect x="148" y="298" width="24" height="22" rx="3" fill="#2a1d3d" /><rect x="153" y="308" width="13" height="11" rx="2" fill="#8a5a3a" /><circle cx="160" cy="302" r="1.800" fill="#d92d3a" /></ObjetoMundo>
    <ObjetoMundo id="sofa"><rect x="298" y="324" width="78" height="32" rx="9" fill="#5b3a8c" /><rect x="292" y="336" width="14" height="32" rx="6" fill="#724cab" /><rect x="368" y="336" width="14" height="32" rx="6" fill="#724cab" /><rect x="304" y="346" width="66" height="18" rx="5" fill="#8a63c4" /></ObjetoMundo>
    <g><rect x="414" y="344" width="42" height="26" fill="#8a5a3a" /><rect x="408" y="304" width="50" height="37" rx="4" fill="#2a1d3d" /><rect x="412" y="308" width="42" height="29" fill="#1c5aa6" /><path d="M412 316a19 15 0 0 1 42 0" fill="#f2bd45" /><circle cx="432" cy="328" r="3" fill="#ff7a1a" /></g>
    <ObjetoMundo id="guitarra"><path d="M393 284V318" stroke="#6d4329" stroke-width="4" /><path d="M389 280h8v8h-8z" fill="#4a3142" /><circle cx="393" cy="324" r="8" fill="#d98a3a" /><circle cx="393" cy="336" r="11" fill="#d98a3a" /><circle cx="393" cy="329" r="3.500" fill="#4a3142" /></ObjetoMundo>
    <ObjetoMundo id="gato"><g fill="#e08a3c"><ellipse cx="266" cy="364" rx="14" ry="8" /><circle cx="279" cy="355" r="7" /><path d="M273 351l1-8 5 5zM280 348l5-5 1 8z" /></g><path d="M254 362q-10-6-6-16" fill="none" stroke="#e08a3c" stroke-width="4" stroke-linecap="round" /><circle cx="281" cy="354" r="1.200" /></ObjetoMundo>
  </g>
</template>

<script setup>
import ObjetoMundo from './ObjetoMundo.vue'

const props = defineProps({ enUso: { type: String, default: '' } }) // objeto que se está usando
const usando = (id) => props.enUso === id
</script>

<style scoped>
.vidrio { fill: var(--cielo); }
.gotas { animation: caer 0.4s infinite linear; }
.humo { animation: humo 1s infinite alternate; }
@keyframes caer { to { transform: translateY(10px); } }
@keyframes humo { to { transform: translateY(-5px); opacity: 0.4; } }
@media (prefers-reduced-motion: reduce) { .gotas, .humo { animation: none; } }
</style>
