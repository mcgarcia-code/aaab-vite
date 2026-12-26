<template>
  <EstadoCargando v-if="cargando" texto="Cargando el resultado" />
  <EstadoError v-else-if="!duelo" @reintentar="cargar" />
  <div v-else class="resultado mx-auto">
    <div class="marcador mb-3">
      <div>
        <span class="d-block">Vos</span>
        <strong class="d-block display-5 fw-bold">{{ duelo.yo.aciertos }}</strong>
        <span class="small">{{ textoTiempo(duelo.yo.tiempo_ms) }}</span>
      </div>
      <strong class="titulo" :class="{ gane: duelo.resultado === 'gane' }">{{ TITULOS[duelo.resultado] }}</strong>
      <div>
        <span class="d-block text-break">{{ duelo.rival.nombre }}</span>
        <strong class="d-block display-5 fw-bold">{{ duelo.el.aciertos }}</strong>
        <span class="small">{{ textoTiempo(duelo.el.tiempo_ms) }}</span>
      </div>
    </div>
    <p><template v-if="duelo.por_tiempo">Acertaron lo mismo: gana quien tardó menos. </template>Sumaste <strong>{{ textoPuntos(duelo.puntos) }}</strong>.</p>

    <ol class="list-unstyled mb-4">
      <li v-for="(p, i) in duelo.preguntas" :key="i" class="border-bottom py-3">
        <p class="fw-bold mb-2 text-break">{{ i + 1 }}. {{ p.texto }} <span class="text-muted fw-normal small">(Regla {{ p.codigo }})</span></p>
        <ul class="list-unstyled small mb-2">
          <li v-for="o in p.opciones" :key="o.id" class="d-flex gap-2 mb-1" :class="o.correcta ? 'text-success fw-bold' : 'text-muted'">
            <i class="bi" :class="o.correcta ? 'bi-check-circle-fill' : 'bi-circle'" :title="o.correcta ? 'Correcta' : 'Incorrecta'" aria-hidden="true"></i>
            <span class="text-break">{{ o.texto }}<span v-if="o.yo || o.el" class="text-body-secondary fw-normal"> · {{ quienMarco(o) }}</span></span>
          </li>
        </ul>
        <span class="estado-pill me-2" :class="p.yo ? 'estado-verde' : 'estado-rojo'">Vos: {{ p.yo ? 'bien' : 'mal' }}</span>
        <span class="estado-pill" :class="p.el ? 'estado-verde' : 'estado-rojo'">Rival: {{ p.el ? 'bien' : 'mal' }}</span>
      </li>
    </ol>
    <div class="d-flex gap-2">
      <button type="button" class="btn btn-light border rounded-pill fw-bold px-4" @click="emit('volver')">Volver</button>
      <button type="button" class="btn btn-danger rounded-pill fw-bold px-4" @click="emit('revancha', duelo.rival.id)">Pedir revancha</button>
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import { api } from '@/api/api'
import EstadoCargando from '@/components/comunes/EstadoCargando.vue'
import EstadoError from '@/components/comunes/EstadoError.vue'
import { textoPuntos, textoTiempo } from '@/utils/duelo'

const props = defineProps({
  idDuelo: { type: Number, required: true }
})
const emit = defineEmits(['volver', 'revancha'])

const TITULOS = { gane: '¡Ganaste!', perdi: 'Perdiste', empate: 'Empate' }
const quienMarco = (o) => (o.yo && o.el ? 'la marcaron los dos' : o.yo ? 'la marcaste' : 'la marcó tu rival')

const duelo = ref(null)
const cargando = ref(true)
const cargar = async () => {
  cargando.value = true
  const res = await api.get({ entity: 'duelos', action: 'detalleDuelo', payload: { id_duelo: props.idDuelo } })
  duelo.value = res.ok ? res.payload : null
  cargando.value = false
}
onMounted(cargar)
</script>

<style scoped>
.resultado { max-width: 760px; }
.marcador { display: grid; grid-template-columns: minmax(0, 1fr) auto minmax(0, 1fr); align-items: center; gap: 12px; padding: 20px 12px; border-radius: 12px; background: #0f172a; color: #fff; text-align: center; }
.titulo { padding: 6px 12px; border-radius: 99px; background: #334155; }
.titulo.gane { background: #dc2626; }
</style>
