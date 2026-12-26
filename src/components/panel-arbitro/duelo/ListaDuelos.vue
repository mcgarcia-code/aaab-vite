<template>
  <div>
    <dl class="row g-2 mb-3">
      <div v-for="r in resumen" :key="r.titulo" class="col-6 col-lg-3">
        <div class="border rounded-3 p-2 p-md-3 h-100">
          <dt class="small text-muted fw-normal">{{ r.titulo }}</dt>
          <dd class="fw-bold mb-0">{{ r.valor }}</dd>
        </div>
      </div>
    </dl>

    <button type="button" class="btn btn-danger rounded-pill fw-bold px-4 mb-4" @click="emit('desafiar')">
      <i class="bi bi-plus-lg me-1" aria-hidden="true"></i>Desafiar a un compañero
    </button>

    <EstadoVacio v-if="!datos.duelos.length" icono="bi-lightning-charge" titulo="Todavía no jugaste ningún duelo" mensaje="Elegí a un compañero, respondé las preguntas y después tu rival responde las mismas." />

    <section v-for="s in secciones" :key="s.titulo" class="mb-4">
      <h2 class="subtitulo-tarjeta mb-2">{{ s.titulo }}</h2>
      <ul class="list-unstyled d-flex flex-column gap-2 mb-0">
        <li v-for="d in s.duelos" :key="d.id" class="duelo border rounded-3 p-3" :class="{ toca: d.me_toca }">
          <div class="datos">
            <strong class="d-block text-break">{{ d.rival.nombre }}</strong>
            <span class="small text-muted">{{ s.cerrados ? textoResultado(d) : `${textoFormato(d)} · ${textoVence(d.vence_en, datos.ahora)}` }}</span>
          </div>
          <div v-if="d.me_toca" class="d-flex gap-2 acciones">
            <button v-if="d.soy === 'rival' && !d.empece" type="button" class="btn btn-light border rounded-pill fw-bold px-3" :disabled="ocupado" @click="emit('rechazar', d)">Rechazar</button>
            <button type="button" class="btn btn-danger rounded-pill fw-bold px-4" :disabled="ocupado" @click="emit('jugar', d)">{{ d.empece ? 'Seguir' : 'Jugar' }}</button>
          </div>
          <span v-else-if="!s.cerrados" class="estado-pill estado-ambar">Falta que juegue</span>
          <div v-else-if="d.estado === 'terminado'" class="d-flex align-items-center gap-3">
            <span class="estado-pill" :class="d.resultado === 'gane' ? 'estado-verde' : 'estado-gris'">+{{ textoPuntos(d.puntos) }}</span>
            <button type="button" class="btn btn-light border btn-sm rounded-pill fw-bold px-3" :aria-label="`Ver las respuestas del duelo con ${d.rival.nombre}`" @click="emit('ver', d)">Ver</button>
          </div>
          <span v-else class="estado-pill estado-gris">Anulado</span>
        </li>
      </ul>
    </section>
  </div>
</template>

<script setup>
import { computed } from 'vue'
import EstadoVacio from '@/components/comunes/EstadoVacio.vue'
import { textoFormato, textoPuntos, textoResultado, textoVence } from '@/utils/duelo'

const props = defineProps({
  datos: { type: Object, required: true }, // { ahora, resumen, duelos }
  ocupado: { type: Boolean, default: false }
})
const emit = defineEmits(['desafiar', 'jugar', 'rechazar', 'ver'])

const resumen = computed(() => {
  const { puntos, puesto, jugados, ganados, racha } = props.datos.resumen
  return [
    { titulo: 'Puntos del mes', valor: puntos },
    { titulo: 'Tu puesto', valor: puesto ? `${puesto}.º` : 'Sin duelos este mes' },
    { titulo: 'Ganados este mes', valor: `${ganados} de ${jugados}` },
    { titulo: 'Racha', valor: racha ? `${racha} ${racha === 1 ? 'ganado' : 'ganados seguidos'}` : '-' }
  ]
})

const abierto = (d) => ['armando', 'pendiente'].includes(d.estado)
const secciones = computed(() => [
  { titulo: 'Te desafiaron', duelos: props.datos.duelos.filter(d => d.me_toca && d.soy === 'rival') },
  { titulo: 'Te falta terminar', duelos: props.datos.duelos.filter(d => d.me_toca && d.soy === 'retador') },
  { titulo: 'Esperando al rival', duelos: props.datos.duelos.filter(d => abierto(d) && !d.me_toca) },
  { titulo: 'Últimos duelos', cerrados: true, duelos: props.datos.duelos.filter(d => !abierto(d)) }
].filter(s => s.duelos.length))
</script>

<style scoped>
.duelo { display: flex; flex-wrap: wrap; justify-content: space-between; align-items: center; gap: 10px 16px; }
.duelo .datos { flex: 1 1 200px; min-width: 0; }
.toca { border: 2px solid var(--bs-danger) !important; }
@media (max-width: 575.98px) {
  .acciones { width: 100%; }
  .acciones .btn { flex: 1; }
}
</style>
