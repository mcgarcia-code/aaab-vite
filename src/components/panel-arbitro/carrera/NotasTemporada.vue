<template>
  <div>
    <section v-if="!balance && suenio" class="border rounded-3 p-3 mb-3">
      <h3 class="h6 fw-bold mb-1">Su sueño: {{ suenio.nombre }}</h3>
      <ul class="list-unstyled small mb-2">
        <li v-for="(h, i) in suenio.hitos" :key="h.texto" class="d-flex gap-2"><i class="bi" :class="i < partida.hitos ? 'bi-check-circle-fill text-success' : 'bi-circle'" aria-hidden="true"></i><span>{{ h.texto }}<span v-if="i < partida.hitos" class="visually-hidden"> (cumplido)</span></span><span class="ms-auto text-nowrap">{{ h.premio }} monedas</span></li>
      </ul>
      <p class="small mb-0">{{ partida.rasgos.map(r => RASGOS[r]?.nombre).join(', ') }}</p>
    </section>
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
        <ul class="mb-0"><li v-for="(m, i) in partida.medallas" :key="i">{{ TORNEOS[m.torneo].nombre }}<template v-if="m.ciudad">, {{ m.ciudad }}</template>: {{ m.bien }} % de jugadas bien</li></ul>
        <template v-if="partida.recuerdos.length">
          <h3 class="h6 fw-bold mt-3">Recuerdos</h3>
          <ul class="mb-0"><li v-for="(r, i) in partida.recuerdos" :key="i">{{ r.texto }} ({{ r.ciudad }})</li></ul>
        </template>
      </template>
    </template>
  </div>
</template>

<script setup>
import { computed } from 'vue'
import { CATEGORIAS, RASGOS, SUENIOS, TORNEOS } from '@/utils/carrera/datos'
import { MINIMO_PARTIDOS, notaParaAscender, notasDe, textoNota } from '@/utils/carrera/vida'

const props = defineProps({
  partida: { type: Object, required: true },
  balance: { type: Object, default: null } // de cerrarTemporada(): las notas ya cerradas
})
const suenio = computed(() => SUENIOS[props.partida.suenio])
const olimpico = computed(() => props.partida.medallas.some(m => m.torneo === 'olimpico'))
const notas = computed(() => {
  if (props.balance) return props.balance.notas
  const t = props.partida.temporada
  const falta = { partidos: !t.partidos[1], teorico: t.teorico === null, fisico: t.fisico === null && !t.exento, reunion: t.reunion === null, observaciones: !t.observaciones.length }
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
