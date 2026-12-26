<template>
  <div class="row g-4">
    <div class="col-12 col-lg-6">
      <h2 class="subtitulo-tarjeta"><i class="bi bi-star" aria-hidden="true"></i> Puntos por partido</h2>
      <ul class="list-unstyled mb-4">
        <li v-for="r in puntos" :key="r.texto" class="renglon"><span>{{ r.texto }}</span><strong class="text-nowrap">{{ r.valor }}</strong></li>
      </ul>
      <h2 class="subtitulo-tarjeta"><i class="bi bi-calculator" aria-hidden="true"></i> Ejemplo: el partido termina 28–25</h2>
      <ul class="list-unstyled mb-0">
        <li v-for="e in EJEMPLOS" :key="e.join()" class="renglon"><span>Pusiste {{ e.join('–') }}</span><strong>{{ puntosDe(e, [28, 25], config) }} puntos</strong></li>
      </ul>
    </div>
    <div class="col-12 col-lg-6">
      <h2 class="subtitulo-tarjeta"><i class="bi bi-list-check" aria-hidden="true"></i> Cómo se juega</h2>
      <ul class="mb-4 ps-3">
        <li v-for="r in reglas" :key="r" class="mb-2">{{ r }}</li>
      </ul>
      <h2 class="subtitulo-tarjeta"><i class="bi bi-gift" aria-hidden="true"></i> Premio</h2>
      <p class="mb-0">Hay un premio sorpresa.</p>
    </div>
  </div>
</template>

<script setup>
import { computed } from 'vue'
import { diaDe, horaDe, nombreDia, puntosDe } from '@/utils/prode'

const props = defineProps({
  config: { type: Object, required: true },
  cierra: { type: String, required: true } // hasta cuándo se elige el campeón
})

const EJEMPLOS = [[28, 25], [29, 25], [31, 24], [25, 28]]

const puntos = computed(() => [
  { texto: 'Acertás quién gana, o el empate', valor: props.config.puntos_ganador },
  { texto: `Además, le errás a la diferencia de gol por ${props.config.margen_diferencia} o menos`, valor: `+${props.config.puntos_diferencia}` },
  { texto: 'Además, es el resultado exacto', valor: `+${props.config.puntos_exacto}` },
  { texto: 'Acertás el campeón', valor: props.config.puntos_campeon }
])

const reglas = computed(() => [
  'Entran los 112 partidos del Mundial, también los de la Copa Presidente.',
  'Podés cargar o cambiar cada pronóstico hasta la hora en que empieza el partido. Los horarios son de Argentina.',
  `El campeón se elige hasta el ${nombreDia(diaDe(props.cierra)).toLowerCase()} a las ${horaDe(props.cierra)} h.`,
  'Si ya estás jugando y te falta algún pronóstico, te llega un aviso la noche anterior y otro antes del primer partido del día. Para recibirlo en el celular tenés que tener activadas las notificaciones.',
  'Los pronósticos de los demás se ven cuando el partido empezó.',
  'Los cruces se habilitan a medida que se conocen los equipos y el horario.',
  'Los cuartos de final y las semifinales valen doble, y la final triple.',
  'En los partidos que definen un puesto o quién pasa no hay empate. Cuenta el resultado con el alargue; si se define por penales, suma quien eligió al que ganó.',
  'Con los mismos puntos va primero quien tenga más exactos y después más ganadores acertados.'
])
</script>

<style scoped>
.renglon { display: flex; justify-content: space-between; align-items: center; gap: 12px; padding: 8px 0; border-bottom: 1px solid var(--bs-border-color); }
</style>
