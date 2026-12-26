<template>
  <div>
    <p class="small text-muted">
      Cuando termina un grupo, elegí en qué puesto quedó cada equipo. Los partidos que siguen se completan solos y, al confirmarles el horario en Resultados, se abren para pronosticar.
      Los cuartos, las semifinales y la final salen solos de los resultados.
    </p>
    <section v-for="s in secciones" :key="s.titulo" class="mb-4">
      <h2 class="subtitulo-tarjeta mb-2">{{ s.titulo }}</h2>
      <div class="row g-3">
        <div v-for="g in s.grupos" :key="g.clave" class="col-12 col-md-6 col-xl-4">
          <GrupoPosiciones :key="JSON.stringify([g.guardados, g.equipos])" :grupo="g" @guardado="emit('guardado')" />
        </div>
      </div>
    </section>
  </div>
</template>

<script setup>
import { computed } from 'vue'
import GrupoPosiciones from './GrupoPosiciones.vue'
import { nombreGrupo } from '@/utils/prode'

const props = defineProps({
  datos: { type: Object, required: true } // { partidos, posiciones, grupos, segunda_fase }
})
const emit = defineEmits(['guardado'])

// { clave, nombre, equipos (los que se pueden elegir), completo, guardados: [equipo | ''], partidos }
const armar = (clave, equipos, puestos, total) => {
  const partidos = props.datos.partidos.filter(p => p.grupo === clave)
  return {
    clave,
    nombre: nombreGrupo(clave).split(' · ').at(-1),
    equipos,
    completo: equipos.length === total,
    guardados: Array.from({ length: puestos }, (_, i) => props.datos.posiciones[`${i + 1}${clave}`] || ''),
    // En la ronda principal también cuentan los partidos de la primera fase entre los que pasaron
    partidos: clave.length > 1 ? [...partidos, ...props.datos.partidos.filter(p => p.fase === 'grupos' && equipos.includes(p.local) && equipos.includes(p.visitante))] : partidos
  }
}
const segundaFase = (letra) => Object.entries(props.datos.segunda_fase).filter(([clave]) => clave[0] === letra)
  .map(([clave, s]) => armar(clave, s.de.map(ref => props.datos.posiciones[ref]).filter(Boolean), s.puestos, s.de.length))

const secciones = computed(() => [
  { titulo: 'Primera fase', grupos: Object.entries(props.datos.grupos).map(([clave, equipos]) => armar(clave, equipos, 4, 4)) },
  { titulo: 'Ronda principal: los 2 que pasan a cuartos', grupos: segundaFase('M') },
  { titulo: 'Copa Presidente', grupos: segundaFase('P') }
])
</script>
