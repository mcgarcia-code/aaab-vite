<template>
  <div class="row g-4">
    <div class="col-12 col-lg-6">
      <h2 class="subtitulo-tarjeta"><i class="bi bi-star" aria-hidden="true"></i> Puntos por duelo</h2>
      <ul class="list-unstyled mb-4">
        <li v-for="p in PUNTOS" :key="p.texto" class="renglon"><span>{{ p.texto }}</span><strong>{{ p.valor }}</strong></li>
      </ul>
      <h2 class="subtitulo-tarjeta"><i class="bi bi-trophy" aria-hidden="true"></i> Quién gana</h2>
      <p class="mb-0">Quien acierta más preguntas. Si aciertan lo mismo, quien tardó menos.</p>
    </div>
    <div class="col-12 col-lg-6">
      <h2 class="subtitulo-tarjeta"><i class="bi bi-list-check" aria-hidden="true"></i> Cómo se juega</h2>
      <ul class="mb-4 ps-3">
        <li v-for="r in REGLAS" :key="r" class="mb-2">{{ r }}</li>
      </ul>
      <h2 class="subtitulo-tarjeta"><i class="bi bi-bell" aria-hidden="true"></i> Recibir desafíos</h2>
      <div class="form-check form-switch">
        <input id="recibe-duelos" class="form-check-input" type="checkbox" role="switch" :checked="recibe" :disabled="guardando" @change="guardar">
        <label for="recibe-duelos" class="form-check-label">{{ recibe ? 'Tus compañeros te pueden desafiar' : 'No te pueden desafiar' }}</label>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, inject } from 'vue'
import { api } from '@/api/api'
import { HORAS_PARA_JUGAR, PUNTOS_GANAR, PUNTOS_JUGAR } from '@/utils/duelo'

const recibe = defineModel('recibe', { type: Boolean, required: true })
const toast = inject('toast')

const PUNTOS = [
  { texto: 'Ganar', valor: PUNTOS_GANAR },
  { texto: 'Empatar en aciertos y tiempo', valor: PUNTOS_JUGAR },
  { texto: 'Perder, habiendo jugado', valor: PUNTOS_JUGAR },
  { texto: 'Duelo rechazado o sin jugar a tiempo', valor: 0 }
]
const REGLAS = [
  'Quien desafía elige 5 o 10 preguntas y el tiempo de cada una, y juega primero.',
  `El rival tiene ${HORAS_PARA_JUGAR} horas para responder las mismas preguntas. Si no juega, el duelo se anula y nadie suma.`,
  'Si una pregunta tiene varias respuestas correctas, hay que marcarlas todas.',
  'Si salís en el medio, el reloj de esa pregunta sigue corriendo. Podés volver y seguir con la siguiente.',
  'Si empezaste y no terminás a tiempo, lo que falta cuenta como mal.',
  'Las respuestas se ven cuando jugaron los dos.',
  'Es un duelo por día con la misma persona.',
  'Las preguntas salen de todo el catálogo.',
  'Es para practicar: no cuenta para los exámenes ni para el orden de mérito.'
]

const guardando = ref(false)
const guardar = async (evento) => {
  const nuevo = evento.target.checked
  guardando.value = true
  const res = await api.post({ entity: 'duelos', action: 'guardarPreferenciaDuelos', payload: { recibe: nuevo } })
  guardando.value = false
  if (res.ok) recibe.value = nuevo
  else {
    evento.target.checked = recibe.value
    toast({ titulo: 'No se guardó', mensaje: res.message || 'Probá de nuevo.', tipo: 'danger' })
  }
}
</script>

<style scoped>
.renglon { display: flex; justify-content: space-between; align-items: center; gap: 12px; padding: 8px 0; border-bottom: 1px solid var(--bs-border-color); }
</style>
