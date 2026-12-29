<template>
  <div>
    <label :for="id" class="form-label small fw-bold mb-1">Segunda etiqueta (opcional)</label>
    <select :id="id" class="form-select" :class="{ 'form-select-sm': chico }" :value="actual" :disabled="disabled" @change="elegir($event.target.value)">
      <option value="">Solo “Secuencia”</option>
      <optgroup label="De esta secuencia">
        <option v-for="b in propias" :key="b.nombre" :value="b.nombre">{{ b.nombre }}</option>
      </optgroup>
      <optgroup v-if="otras.length" label="Otras situaciones">
        <option v-for="b in otras" :key="b.nombre" :value="b.nombre">{{ b.nombre }}</option>
      </optgroup>
    </select>
    <span class="d-block small text-muted mt-1">En AAAB TV se ve como “{{ clip.nombre }}”.</span>
  </div>
</template>

<script setup>
import { computed } from 'vue'
import { etiquetaDeSecuencia, temaDeSecuencia } from '@/utils/aaabTv'

// De qué es una secuencia: "Secuencia · 7 metros". Se elige entre las situaciones que la forman y los demás
// botones del panel. Emite 'elegir' con { nombre, color }, para ponerle al clip
const props = defineProps({
  id: { type: String, required: true },
  // El clip unido ({ nombre, color, unidos })
  clip: { type: Object, required: true },
  botones: { type: Array, default: () => [] },
  chico: { type: Boolean, default: false },
  disabled: { type: Boolean, default: false }
})
const emit = defineEmits(['elegir'])

const actual = computed(() => temaDeSecuencia(props.clip.nombre))
const propias = computed(() => [...new Map((props.clip.unidos || []).map(s => [s.nombre, { nombre: s.nombre, color: s.color }])).values()])
const otras = computed(() => {
  const lista = props.botones.filter(b => !propias.value.some(p => p.nombre === b.nombre))
  // La elegida sigue en la lista aunque ese botón ya no esté en el panel
  const falta = actual.value && ![...propias.value, ...lista].some(b => b.nombre === actual.value)
  return falta ? [{ nombre: actual.value, color: props.clip.color }, ...lista] : lista
})

const elegir = (nombre) => emit('elegir', etiquetaDeSecuencia([...propias.value, ...otras.value].find(b => b.nombre === nombre)))
</script>
