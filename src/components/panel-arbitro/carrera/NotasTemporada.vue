<template>
  <div>
    <ul class="list-unstyled mb-3">
      <li v-for="n in notas" :key="n.clave" class="d-flex justify-content-between align-items-center gap-3 border-bottom py-2">
        <span><strong class="d-block">{{ n.nombre }}</strong><small class="text-muted">{{ n.falta ? 'Todavía no' : n.detalle }}</small></span>
        <span class="nota" :class="{ baja: !n.falta && n.nota !== null && n.nota < 6 }">{{ n.falta ? '-' : textoNota(n.nota) }}</span>
      </li>
    </ul>
    <template v-if="!balance">
      <p>Para ascender necesita un promedio de <strong>{{ textoNota(notaParaAscender(partida.cat)) }}</strong> al cerrar la temporada, que dura dos semanas, y por lo menos un {{ MINIMO_PARTIDOS }} en partidos. Lo que no haga cuenta como 1.</p>
      <h3 class="h6 fw-bold">El camino</h3>
      <ol class="camino">
        <li v-for="(c, i) in CATEGORIAS" :key="c" :class="{ hecha: i < partida.cat, ahora: i === partida.cat }" :aria-current="i === partida.cat ? 'step' : undefined">{{ c }}</li>
        <li class="meta" :class="{ hecha: olimpico }"><i class="bi bi-trophy-fill me-1" aria-hidden="true"></i>{{ TORNEOS.olimpico.nombre }}</li>
      </ol>
      <template v-if="partida.medallas.length">
        <h3 class="h6 fw-bold">Sus viajes</h3>
        <ul class="mb-0"><li v-for="(m, i) in partida.medallas" :key="i">{{ TORNEOS[m.torneo].nombre }}: {{ m.bien }} % de jugadas bien</li></ul>
      </template>
    </template>
  </div>
</template>

<script setup>
import { computed } from 'vue'
import { CATEGORIAS, TORNEOS } from '@/utils/carrera/datos'
import { MINIMO_PARTIDOS, notaParaAscender, notasDe, textoNota } from '@/utils/carrera/vida'

const props = defineProps({
  partida: { type: Object, required: true },
  balance: { type: Object, default: null } // de cerrarTemporada(): las notas ya cerradas
})
const olimpico = computed(() => props.partida.medallas.some(m => m.torneo === 'olimpico'))
const notas = computed(() => {
  if (props.balance) return props.balance.notas
  const t = props.partida.temporada
  const falta = { partidos: !t.partidos[1], teorico: t.teorico === null, fisico: t.fisico === null, reunion: t.reunion === null, observaciones: !t.observaciones.length }
  return notasDe(t).map(n => ({ ...n, falta: falta[n.clave] }))
})
</script>

<style scoped>
.nota { min-width: 52px; padding: 4px 8px; border-radius: 10px; background: #2f7a41; color: #fff; font-weight: 800; text-align: center; font-variant-numeric: tabular-nums; }
.nota.baja { background: #b3202c; }
.camino { display: flex; flex-wrap: wrap; gap: 6px; padding: 0; list-style: none; }
.camino li { padding: 5px 11px; border: 1px solid var(--o-borde, #cbd5e1); border-radius: 16px; font-size: 0.9rem; }
.camino .hecha { background: #2f7a41; border-color: #2f7a41; color: #fff; }
.camino .ahora { background: #ffc93c; border-color: #ffc93c; color: #3b2a55; font-weight: 800; }
.camino .meta { border: 2px solid #d9a400; font-weight: 700; }
</style>
